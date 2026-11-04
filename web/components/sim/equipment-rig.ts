import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  Quaternion,
  SphereGeometry,
  Vector3,
} from "three";
import type { RenderSpec } from "./catalog";
import {
  BONE_PARENTS,
  clamp01,
  createMixamoSkeleton,
  lerp,
  point,
  setSkeletonPoints,
  solveTwoBone,
  type Point,
} from "./rig-math";

const COLORS = {
  steel: "#72818c",
  frame: "#33404c",
  pad: "#182b35",
  accent: "#ffb627",
  body: "#c4d8df",
  joint: "#54717d",
  primary: "#ffb627",
  secondary: "#56cbd5",
  ghost: "#ff798c",
};
type Pose = {
  hips: Point;
  chest: Point;
  head: Point;
  hands: [Point, Point];
  feet: [Point, Point];
  kneePoles: [Point, Point];
  elbowPoles: [Point, Point];
  facing?: -1 | 1;
};
type Transform = { position: Point; rotation?: Point };
type Frame = { pose: Pose; parts: Record<string, Transform> };
const sides = [-1, 1] as const;
const up = new Vector3(0, 1, 0);

function basePose(): Pose {
  return {
    hips: [0, 1.02, 0],
    chest: [0, 1.5, 0],
    head: [0, 1.76, 0],
    hands: [
      [-0.34, 1.05, 0.1],
      [0.34, 1.05, 0.1],
    ],
    feet: [
      [-0.21, 0.1, 0.07],
      [0.21, 0.1, 0.07],
    ],
    kneePoles: [
      [-0.25, 0.55, 1],
      [0.25, 0.55, 1],
    ],
    elbowPoles: [
      [-0.8, 1.1, -0.4],
      [0.8, 1.1, -0.4],
    ],
  };
}

/** Local, authored metre-scale proxy paths. t has the engine's canonical 0..1 range. */
export function sampleEquipment(
  id: string,
  progress: number,
  cycle = progress,
): Frame {
  // These three specs begin at the shortened/raised end before the first eccentric phase.
  const t = clamp01(
      ["leg_press", "dumbbell_bench_press", "calf_raise"].includes(id)
        ? 1 - progress
        : progress,
    ),
    p = basePose(),
    parts: Frame["parts"] = {};
  const part = (name: string, position: Point, rotation?: Point) => {
    parts[name] = { position, rotation };
  };
  const seated = () => {
    p.hips = [0, 0.64, -0.12];
    p.chest = [0, 1.13, -0.19];
    p.head = [0, 1.38, -0.22];
    p.feet = [
      [-0.23, 0.1, 0.43],
      [0.23, 0.1, 0.43],
    ];
    p.hands = [
      [-0.37, 0.7, 0.05],
      [0.37, 0.7, 0.05],
    ];
    p.elbowPoles = [
      [-0.85, 0.8, -0.3],
      [0.85, 0.8, -0.3],
    ];
  };
  const squat = [
    "back_squat",
    "smith_squat",
    "goblet_squat",
    "hack_squat",
  ].includes(id);
  if (squat) {
    const drop =
      id === "smith_squat" ? 0.62 : id === "goblet_squat" ? 0.6 : 0.65;
    p.hips = [0, 1.07 - 0.5 * t, -0.3 * t];
    p.chest = [0, 1.55 - drop * t, -0.07 * t];
    p.head = [0, 1.81 - (drop + 0.04) * t, 0.05 * t];
    p.hands = [
      [-0.48, p.chest[1] - 0.025, p.chest[2] - 0.055],
      [0.48, p.chest[1] - 0.025, p.chest[2] - 0.055],
    ];
    part(id === "smith_squat" ? "SmithBar" : "OlympicBarbell", [
      0,
      p.hands[0][1],
      p.hands[0][2],
    ]);
    if (id === "goblet_squat") {
      p.hands = [
        [-0.1, p.chest[1] - 0.08, p.chest[2] + 0.23],
        [0.1, p.chest[1] - 0.08, p.chest[2] + 0.23],
      ];
      part("GobletDumbbell", [0, p.hands[0][1], p.hands[0][2]]);
    }
    if (id === "hack_squat") {
      p.hips = [0, 1.02 - 0.406 * t, -0.1 + 0.406 * t];
      p.chest = [0, 1.5 - 0.406 * t, -0.13 + 0.406 * t];
      p.head = [0, 1.75 - 0.406 * t, p.chest[2]];
      p.feet = [
        [-0.22, 0.14, 0.3],
        [0.22, 0.14, 0.3],
      ];
      p.hands = [
        [-0.36, p.chest[1], p.chest[2] + 0.12],
        [0.36, p.chest[1], p.chest[2] + 0.12],
      ];
      part("HackSled", [0, p.chest[1], p.chest[2] - 0.13]);
    }
    p.elbowPoles = [
      [-0.65, p.chest[1] - 0.35, p.chest[2] - 0.4],
      [0.65, p.chest[1] - 0.35, p.chest[2] - 0.4],
    ];
  } else if (id === "bench_press" || id === "dumbbell_bench_press") {
    p.hips = [0, 0.64, 0.28];
    p.chest = [0, 0.69, -0.23];
    p.head = [0, 0.7, -0.53];
    p.feet = [
      [-0.36, 0.1, 0.62],
      [0.36, 0.1, 0.62],
    ];
    p.hands = sides.map(
      (s) =>
        [
          s * (id === "bench_press" ? 0.43 : 0.23 + 0.21 * t),
          1.23 - 0.37 * t,
          -0.23 + 0.08 * t,
        ] as Point,
    ) as [Point, Point];
    p.elbowPoles = [
      [-0.8, 0.44, 0.04],
      [0.8, 0.44, 0.04],
    ];
    part("OlympicBarbell", [0, p.hands[0][1], p.hands[0][2]]);
    p.hands.forEach((h, i) => part(`Dumbbell_${i === 0 ? "L" : "R"}`, h));
  } else if (id === "conventional_deadlift" || id === "romanian_deadlift") {
    // The engine's t=1 is the extended/raised end for pulling lifts.
    const fold = id === "romanian_deadlift" ? t : 1 - t;
    p.hips = [0, 1.02 - 0.34 * fold, -0.34 * fold];
    p.chest = [0, 1.5 - 0.64 * fold, 0.12 * fold];
    p.head = [0, 1.76 - 0.78 * fold, 0.26 * fold];
    const barY =
      id === "romanian_deadlift" ? 0.91 - 0.43 * fold : 0.91 - 0.685 * fold;
    p.hands = [
      [-0.32, barY, 0.16],
      [0.32, barY, 0.16],
    ];
    p.elbowPoles = [
      [-0.6, 0.8, 0.1],
      [0.6, 0.8, 0.1],
    ];
    part("OlympicBarbell", [0, barY, 0.16]);
  } else if (id === "leg_press") {
    p.facing = -1;
    p.hips = [0, 0.52, 0.22];
    p.chest = [0, 0.93, 0.48];
    p.head = [0, 1.14, 0.62];
    p.feet = sides.map(
      (s) => [s * 0.22, 0.73 + 0.3 * t, -0.2 - 0.4 * t] as Point,
    ) as [Point, Point];
    p.hands = [
      [-0.37, 0.6, 0.3],
      [0.37, 0.6, 0.3],
    ];
    p.kneePoles = [
      [-0.32, 1.3, -0.2],
      [0.32, 1.3, -0.2],
    ];
    part("Sled", [0, p.feet[0][1], p.feet[0][2]], [-0.64, 0, 0]);
  } else if (
    id === "treadmill" ||
    id === "elliptical" ||
    id === "stair_climber"
  ) {
    const angle = cycle * Math.PI * 2;
    const lift =
      id === "stair_climber" ? 0.25 : id === "elliptical" ? 0.14 : 0.1;
    const floor = id === "stair_climber" ? 0.28 : 0.18;
    p.hips[1] += floor + 0.025 * Math.sin(angle * 2);
    p.chest[1] += floor;
    p.head[1] += floor;
    p.feet = sides.map((s, i) => {
      const a = angle + i * Math.PI;
      return [
        s * 0.18,
        floor + 0.1 + Math.max(0, Math.sin(a)) * lift,
        Math.cos(a) * 0.29,
      ] as Point;
    }) as [Point, Point];
    p.hands = sides.map(
      (s, i) =>
        [
          s * 0.33,
          1.18 + floor,
          -0.2 * Math.cos(angle + i * Math.PI) + 0.06,
        ] as Point,
    ) as [Point, Point];
    if (id === "elliptical")
      p.hands = sides.map(
        (s, i) =>
          [s * 0.44, 1.3, 0.38 - 0.12 * Math.cos(angle + i * Math.PI)] as Point,
      ) as [Point, Point];
    if (id === "stair_climber")
      p.hands = [
        [-0.45, 1.38, 0.38],
        [0.45, 1.38, 0.38],
      ];
    p.feet.forEach((v, i) => part(`Pedal_${i ? "R" : "L"}`, v));
    p.hands.forEach((v, i) => part(`SwingArm_${i ? "R" : "L"}`, v));
    part("RunningBelt", [0, 0.13, 0]);
    part("StepCarousel", [0, -0.08 + cycle * 0.25, 0.12 - cycle * 0.35]);
  } else if (["upright_bike", "recumbent_bike", "spin_bike"].includes(id)) {
    const recline = id === "recumbent_bike",
      spin = id === "spin_bike";
    p.hips = [0, recline ? 0.62 : 0.96, recline ? -0.42 : -0.1];
    p.chest = [0, recline ? 1.08 : 1.4, recline ? -0.55 : spin ? 0.15 : 0.02];
    p.head = [0, p.chest[1] + 0.25, p.chest[2] + 0.06];
    p.hands = sides.map(
      (s) => [s * 0.31, recline ? 0.7 : 1.18, recline ? -0.34 : 0.5] as Point,
    ) as [Point, Point];
    const centre: Point = [0, recline ? 0.43 : 0.35, recline ? 0.34 : 0.12];
    p.feet = sides.map(
      (s, i) =>
        [
          s * 0.2,
          centre[1] + Math.cos(cycle * 2 * Math.PI + i * Math.PI) * 0.18,
          centre[2] + Math.sin(cycle * 2 * Math.PI + i * Math.PI) * 0.18,
        ] as Point,
    ) as [Point, Point];
    p.feet.forEach((v, i) => part(`Pedal_${i ? "R" : "L"}`, v));
    part("CrankAxle", centre, [cycle * Math.PI * 2, 0, Math.PI / 2]);
    part("Flywheel", [0, 0.4, 0.52], [cycle * Math.PI * 6, 0, Math.PI / 2]);
  } else if (id === "calf_raise") {
    const rise = 0.12 * t;
    p.hips[1] += rise + 0.1;
    p.chest[1] += rise + 0.1;
    p.head[1] += rise + 0.1;
    p.feet = [
      [-0.21, 0.22 + rise * 0.5, 0.09],
      [0.21, 0.22 + rise * 0.5, 0.09],
    ];
    p.hands = [
      [-0.32, 1.51 + rise, 0.24],
      [0.32, 1.51 + rise, 0.24],
    ];
    part("ShoulderPadArm", [0, 1.56 + rise, -0.02]);
  } else if (id === "glute_machine") {
    p.hips = [0, 0.99, -0.08];
    p.chest = [0, 1.4, 0.17];
    p.head = [0, 1.65, 0.26];
    p.hands = [
      [-0.33, 1.18, 0.42],
      [0.33, 1.18, 0.42],
    ];
    p.feet[1] = [0.21, 0.12 + 0.24 * t, -0.12 - 0.57 * t];
    part("KickArm", p.feet[1], [-0.8 * t, 0, 0]);
  } else if (id === "cable_crossover") {
    p.feet = [
      [-0.22, 0.1, 0.17],
      [0.22, 0.1, -0.2],
    ];
    p.hands = sides.map(
      (s) => [s * (0.71 - 0.57 * t), 1.3 - 0.19 * t, 0.08 + 0.43 * t] as Point,
    ) as [Point, Point];
    p.hands.forEach((h, i) => part(`Handle_${i ? "R" : "L"}`, h));
  } else {
    seated();
    if (id === "leg_extension" || id === "leg_curl") {
      const a = (id === "leg_extension" ? t : 1 - t) * 1.43;
      p.feet = sides.map(
        (s) =>
          [
            s * 0.2,
            0.59 - 0.44 * Math.cos(a),
            0.29 + 0.44 * Math.sin(a),
          ] as Point,
      ) as [Point, Point];
      part(
        id === "leg_extension" ? "ExtensionArm" : "CurlArm",
        [0, 0.59, 0.29],
        [-a, 0, 0],
      );
    } else if (id === "lat_pulldown") {
      p.hands = [
        [-0.47, 1.68 - 0.48 * t, 0.02],
        [0.47, 1.68 - 0.48 * t, 0.02],
      ];
      part("PulldownBar", [0, p.hands[0][1], 0.02]);
    } else if (id === "seated_row" || id === "rowing_machine") {
      p.hips = [0, 0.53, -0.35 + (id === "rowing_machine" ? 0.3 * (1 - t) : 0)];
      p.chest = [0, 1.02, p.hips[2] + 0.05 - 0.1 * t];
      p.head = [0, 1.28, p.chest[2]];
      p.feet = [
        [-0.22, 0.23, 0.46],
        [0.22, 0.23, 0.46],
      ];
      const reach = id === "rowing_machine" ? 0.56 : 0.3;
      p.hands = [
        [-0.18, 0.95, reach - 0.42 * t],
        [0.18, 0.95, reach - 0.42 * t],
      ];
      part("RowHandle", [0, 0.95, p.hands[0][2]]);
      part("SlideSeat", [0, 0.43, p.hips[2]]);
    } else if (id === "pec_deck") {
      const a = lerp(1.25, 0.12, t);
      p.hands = sides.map(
        (s) =>
          [s * Math.sin(a) * 0.65, 1.16, -0.19 + Math.cos(a) * 0.65] as Point,
      ) as [Point, Point];
      p.hands.forEach((h, i) => part(`FlyArm_${i ? "R" : "L"}`, h));
    } else if (id === "hip_abduction" || id === "hip_adduction") {
      const spread = id === "hip_abduction" ? t : 1 - t;
      p.feet = sides.map(
        (s) => [s * (0.17 + 0.34 * spread), 0.15, 0.4] as Point,
      ) as [Point, Point];
      p.kneePoles = sides.map(
        (s) => [s * (0.2 + spread * 0.7), 0.5, 0.8] as Point,
      ) as [Point, Point];
      p.feet.forEach((h, i) =>
        part(
          `${id === "hip_abduction" ? "Abduction" : "Adduction"}Arm_${i ? "R" : "L"}`,
          h,
        ),
      );
    } else if (
      id === "biceps_curl_machine" ||
      id === "triceps_extension_machine"
    ) {
      const a = (id === "biceps_curl_machine" ? t : 1 - t) * 1.8;
      p.hands = sides.map(
        (s) =>
          [
            s * 0.23,
            0.87 + 0.28 * Math.sin(a),
            0.12 + 0.28 * Math.cos(a),
          ] as Point,
      ) as [Point, Point];
      p.elbowPoles = [
        [-0.25, 0.9, 0.26],
        [0.25, 0.9, 0.26],
      ];
      part(
        id === "biceps_curl_machine" ? "CurlArm" : "TricepsArm",
        [0, p.hands[0][1], p.hands[0][2]],
        [-a, 0, 0],
      );
    } else {
      const overhead = id === "shoulder_press",
        incline = id === "incline_chest_press";
      p.hands = sides.map(
        (s) =>
          [
            s * (0.38 - 0.1 * t),
            1.12 + (overhead ? 0.58 : incline ? 0.3 : 0.03) * t,
            0.08 + (overhead ? 0.02 : incline ? 0.31 : 0.38) * t,
          ] as Point,
      ) as [Point, Point];
      p.hands.forEach((h, i) =>
        part(
          `${overhead ? "Overhead" : incline ? "Incline" : "Press"}Arm_${i ? "R" : "L"}`,
          h,
        ),
      );
    }
  }
  part("WeightStackPlate", [0.73, 0.28 + 0.3 * t, -0.5]);
  return { pose: p, parts };
}

class GeometryKit {
  readonly box = new BoxGeometry(1, 1, 1);
  readonly cylinder = new CylinderGeometry(1, 1, 1, 10);
  readonly sphere = new SphereGeometry(1, 12, 8);
  readonly materials = new Map<string, MeshStandardMaterial>();
  material(color: string, opacity = 1, emission = 0) {
    const key = `${color}/${opacity}/${emission}`;
    if (!this.materials.has(key))
      this.materials.set(
        key,
        new MeshStandardMaterial({
          color,
          roughness: 0.58,
          metalness: 0.22,
          transparent: opacity < 1,
          opacity,
          depthWrite: opacity === 1,
          emissive: color,
          emissiveIntensity: emission,
        }),
      );
    return this.materials.get(key)!;
  }
  mesh(
    parent: Object3D,
    name: string,
    shape: "box" | "cylinder" | "sphere",
    pos: Point,
    scale: Point,
    color = COLORS.frame,
    opacity = 1,
    emission = 0,
  ) {
    const mesh = new Mesh(this[shape], this.material(color, opacity, emission));
    mesh.name = name;
    mesh.position.set(...pos);
    mesh.scale.set(...scale);
    parent.add(mesh);
    return mesh;
  }
  beam(
    parent: Object3D,
    name: string,
    start: Point,
    end: Point,
    radius = 0.035,
    color = COLORS.frame,
  ) {
    const mesh = this.mesh(
      parent,
      name,
      "cylinder",
      point(),
      [radius, 1, radius],
      color,
    );
    setBeam(mesh, start, end, radius);
    return mesh;
  }
  dispose() {
    this.box.dispose();
    this.cylinder.dispose();
    this.sphere.dispose();
    this.materials.forEach((m) => m.dispose());
  }
}

function setBeam(
  mesh: Mesh,
  a: Point,
  b: Point,
  radius: number,
  width = radius,
) {
  const direction = new Vector3(...b).sub(new Vector3(...a));
  const length = Math.max(direction.length(), 0.0001);
  mesh.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  mesh.quaternion.setFromUnitVectors(up, direction.divideScalar(length));
  mesh.scale.set(width, length, radius);
}

const SEGMENTS: [string, string, number, string[]][] = [
  ["Hips", "Spine", 0.15, ["gluteus_maximus", "gluteus_medius"]],
  [
    "Spine",
    "Spine1",
    0.16,
    ["rectus_abdominis", "transversus_abdominis", "erector_spinae"],
  ],
  [
    "Spine1",
    "Spine2",
    0.2,
    ["pectoralis", "latissimus", "rhomboids", "trapezius"],
  ],
  ["Spine2", "Neck", 0.1, ["trapezius"]],
  ...["Left", "Right"].flatMap(
    (side) =>
      [
        [
          `${side}Arm`,
          `${side}ForeArm`,
          0.065,
          ["biceps", "triceps", "deltoid", "brachialis"],
        ],
        [`${side}ForeArm`, `${side}Hand`, 0.048, ["brachioradialis"]],
        [
          `${side}UpLeg`,
          `${side}Leg`,
          0.095,
          ["quadriceps", "hamstrings", "adductors"],
        ],
        [`${side}Leg`, `${side}Foot`, 0.068, ["gastrocnemius", "soleus"]],
      ] as [string, string, number, string[]][],
  ),
];

class Mannequin {
  readonly group = new Group();
  readonly rig = createMixamoSkeleton();
  readonly segments: Mesh[];
  readonly joints: Mesh[];
  readonly head: Mesh;
  readonly nose: Mesh;
  readonly eyes: Mesh[];
  readonly mouth: Mesh;
  readonly shoes: Mesh[];
  maxError = 0;
  constructor(
    private kit: GeometryKit,
    private spec: RenderSpec,
    private ghost = false,
  ) {
    this.group.name = ghost ? "MistakeGhost" : "MixamoPlaceholder";
    this.group.add(this.rig.root);
    const opacity = ghost ? 0.32 : 1;
    this.segments = SEGMENTS.map(([a, b, radius]) =>
      kit.mesh(
        this.group,
        `${a}_${b}`,
        "cylinder",
        point(),
        [radius, 1, radius],
        ghost ? COLORS.ghost : COLORS.body,
        opacity,
      ),
    );
    this.joints = [
      "LeftArm",
      "RightArm",
      "LeftForeArm",
      "RightForeArm",
      "LeftLeg",
      "RightLeg",
      "LeftHand",
      "RightHand",
    ].map((n) =>
      kit.mesh(
        this.group,
        n,
        "sphere",
        point(),
        [0.072, 0.072, 0.072],
        ghost ? COLORS.ghost : COLORS.joint,
        opacity,
      ),
    );
    this.head = kit.mesh(
      this.group,
      "Face",
      "sphere",
      point(),
      [0.115, 0.15, 0.11],
      ghost ? COLORS.ghost : COLORS.body,
      opacity,
    );
    this.nose = kit.mesh(
      this.group,
      "Nose",
      "box",
      point(),
      [0.035, 0.025, 0.035],
      ghost ? COLORS.ghost : COLORS.body,
      opacity,
    );
    this.eyes = sides.map(() =>
      kit.mesh(
        this.group,
        "Eye",
        "sphere",
        point(),
        [0.013, 0.019, 0.009],
        ghost ? COLORS.ghost : COLORS.pad,
        opacity,
      ),
    );
    this.mouth = kit.mesh(
      this.group,
      "Mouth",
      "box",
      point(),
      [0.035, 0.007, 0.009],
      ghost ? COLORS.ghost : COLORS.pad,
      opacity,
    );
    this.shoes = sides.map(() =>
      kit.mesh(
        this.group,
        "FootContact",
        "box",
        point(),
        [0.16, 0.1, 0.27],
        ghost ? COLORS.ghost : COLORS.pad,
        opacity,
      ),
    );
  }
  update(
    original: Pose,
    highlight: boolean,
    delta: Record<string, number> = {},
    effort = 0,
  ) {
    const p: Pose = {
      ...original,
      hips: [...original.hips],
      chest: [...original.chest],
      head: [...original.head],
      hands: original.hands.map((v) => [...v]) as [Point, Point],
      feet: original.feet.map((v) => [...v]) as [Point, Point],
      kneePoles: original.kneePoles.map((v) => [...v]) as [Point, Point],
      elbowPoles: original.elbowPoles.map((v) => [...v]) as [Point, Point],
    };
    // Pose deltas are pedagogical comparisons, not measured human joint angles.
    for (const [key, value] of Object.entries(delta)) {
      const k = key.toLowerCase(),
        amount = Math.min(Math.abs(value), 90);
      if (/kneein|valgus/.test(k))
        p.kneePoles.forEach((v, i) => {
          v[0] = sides[i] * -0.65 * Math.min(amount, 1);
        });
      else if (/hip|pelvis/.test(k)) {
        p.hips[1] += amount > 1 ? amount / 300 : amount;
        p.hips[2] -= 0.1;
      } else if (/lumbar|spine|trunk|lean|round|arch/.test(k)) {
        p.chest[2] += amount > 1 ? amount / 100 : amount * 0.35;
        p.head[2] += 0.12;
      } else if (/elbow|flare/.test(k))
        p.elbowPoles.forEach((v, i) => {
          v[0] += sides[i] * 0.6;
          v[2] -= 0.4;
        });
      else if (/neck|cervical|head/.test(k)) {
        p.head[2] -= 0.16;
      } else if (/heel|foot/.test(k))
        p.feet.forEach((v) => {
          v[1] += 0.1;
        });
      else if (/shoulder/.test(k)) {
        p.chest[1] += 0.1;
      } else if (/bar|hand|grip|wrist/.test(k))
        p.hands.forEach((v) => {
          v[2] += amount > 1 ? 0.16 : Math.max(0.08, amount);
        });
      else {
        p.chest[2] += 0.12;
        p.head[2] += 0.16;
      }
    }
    const mix = (a: Point, b: Point, t: number): Point => [
      lerp(a[0], b[0], t),
      lerp(a[1], b[1], t),
      lerp(a[2], b[2], t),
    ];
    const pts: Record<string, Point> = {
      Hips: p.hips,
      Spine: mix(p.hips, p.chest, 0.24),
      Spine1: mix(p.hips, p.chest, 0.62),
      Spine2: p.chest,
      Neck: mix(p.chest, p.head, 0.5),
      Head: p.head,
    };
    this.maxError = 0;
    sides.forEach((s, i) => {
      const side = i ? "Right" : "Left";
      const shoulder: Point = [s * 0.22, p.chest[1], p.chest[2]];
      const hip: Point = [s * 0.13, p.hips[1], p.hips[2]];
      const arm = solveTwoBone(
        shoulder,
        p.hands[i],
        p.elbowPoles[i],
        0.34,
        0.34,
      );
      const leg = solveTwoBone(hip, p.feet[i], p.kneePoles[i], 0.49, 0.49);
      pts[`${side}Shoulder`] = [s * 0.14, p.chest[1], p.chest[2]];
      pts[`${side}Arm`] = shoulder;
      pts[`${side}ForeArm`] = arm.joint;
      pts[`${side}Hand`] = arm.end;
      pts[`${side}UpLeg`] = hip;
      pts[`${side}Leg`] = leg.joint;
      pts[`${side}Foot`] = leg.end;
      pts[`${side}ToeBase`] = [
        leg.end[0],
        leg.end[1] - 0.02,
        leg.end[2] + 0.12,
      ];
      this.maxError = Math.max(this.maxError, arm.error, leg.error);
      this.shoes[i].position.set(
        leg.end[0],
        leg.end[1] - 0.025,
        leg.end[2] + 0.055,
      );
      this.shoes[i].rotation.x = p.facing === -1 ? 0.93 : 0;
    });
    setSkeletonPoints(this.rig.bones, pts);
    SEGMENTS.forEach(([a, b, radius, muscles], i) => {
      setBeam(
        this.segments[i],
        pts[a],
        pts[b],
        radius,
        i < 3 ? radius * 1.22 : radius,
      );
      const matches = (names: string[]) =>
        names.some((name) => muscles.some((m) => name.includes(m)));
      const color = this.ghost
        ? COLORS.ghost
        : highlight && matches(this.spec.muscleHighlight.primary)
          ? COLORS.primary
          : highlight && matches(this.spec.muscleHighlight.secondary)
            ? COLORS.secondary
            : COLORS.body;
      this.segments[i].material = this.kit.material(
        color,
        this.ghost ? 0.32 : 1,
        !this.ghost && highlight && color !== COLORS.body ? 0.23 : 0,
      );
    });
    [
      "LeftArm",
      "RightArm",
      "LeftForeArm",
      "RightForeArm",
      "LeftLeg",
      "RightLeg",
      "LeftHand",
      "RightHand",
    ].forEach((n, i) => this.joints[i].position.set(...pts[n]));
    const orientation = new Quaternion().setFromUnitVectors(
      up,
      new Vector3(...p.head).sub(new Vector3(...p.chest)).normalize(),
    );
    if (p.facing === -1)
      orientation.multiply(new Quaternion().setFromAxisAngle(up, Math.PI));
    this.head.position.set(...p.head);
    this.head.quaternion.copy(orientation);
    const facePart = (mesh: Mesh, offset: Point) => {
      mesh.position.copy(
        new Vector3(...offset)
          .applyQuaternion(orientation)
          .add(new Vector3(...p.head)),
      );
      mesh.quaternion.copy(orientation);
    };
    facePart(this.nose, [0, 0, 0.115]);
    this.eyes.forEach((eye, i) =>
      facePart(eye, [sides[i] * 0.043, 0.04, 0.102]),
    );
    facePart(this.mouth, [0, -0.045, 0.104]);
    this.mouth.scale.y = 0.007 + 0.02 * effort;
  }
  dispose() {
    this.rig.skeleton.dispose();
  }
}

export class EquipmentRig {
  readonly group = new Group();
  readonly kit = new GeometryKit();
  readonly moving = new Map<string, Group>();
  readonly anchors = new Map<string, Object3D>();
  readonly mannequin: Mannequin;
  readonly ghost: Mannequin;
  readonly plateMeshes: Mesh[] = [];
  private cables: { mesh: Mesh; from: Point; target: string }[] = [];
  private levers: { mesh: Mesh; from: Point; target: string }[] = [];
  private cycle = 0;
  maxIkError = 0;
  constructor(readonly spec: RenderSpec) {
    this.group.name = `EquipmentRig:${spec.id}`;
    this.buildEquipment();
    for (const node of spec.rig.movingParts) {
      const part = this.node(node.node);
      part.userData.motion = node;
    }
    for (const name of new Set(
      Object.values(spec.avatar.anchors).filter((n): n is string => Boolean(n)),
    )) {
      const existing = this.moving.get(name);
      if (existing) {
        this.anchors.set(name, existing);
        continue;
      }
      const anchor = new Object3D();
      anchor.name = name;
      this.group.add(anchor);
      this.anchors.set(name, anchor);
    }
    const bind = (body: string, parent: string) => {
      const anchorName = spec.avatar.anchors[body];
      const anchor = anchorName ? this.anchors.get(anchorName) : undefined;
      const part = this.moving.get(parent);
      if (anchor && part && anchor !== part) part.add(anchor);
    };
    const id = spec.id;
    if (
      [
        "back_squat",
        "bench_press",
        "conventional_deadlift",
        "romanian_deadlift",
        "smith_squat",
      ].includes(id)
    ) {
      for (const hand of ["leftHand", "rightHand"])
        bind(hand, id === "smith_squat" ? "SmithBar" : "OlympicBarbell");
    }
    for (const [i, side] of ["L", "R"].entries()) {
      const hand = i ? "rightHand" : "leftHand",
        foot = i ? "rightFoot" : "leftFoot";
      if (id === "leg_press") bind(foot, "Sled");
      if (id === "dumbbell_bench_press") bind(hand, `Dumbbell_${side}`);
      if (id === "lat_pulldown") bind(hand, "PulldownBar");
      if (["seated_row", "rowing_machine"].includes(id))
        bind(hand, "RowHandle");
      if (
        ["upright_bike", "recumbent_bike", "spin_bike", "elliptical"].includes(
          id,
        )
      )
        bind(foot, `Pedal_${side}`);
      const prefix =
        id === "chest_press"
          ? "Press"
          : id === "shoulder_press"
            ? "Overhead"
            : id === "incline_chest_press"
              ? "Incline"
              : id === "pec_deck"
                ? "Fly"
                : null;
      if (prefix) bind(hand, `${prefix}Arm_${side}`);
    }
    this.mannequin = new Mannequin(this.kit, spec);
    this.ghost = new Mannequin(this.kit, spec, true);
    this.group.add(this.mannequin.group, this.ghost.group);
    this.update(0, null, true, 20, 0);
  }
  private node(name: string) {
    if (!this.moving.has(name)) {
      const g = new Group();
      g.name = name;
      this.group.add(g);
      this.moving.set(name, g);
    }
    return this.moving.get(name)!;
  }
  private bar(name = "OlympicBarbell", length = 2.1, plates = true) {
    const g = this.node(name);
    this.kit.beam(
      g,
      `${name}Shaft`,
      [-length / 2, 0, 0],
      [length / 2, 0, 0],
      0.018,
      COLORS.steel,
    );
    if (plates)
      for (const side of sides) {
        const plate = this.kit.mesh(
          g,
          "TrainingPlate",
          "cylinder",
          [side * 0.86, 0, 0],
          [0.225, 0.07, 0.225],
          COLORS.pad,
        );
        plate.rotation.z = Math.PI / 2;
        this.plateMeshes.push(plate);
        const collar = this.kit.mesh(
          g,
          "Collar",
          "cylinder",
          [side * 0.94, 0, 0],
          [0.045, 0.055, 0.045],
          COLORS.accent,
        );
        collar.rotation.z = Math.PI / 2;
      }
    return g;
  }
  private seat(y = 0.52, z = -0.12, back = true) {
    this.kit.mesh(
      this.group,
      "SeatPad",
      "box",
      [0, y, z],
      [0.52, 0.12, 0.45],
      COLORS.pad,
    );
    this.kit.beam(this.group, "SeatSupport", [0, 0.07, z], [0, y, z], 0.065);
    if (back)
      this.kit.mesh(
        this.group,
        "Backrest",
        "box",
        [0, y + 0.37, z - 0.22],
        [0.45, 0.65, 0.1],
        COLORS.pad,
      );
  }
  private tower(x = 0.73, z = -0.5) {
    for (const dx of [-0.19, 0.19])
      this.kit.beam(
        this.group,
        "StackRail",
        [x + dx, 0.12, z],
        [x + dx, 1.85, z],
        0.026,
        COLORS.steel,
      );
    this.kit.mesh(
      this.group,
      "StackShroud",
      "box",
      [x, 1, z - 0.12],
      [0.5, 1.8, 0.08],
    );
    for (let i = 0; i < 7; i++)
      this.kit.mesh(
        this.group,
        `StackPlate${i}`,
        "box",
        [x, 0.15 + 0.048 * i, z],
        [0.33, 0.035, 0.24],
        COLORS.pad,
      );
    const g = this.node("WeightStackPlate");
    this.kit.mesh(
      g,
      "SelectedStack",
      "box",
      [0, 0.18, 0],
      [0.34, 0.13, 0.25],
      COLORS.steel,
    );
    this.kit.mesh(
      g,
      "WeightPin",
      "sphere",
      [0, 0.18, 0.16],
      [0.034, 0.034, 0.034],
      COLORS.accent,
    );
  }
  private cable(from: Point, target: string) {
    const mesh = this.kit.beam(
      this.group,
      "CableSegment",
      from,
      [0, 1, 0],
      0.009,
      COLORS.steel,
    );
    this.cables.push({ mesh, from, target });
  }
  private buildEquipment() {
    const id = this.spec.id,
      k = this.kit,
      g = this.group;
    k.mesh(g, "Platform", "box", [0, -0.025, 0], [2.8, 0.1, 2.6], "#202b32");
    k.mesh(g, "CentreInlay", "box", [0, 0.03, 0], [1.4, 0.015, 2.3], "#46504b");
    if (["back_squat", "smith_squat", "bench_press"].includes(id)) {
      for (const s of sides) {
        for (const z of [-0.72, 0.6])
          k.beam(
            g,
            "RackUpright",
            [s * 0.84, 0.07, z],
            [s * 0.84, 2.12, z],
            0.05,
          );
        k.beam(
          g,
          `SafetyPin_${s < 0 ? "L" : "R"}`,
          [
            s * 0.84,
            id === "bench_press" ? 0.78 : id === "smith_squat" ? 0.855 : 0.825,
            -0.72,
          ],
          [
            s * 0.84,
            id === "bench_press" ? 0.78 : id === "smith_squat" ? 0.855 : 0.825,
            0.6,
          ],
          0.035,
          COLORS.accent,
        );
        k.beam(
          g,
          "RackFoot",
          [s * 0.84, 0.08, -0.95],
          [s * 0.84, 0.08, 0.85],
          0.065,
        );
        if (id === "smith_squat")
          k.beam(
            g,
            "SmithGuide",
            [s * 0.7, 0.1, -0.06],
            [s * 0.7, 2.0, -0.06],
            0.025,
            COLORS.steel,
          );
      }
      k.beam(
        g,
        "RackCrossMember",
        [-0.84, 2.12, -0.72],
        [0.84, 2.12, -0.72],
        0.05,
      );
    }
    if (
      [
        "back_squat",
        "bench_press",
        "conventional_deadlift",
        "romanian_deadlift",
        "smith_squat",
      ].includes(id)
    )
      this.bar(id === "smith_squat" ? "SmithBar" : "OlympicBarbell");
    if (id === "bench_press" || id === "dumbbell_bench_press") {
      k.mesh(
        g,
        "BenchPad",
        "box",
        [0, 0.51, -0.08],
        [0.36, 0.15, 1.4],
        COLORS.pad,
      );
      for (const z of [-0.57, 0.47])
        k.beam(g, "BenchLeg", [0, 0.1, z], [0, 0.5, z], 0.07);
      if (id === "dumbbell_bench_press")
        for (const side of ["L", "R"]) {
          const n = this.bar(`Dumbbell_${side}`, 0.35, false);
          for (const x of [-0.12, 0.12])
            k.mesh(
              n,
              "DumbbellHead",
              "box",
              [x, 0, 0],
              [0.11, 0.18, 0.18],
              COLORS.pad,
            );
        }
    } else if (id === "goblet_squat") {
      const n = this.node("GobletDumbbell");
      k.mesh(n, "Goblet", "cylinder", point(), [0.13, 0.24, 0.13], COLORS.pad);
    } else if (id === "leg_press") {
      k.mesh(
        g,
        "ReclineSeat",
        "box",
        [0, 0.43, 0.24],
        [0.52, 0.13, 0.5],
        COLORS.pad,
      );
      const back = k.mesh(
        g,
        "ReclineBack",
        "box",
        [0, 0.77, 0.57],
        [0.52, 0.8, 0.12],
        COLORS.pad,
      );
      back.rotation.x = -0.56;
      for (const s of sides)
        k.beam(
          g,
          "SledRail",
          [s * 0.55, 0.4, -0.12],
          [s * 0.55, 1.35, -1.3],
          0.04,
          COLORS.steel,
        );
      k.mesh(
        this.node("Sled"),
        "FootPlate",
        "box",
        point(),
        [0.95, 0.55, 0.09],
        COLORS.steel,
      );
      for (const side of sides) {
        const plate = k.mesh(
          this.node("Sled"),
          "SledWeightPlate",
          "cylinder",
          [side * 0.62, 0, 0],
          [0.19, 0.075, 0.19],
          COLORS.pad,
        );
        plate.rotation.z = Math.PI / 2;
        this.plateMeshes.push(plate);
      }
    } else if (["treadmill", "elliptical", "stair_climber"].includes(id)) {
      if (id === "treadmill") {
        const deck = this.node("RunningBelt");
        k.mesh(deck, "Belt", "box", point(), [0.96, 0.12, 1.8], COLORS.pad);
        for (let i = 0; i < 8; i++)
          k.mesh(
            deck,
            `BeltStripe${i}`,
            "box",
            [0, 0.065, -0.8 + i * 0.21],
            [0.92, 0.006, 0.018],
            "#3e5962",
          );
      } else if (id === "stair_climber") {
        const stairs = this.node("StepCarousel");
        for (let i = 0; i < 4; i++)
          k.mesh(
            stairs,
            `Step${i}`,
            "box",
            [0, 0.1 + i * 0.2, -0.4 + i * 0.3],
            [0.8, 0.18, 0.3],
            COLORS.pad,
          );
      } else
        for (const s of ["L", "R"]) {
          k.mesh(
            this.node(`Pedal_${s}`),
            "EllipticalPedal",
            "box",
            [0, -0.055, 0],
            [0.22, 0.08, 0.4],
            COLORS.pad,
          );
          k.mesh(
            this.node(`SwingArm_${s}`),
            "SwingGrip",
            "cylinder",
            [0, -0.26, 0],
            [0.035, 0.65, 0.035],
            COLORS.accent,
          );
        }
      for (const s of sides)
        k.beam(
          g,
          "FrontRail",
          [s * 0.55, 0.12, 0.78],
          [s * 0.55, 1.35, 0.78],
          0.04,
        );
      k.mesh(
        g,
        "Console",
        "box",
        [0, 1.42, 0.83],
        [0.7, 0.28, 0.12],
        COLORS.pad,
      );
      k.mesh(
        g,
        "ConsoleDisplay",
        "box",
        [0, 1.43, 0.75],
        [0.4, 0.14, 0.015],
        COLORS.secondary,
      );
      k.mesh(
        g,
        "SafetyClip",
        "sphere",
        [0.26, 1.32, 0.74],
        [0.04, 0.04, 0.04],
        COLORS.ghost,
      );
    } else if (["upright_bike", "recumbent_bike", "spin_bike"].includes(id)) {
      const recline = id === "recumbent_bike";
      this.seat(recline ? 0.51 : 0.85, recline ? -0.42 : -0.1, recline);
      k.beam(g, "BikeFrame", [0, 0.15, -0.5], [0, 0.48, 0.56], 0.065);
      k.beam(g, "HandlePost", [0, 0.2, 0.55], [0, 1.18, 0.5], 0.035);
      k.beam(
        g,
        "Handlebar",
        [-0.34, 1.18, 0.5],
        [0.34, 1.18, 0.5],
        0.03,
        COLORS.accent,
      );
      k.mesh(
        this.node("Flywheel"),
        "FlywheelDisk",
        "cylinder",
        point(),
        [0.29, 0.09, 0.29],
        COLORS.steel,
      );
      this.node("CrankAxle");
      for (const s of ["L", "R"])
        k.mesh(
          this.node(`Pedal_${s}`),
          "Pedal",
          "box",
          [0, -0.055, 0],
          [0.19, 0.07, 0.24],
          COLORS.accent,
        );
    } else if (
      id === "calf_raise" ||
      id === "glute_machine" ||
      id === "hack_squat"
    ) {
      this.tower();
      k.mesh(
        g,
        "StepPlatform",
        "box",
        [0, 0.1, 0.12],
        [0.7, 0.2, 0.45],
        COLORS.pad,
      );
      const node = this.node(
        id === "calf_raise"
          ? "ShoulderPadArm"
          : id === "glute_machine"
            ? "KickArm"
            : "HackSled",
      );
      k.mesh(node, "ContactPad", "box", point(), [0.58, 0.13, 0.3], COLORS.pad);
      if (id === "hack_squat") {
        k.mesh(
          node,
          "SledBackrest",
          "box",
          [0, -0.24, 0],
          [0.48, 0.65, 0.12],
          COLORS.pad,
        );
        for (const side of sides) {
          k.beam(
            g,
            "HackGuideRail",
            [side * 0.56, 0.3, 0.85],
            [side * 0.56, 1.9, -0.75],
            0.035,
            COLORS.steel,
          );
          k.beam(
            node,
            "SafetyGrip",
            [side * 0.36, 0, 0.12],
            [side * 0.36, 0, 0.3],
            0.03,
            COLORS.accent,
          );
        }
        k.mesh(
          g,
          "HackFootPlate",
          "box",
          [0, 0.08, 0.45],
          [0.95, 0.1, 0.7],
          COLORS.steel,
        );
      }
      if (id === "glute_machine")
        k.mesh(
          g,
          "TorsoPad",
          "box",
          [0, 1.3, 0.37],
          [0.4, 0.35, 0.15],
          COLORS.pad,
        );
    } else if (id === "cable_crossover") {
      for (const s of sides) {
        k.beam(
          g,
          "CableTower",
          [s * 1.05, 0.08, -0.15],
          [s * 1.05, 2, -0.15],
          0.065,
        );
        const name = `Handle_${s < 0 ? "L" : "R"}`;
        k.mesh(
          this.node(name),
          "CableGrip",
          "cylinder",
          point(),
          [0.03, 0.19, 0.03],
          COLORS.accent,
        );
        this.cable([s * 1.05, 1.72, -0.15], name);
      }
      k.beam(g, "CableCrossMember", [-1.05, 2, -0.15], [1.05, 2, -0.15], 0.045);
    } else if (
      ![
        "back_squat",
        "smith_squat",
        "conventional_deadlift",
        "romanian_deadlift",
      ].includes(id)
    ) {
      const row = id === "seated_row" || id === "rowing_machine";
      if (id === "rowing_machine")
        k.mesh(
          this.node("SlideSeat"),
          "RowingSeat",
          "box",
          point(),
          [0.45, 0.12, 0.35],
          COLORS.pad,
        );
      else this.seat(row ? 0.42 : 0.52, row ? -0.35 : -0.12, !row);
      if (id !== "rowing_machine") this.tower();
      if (id === "leg_extension" || id === "leg_curl") {
        const n = this.node(
          id === "leg_extension" ? "ExtensionArm" : "CurlArm",
        );
        k.beam(n, "Lever", [0, 0, 0], [0, -0.44, 0], 0.035, COLORS.steel);
        k.beam(
          n,
          "RollerPad",
          [-0.33, -0.4, -0.03],
          [0.33, -0.4, -0.03],
          0.075,
          COLORS.pad,
        );
        if (id === "leg_curl")
          k.beam(
            g,
            "ThighPad",
            [-0.3, 0.7, 0.2],
            [0.3, 0.7, 0.2],
            0.07,
            COLORS.pad,
          );
      } else if (id === "lat_pulldown") {
        this.bar("PulldownBar", 1.2, false);
        k.beam(g, "PulleyColumn", [0, 0.1, -0.62], [0, 2.14, -0.62], 0.05);
        k.beam(g, "PulleyBoom", [0, 2.14, -0.62], [0, 2.14, 0.05], 0.05);
        this.cable([0, 2.14, 0.02], "PulldownBar");
      } else if (row) {
        this.bar("RowHandle", 0.44, false);
        this.cable([0, 0.65, 1], "RowHandle");
        k.mesh(
          g,
          "RowFootplate",
          "box",
          [0, 0.17, 0.5],
          [0.65, 0.25, 0.1],
          COLORS.steel,
        );
        k.beam(g, "RowRail", [0, 0.17, -0.9], [0, 0.17, 1], 0.06);
      } else if (
        id === "biceps_curl_machine" ||
        id === "triceps_extension_machine"
      ) {
        this.bar(
          id === "biceps_curl_machine" ? "CurlArm" : "TricepsArm",
          0.6,
          false,
        );
        k.mesh(
          g,
          "ElbowPad",
          "box",
          [0, 0.82, 0.18],
          [0.6, 0.1, 0.28],
          COLORS.pad,
        );
      } else {
        const prefix =
          id === "pec_deck"
            ? "Fly"
            : id === "shoulder_press"
              ? "Overhead"
              : id === "incline_chest_press"
                ? "Incline"
                : id === "hip_abduction"
                  ? "Abduction"
                  : id === "hip_adduction"
                    ? "Adduction"
                    : "Press";
        for (const s of ["L", "R"]) {
          const n = this.node(`${prefix}Arm_${s}`);
          k.mesh(
            n,
            "Handle",
            "cylinder",
            point(),
            [0.035, 0.2, 0.035],
            COLORS.accent,
          );
          k.mesh(
            n,
            "MovingLever",
            "box",
            [0, -0.16, -0.05],
            [0.055, 0.43, 0.08],
            COLORS.steel,
          );
          const pivot: Point = [
            s === "L" ? -0.52 : 0.52,
            prefix === "Overhead"
              ? 1.6
              : prefix === "Abduction" || prefix === "Adduction"
                ? 0.53
                : 1.2,
            -0.44,
          ];
          const mesh = k.beam(
            g,
            "LeverLink",
            pivot,
            [0, 1, 0],
            0.026,
            COLORS.steel,
          );
          k.beam(g, "LeverSupport", [pivot[0], 0.08, pivot[2]], pivot, 0.035);
          this.levers.push({ mesh, from: pivot, target: `${prefix}Arm_${s}` });
        }
      }
    }
  }
  update(
    t: number,
    mistake: string | null,
    highlight: boolean,
    loadKg: number,
    cycle: number,
  ) {
    this.cycle = cycle;
    const frame = sampleEquipment(this.spec.id, t, cycle);
    for (const [name, transform] of Object.entries(frame.parts)) {
      const n = this.moving.get(name);
      if (!n) continue;
      n.position.set(...transform.position);
      n.rotation.set(...(transform.rotation ?? point()));
    }
    // Unauthored secondary nodes retain the spec's declared pivot/axis/range.
    for (const data of this.spec.rig.movingParts) {
      if (frame.parts[data.node]) continue;
      const n = this.moving.get(data.node)!;
      const amount = lerp(data.range[0] ?? 0, data.range[1] ?? 0, clamp01(t));
      const axis = new Vector3(
        data.axis[0] ?? 0,
        data.axis[1] ?? 1,
        data.axis[2] ?? 0,
      ).normalize();
      if (data.type === "rotate")
        n.quaternion.copy(
          new Quaternion().setFromAxisAngle(axis, (amount * Math.PI) / 180),
        );
      else if (data.type === "translate")
        n.position.copy(axis.multiplyScalar(amount));
      else if (data.type === "scale")
        n.scale.set(
          1 + axis.x * amount,
          1 + axis.y * amount,
          1 + axis.z * amount,
        );
    }
    this.mannequin.update(
      frame.pose,
      highlight,
      {},
      clamp01((loadKg - 20) / 80),
    );
    this.group.updateMatrixWorld(true);
    const anchorPoints: Record<string, Point> = {
      pelvis: frame.pose.hips,
      spineLower: frame.pose.hips,
      spineUpper: frame.pose.chest,
      upperTraps: frame.pose.chest,
      head: frame.pose.head,
      leftHand: frame.pose.hands[0],
      rightHand: frame.pose.hands[1],
      leftFoot: frame.pose.feet[0],
      rightFoot: frame.pose.feet[1],
      leftToe: frame.pose.feet[0],
      rightToe: frame.pose.feet[1],
    };
    for (const [body, bone] of Object.entries({
      leftElbow: "LeftForeArm",
      rightElbow: "RightForeArm",
      leftKnee: "LeftLeg",
      rightKnee: "RightLeg",
    }))
      anchorPoints[body] = this.mannequin.rig.bones[bone]
        .getWorldPosition(new Vector3())
        .toArray() as Point;
    const set = new Set<string>();
    for (const [body, name] of Object.entries(this.spec.avatar.anchors)) {
      if (!name) continue;
      if (set.has(name)) continue; // A shared seat/backrest anchor keeps its first (pelvis) role.
      const anchor = this.anchors.get(name)!;
      const position = new Vector3(...(anchorPoints[body] ?? frame.pose.chest));
      if (anchor.parent) anchor.parent.worldToLocal(position);
      anchor.position.copy(position);
      set.add(name);
    }
    this.maxIkError = this.mannequin.maxError;
    const chosen = this.spec.mistakes.find((m) => m.id === mistake);
    this.ghost.group.visible = Boolean(chosen);
    if (chosen) this.ghost.update(frame.pose, false, chosen.poseDelta);
    this.plateMeshes.forEach((m) => {
      m.visible = loadKg > 20 || this.spec.id === "conventional_deadlift";
      m.scale.y = 0.055 + Math.max(0, loadKg - 20) * 0.002;
    });
    const stack = this.moving.get("WeightStackPlate");
    const selectedStack = stack?.getObjectByName("SelectedStack");
    if (stack && selectedStack) {
      const count = Math.min(7, Math.max(1, 1 + Math.floor(loadKg / 10)));
      selectedStack.scale.y = count * 0.048 - 0.012;
      selectedStack.position.y = (count - 1) * 0.024;
      stack.position.y = 0.15 + (7 - count) * 0.048 + clamp01(t) * 0.3;
      const pin = stack.getObjectByName("WeightPin");
      if (pin) pin.position.y = 0;
      for (let i = 0; i < 7; i++) {
        const fixedPlate = this.group.getObjectByName(`StackPlate${i}`);
        if (fixedPlate) fixedPlate.visible = i < 7 - count;
      }
    }
    this.cables.forEach(({ mesh, from, target }) => {
      const n = this.moving.get(target);
      if (n) setBeam(mesh, from, n.position.toArray() as Point, 0.009);
    });
    this.levers.forEach(({ mesh, from, target }) => {
      const n = this.moving.get(target);
      if (n) setBeam(mesh, from, n.position.toArray() as Point, 0.026);
    });
    const belt = this.moving.get("RunningBelt");
    if (belt)
      belt.children
        .filter((c) => c.name.startsWith("BeltStripe"))
        .forEach((stripe, i) => {
          stripe.position.z = -0.84 + ((i * 0.21 + cycle * 1.68) % 1.68);
        });
    this.group.updateMatrixWorld(true);
  }
  inspect() {
    let meshes = 0;
    this.group.traverse((o) => {
      if (o instanceof Mesh) meshes++;
    });
    return {
      exerciseId: this.spec.id,
      meshes,
      boneNames: Object.keys(BONE_PARENTS).map((n) => `mixamorig${n}`),
      nodes: [...this.moving.keys()],
      anchors: [...this.anchors.keys()],
      maxIkError: this.maxIkError,
      cycle: this.cycle,
    };
  }
  dispose() {
    this.mannequin.dispose();
    this.ghost.dispose();
    this.kit.dispose();
    this.group.clear();
  }
}

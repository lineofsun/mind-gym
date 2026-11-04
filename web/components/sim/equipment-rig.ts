import {
  BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, Object3D,
  Quaternion, SphereGeometry, Vector3,
} from "three";
import type { RenderSpec } from "./catalog";
import { BONE_PARENTS, clamp01, createMixamoSkeleton, lerp, point, setSkeletonPoints, solveTwoBone, type Point } from "./rig-math";

const COLORS = { steel: "#72818c", frame: "#33404c", pad: "#182b35", accent: "#ffb627", body: "#c4d8df", joint: "#54717d", primary: "#ffb627", secondary: "#56cbd5", ghost: "#ff798c" };
type Pose = { hips: Point; chest: Point; head: Point; hands: [Point, Point]; feet: [Point, Point]; kneePoles: [Point, Point]; elbowPoles: [Point, Point] };
type Transform = { position: Point; rotation?: Point };
type Frame = { pose: Pose; parts: Record<string, Transform> };
const sides = [-1, 1] as const;
const up = new Vector3(0, 1, 0);

function basePose(): Pose {
  return {
    hips: [0, 1.02, 0], chest: [0, 1.50, 0], head: [0, 1.76, 0],
    hands: [[-.34, 1.05, .1], [.34, 1.05, .1]], feet: [[-.21, .1, .07], [.21, .1, .07]],
    kneePoles: [[-.25, .55, 1], [.25, .55, 1]], elbowPoles: [[-.8, 1.1, -.4], [.8, 1.1, -.4]],
  };
}

/** Local, authored metre-scale proxy paths. t has the engine's canonical 0..1 range. */
export function sampleEquipment(id: string, progress: number, cycle = progress): Frame {
  const t = clamp01(progress), p = basePose(), parts: Frame["parts"] = {};
  const part = (name: string, position: Point, rotation?: Point) => { parts[name] = { position, rotation }; };
  const seated = () => {
    p.hips = [0, .64, -.12]; p.chest = [0, 1.13, -.19]; p.head = [0, 1.38, -.22];
    p.feet = [[-.23, .1, .43], [.23, .1, .43]];
    p.hands = [[-.37, .7, .05], [.37, .7, .05]];
    p.elbowPoles = [[-.85, .8, -.3], [.85, .8, -.3]];
  };
  const squat = ["back_squat", "smith_squat", "goblet_squat", "hack_squat"].includes(id);
  if (squat) {
    const drop = id === "smith_squat" ? .62 : id === "goblet_squat" ? .60 : .65;
    p.hips = [0, 1.02 - .50 * t, -.30 * t];
    p.chest = [0, 1.50 - drop * t, -.07 * t];
    p.head = [0, 1.76 - (drop + .04) * t, .05 * t];
    p.hands = [[-.48, p.chest[1] - .025, p.chest[2] - .055], [.48, p.chest[1] - .025, p.chest[2] - .055]];
    part(id === "smith_squat" ? "SmithBar" : "OlympicBarbell", [0, p.hands[0][1], p.hands[0][2]]);
    if (id === "goblet_squat") {
      p.hands = [[-.1, p.chest[1] -.08, p.chest[2] + .23], [.1, p.chest[1] -.08, p.chest[2] + .23]];
      part("GobletDumbbell", [0, p.hands[0][1], p.hands[0][2]]);
    }
    if (id === "hack_squat") part("HackSled", [0, p.chest[1], p.chest[2] - .2]);
  } else if (id === "bench_press" || id === "dumbbell_bench_press") {
    p.hips = [0, .64, .28]; p.chest = [0, .69, -.23]; p.head = [0, .70, -.53];
    p.feet = [[-.36, .1, .62], [.36, .1, .62]];
    p.hands = sides.map(s => [s * (id === "bench_press" ? .43 : .23 + .21 * t), 1.23 - .37 * t, -.23 + .08 * t] as Point) as [Point, Point];
    p.elbowPoles = [[-.8, .44, .04], [.8, .44, .04]];
    part("OlympicBarbell", [0, p.hands[0][1], p.hands[0][2]]);
    p.hands.forEach((h, i) => part(`Dumbbell_${i === 0 ? "L" : "R"}`, h));
  } else if (id === "conventional_deadlift" || id === "romanian_deadlift") {
    // The engine's t=1 is the extended/raised end for pulling lifts.
    const fold = id === "romanian_deadlift" ? t : 1 - t;
    p.hips = [0, 1.02 - .34 * fold, -.34 * fold];
    p.chest = [0, 1.50 - .64 * fold, .12 * fold];
    p.head = [0, 1.76 - .78 * fold, .26 * fold];
    const barY = id === "romanian_deadlift" ? .91 - .43 * fold : .91 - .685 * fold;
    p.hands = [[-.32, barY, .16], [.32, barY, .16]];
    p.elbowPoles = [[-.6, .8, .1], [.6, .8, .1]];
    part("OlympicBarbell", [0, barY, .16]);
  } else if (id === "leg_press") {
    p.hips = [0, .52, .22]; p.chest = [0, .93, .48]; p.head = [0, 1.14, .62];
    p.feet = sides.map(s => [s * .22, .73 + .30 * t, -.20 - .40 * t] as Point) as [Point, Point];
    p.hands = [[-.37, .6, .3], [.37, .6, .3]];
    p.kneePoles = [[-.32, 1.3, -.2], [.32, 1.3, -.2]];
    part("Sled", [0, p.feet[0][1], p.feet[0][2]], [-.64, 0, 0]);
  } else if (id === "treadmill" || id === "elliptical" || id === "stair_climber") {
    const angle = cycle * Math.PI * 2;
    const lift = id === "stair_climber" ? .25 : id === "elliptical" ? .14 : .10;
    const floor = id === "stair_climber" ? .28 : .18;
    p.hips[1] += floor + .025 * Math.sin(angle * 2); p.chest[1] += floor; p.head[1] += floor;
    p.feet = sides.map((s, i) => {
      const a = angle + i * Math.PI;
      return [s * .18, floor + .1 + Math.max(0, Math.sin(a)) * lift, Math.cos(a) * .29] as Point;
    }) as [Point, Point];
    p.hands = sides.map((s, i) => [s * .33, 1.18 + floor, -.20 * Math.cos(angle + i * Math.PI) + .06] as Point) as [Point, Point];
    if (id === "elliptical") p.hands = sides.map((s, i) => [s * .44, 1.30, .38 - .12 * Math.cos(angle + i * Math.PI)] as Point) as [Point, Point];
    if (id === "stair_climber") p.hands = [[-.45, 1.38, .38], [.45, 1.38, .38]];
    p.feet.forEach((v, i) => part(`Pedal_${i ? "R" : "L"}`, v));
    p.hands.forEach((v, i) => part(`SwingArm_${i ? "R" : "L"}`, v));
    part("RunningBelt", [0, .13, 0]);
    part("StepCarousel", [0, -.08 + cycle * .25, .12 - cycle * .35]);
  } else if (["upright_bike", "recumbent_bike", "spin_bike"].includes(id)) {
    const recline = id === "recumbent_bike", spin = id === "spin_bike";
    p.hips = [0, recline ? .62 : .96, recline ? -.42 : -.10];
    p.chest = [0, recline ? 1.08 : 1.40, recline ? -.55 : spin ? .15 : .02];
    p.head = [0, p.chest[1] + .25, p.chest[2] + .06];
    p.hands = sides.map(s => [s * .31, recline ? .7 : 1.18, recline ? -.34 : .50] as Point) as [Point, Point];
    const centre: Point = [0, recline ? .43 : .35, recline ? .34 : .12];
    p.feet = sides.map((s, i) => [s * .20, centre[1] + Math.cos(cycle * 2 * Math.PI + i * Math.PI) * .18, centre[2] + Math.sin(cycle * 2 * Math.PI + i * Math.PI) * .18] as Point) as [Point, Point];
    p.feet.forEach((v, i) => part(`Pedal_${i ? "R" : "L"}`, v));
    part("CrankAxle", centre, [cycle * Math.PI * 2, 0, Math.PI / 2]);
    part("Flywheel", [0, .4, .52], [cycle * Math.PI * 6, 0, Math.PI / 2]);
  } else if (id === "calf_raise") {
    const rise = .12 * t;
    p.hips[1] += rise + .10; p.chest[1] += rise + .10; p.head[1] += rise + .10;
    p.feet = [[-.21, .22 + rise * .5, .09], [.21, .22 + rise * .5, .09]];
    p.hands = [[-.32, 1.51 + rise, .24], [.32, 1.51 + rise, .24]];
    part("ShoulderPadArm", [0, 1.56 + rise, -.02]);
  } else if (id === "glute_machine") {
    p.hips = [0, .99, -.08]; p.chest = [0, 1.4, .17]; p.head = [0, 1.65, .26];
    p.hands = [[-.33, 1.18, .42], [.33, 1.18, .42]];
    p.feet[1] = [.21, .12 + .24 * t, -.12 - .57 * t];
    part("KickArm", p.feet[1], [-.8 * t, 0, 0]);
  } else if (id === "cable_crossover") {
    p.feet = [[-.22, .1, .17], [.22, .1, -.2]];
    p.hands = sides.map(s => [s * (.71 - .57 * t), 1.3 - .19 * t, .08 + .43 * t] as Point) as [Point, Point];
    p.hands.forEach((h, i) => part(`Handle_${i ? "R" : "L"}`, h));
  } else {
    seated();
    if (id === "leg_extension" || id === "leg_curl") {
      const a = (id === "leg_extension" ? t : 1 - t) * 1.43;
      p.feet = sides.map(s => [s * .20, .59 - .44 * Math.cos(a), .29 + .44 * Math.sin(a)] as Point) as [Point, Point];
      part(id === "leg_extension" ? "ExtensionArm" : "CurlArm", [0, .59, .29], [-a, 0, 0]);
    } else if (id === "lat_pulldown") {
      p.hands = [[-.47, 1.68 - .48 * t, .02], [.47, 1.68 - .48 * t, .02]];
      part("PulldownBar", [0, p.hands[0][1], .02]);
    } else if (id === "seated_row" || id === "rowing_machine") {
      p.hips = [0, .53, -.35 + (id === "rowing_machine" ? .3 * (1 - t) : 0)];
      p.chest = [0, 1.02, p.hips[2] + .05 - .10 * t]; p.head = [0, 1.28, p.chest[2]];
      p.feet = [[-.22, .23, .46], [.22, .23, .46]];
      const reach = id === "rowing_machine" ? .56 : .30;
      p.hands = [[-.18, .95, reach - .42 * t], [.18, .95, reach - .42 * t]];
      part("RowHandle", [0, .95, p.hands[0][2]]); part("SlideSeat", [0, .43, p.hips[2]]);
    } else if (id === "pec_deck") {
      const a = lerp(1.25, .12, t);
      p.hands = sides.map(s => [s * Math.sin(a) * .65, 1.16, -.19 + Math.cos(a) * .65] as Point) as [Point, Point];
      p.hands.forEach((h, i) => part(`FlyArm_${i ? "R" : "L"}`, h));
    } else if (id === "hip_abduction" || id === "hip_adduction") {
      const spread = id === "hip_abduction" ? t : 1 - t;
      p.feet = sides.map(s => [s * (.17 + .34 * spread), .15, .4] as Point) as [Point, Point];
      p.kneePoles = sides.map(s => [s * (.2 + spread * .7), .5, .8] as Point) as [Point, Point];
      p.feet.forEach((h, i) => part(`${id === "hip_abduction" ? "Abduction" : "Adduction"}Arm_${i ? "R" : "L"}`, h));
    } else if (id === "biceps_curl_machine" || id === "triceps_extension_machine") {
      const a = (id === "biceps_curl_machine" ? t : 1 - t) * 1.8;
      p.hands = sides.map(s => [s * .23, .87 + .28 * Math.sin(a), .12 + .28 * Math.cos(a)] as Point) as [Point, Point];
      p.elbowPoles = [[-.25, .9, .26], [.25, .9, .26]];
      part(id === "biceps_curl_machine" ? "CurlArm" : "TricepsArm", [0, p.hands[0][1], p.hands[0][2]], [-a, 0, 0]);
    } else {
      const overhead = id === "shoulder_press", incline = id === "incline_chest_press";
      p.hands = sides.map(s => [s * (.38 - .10 * t), 1.12 + (overhead ? .58 : incline ? .30 : .03) * t, .08 + (overhead ? .02 : incline ? .31 : .38) * t] as Point) as [Point, Point];
      p.hands.forEach((h, i) => part(`${overhead ? "Overhead" : incline ? "Incline" : "Press"}Arm_${i ? "R" : "L"}`, h));
    }
  }
  part("WeightStackPlate", [.73, .28 + .30 * t, -.50]);
  return { pose: p, parts };
}

class GeometryKit {
  readonly box = new BoxGeometry(1, 1, 1);
  readonly cylinder = new CylinderGeometry(1, 1, 1, 10);
  readonly sphere = new SphereGeometry(1, 12, 8);
  readonly materials = new Map<string, MeshStandardMaterial>();
  material(color: string, opacity = 1, emission = 0) {
    const key = `${color}/${opacity}/${emission}`;
    if (!this.materials.has(key)) this.materials.set(key, new MeshStandardMaterial({ color, roughness: .58, metalness: .22, transparent: opacity < 1, opacity, depthWrite: opacity === 1, emissive: color, emissiveIntensity: emission }));
    return this.materials.get(key)!;
  }
  mesh(parent: Object3D, name: string, shape: "box" | "cylinder" | "sphere", pos: Point, scale: Point, color = COLORS.frame, opacity = 1, emission = 0) {
    const mesh = new Mesh(this[shape], this.material(color, opacity, emission));
    mesh.name = name; mesh.position.set(...pos); mesh.scale.set(...scale); parent.add(mesh); return mesh;
  }
  beam(parent: Object3D, name: string, start: Point, end: Point, radius = .035, color = COLORS.frame) {
    const mesh = this.mesh(parent, name, "cylinder", point(), [radius, 1, radius], color);
    setBeam(mesh, start, end, radius); return mesh;
  }
  dispose() { this.box.dispose(); this.cylinder.dispose(); this.sphere.dispose(); this.materials.forEach(m => m.dispose()); }
}

function setBeam(mesh: Mesh, a: Point, b: Point, radius: number, width = radius) {
  const direction = new Vector3(...b).sub(new Vector3(...a));
  const length = Math.max(direction.length(), .0001);
  mesh.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  mesh.quaternion.setFromUnitVectors(up, direction.divideScalar(length));
  mesh.scale.set(width, length, radius);
}

const SEGMENTS: [string, string, number, string[]][] = [
  ["Hips", "Spine", .15, ["gluteus_maximus", "gluteus_medius"]],
  ["Spine", "Spine1", .16, ["rectus_abdominis", "transversus_abdominis", "erector_spinae"]],
  ["Spine1", "Spine2", .20, ["pectoralis", "latissimus", "rhomboids", "trapezius"]],
  ["Spine2", "Neck", .10, ["trapezius"]],
  ...["Left", "Right"].flatMap(side => [
    [`${side}Arm`, `${side}ForeArm`, .065, ["biceps", "triceps", "deltoid", "brachialis"]],
    [`${side}ForeArm`, `${side}Hand`, .048, ["brachioradialis"]],
    [`${side}UpLeg`, `${side}Leg`, .095, ["quadriceps", "hamstrings", "adductors"]],
    [`${side}Leg`, `${side}Foot`, .068, ["gastrocnemius", "soleus"]],
  ] as [string, string, number, string[]][]),
];

class Mannequin {
  readonly group = new Group();
  readonly rig = createMixamoSkeleton();
  readonly segments: Mesh[];
  readonly joints: Mesh[];
  readonly head: Mesh;
  readonly nose: Mesh;
  readonly shoes: Mesh[];
  maxError = 0;
  constructor(private kit: GeometryKit, private spec: RenderSpec, private ghost = false) {
    this.group.name = ghost ? "MistakeGhost" : "MixamoPlaceholder";
    this.group.add(this.rig.root);
    const opacity = ghost ? .32 : 1;
    this.segments = SEGMENTS.map(([a, b, radius]) => kit.mesh(this.group, `${a}_${b}`, "cylinder", point(), [radius, 1, radius], ghost ? COLORS.ghost : COLORS.body, opacity));
    this.joints = ["LeftArm", "RightArm", "LeftForeArm", "RightForeArm", "LeftLeg", "RightLeg", "LeftHand", "RightHand"].map(n => kit.mesh(this.group, n, "sphere", point(), [.072, .072, .072], ghost ? COLORS.ghost : COLORS.joint, opacity));
    this.head = kit.mesh(this.group, "Face", "sphere", point(), [.115, .15, .11], ghost ? COLORS.ghost : COLORS.body, opacity);
    this.nose = kit.mesh(this.group, "FacingMarker", "box", point(), [.055, .025, .035], ghost ? COLORS.ghost : COLORS.accent, opacity);
    this.shoes = sides.map(() => kit.mesh(this.group, "FootContact", "box", point(), [.16, .1, .27], ghost ? COLORS.ghost : COLORS.pad, opacity));
  }
  update(original: Pose, highlight: boolean, delta: Record<string, number> = {}) {
    const p: Pose = { hips: [...original.hips], chest: [...original.chest], head: [...original.head], hands: original.hands.map(v => [...v]) as [Point, Point], feet: original.feet.map(v => [...v]) as [Point, Point], kneePoles: original.kneePoles.map(v => [...v]) as [Point, Point], elbowPoles: original.elbowPoles.map(v => [...v]) as [Point, Point] };
    // Pose deltas are pedagogical comparisons, not measured human joint angles.
    for (const [key, value] of Object.entries(delta)) {
      const k = key.toLowerCase(), amount = Math.min(Math.abs(value), 90);
      if (/kneein|valgus/.test(k)) p.kneePoles.forEach((v, i) => { v[0] = sides[i] * -.65 * Math.min(amount, 1); });
      else if (/hip|pelvis/.test(k)) { p.hips[1] += amount > 1 ? amount / 300 : amount; p.hips[2] -= .1; }
      else if (/lumbar|spine|trunk|lean|round|arch/.test(k)) { p.chest[2] += amount > 1 ? amount / 100 : amount * .35; p.head[2] += .12; }
      else if (/elbow|flare/.test(k)) p.elbowPoles.forEach((v, i) => { v[0] += sides[i] * .6; v[2] -= .4; });
      else if (/neck|cervical|head/.test(k)) { p.head[2] -= .16; }
      else if (/heel|foot/.test(k)) p.feet.forEach(v => { v[1] += .10; });
      else if (/shoulder/.test(k)) { p.chest[1] += .10; }
      else if (/bar|hand|grip|wrist/.test(k)) p.hands.forEach(v => { v[2] += amount > 1 ? .16 : Math.max(.08, amount); });
      else { p.chest[2] += .12; p.head[2] += .16; }
    }
    const mix = (a: Point, b: Point, t: number): Point => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
    const pts: Record<string, Point> = { Hips: p.hips, Spine: mix(p.hips, p.chest, .24), Spine1: mix(p.hips, p.chest, .62), Spine2: p.chest, Neck: mix(p.chest, p.head, .5), Head: p.head };
    this.maxError = 0;
    sides.forEach((s, i) => {
      const side = i ? "Right" : "Left";
      const shoulder: Point = [s * .22, p.chest[1], p.chest[2]];
      const hip: Point = [s * .13, p.hips[1], p.hips[2]];
      const arm = solveTwoBone(shoulder, p.hands[i], p.elbowPoles[i], .34, .34);
      const leg = solveTwoBone(hip, p.feet[i], p.kneePoles[i], .49, .49);
      pts[`${side}Shoulder`] = [s * .14, p.chest[1], p.chest[2]];
      pts[`${side}Arm`] = shoulder; pts[`${side}ForeArm`] = arm.joint; pts[`${side}Hand`] = arm.end;
      pts[`${side}UpLeg`] = hip; pts[`${side}Leg`] = leg.joint; pts[`${side}Foot`] = leg.end;
      pts[`${side}ToeBase`] = [leg.end[0], leg.end[1] - .02, leg.end[2] + .12];
      this.maxError = Math.max(this.maxError, arm.error, leg.error);
      this.shoes[i].position.set(leg.end[0], leg.end[1] -.025, leg.end[2] + .055);
    });
    setSkeletonPoints(this.rig.bones, pts);
    SEGMENTS.forEach(([a, b, radius, muscles], i) => {
      setBeam(this.segments[i], pts[a], pts[b], radius, i < 3 ? radius * 1.22 : radius);
      const matches = (names: string[]) => names.some(name => muscles.some(m => name.includes(m)));
      const color = this.ghost ? COLORS.ghost : highlight && matches(this.spec.muscleHighlight.primary) ? COLORS.primary : highlight && matches(this.spec.muscleHighlight.secondary) ? COLORS.secondary : COLORS.body;
      this.segments[i].material = this.kit.material(color, this.ghost ? .32 : 1, !this.ghost && highlight && color !== COLORS.body ? .23 : 0);
    });
    ["LeftArm", "RightArm", "LeftForeArm", "RightForeArm", "LeftLeg", "RightLeg", "LeftHand", "RightHand"].forEach((n, i) => this.joints[i].position.set(...pts[n]));
    this.head.position.set(...p.head); this.nose.position.set(p.head[0], p.head[1], p.head[2] + .115);
  }
  dispose() { this.rig.skeleton.dispose(); }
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
  private cycle = 0;
  maxIkError = 0;
  constructor(readonly spec: RenderSpec) {
    this.group.name = `EquipmentRig:${spec.id}`;
    this.buildEquipment();
    for (const node of spec.rig.movingParts) {
      const part = this.node(node.node);
      part.userData.motion = node;
    }
    for (const name of new Set(Object.values(spec.avatar.anchors))) {
      const anchor = new Object3D(); anchor.name = name; this.group.add(anchor); this.anchors.set(name, anchor);
    }
    this.mannequin = new Mannequin(this.kit, spec);
    this.ghost = new Mannequin(this.kit, spec, true);
    this.group.add(this.mannequin.group, this.ghost.group);
    this.update(0, null, true, 20, 0);
  }
  private node(name: string) {
    if (!this.moving.has(name)) { const g = new Group(); g.name = name; this.group.add(g); this.moving.set(name, g); }
    return this.moving.get(name)!;
  }
  private bar(name = "OlympicBarbell", length = 2.1, plates = true) {
    const g = this.node(name);
    this.kit.beam(g, `${name}Shaft`, [-length/2, 0, 0], [length/2, 0, 0], .018, COLORS.steel);
    if (plates) for (const side of sides) {
      const plate = this.kit.mesh(g, "TrainingPlate", "cylinder", [side * .86, 0, 0], [.225, .07, .225], COLORS.pad);
      plate.rotation.z = Math.PI / 2; this.plateMeshes.push(plate);
      const collar = this.kit.mesh(g, "Collar", "cylinder", [side * .94, 0, 0], [.045, .055, .045], COLORS.accent);
      collar.rotation.z = Math.PI / 2;
    }
    return g;
  }
  private seat(y = .52, z = -.12, back = true) {
    this.kit.mesh(this.group, "SeatPad", "box", [0, y, z], [.52, .12, .45], COLORS.pad);
    this.kit.beam(this.group, "SeatSupport", [0, .07, z], [0, y, z], .065);
    if (back) this.kit.mesh(this.group, "Backrest", "box", [0, y + .37, z - .22], [.45, .65, .1], COLORS.pad);
  }
  private tower(x = .73, z = -.5) {
    for (const dx of [-.19, .19]) this.kit.beam(this.group, "StackRail", [x + dx, .12, z], [x + dx, 1.85, z], .026, COLORS.steel);
    this.kit.mesh(this.group, "StackShroud", "box", [x, 1, z -.12], [.5, 1.8, .08]);
    for (let i = 0; i < 7; i++) this.kit.mesh(this.group, "StackPlate", "box", [x, .15 + .048 * i, z], [.33, .035, .24], COLORS.pad);
    const g = this.node("WeightStackPlate");
    this.kit.mesh(g, "SelectedStack", "box", [0, .18, 0], [.34, .13, .25], COLORS.steel);
    this.kit.mesh(g, "WeightPin", "sphere", [0, .18, .16], [.034, .034, .034], COLORS.accent);
  }
  private cable(from: Point, target: string) {
    const mesh = this.kit.beam(this.group, "CableSegment", from, [0, 1, 0], .009, COLORS.steel);
    this.cables.push({ mesh, from, target });
  }
  private buildEquipment() {
    const id = this.spec.id, k = this.kit, g = this.group;
    k.mesh(g, "Platform", "box", [0, -.025, 0], [2.8, .10, 2.6], "#202b32");
    k.mesh(g, "CentreInlay", "box", [0, .03, 0], [1.4, .015, 2.3], "#46504b");
    if (["back_squat", "smith_squat", "bench_press", "hack_squat"].includes(id)) {
      for (const s of sides) {
        for (const z of [-.72, .6]) k.beam(g, "RackUpright", [s * .84, .07, z], [s * .84, 2.12, z], .05);
        k.beam(g, `SafetyPin_${s < 0 ? "L" : "R"}`, [s * .84, .78, -.72], [s * .84, .78, .6], .035, COLORS.accent);
        k.beam(g, "RackFoot", [s * .84, .08, -.95], [s * .84, .08, .85], .065);
        if (id === "smith_squat") k.beam(g, "SmithGuide", [s * .7, .1, -.06], [s * .7, 2.0, -.06], .025, COLORS.steel);
      }
      k.beam(g, "RackCrossMember", [-.84, 2.12, -.72], [.84, 2.12, -.72], .05);
    }
    if (["back_squat", "bench_press", "conventional_deadlift", "romanian_deadlift", "smith_squat"].includes(id)) this.bar(id === "smith_squat" ? "SmithBar" : "OlympicBarbell");
    if (id === "bench_press" || id === "dumbbell_bench_press") {
      k.mesh(g, "BenchPad", "box", [0, .51, -.08], [.36, .15, 1.4], COLORS.pad);
      for (const z of [-.57, .47]) k.beam(g, "BenchLeg", [0, .1, z], [0, .5, z], .07);
      if (id === "dumbbell_bench_press") for (const side of ["L", "R"]) {
        const n = this.bar(`Dumbbell_${side}`, .35, false);
        for (const x of [-.12, .12]) k.mesh(n, "DumbbellHead", "box", [x, 0, 0], [.11, .18, .18], COLORS.pad);
      }
    } else if (id === "goblet_squat") {
      const n = this.node("GobletDumbbell"); k.mesh(n, "Goblet", "cylinder", point(), [.13, .24, .13], COLORS.pad);
    } else if (id === "leg_press") {
      k.mesh(g, "ReclineSeat", "box", [0, .43, .24], [.52, .13, .5], COLORS.pad);
      const back = k.mesh(g, "ReclineBack", "box", [0, .77, .57], [.52, .8, .12], COLORS.pad); back.rotation.x = -.56;
      for (const s of sides) k.beam(g, "SledRail", [s * .55, .40, -.12], [s * .55, 1.35, -1.3], .04, COLORS.steel);
      k.mesh(this.node("Sled"), "FootPlate", "box", point(), [.95, .55, .09], COLORS.steel);
    } else if (["treadmill", "elliptical", "stair_climber"].includes(id)) {
      if (id === "treadmill") {
        const deck = this.node("RunningBelt"); k.mesh(deck, "Belt", "box", point(), [.96, .12, 1.8], COLORS.pad);
        for (let i = 0; i < 8; i++) k.mesh(deck, `BeltStripe${i}`, "box", [0, .065, -.8 + i * .21], [.92, .006, .018], "#3e5962");
      } else if (id === "stair_climber") {
        const stairs = this.node("StepCarousel");
        for (let i = 0; i < 4; i++) k.mesh(stairs, `Step${i}`, "box", [0, .1 + i * .2, -.4 + i * .3], [.8, .18, .3], COLORS.pad);
      } else for (const s of ["L", "R"]) {
        k.mesh(this.node(`Pedal_${s}`), "EllipticalPedal", "box", [0, -.055, 0], [.22, .08, .4], COLORS.pad);
        k.mesh(this.node(`SwingArm_${s}`), "SwingGrip", "cylinder", [0, -.26, 0], [.035, .65, .035], COLORS.accent);
      }
      for (const s of sides) k.beam(g, "FrontRail", [s * .55, .12, .78], [s * .55, 1.35, .78], .04);
      k.mesh(g, "Console", "box", [0, 1.42, .83], [.7, .28, .12], COLORS.pad);
      k.mesh(g, "ConsoleDisplay", "box", [0, 1.43, .75], [.4, .14, .015], COLORS.secondary);
      k.mesh(g, "SafetyClip", "sphere", [.26, 1.32, .74], [.04, .04, .04], COLORS.ghost);
    } else if (["upright_bike", "recumbent_bike", "spin_bike"].includes(id)) {
      const recline = id === "recumbent_bike";
      this.seat(recline ? .51 : .85, recline ? -.42 : -.1, recline);
      k.beam(g, "BikeFrame", [0, .15, -.5], [0, .48, .56], .065);
      k.beam(g, "HandlePost", [0, .2, .55], [0, 1.18, .5], .035);
      k.beam(g, "Handlebar", [-.34, 1.18, .5], [.34, 1.18, .5], .03, COLORS.accent);
      k.mesh(this.node("Flywheel"), "FlywheelDisk", "cylinder", point(), [.29, .09, .29], COLORS.steel);
      this.node("CrankAxle");
      for (const s of ["L", "R"]) k.mesh(this.node(`Pedal_${s}`), "Pedal", "box", [0, -.055, 0], [.19, .07, .24], COLORS.accent);
    } else if (id === "calf_raise" || id === "glute_machine" || id === "hack_squat") {
      this.tower();
      k.mesh(g, "StepPlatform", "box", [0, .1, .12], [.7, .2, .45], COLORS.pad);
      const node = this.node(id === "calf_raise" ? "ShoulderPadArm" : id === "glute_machine" ? "KickArm" : "HackSled");
      k.mesh(node, "ContactPad", "box", point(), [.58, .13, .3], COLORS.pad);
      if (id === "glute_machine") k.mesh(g, "TorsoPad", "box", [0, 1.3, .37], [.4, .35, .15], COLORS.pad);
    } else if (id === "cable_crossover") {
      for (const s of sides) {
        k.beam(g, "CableTower", [s * 1.05, .08, -.15], [s * 1.05, 2, -.15], .065);
        const name = `Handle_${s < 0 ? "L" : "R"}`;
        k.mesh(this.node(name), "CableGrip", "cylinder", point(), [.03, .19, .03], COLORS.accent);
        this.cable([s * 1.05, 1.72, -.15], name);
      }
      k.beam(g, "CableCrossMember", [-1.05, 2, -.15], [1.05, 2, -.15], .045);
    } else if (!["back_squat", "smith_squat", "conventional_deadlift", "romanian_deadlift"].includes(id)) {
      const row = id === "seated_row" || id === "rowing_machine";
      if (id === "rowing_machine") k.mesh(this.node("SlideSeat"), "RowingSeat", "box", point(), [.45, .12, .35], COLORS.pad);
      else this.seat(row ? .42 : .52, row ? -.35 : -.12, !row);
      if (id !== "rowing_machine") this.tower();
      if (id === "leg_extension" || id === "leg_curl") {
        const n = this.node(id === "leg_extension" ? "ExtensionArm" : "CurlArm");
        k.beam(n, "Lever", [0, 0, 0], [0, -.44, 0], .035, COLORS.steel);
        k.beam(n, "RollerPad", [-.33, -.40, -.03], [.33, -.40, -.03], .075, COLORS.pad);
        if (id === "leg_curl") k.beam(g, "ThighPad", [-.3, .7, .2], [.3, .7, .2], .07, COLORS.pad);
      } else if (id === "lat_pulldown") {
        this.bar("PulldownBar", 1.2, false);
        k.beam(g, "PulleyColumn", [0, .1, -.62], [0, 2.14, -.62], .05);
        k.beam(g, "PulleyBoom", [0, 2.14, -.62], [0, 2.14, .05], .05);
        this.cable([0, 2.14, .02], "PulldownBar");
      } else if (row) {
        this.bar("RowHandle", .44, false); this.cable([0, .65, 1], "RowHandle");
        k.mesh(g, "RowFootplate", "box", [0, .17, .5], [.65, .25, .1], COLORS.steel);
        k.beam(g, "RowRail", [0, .17, -.9], [0, .17, 1], .06);
      } else if (id === "biceps_curl_machine" || id === "triceps_extension_machine") {
        this.bar(id === "biceps_curl_machine" ? "CurlArm" : "TricepsArm", .60, false);
        k.mesh(g, "ElbowPad", "box", [0, .82, .18], [.6, .1, .28], COLORS.pad);
      } else {
        const prefix = id === "pec_deck" ? "Fly" : id === "shoulder_press" ? "Overhead" : id === "incline_chest_press" ? "Incline" : id === "hip_abduction" ? "Abduction" : id === "hip_adduction" ? "Adduction" : "Press";
        for (const s of ["L", "R"]) {
          const n = this.node(`${prefix}Arm_${s}`);
          k.mesh(n, "Handle", "cylinder", point(), [.035, .2, .035], COLORS.accent);
          k.mesh(n, "MovingLever", "box", [0, -.16, -.05], [.055, .43, .08], COLORS.steel);
        }
      }
    }
  }
  update(t: number, mistake: string | null, highlight: boolean, loadKg: number, cycle: number) {
    this.cycle = cycle;
    const frame = sampleEquipment(this.spec.id, t, cycle);
    for (const [name, transform] of Object.entries(frame.parts)) {
      const n = this.moving.get(name); if (!n) continue;
      n.position.set(...transform.position); n.rotation.set(...(transform.rotation ?? point()));
    }
    // Unauthored secondary nodes retain the spec's declared pivot/axis/range.
    for (const data of this.spec.rig.movingParts) {
      if (frame.parts[data.node]) continue;
      const n = this.moving.get(data.node)!;
      const amount = lerp(data.range[0] ?? 0, data.range[1] ?? 0, clamp01(t));
      const axis = new Vector3(data.axis[0] ?? 0, data.axis[1] ?? 1, data.axis[2] ?? 0).normalize();
      if (data.type === "rotate") n.quaternion.copy(new Quaternion().setFromAxisAngle(axis, amount * Math.PI / 180));
      else if (data.type === "translate") n.position.copy(axis.multiplyScalar(amount));
    }
    const anchorPoints: Record<string, Point> = { pelvis: frame.pose.hips, spineLower: frame.pose.hips, spineUpper: frame.pose.chest, head: frame.pose.head, leftHand: frame.pose.hands[0], rightHand: frame.pose.hands[1], leftFoot: frame.pose.feet[0], rightFoot: frame.pose.feet[1], leftToe: frame.pose.feet[0], rightToe: frame.pose.feet[1] };
    for (const [body, name] of Object.entries(this.spec.avatar.anchors)) this.anchors.get(name)?.position.set(...(anchorPoints[body] ?? frame.pose.chest));
    this.mannequin.update(frame.pose, highlight);
    this.maxIkError = this.mannequin.maxError;
    const chosen = this.spec.mistakes.find(m => m.id === mistake);
    this.ghost.group.visible = Boolean(chosen);
    if (chosen) this.ghost.update(frame.pose, false, chosen.poseDelta);
    this.plateMeshes.forEach(m => { m.visible = loadKg > 20 || this.spec.id === "conventional_deadlift"; m.scale.y = .055 + Math.max(0, loadKg - 20) * .002; });
    this.cables.forEach(({ mesh, from, target }) => { const n = this.moving.get(target); if (n) setBeam(mesh, from, n.position.toArray() as Point, .009); });
    const belt = this.moving.get("RunningBelt");
    if (belt) belt.children.filter(c => c.name.startsWith("BeltStripe")).forEach((stripe, i) => { stripe.position.z = -.84 + ((i * .21 + cycle * 1.68) % 1.68); });
    this.group.updateMatrixWorld(true);
  }
  inspect() {
    let meshes = 0;
    this.group.traverse(o => { if (o instanceof Mesh) meshes++; });
    return { exerciseId: this.spec.id, meshes, boneNames: Object.keys(BONE_PARENTS).map(n => `mixamorig${n}`), nodes: [...this.moving.keys()], anchors: [...this.anchors.keys()], maxIkError: this.maxIkError, cycle: this.cycle };
  }
  dispose() { this.mannequin.dispose(); this.ghost.dispose(); this.kit.dispose(); this.group.clear(); }
}

// 재현 가능한 블록아웃 배치. 실행: node web/lib/world/generate-layout.mjs
import { writeFileSync } from "node:fs";

const rect = (x, z, w, d) => [
  [x, z],
  [x + w, z],
  [x + w, z + d],
  [x, z + d],
];
const zones = [
  [
    "cardio",
    "유산소 Zone",
    "CARDIO",
    0,
    0,
    10,
    10,
    100,
    "#22D3EE",
    "ai_honeyram_holo",
  ],
  [
    "lower",
    "하체 Zone",
    "LOWER BODY",
    10,
    0,
    7.5,
    10,
    75,
    "#FF6B5B",
    "trainer_lower",
  ],
  [
    "upper",
    "상체 Zone",
    "UPPER BODY",
    17.5,
    0,
    7.5,
    10,
    75,
    "#3D8BFF",
    "trainer_upper",
  ],
  [
    "conditioning",
    "컨디셔닝",
    "CONDITIONING",
    25,
    0,
    7,
    10,
    80,
    "#FFB627",
    "trainer_free",
  ],
  [
    "yoga",
    "요가·명상 Zone",
    "YOGA & MEDITATION",
    0,
    10,
    10,
    6,
    60,
    "#8FBF9F",
    "trainer_yoga",
  ],
  [
    "free",
    "프리웨이트 Zone",
    "FREE WEIGHTS",
    10,
    10,
    15,
    6,
    80,
    "#FFB627",
    "trainer_free",
  ],
  [
    "recovery",
    "리커버리",
    "RECOVERY",
    25,
    10,
    7,
    6,
    40,
    "#FFB627",
    "trainer_free",
  ],
  ["locker", "락커룸", "LOCKER", 0, 16, 12.5, 4, 50, "#A7B8CB", null],
  [
    "reception",
    "인포데스크·라운지",
    "WELCOME",
    12.5,
    16,
    10,
    4,
    40,
    "#7C5CFF",
    "ai_honeyram",
  ],
  ["office", "트레이너 오피스", "TRAINERS", 22.5, 16, 2, 4, 8, "#A7B8CB", null],
  [
    "posing",
    "Posing Room · 포징 룸",
    "POSING ROOM",
    24.5,
    16,
    7.5,
    4,
    30,
    "#E8B84A",
    null,
  ],
].map(([id, nameKo, nameEn, x, z, w, d, targetArea, color, npc]) => ({
  id,
  nameKo,
  nameEn,
  color,
  npc,
  targetArea,
  polygon: rect(x, z, w, d),
  bgm:
    id === "yoga"
      ? "yoga_ambient"
      : id === "posing"
        ? "posing_stage"
        : "gym_main",
  surface: id === "yoga" ? "wood" : "rubber",
}));
const aisles = [
  { id: "main-cross", width: 2, from: [0.25, 9.2], to: [31.75, 9.2] },
  { id: "south-cross", width: 2.4, from: [0.25, 16], to: [31.75, 16] },
  { id: "west-spine", width: 2, from: [10, 0.25], to: [10, 19.75] },
  { id: "east-spine", width: 2, from: [25, 0.25], to: [25, 14.8] },
  { id: "entrance", width: 2, from: [26, 17.2], to: [26, 19.75] },
];
const walls = [
  {
    id: "north",
    from: [0, 0],
    to: [32, 0],
    height: 4.2,
    thickness: 0.12,
    material: "glass",
  },
  {
    id: "west",
    from: [0, 0],
    to: [0, 20],
    height: 4.2,
    thickness: 0.12,
    material: "glass",
  },
  {
    id: "east",
    from: [32, 0],
    to: [32, 20],
    height: 4.2,
    thickness: 0.16,
    material: "solid",
  },
  {
    id: "south-left",
    from: [0, 20],
    to: [24.8, 20],
    height: 4.2,
    thickness: 0.16,
    material: "solid",
  },
  {
    id: "south-right",
    from: [27.2, 20],
    to: [32, 20],
    height: 4.2,
    thickness: 0.16,
    material: "solid",
  },
  {
    id: "yoga-glass",
    from: [0.15, 10.98],
    to: [6.2, 10.98],
    height: 2.9,
    thickness: 0.08,
    material: "glass",
  },
  {
    id: "posing-west",
    from: [24.5, 17.3],
    to: [24.5, 19.9],
    height: 3.2,
    thickness: 0.12,
    material: "solid",
  },
  {
    id: "posing-north",
    from: [27.2, 17.3],
    to: [31.9, 17.3],
    height: 3.2,
    thickness: 0.12,
    material: "solid",
  },
];
const catalog = {};
const equipment = [];
const inventory = [];
function type(id, nameKo, kind, size, collidable = true) {
  catalog[id] = { nameKo, kind, size, collidable };
}
type("treadmill", "트레드밀", "treadmill", [0.85, 1.4, 2]);
type("elliptical", "일립티컬", "cardio", [0.7, 1.6, 1.8]);
type("upright_bike", "업라이트 바이크", "bike", [0.6, 1.2, 1.1]);
type("recumbent_bike", "리컴번트 바이크", "bike", [0.7, 1.1, 1.5]);
type("stair_climber", "스텝밀", "cardio", [0.85, 2.1, 1.5]);
type("rowing_machine", "로잉머신", "bench", [0.6, 0.7, 2.2]);
type("spin_bike", "스핀바이크", "bike", [0.55, 1.15, 1.05]);
for (const [id, name, w, d] of [
  ["leg_press", "레그프레스", 1.35, 2.15],
  ["leg_extension", "레그 익스텐션", 1.05, 1.25],
  ["leg_curl", "레그컬", 1.05, 1.5],
  ["glute_machine", "글루트 머신", 1.1, 1.6],
  ["hip_abduction", "힙 어브덕션/어덕션", 1.15, 1.4],
  ["calf_raise", "카프레이즈", 1, 1.1],
  ["hack_squat", "핵스쿼트", 1.35, 1.9],
  ["lat_pulldown", "랫풀다운", 1.15, 1.5],
  ["seated_row", "시티드 로우", 1.05, 1.5],
  ["chest_press", "체스트프레스", 1.15, 1.35],
  ["incline_press", "인클라인 체스트프레스", 1.2, 1.5],
  ["shoulder_press", "숄더프레스", 1.15, 1.35],
  ["pec_deck", "펙덱/리어델트", 1.25, 1.4],
  ["biceps_curl", "바이셉스 컬", 1, 1.15],
  ["triceps_extension", "트라이셉스 익스텐션", 1, 1.15],
])
  type(id, name, "machine", [w, 1.85, d]);
type("cable_crossover", "케이블 크로스오버", "rack", [3, 2.3, 0.9]);
type("power_rack", "파워랙", "rack", [2.25, 2.3, 1.45]);
type("smith_machine", "스미스머신", "rack", [2.25, 2.3, 1.45]);
type("dumbbell_rack", "덤벨랙", "storage", [2, 0.9, 0.65]);
type("dumbbell_set", "고무 덤벨 세트", "accessory", [1.8, 0.18, 0.4], false);
type("adjustable_bench", "조절식 벤치", "bench", [0.55, 0.65, 1.35]);
type("flat_bench", "플랫 벤치", "bench", [0.5, 0.5, 1.25]);
type("olympic_bar", "올림픽 바벨", "bar", [2.2, 0.06, 0.06], false);
type("plate_rack", "원판 랙", "storage", [0.65, 1.1, 0.65]);
type("plate_set", "원판 600kg 세트", "accessory", [0.5, 0.45, 0.5], false);
type("kettlebell_set", "케틀벨 세트", "storage", [1, 0.6, 0.5]);
type(
  "deadlift_platform",
  "데드리프트 플랫폼",
  "platform",
  [2.4, 0.06, 2],
  false,
);
type("functional_trainer", "펑셔널 트레이너", "rack", [1.7, 2.3, 0.95]);
type("multi_jungle", "멀티정글", "rack", [2.2, 2.3, 2]);
type("functional_rig", "펑셔널 리그", "rack", [3, 2.6, 1.15]);
type("battle_rope", "배틀로프(보관)", "accessory", [0.55, 0.15, 0.55], false);
type("plyo_box", "플라이오 박스", "box", [0.55, 0.6, 0.55]);
type(
  "suspension_trainer",
  "서스펜션 트레이너",
  "strap",
  [0.18, 1.6, 0.12],
  false,
);
type("medicine_ball_set", "메디신볼 세트", "storage", [0.7, 1.1, 0.45]);
type("exercise_mat", "운동 매트(말아 보관)", "roll", [0.16, 0.6, 0.16], false);
type("sled", "슬레드", "platform", [0.8, 0.85, 1.1]);
type("stretch_mat", "스트레칭 매트", "mat", [0.65, 0.025, 1.65], false);
type("foam_roller", "폼롤러", "roll", [0.16, 0.6, 0.16], false);
type("stretch_station", "스트레칭 스테이션", "rack", [1.4, 2.1, 0.9]);
type("yoga_mat", "요가 매트", "mat", [0.65, 0.025, 1.7], false);
type("yoga_props", "블록·스트랩·볼스터·명상 쿠션", "accessory", [1, 0.5, 0.5]);
type("instructor_stage", "요가 강사 무대", "platform", [1.6, 0.18, 1.3], false);
type("singing_bowl", "싱잉볼", "bowl", [0.25, 0.16, 0.25], false);
type("posing_stage", "원형 포징 무대", "stage", [2.1, 0.3, 2.1], false);
type("holo_projector", "하니램봇 홀로 프로젝터", "projector", [0.5, 0.28, 0.5]);
type("reception_desk", "인포데스크", "box", [3, 1.05, 0.85]);
type("locker_bank", "락커", "storage", [3.2, 2.1, 0.65]);
type("lounge_seat", "라운지 벤치", "bench", [1.5, 0.65, 0.65]);
type("office_desk", "트레이너 데스크", "box", [1.2, 0.8, 0.65]);
const bounds = (x, z, w, d) => [x - w / 2, z - d / 2, x + w / 2, z + d / 2];
const overlaps = (a, b, gap = 0) =>
  a[0] < b[2] + gap &&
  a[2] > b[0] - gap &&
  a[1] < b[3] + gap &&
  a[3] > b[1] - gap;
const blocked = [
  ...aisles.map((a) => [
    Math.min(a.from[0], a.to[0]) - (a.from[0] === a.to[0] ? a.width / 2 : 0),
    Math.min(a.from[1], a.to[1]) - (a.from[1] === a.to[1] ? a.width / 2 : 0),
    Math.max(a.from[0], a.to[0]) + (a.from[0] === a.to[0] ? a.width / 2 : 0),
    Math.max(a.from[1], a.to[1]) + (a.from[1] === a.to[1] ? a.width / 2 : 0),
  ]),
  ...walls.map((w) => [
    Math.min(w.from[0], w.to[0]) - w.thickness / 2,
    Math.min(w.from[1], w.to[1]) - w.thickness / 2,
    Math.max(w.from[0], w.to[0]) + w.thickness / 2,
    Math.max(w.from[1], w.to[1]) + w.thickness / 2,
  ]),
];
function add(type, zone, x, z, rotY = 0, y = 0, extra = {}) {
  const c = catalog[type];
  const id = `${type}_${String(equipment.filter((e) => e.type === type).length + 1).padStart(2, "0")}`;
  equipment.push({
    id,
    type,
    zone,
    pos: [+x.toFixed(3), y, +z.toFixed(3)],
    rotY,
    interactive: true,
    demo: !["projector", "storage", "box"].includes(c.kind),
    experience: ![
      "projector",
      "storage",
      "accessory",
      "box",
      "roll",
      "strap",
      "bowl",
    ].includes(c.kind),
    ...extra,
  });
  return id;
}
add("posing_stage", "posing", 29.4, 18.65);
add("holo_projector", "cardio", 8.5, 7.8);
add("reception_desk", "reception", 17.5, 18.6);
add("lounge_seat", "reception", 21, 18.7);
add("locker_bank", "locker", 2.2, 19.4);
add("locker_bank", "locker", 6, 19.4);
add("office_desk", "office", 23.5, 19.1);
function footprint(e) {
  const [w, , d] = catalog[e.type].size;
  return bounds(e.pos[0], e.pos[2], e.rotY % 180 ? d : w, e.rotY % 180 ? w : d);
}
function pack(zone, list) {
  const poly = zones.find((z) => z.id === zone).polygon;
  const pending = [];
  for (const [t, n] of list) {
    inventory.push({ type: t, zone, count: n });
    for (let i = 0; i < n; i++) pending.push(t);
  }
  pending.sort(
    (a, b) =>
      catalog[b].size[0] * catalog[b].size[2] -
      catalog[a].size[0] * catalog[a].size[2],
  );
  for (const t of pending) {
    const [w, , d] = catalog[t].size;
    let placed = false;
    // Deterministic north-to-south 10 cm placement grid; degrees for rotation.
    for (let z = poly[0][1] + 0.2; z < poly[2][1] - 0.2 && !placed; z += 0.1) {
      for (
        let x = poly[0][0] + 0.2;
        x < poly[2][0] - 0.2 && !placed;
        x += 0.1
      ) {
        for (const rotation of [0, 90]) {
          const box = [x, z, x + (rotation ? d : w), z + (rotation ? w : d)];
          if (box[2] > poly[2][0] - 0.2 || box[3] > poly[2][1] - 0.2) continue;
          if (
            blocked.some((b) => overlaps(box, b, 0.06)) ||
            equipment.some(
              (e) => e.pos[1] < 0.1 && overlaps(box, footprint(e), 0.13),
            )
          )
            continue;
          add(t, zone, (box[0] + box[2]) / 2, (box[1] + box[3]) / 2, rotation);
          placed = true;
          break;
        }
      }
    }
    if (!placed) throw new Error(`No room: ${zone}/${t}`);
  }
}
pack("cardio", [
  ["treadmill", 12],
  ["elliptical", 4],
  ["upright_bike", 3],
  ["recumbent_bike", 2],
  ["stair_climber", 2],
  ["rowing_machine", 2],
  ["spin_bike", 10],
]);
pack("lower", [
  ["leg_press", 2],
  ["leg_extension", 2],
  ["leg_curl", 2],
  ["glute_machine", 1],
  ["hip_abduction", 2],
  ["calf_raise", 1],
  ["hack_squat", 1],
]);
pack("upper", [
  ["lat_pulldown", 2],
  ["seated_row", 2],
  ["chest_press", 2],
  ["incline_press", 1],
  ["shoulder_press", 2],
  ["pec_deck", 1],
  ["biceps_curl", 1],
  ["triceps_extension", 1],
  ["cable_crossover", 1],
]);
pack("free", [
  ["dumbbell_rack", 2],
  ["adjustable_bench", 6],
  ["power_rack", 4],
  ["smith_machine", 2],
  ["plate_rack", 4],
  ["kettlebell_set", 1],
  ["deadlift_platform", 2],
]);
pack("conditioning", [
  ["functional_trainer", 2],
  ["multi_jungle", 1],
  ["functional_rig", 1],
  ["battle_rope", 2],
  ["plyo_box", 5],
  ["medicine_ball_set", 1],
  ["exercise_mat", 18],
  ["sled", 1],
]);
pack("recovery", [
  ["stretch_mat", 12],
  ["foam_roller", 10],
  ["stretch_station", 2],
]);
pack("yoga", [
  ["yoga_mat", 12],
  ["yoga_props", 1],
  ["instructor_stage", 1],
  ["singing_bowl", 1],
]);
const mount = (type, zone, parent, y, offset = 0) =>
  add(type, zone, parent.pos[0] + offset, parent.pos[2], parent.rotY, y, {
    mountedOn: parent.id,
  });
const racks = equipment.filter(
  (e) => e.type === "power_rack" || e.type === "smith_machine",
);
for (const r of racks)
  mount(
    r.type === "power_rack" ? "flat_bench" : "adjustable_bench",
    "free",
    r,
    0,
  );
inventory.find((i) => i.type === "adjustable_bench").count = 8;
inventory.push({ type: "flat_bench", zone: "free", count: 4 });
for (const r of racks) mount("olympic_bar", "free", r, 1.2);
for (const p of equipment.filter((e) => e.type === "deadlift_platform"))
  mount("olympic_bar", "free", p, 0.25);
mount(
  "dumbbell_set",
  "free",
  equipment.find((e) => e.type === "dumbbell_rack"),
  0.94,
);
mount(
  "plate_set",
  "free",
  equipment.find((e) => e.type === "plate_rack"),
  0.35,
);
const rig = equipment.find((e) => e.type === "functional_rig");
for (const offset of [-1, -0.33, 0.33, 1])
  mount("suspension_trainer", "conditioning", rig, 0.5, offset);
inventory.push(
  { type: "olympic_bar", zone: "free", count: 8 },
  { type: "dumbbell_set", zone: "free", count: 1 },
  { type: "plate_set", zone: "free", count: 1 },
  { type: "suspension_trainer", zone: "conditioning", count: 4 },
  { type: "yoga_props", zone: "yoga", count: 1 },
);
// Repeated inventory declaration is not allowed.
const uniqueInventory = [
  ...new Map(inventory.map((i) => [i.type, i])).values(),
];
const layout = {
  version: 1,
  units: "meter",
  basis: {
    reference: "layout-600m2.jpg / 마스터 §4 (2026-11-04)",
    referenceArea: 600,
    modelArea: 640,
    areaDefinition: "구역 총면적(통로 포함)",
    dimensions: "제조사 모델 미지정: 블록아웃용 근사 치수",
    storage:
      "운동 매트 18개와 배틀로프는 보관 상태, 바벨·원판·덤벨·스트랩은 지정 부모 기구에 장착",
  },
  building: {
    width: 32,
    depth: 20,
    ceiling: 4.2,
    glassWalls: ["north", "west"],
  },
  zones,
  catalog,
  inventory: uniqueInventory,
  equipment,
  aisles,
  walls,
  npcAreas: {
    trainer_lower: { zone: "lower" },
    trainer_upper: { zone: "upper", avoidZones: ["lower"] },
    trainer_free: {
      zone: "free",
      allowedZones: ["free", "conditioning", "recovery"],
    },
    trainer_yoga: { zone: "yoga", displayName: "헐크호건" },
    ai_honeyram: { zone: "reception" },
    ai_honeyram_holo: { zone: "cardio", stationary: true, pos: [8.5, 0, 7.8] },
  },
  mirrors: [
    {
      id: "upper-mirror",
      zone: "upper",
      from: [18, 0.12],
      to: [23.5, 0.12],
      height: 2.4,
      bottom: 0.3,
      facing: "south",
    },
    {
      id: "posing-west",
      zone: "posing",
      from: [24.58, 17.45],
      to: [24.58, 19.8],
      height: 2.8,
      bottom: 0.15,
      facing: "east",
    },
    {
      id: "posing-north",
      zone: "posing",
      from: [27.3, 17.38],
      to: [31.8, 17.38],
      height: 2.8,
      bottom: 0.15,
      facing: "south",
    },
    {
      id: "posing-east",
      zone: "posing",
      from: [31.9, 17.4],
      to: [31.9, 19.8],
      height: 2.8,
      bottom: 0.15,
      facing: "west",
    },
  ],
  spawn: { pos: [26, 0, 19], rotY: 180 },
  tour: [
    "entrance",
    "reception",
    "cardio",
    "lower",
    "upper",
    "conditioning",
    "recovery",
    "free",
    "yoga",
    "locker",
    "office",
    "posing",
  ],
  waypoints: {
    entrance: [26, 0, 19],
    reception: [17.5, 0, 16.7],
    cardio: [8.2, 0, 9.6],
    lower: [13.8, 0, 9.6],
    upper: [21, 0, 9.6],
    conditioning: [28, 0, 9.6],
    recovery: [30.7, 0, 13.8],
    free: [24.6, 0, 13.8],
    yoga: [7.8, 0, 13.4],
    locker: [6, 0, 16.7],
    office: [23.5, 0, 16.7],
    posing: [29.4, 0, 18.65],
  },
};
writeFileSync(
  new URL("../../content/layout.json", import.meta.url),
  JSON.stringify(layout, null, 2) + "\n",
);
console.log(
  `layout: ${zones.length} zones / ${equipment.length} equipment instances`,
);

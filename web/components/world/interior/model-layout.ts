import type { Layout, Vec3 } from "../../../lib/world/types";

export interface InteriorAsset {
  id: string;
  url: string;
  sizeMeters: number[];
  triangles: number;
  materialKey: string;
}
export interface ModelPlacement {
  assetId: string;
  equipmentId: string;
  position: Vec3;
  rotationY: number;
  scale: number;
  replacement: boolean;
}
const replacements: Record<string, string> = {
  treadmill: "treadmill",
  rowing_machine: "rowing-machine",
  spin_bike: "spin-bike",
  upright_bike: "exercise-bike",
  leg_press: "leg-press",
  lat_pulldown: "lat-pulldown",
  cable_crossover: "cable-crossover",
  adjustable_bench: "incline-bench",
  flat_bench: "flat-bench",
  power_rack: "power-rack",
  olympic_bar: "olympic-bar",
  lounge_seat: "lounge-sofa",
  plyo_box: "plyo-box",
  medicine_ball_set: "medicine-ball-rack",
  kettlebell_set: "kettlebell-rack",
};

/** 기존 충돌 외곽선 안으로 균일 축소하고, 원래 장비 ID에만 연결합니다. */
export function interiorModelPlacements(
  layout: Layout,
  assets: InteriorAsset[],
): ModelPlacement[] {
  const byId = new Map(assets.map((asset) => [asset.id, asset]));
  const placements: ModelPlacement[] = [];
  for (const e of layout.equipment) {
    const assetId = replacements[e.type],
      asset = byId.get(assetId);
    if (!asset) continue;
    const target = layout.catalog[e.type].size;
    const scale = Math.min(
      ...target.map((value, index) => value / asset.sizeMeters[index]),
    );
    placements.push({
      assetId,
      equipmentId: e.id,
      position: e.pos,
      rotationY: (e.rotY * Math.PI) / 180,
      scale,
      replacement: true,
    });
  }
  // 벤치와 기존 요가 수납함 위의 작은 소품: 새 바닥 장애물을 만들지 않습니다.
  for (const e of layout.equipment
    .filter((e) => e.type === "flat_bench")
    .slice(0, 2)) {
    const yaw = (e.rotY * Math.PI) / 180;
    const bench = placements.find(
      (p) => p.replacement && p.equipmentId === e.id,
    );
    const top = bench
      ? byId.get(bench.assetId)!.sizeMeters[1] * bench.scale
      : layout.catalog[e.type].size[1];
    for (const [assetId, offset, scale] of [
      ["dumbbell-medium", -0.35, 0.85],
      ["folded-towel", 0.35, 0.9],
    ] as const) {
      if (!byId.has(assetId)) continue;
      placements.push({
        assetId,
        equipmentId: e.id,
        position: [
          e.pos[0] + Math.sin(yaw) * offset,
          e.pos[1] + top + 0.015,
          e.pos[2] + Math.cos(yaw) * offset,
        ],
        rotationY: yaw,
        scale,
        replacement: false,
      });
    }
  }
  const props = layout.equipment.find((e) => e.type === "yoga_props");
  if (props && byId.has("yoga-mat-rolled"))
    for (let i = 0; i < 3; i++)
      placements.push({
        assetId: "yoga-mat-rolled",
        equipmentId: props.id,
        position: [
          props.pos[0],
          props.pos[1] + 0.505,
          props.pos[2] - 0.15 + i * 0.15,
        ],
        rotationY: 0,
        scale: 0.8,
        replacement: false,
      });
  return placements;
}

import {
  boundsOverlap,
  equipmentBounds,
  polygonArea,
  pointInPolygon,
  segmentBounds,
} from "./geometry.ts";
import type { Layout } from "./types.ts";

export function validateLayout(data: Layout) {
  const errors: string[] = [];
  const require = (valid: unknown, message: string) => {
    if (!valid) errors.push(message);
  };
  require(data.version === 1 &&
    data.units === "meter", "layout 버전/단위 오류");
  const ids = new Set<string>();
  const zones = new Map(data.zones.map((z) => [z.id, z]));
  for (const zone of data.zones) {
    require(!ids.has(zone.id), `중복 구역 ID: ${zone.id}`);
    ids.add(zone.id);
    require(zone.polygon.length >= 3 &&
      zone.polygon.every(
        (p) => p.length === 2 && p.every(Number.isFinite),
      ), `${zone.id}: 폴리곤 오류`);
    require(zone.polygon.every(
      ([x, z]) =>
        x >= 0 &&
        x <= data.building.width &&
        z >= 0 &&
        z <= data.building.depth,
    ), `${zone.id}: 건물 밖 구역`);
    require(Math.abs(polygonArea(zone.polygon) / zone.targetArea - 1) <=
      0.15 + 1e-8, `${zone.id}: 면적 목표 ±15% 초과`);
  }
  const area = data.zones.reduce((sum, z) => sum + polygonArea(z.polygon), 0);
  require(Math.abs(area - data.building.width * data.building.depth) <
    0.01, "구역 총면적이 건물 면적과 다름");
  // 이 블록아웃은 직교 사각형 구역이다. 겹침과 누락을 총면적과 함께 확인한다.
  for (let i = 0; i < data.zones.length; i++)
    for (let j = i + 1; j < data.zones.length; j++) {
      const a = data.zones[i].polygon,
        b = data.zones[j].polygon;
      require(!boundsOverlap(
        [a[0][0], a[0][1], a[2][0], a[2][1]],
        [b[0][0], b[0][1], b[2][0], b[2][1]],
      ), `구역 겹침: ${data.zones[i].id}/${data.zones[j].id}`);
    }
  ids.clear();
  for (const e of data.equipment) {
    require(!ids.has(e.id), `중복 장비 ID: ${e.id}`);
    ids.add(e.id);
    const type = data.catalog[e.type],
      zone = zones.get(e.zone);
    require(type && zone, `${e.id}: 없는 type/zone`);
    if (!type || !zone) continue;
    require(e.pos.length === 3 &&
      e.pos.every(Number.isFinite) &&
      Number.isFinite(e.rotY), `${e.id}: 좌표 오류`);
    require([e.interactive, e.demo, e.experience].every(
      (v) => typeof v === "boolean",
    ), `${e.id}: 기능 플래그 오류`);
    const b = equipmentBounds(e, data);
    require(b[0] >= 0 &&
      b[1] >= 0 &&
      b[2] <= data.building.width &&
      b[3] <= data.building.depth, `${e.id}: 건물 밖 장비`);
    require(pointInPolygon(
      [e.pos[0], e.pos[2]],
      zone.polygon,
    ), `${e.id}: 지정 구역 밖`);
    if (e.mountedOn)
      require(data.equipment.some(
        (p) => p.id === e.mountedOn && p.zone === e.zone,
      ), `${e.id}: 잘못된 장착 부모`);
    for (const aisle of data.aisles)
      require(!boundsOverlap(
        b,
        segmentBounds(aisle.from, aisle.to, aisle.width),
      ), `${e.id}: ${aisle.id} 통로 침범`);
    for (const wall of data.walls)
      require(!boundsOverlap(
        b,
        segmentBounds(wall.from, wall.to, wall.thickness),
      ), `${e.id}: ${wall.id} 벽 겹침`);
  }
  let checkedPairs = 0;
  for (let i = 0; i < data.equipment.length; i++)
    for (let j = i + 1; j < data.equipment.length; j++) {
      const a = data.equipment[i],
        b = data.equipment[j];
      checkedPairs++;
      if (a.mountedOn === b.id || b.mountedOn === a.id) continue; // 검증 가능한 의도된 랙/바벨·벤치 조합
      const ah = data.catalog[a.type]?.size[1] ?? 0,
        bh = data.catalog[b.type]?.size[1] ?? 0;
      if (a.pos[1] + ah <= b.pos[1] + 1e-6 || b.pos[1] + bh <= a.pos[1] + 1e-6)
        continue;
      require(!boundsOverlap(
        equipmentBounds(a, data),
        equipmentBounds(b, data),
      ), `장비 겹침: ${a.id}/${b.id}`);
    }
  for (const item of data.inventory)
    require(data.equipment.filter(
      (e) => e.type === item.type && e.zone === item.zone,
    ).length === item.count, `수량 오류: ${item.type} (${item.count})`);
  for (const aisle of data.aisles) {
    require(aisle.width >= 1.8, `${aisle.id}: 통로 폭 1.8m 미달`);
    for (const wall of data.walls)
      require(!boundsOverlap(
        segmentBounds(aisle.from, aisle.to, aisle.width),
        segmentBounds(wall.from, wall.to, wall.thickness),
      ), `${aisle.id}: 벽이 통로를 차단함`);
  }
  require(data.npcAreas.trainer_upper.avoidZones?.includes(
    "lower",
  ), "상체 트레이너 하체 회피 누락");
  require(zones.get("yoga")?.npc === "trainer_yoga", "요가 담당 오류");
  require(data.mirrors.filter((m) => m.zone === "posing").length ===
    3, "포징 룸 3면 거울 누락");
  for (const stop of data.tour)
    require(data.waypoints[stop]?.every(
      Number.isFinite,
    ), `투어 좌표 없음: ${stop}`);
  return {
    valid: errors.length === 0,
    errors,
    zones: data.zones.map((z) => ({
      id: z.id,
      area: polygonArea(z.polygon),
      target: z.targetArea,
    })),
    equipment: data.equipment.length,
    checkedPairs,
    minAisleWidth: Math.min(...data.aisles.map((a) => a.width)),
  };
}

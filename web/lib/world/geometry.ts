import type { Equipment, Layout, Vec2, Vec3 } from "./types.ts";

export type Bounds2 = [number, number, number, number];
export function polygonArea(polygon: Vec2[]): number {
  return (
    Math.abs(
      polygon.reduce((area, p, i) => {
        const q = polygon[(i + 1) % polygon.length];
        return area + p[0] * q[1] - q[0] * p[1];
      }, 0),
    ) / 2
  );
}
export function pointInPolygon(point: Vec2, polygon: Vec2[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i],
      b = polygon[j];
    if (
      a[1] > point[1] !== b[1] > point[1] &&
      point[0] < ((b[0] - a[0]) * (point[1] - a[1])) / (b[1] - a[1]) + a[0]
    )
      inside = !inside;
  }
  return inside;
}
export function boundsOverlap(a: Bounds2, b: Bounds2, padding = 0): boolean {
  return (
    a[0] < b[2] + padding - 1e-6 &&
    a[2] > b[0] - padding + 1e-6 &&
    a[1] < b[3] + padding - 1e-6 &&
    a[3] > b[1] - padding + 1e-6
  );
}
export function equipmentBounds(item: Equipment, data: Layout): Bounds2 {
  const [w, , d] = data.catalog[item.type].size,
    a = (item.rotY * Math.PI) / 180;
  const x = (Math.abs(Math.cos(a)) * w + Math.abs(Math.sin(a)) * d) / 2;
  const z = (Math.abs(Math.sin(a)) * w + Math.abs(Math.cos(a)) * d) / 2;
  return [item.pos[0] - x, item.pos[2] - z, item.pos[0] + x, item.pos[2] + z];
}
export function segmentBounds(from: Vec2, to: Vec2, width: number): Bounds2 {
  return [
    Math.min(from[0], to[0]) - (from[0] === to[0] ? width / 2 : 0),
    Math.min(from[1], to[1]) - (from[1] === to[1] ? width / 2 : 0),
    Math.max(from[0], to[0]) + (from[0] === to[0] ? width / 2 : 0),
    Math.max(from[1], to[1]) + (from[1] === to[1] ? width / 2 : 0),
  ];
}
export interface ColliderBox {
  id: string;
  position: Vec3;
  size: Vec3;
  rotation: number;
}
/** 동일한 형상을 렌더·충돌·내비메시에서 사용합니다. 랙 가운데는 실제로 비어 있습니다. */
export function colliderBoxes(data: Layout): ColliderBox[] {
  const boxes: ColliderBox[] = data.walls.map((w) => ({
    id: w.id,
    position: [
      (w.from[0] + w.to[0]) / 2,
      w.height / 2,
      (w.from[1] + w.to[1]) / 2,
    ],
    size: [
      Math.hypot(w.to[0] - w.from[0], w.to[1] - w.from[1]),
      w.height,
      w.thickness,
    ],
    rotation: -Math.atan2(w.to[1] - w.from[1], w.to[0] - w.from[0]),
  }));
  for (const e of data.equipment) {
    const c = data.catalog[e.type];
    if (!c.collidable) continue;
    const [w, h, d] = c.size,
      r = (e.rotY * Math.PI) / 180;
    const add = (x: number, y: number, z: number, size: Vec3) =>
      boxes.push({
        id: e.id,
        position: [
          e.pos[0] + x * Math.cos(r) + z * Math.sin(r),
          e.pos[1] + y,
          e.pos[2] - x * Math.sin(r) + z * Math.cos(r),
        ],
        size,
        rotation: r,
      });
    if (c.kind === "rack") {
      for (const x of [-w / 2 + 0.06, w / 2 - 0.06])
        for (const z of [-d / 2 + 0.06, d / 2 - 0.06])
          add(x, h / 2, z, [0.12, h, 0.12]);
      add(0, h - 0.06, 0, [w, 0.12, d]);
    } else add(0, h / 2, 0, [w, h, d]);
  }
  return boxes;
}

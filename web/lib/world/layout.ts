import source from "../../content/layout.json";
import type { Layout } from "./types";
// 튜플 길이와 참조 무결성은 content:validate에서 검증합니다.
export const layout = source as unknown as Layout;
export const zoneById = Object.fromEntries(
  layout.zones.map((zone) => [zone.id, zone]),
);
export const equipmentById = Object.fromEntries(
  layout.equipment.map((item) => [item.id, item]),
);
export const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

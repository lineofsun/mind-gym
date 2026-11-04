import { layout } from "@/lib/world/layout";
import type { StaticBox } from "../static-boxes";

export function interiorWalls(overview: boolean, glass: boolean): StaticBox[] {
  return layout.walls
    .filter((w) => (w.material === "glass") === glass)
    .map((w) => {
      const cut =
        overview &&
        (w.id.startsWith("south") ||
          w.id === "east" ||
          w.id.startsWith("posing"));
      // 외피는 새 층고까지 연장하며 독립 칸막이는 원래 사람 눈높이 비례를 유지합니다.
      const exterior = [
        "north",
        "west",
        "east",
        "south-left",
        "south-right",
      ].includes(w.id);
      const height = cut ? 0.35 : exterior ? layout.building.ceiling : w.height;
      return {
        position: [
          (w.from[0] + w.to[0]) / 2,
          height / 2,
          (w.from[1] + w.to[1]) / 2,
        ],
        size: [
          Math.hypot(w.to[0] - w.from[0], w.to[1] - w.from[1]),
          height,
          w.thickness,
        ],
        rotation: -Math.atan2(w.to[1] - w.from[1], w.to[0] - w.from[0]),
        color: glass
          ? "#b3d5de"
          : w.id.startsWith("posing")
            ? "#3a454d"
            : "#c0c8ca",
      };
    });
}

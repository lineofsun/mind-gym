import type { PosingVector3 } from "./types.ts";

export interface MirrorPlane {
  axis: "x" | "z";
  coordinate: number;
}
export function reflectPoint(
  point: PosingVector3,
  plane: MirrorPlane,
): PosingVector3 {
  return plane.axis === "x"
    ? [2 * plane.coordinate - point[0], point[1], point[2]]
    : [point[0], point[1], 2 * plane.coordinate - point[2]];
}
export function insidePosingRoom(position: PosingVector3) {
  return (
    position[0] >= 24.5 &&
    position[0] <= 32 &&
    position[2] >= 16 &&
    position[2] <= 20
  );
}

// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  insidePosingRoom,
  reflectPoint,
} from "../../../lib/posing/reflection.ts";
import type { MirrorPlane } from "../../../lib/posing/reflection.ts";
import { POSING_STAGE } from "../../../lib/posing/types.ts";

describe("대칭 복제", () => {
  it.each<MirrorPlane>([
    { axis: "x", coordinate: 24.58 },
    { axis: "z", coordinate: 17.38 },
    { axis: "x", coordinate: 31.9 },
  ])("$axis=$coordinate 면의 대칭은 거리를 보존한다", (plane) => {
    const p = POSING_STAGE.position,
      copy = reflectPoint(p, plane),
      axis = plane.axis === "x" ? 0 : 2;
    expect(copy[axis] - plane.coordinate).toBeCloseTo(
      -(p[axis] - plane.coordinate),
    );
    reflectPoint(copy, plane).forEach((value, index) =>
      expect(value).toBeCloseTo(p[index]),
    );
    expect(copy[1]).toBe(p[1]);
  });
  it("방 내부·외부 판정은 경계와 1인칭 높이에 무관하다", () => {
    expect(insidePosingRoom([29.4, 1.65, 18.65])).toBe(true);
    expect(insidePosingRoom([24.5, 0, 16])).toBe(true);
    expect(insidePosingRoom([24.49, 0, 18])).toBe(false);
    expect(insidePosingRoom([29, 0, 20.01])).toBe(false);
  });
});

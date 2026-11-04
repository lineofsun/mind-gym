import { describe, expect, it } from "vitest";
import { Vector3 } from "three";
import { layout } from "./layout";
import { validateLayout } from "./validate-layout";
import { CapsuleCollision } from "./physics";
import { createNavigation } from "./navigation";
import { pointInPolygon } from "./geometry";

describe("layout 계약과 실제 이동", () => {
  it("면적·재고·통로를 만족하며 잘못된 레이아웃을 거부한다", () => {
    expect(validateLayout(layout).errors).toEqual([]);
    const overlap = structuredClone(layout);
    overlap.equipment[1].pos = [...overlap.equipment[0].pos];
    expect(
      validateLayout(overlap).errors.some((e) => e.includes("장비 겹침")),
    ).toBe(true);
    const aisle = structuredClone(layout);
    aisle.aisles[0].width = 1.7;
    expect(
      validateLayout(aisle).errors.some((e) => e.includes("1.8m 미달")),
    ).toBe(true);
    const area = structuredClone(layout);
    area.zones[0].targetArea = 200;
    expect(
      validateLayout(area).errors.some((e) => e.includes("면적 목표")),
    ).toBe(true);
    const inventory = structuredClone(layout);
    inventory.equipment.pop();
    expect(
      validateLayout(inventory).errors.some((e) => e.includes("수량 오류")),
    ).toBe(true);
    const blocked = structuredClone(layout);
    blocked.walls.push({
      id: "blocking-wall",
      from: [1, 8],
      to: [1, 11],
      height: 4,
      thickness: 0.2,
      material: "solid",
    });
    expect(
      validateLayout(blocked).errors.some((e) =>
        e.includes("벽이 통로를 차단"),
      ),
    ).toBe(true);
  });
  it("얇은 유리벽을 빠른 움직임으로도 관통하지 않는다", () => {
    const physics = new CapsuleCollision(layout);
    try {
      const position = new Vector3(7.5, 0, 11.7);
      physics.move(position, -4, 0);
      expect(position.x).toBeGreaterThan(0.3);
      const north = new Vector3(10, 0, 1);
      physics.move(north, 0, -10);
      expect(north.z).toBeGreaterThan(0.3);
      const west = new Vector3(1, 0, 9.2);
      physics.move(west, -10, 0);
      expect(west.x).toBeGreaterThan(0.3);
      const partition = new Vector3(5, 0, 10.4);
      physics.move(partition, 0, 2);
      expect(partition.z).toBeLessThan(10.7);
    } finally {
      physics.dispose();
    }
  });
  it("스폰에서 모든 구역을 Recast 경로와 BVH 캡슐로 순회한다", async () => {
    const navigation = await createNavigation(layout),
      physics = new CapsuleCollision(layout),
      position = new Vector3(...layout.spawn.pos);
    const visited: string[] = [];
    try {
      for (const id of layout.tour) {
        const target = layout.waypoints[id],
          path = navigation.path(position, target);
        expect(path, `${id} 내비메시 연결`).not.toBeNull();
        for (const point of path!.slice(1)) {
          let steps = 0;
          while (
            Math.hypot(point.x - position.x, point.z - position.z) > 0.08 &&
            steps++ < 4000
          ) {
            const dx = point.x - position.x,
              dz = point.z - position.z,
              distance = Math.hypot(dx, dz),
              step = Math.min(0.045, distance);
            physics.move(
              position,
              (dx / distance) * step,
              (dz / distance) * step,
            );
          }
          expect(steps, `${id} 캡슐 끼임`).toBeLessThan(4000);
        }
        expect(
          Math.hypot(position.x - target[0], position.z - target[2]),
          `${id} 도착 거리`,
        ).toBeLessThan(0.75);
        visited.push(id);
        if (id !== "entrance") {
          const zone = layout.zones.find((zone) => zone.id === id)!;
          expect(
            pointInPolygon([position.x, position.z], zone.polygon),
            `${id} 폴리곤 내부 도착`,
          ).toBe(true);
        }
      }
      console.info("BVH + Recast 순회:", visited.join(" → "));
    } finally {
      navigation.dispose();
      physics.dispose();
    }
  });
});

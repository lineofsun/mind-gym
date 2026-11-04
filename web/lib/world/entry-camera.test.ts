import { describe, expect, it } from "vitest";
import { DoubleSide, Euler, Ray, Vector3 } from "three";
import { entryCamera, FIRST_PERSON_CAMERA } from "./entry-camera.ts";
import { layout } from "./layout";
import { CapsuleCollision } from "./physics";

describe("입구의 실내 시점", () => {
  it("스폰 캡슐이 벽·장비와 겹치지 않고 안내 로봇까지 시야가 열린다", () => {
    const collision = new CapsuleCollision(layout);
    try {
      const spawn = new Vector3(...layout.spawn.pos);
      const resolved = spawn.clone();
      collision.resolve(resolved);
      expect(resolved.distanceTo(spawn)).toBeLessThan(0.001);
      expect(layout.waypoints.entrance).toEqual(layout.spawn.pos);
      const entry = entryCamera(layout);
      const eye = new Vector3(...entry.position);
      const target = new Vector3(...layout.waypoints.reception);
      target.y += FIRST_PERSON_CAMERA.eyeHeight;
      const direction = target.clone().sub(eye).normalize();
      expect(
        new Vector3(0, 0, -1)
          .applyEuler(new Euler(0, entry.yaw, 0))
          .dot(direction),
      ).toBeGreaterThan(
        Math.cos(((FIRST_PERSON_CAMERA.fov / 2) * Math.PI) / 180),
      );
      expect(
        collision.bvh.raycastFirst(
          new Ray(eye, direction),
          DoubleSide,
          0.05,
          eye.distanceTo(target),
        ),
      ).toBeNull();
      expect(eye.y).toBeLessThan(layout.building.ceiling - 0.3);
    } finally {
      collision.dispose();
    }
  });
});

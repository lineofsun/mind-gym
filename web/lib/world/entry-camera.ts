import type { Layout, Vec3 } from "./types.ts";

export const FIRST_PERSON_CAMERA = {
  eyeHeight: 1.65,
  fov: 72,
  near: 0.05,
  far: 160,
} as const;

/** 입구의 눈높이에서 안내 로봇의 홈을 바라봅니다. 이동과 미리보기가 같은 기준을 씁니다. */
export function entryCamera(data: Layout) {
  return {
    position: [
      data.spawn.pos[0],
      data.spawn.pos[1] + FIRST_PERSON_CAMERA.eyeHeight,
      data.spawn.pos[2],
    ] as Vec3,
    // layout rotY는 아바타(+Z 정면), 카메라는 -Z 정면입니다.
    yaw: ((data.spawn.rotY - 180) * Math.PI) / 180,
  };
}

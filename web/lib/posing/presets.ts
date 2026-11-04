import type { PoseFacing, PosingVector3 } from "./types.ts";

export interface PosePreset {
  yaw: number;
  leftArm: PosingVector3;
  rightArm: PosingVector3;
  leftForeArm: PosingVector3;
  rightForeArm: PosingVector3;
  leftThigh: PosingVector3;
  rightThigh: PosingVector3;
}
const rad = (degrees: number) => (degrees * Math.PI) / 180;
const neutral: PosePreset = {
  yaw: 0,
  leftArm: [0, 0, rad(12)],
  rightArm: [0, 0, rad(-12)],
  leftForeArm: [0, 0, 0],
  rightForeArm: [0, 0, 0],
  leftThigh: [0, 0, rad(5)],
  rightThigh: [0, 0, rad(-5)],
};
const arms = (upper: number, lower: number): Partial<PosePreset> => ({
  leftArm: [0, 0, rad(upper)],
  rightArm: [0, 0, rad(-upper)],
  leftForeArm: [0, 0, rad(lower)],
  rightForeArm: [0, 0, rad(-lower)],
});
const presets: Record<string, Partial<PosePreset>> = {
  front_double_biceps: arms(105, 115),
  back_double_biceps: { ...arms(105, 115), yaw: Math.PI },
  front_lat_spread: arms(48, 112),
  back_lat_spread: { ...arms(48, 112), yaw: Math.PI },
  side_chest: {
    yaw: Math.PI / 2,
    leftArm: [-0.45, 0, 0.2],
    rightArm: [-0.5, 0, -0.3],
    leftForeArm: [-1.8, 0, 0.4],
    rightForeArm: [-1.8, 0, -0.4],
  },
  abs_and_thighs: { ...arms(160, 120), leftThigh: [-0.22, 0, 0.13] },
  physique_front: {
    leftArm: [0, 0, 0.85],
    leftForeArm: [0, 0, 1.8],
    rightArm: [0, 0, -0.25],
    rightThigh: [-0.12, 0, -0.12],
  },
  physique_back: { ...arms(24, 10), yaw: Math.PI },
  quarter_turn: { ...arms(25, 15), yaw: Math.PI / 2 },
  side_triceps: {
    yaw: -Math.PI / 2,
    leftArm: [0.35, 0, 0.08],
    rightArm: [0.35, 0, -0.08],
  },
  most_muscular: {
    leftArm: [-0.5, 0, 0.3],
    rightArm: [-0.5, 0, -0.3],
    leftForeArm: [-1, 0, 0.9],
    rightForeArm: [-1, 0, -0.9],
  },
  vacuum: arms(160, 120),
  lat_spread: arms(48, 112),
  quad_flex: { ...arms(28, 8), leftThigh: [-0.22, 0, 0.13] },
  wave: {}, // Legacy routine cue: neutral stance, no raised-hand greeting.
  nod: {},
};
/** 시각적 학습용 본 회전 프리셋이며 근육·관절 정밀 시뮬레이션은 아닙니다. */
export function getPosePreset(
  id: string | null,
  options: { facing?: string; mirror?: boolean } = {},
): PosePreset {
  const preset = { ...neutral, ...(id ? presets[id] : {}) };
  if (options.mirror) {
    const reflect = ([x, y, z]: PosingVector3): PosingVector3 => [x, -y, -z];
    for (const [left, right] of [
      ["leftArm", "rightArm"],
      ["leftForeArm", "rightForeArm"],
      ["leftThigh", "rightThigh"],
    ] as const) {
      const saved = preset[left];
      preset[left] = reflect(preset[right]);
      preset[right] = reflect(saved);
    }
  }
  const facingYaw: Record<PoseFacing, number> = {
    front: 0,
    left_side: Math.PI / 2,
    back: Math.PI,
    right_side: (3 * Math.PI) / 2,
  };
  if (options.facing && options.facing in facingYaw)
    preset.yaw = facingYaw[options.facing as PoseFacing];
  return preset;
}

/** C01 공연은 오른쪽으로 이어 돌며, 자유 체험은 가장 짧은 방향으로 전환합니다. */
export function nextPoseYaw(
  current: number,
  facingYaw: number,
  clockwise: boolean,
) {
  const turn = 2 * Math.PI;
  const forward = (((facingYaw - current) % turn) + turn) % turn;
  if (forward < 1e-8 || turn - forward < 1e-8) return current;
  return current + (clockwise || forward <= Math.PI ? forward : forward - turn);
}

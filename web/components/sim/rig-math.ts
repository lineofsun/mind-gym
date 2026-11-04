import { Bone, Skeleton, Vector3 } from "three";

export type Point = [number, number, number];
export const point = (x = 0, y = 0, z = 0): Point => [x, y, z];
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp01 = (t: number) =>
  Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0));

/** Analytic two-bone IK. Pole is a point that selects the bend plane.
 * Unreachable targets are clamped, never stretched or allowed to generate NaN. */
export function solveTwoBone(
  root: Point,
  target: Point,
  pole: Point,
  upper: number,
  lower: number,
) {
  const start = new Vector3(...root);
  const direction = new Vector3(...target).sub(start);
  const requested = direction.length();
  if (requested < 1e-8) direction.set(0, -1, 0);
  else direction.divideScalar(requested);
  const distance = Math.max(
    Math.abs(upper - lower) + 1e-5,
    Math.min(upper + lower - 1e-5, requested),
  );
  const bend = new Vector3(...pole).sub(start);
  bend.addScaledVector(direction, -bend.dot(direction));
  if (bend.lengthSq() < 1e-8) {
    bend.set(
      Math.abs(direction.y) < 0.9 ? 0 : 1,
      Math.abs(direction.y) < 0.9 ? 1 : 0,
      0,
    );
    bend.addScaledVector(direction, -bend.dot(direction));
  }
  bend.normalize();
  const along =
    (upper * upper - lower * lower + distance * distance) / (2 * distance);
  const height = Math.sqrt(Math.max(0, upper * upper - along * along));
  const joint = start
    .clone()
    .addScaledVector(direction, along)
    .addScaledVector(bend, height);
  const end = start.clone().addScaledVector(direction, distance);
  return {
    joint: joint.toArray() as Point,
    end: end.toArray() as Point,
    error: Math.abs(requested - distance),
  };
}

export const BONE_PARENTS: Record<string, string | null> = {
  Hips: null,
  Spine: "Hips",
  Spine1: "Spine",
  Spine2: "Spine1",
  Neck: "Spine2",
  Head: "Neck",
  LeftShoulder: "Spine2",
  LeftArm: "LeftShoulder",
  LeftForeArm: "LeftArm",
  LeftHand: "LeftForeArm",
  RightShoulder: "Spine2",
  RightArm: "RightShoulder",
  RightForeArm: "RightArm",
  RightHand: "RightForeArm",
  LeftUpLeg: "Hips",
  LeftLeg: "LeftUpLeg",
  LeftFoot: "LeftLeg",
  LeftToeBase: "LeftFoot",
  RightUpLeg: "Hips",
  RightLeg: "RightUpLeg",
  RightFoot: "RightLeg",
  RightToeBase: "RightFoot",
};

export function createMixamoSkeleton() {
  const bones: Record<string, Bone> = {};
  for (const [name, parent] of Object.entries(BONE_PARENTS)) {
    const bone = new Bone();
    bone.name = `mixamorig${name}`;
    bones[name] = bone;
    if (parent) bones[parent].add(bone);
  }
  return {
    bones,
    root: bones.Hips,
    skeleton: new Skeleton(Object.values(bones)),
  };
}

export function setSkeletonPoints(
  bones: Record<string, Bone>,
  points: Record<string, Point>,
) {
  for (const [name, parent] of Object.entries(BONE_PARENTS)) {
    const current = points[name];
    const origin = parent ? points[parent] : point();
    bones[name].position.set(
      current[0] - origin[0],
      current[1] - origin[1],
      current[2] - origin[2],
    );
  }
  bones.Hips.updateMatrixWorld(true);
}

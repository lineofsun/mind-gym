import { Euler, Quaternion, Vector3 } from "three";
import type { Object3D } from "three";
import type { PosePreset } from "./presets.ts";

const aliases = {
  leftArm: ["LeftArm", "upper_arm.L", "arm-left"],
  rightArm: ["RightArm", "upper_arm.R", "arm-right"],
  leftForeArm: ["LeftForeArm", "forearm.L"],
  rightForeArm: ["RightForeArm", "forearm.R"],
  leftThigh: ["LeftUpLeg", "thigh.L", "leg-left"],
  rightThigh: ["RightUpLeg", "thigh.R", "leg-right"],
} as const;
type JointName = keyof typeof aliases;
const children: Record<JointName, readonly string[]> = {
  leftArm: aliases.leftForeArm,
  rightArm: aliases.rightForeArm,
  leftForeArm: ["LeftHand", "hand.L"],
  rightForeArm: ["RightHand", "hand.R"],
  leftThigh: ["LeftLeg", "shin.L"],
  rightThigh: ["RightLeg", "shin.R"],
};
const names = Object.keys(aliases) as JointName[];
const matches = (name: string, candidates: readonly string[]) =>
  candidates.some(
    (candidate) => name.replace(/^mixamorig:?/, "") === candidate,
  );

/** GLB 본의 로컬 축은 마네킹과 다를 수 있어, 자식 본을 향하는 실제 방향으로 보정합니다. */
export function createPoseRig(model: Object3D) {
  model.updateWorldMatrix(true, true);
  const origin = new Vector3(),
    tip = new Vector3();
  const modelRotation = model.getWorldQuaternion(new Quaternion());
  const inverseModel = modelRotation.clone().invert();
  const nodes: Object3D[] = [];
  model.traverse((node) => nodes.push(node));
  const bindings: {
    name: JointName;
    bone: Object3D;
    bindDirection: Vector3;
    bindRotation: Quaternion;
  }[] = [];
  for (const name of names) {
    const bone = nodes.find((node) => matches(node.name, aliases[name]));
    const child = nodes.find((node) => matches(node.name, children[name]));
    if (!bone || !bone.parent) continue;
    // Kenney Mini has rigid limbs without elbows/knees. Preserve that topology;
    // the approved beta poses rotate the four limbs without inventing joints.
    const rigidDirection = bone.name === "arm-left" ? [1, 0, 0] : bone.name === "arm-right" ? [-1, 0, 0] : /^leg-(left|right)$/.test(bone.name) ? [0, -1, 0] : null;
    if (!child && !rigidDirection) continue;
    bone.getWorldPosition(origin);
    if (child) child.getWorldPosition(tip);
    else bone.localToWorld(tip.set(rigidDirection![0], rigidDirection![1], rigidDirection![2]));
    if (tip.distanceToSquared(origin) < 1e-8) continue;
    bindings.push({
      name,
      bone,
      bindDirection: tip
        .clone()
        .sub(origin)
        .applyQuaternion(inverseModel)
        .normalize(),
      bindRotation: inverseModel
        .clone()
        .multiply(bone.getWorldQuaternion(new Quaternion())),
    });
  }
  const euler = new Euler(),
    desired = new Vector3();
  const correction = new Quaternion(),
    target = new Quaternion(),
    parentRotation = new Quaternion();
  return {
    jointCount: bindings.length,
    apply(preset: PosePreset, alpha = 1) {
      model.updateWorldMatrix(true, true);
      model.getWorldQuaternion(modelRotation);
      for (const binding of bindings) {
        const { name, bone } = binding;
        desired.set(0, -1, 0).applyEuler(euler.set(...preset[name]));
        if (name === "leftForeArm" || name === "rightForeArm")
          desired.applyEuler(
            euler.set(
              ...preset[name === "leftForeArm" ? "leftArm" : "rightArm"],
            ),
          );
        correction.setFromUnitVectors(binding.bindDirection, desired);
        target
          .copy(modelRotation)
          .multiply(correction)
          .multiply(binding.bindRotation);
        bone.parent!.getWorldQuaternion(parentRotation).invert();
        target.premultiply(parentRotation);
        bone.quaternion.slerp(target, Math.min(1, Math.max(0, alpha)));
        bone.updateWorldMatrix(false, true);
      }
    },
  };
}

// @vitest-environment node
import { describe, expect, it } from "vitest";
import { Bone, Euler, Group, Vector3 } from "three";
import { createPoseRig } from "../../../lib/posing/rig.ts";
import { getPosePreset, nextPoseYaw } from "../../../lib/posing/presets.ts";

describe("GLB 포징 본 축 보정", () => {
  it("부모가 회전한 +Y 본도 마네킹과 같은 팔 방향을 향한다", () => {
    const model = new Group(),
      parent = new Group();
    parent.rotation.set(-Math.PI / 2, 0.15, 0.2);
    const arm = new Bone(),
      forearm = new Bone(),
      hand = new Bone();
    arm.name = "LeftArm";
    forearm.name = "LeftForeArm";
    hand.name = "LeftHand";
    forearm.position.y = 0.3;
    hand.position.y = 0.25;
    arm.rotation.set(0.2, -0.3, 1);
    forearm.rotation.set(0.7, 0.1, 0.2);
    model.add(parent);
    parent.add(arm);
    arm.add(forearm);
    forearm.add(hand);
    const rig = createPoseRig(model),
      preset = getPosePreset("front_double_biceps");
    expect(rig.jointCount).toBe(2);
    model.rotation.y = Math.PI; // 방 안 무대 방향은 바인딩 후에도 바뀔 수 있습니다.
    rig.apply(preset);
    const actual = forearm
      .getWorldPosition(new Vector3())
      .sub(arm.getWorldPosition(new Vector3()))
      .normalize();
    const expected = new Vector3(0, -1, 0)
      .applyEuler(new Euler(...preset.leftArm))
      .applyEuler(model.rotation);
    expect(actual.distanceTo(expected)).toBeLessThan(1e-6);
    const actualForearm = hand
      .getWorldPosition(new Vector3())
      .sub(forearm.getWorldPosition(new Vector3()))
      .normalize();
    const expectedForearm = new Vector3(0, -1, 0)
      .applyEuler(new Euler(...preset.leftForeArm))
      .applyEuler(new Euler(...preset.leftArm))
      .applyEuler(model.rotation);
    expect(actualForearm.distanceTo(expectedForearm)).toBeLessThan(1e-6);
  });
  it("T16 치비 리그는 관절을 추가하지 않고 네 팔다리 방향을 6포즈에 매핑한다", () => {
    const model = new Group();
    const nodes = ["arm-left", "arm-right", "leg-left", "leg-right"].map((name) => {
      const bone = new Bone(); bone.name = name; model.add(bone); return bone;
    });
    const rig = createPoseRig(model);
    expect(rig.jointCount).toBe(4);
    for (const id of ["front_double_biceps", "back_double_biceps", "front_lat_spread", "back_lat_spread", "side_chest", "abs_and_thighs"]) {
      const preset = getPosePreset(id); rig.apply(preset);
      const actual = new Vector3(1, 0, 0).applyQuaternion(nodes[0].quaternion);
      const expected = new Vector3(0, -1, 0).applyEuler(new Euler(...preset.leftArm));
      expect(actual.distanceTo(expected)).toBeLessThan(1e-6);
      expect(model.children).toHaveLength(4);
    }
    expect(getPosePreset("wave")).toEqual(getPosePreset(null));
  });
  it("미지원 리그는 다른 노드를 회전시키지 않는다", () => {
    const model = new Group(),
      rig = createPoseRig(model);
    expect(rig.jointCount).toBe(0);
    rig.apply(getPosePreset("side_chest"));
    expect(model.rotation.toArray().slice(0, 3)).toEqual([0, 0, 0]);
  });
  it("C01 오른쪽 쿼터 턴과 좌우 반전은 별도로 적용한다", () => {
    const left = getPosePreset("physique_front");
    const right = getPosePreset("physique_front", {
      facing: "right_side",
      mirror: true,
    });
    expect(right.yaw).toBe((3 * Math.PI) / 2);
    expect(right.leftArm).toEqual([
      left.rightArm[0],
      -left.rightArm[1],
      -left.rightArm[2],
    ]);
    expect(getPosePreset("physique_front").leftArm).toEqual(left.leftArm);
    expect(getPosePreset("quad_flex")).not.toEqual(getPosePreset(null));
    expect(getPosePreset("lat_spread")).toEqual(
      getPosePreset("front_lat_spread"),
    );
    expect(nextPoseYaw((3 * Math.PI) / 2, 0, true)).toBeCloseTo(2 * Math.PI);
    expect(nextPoseYaw(0, (3 * Math.PI) / 2, true)).toBeCloseTo(
      (3 * Math.PI) / 2,
    );
    expect(nextPoseYaw(0, (3 * Math.PI) / 2, false)).toBeCloseTo(-Math.PI / 2);
    expect(nextPoseYaw(2 * Math.PI, 0, true)).toBeCloseTo(2 * Math.PI);
  });
});

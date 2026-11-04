// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { Euler, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { getBabyPosingRoutine } from "../../../lib/posing/npc-routine.ts";
import { posingRoutines } from "../../../lib/posing/catalog.ts";
import { BASIC_POSE_IDS } from "../../../lib/posing/types.ts";
import { sampleRoutine } from "../../../lib/posing/timeline.ts";
import { createPoseRig } from "../../../lib/posing/rig.ts";
import { getPosePreset } from "../../../lib/posing/presets.ts";

describe("T18 아기 NPC 포징 쇼", () => {
  it("세 트레이너 모두 회원 6포즈를 60초 동안 시연하고 인사 클립을 쓰지 않는다", () => {
    for (const original of posingRoutines) {
      const routine = getBabyPosingRoutine(original.id, original.trainerId)!;
      expect(routine.steps.map((step) => step.poseId)).toEqual(BASIC_POSE_IDS);
      for (let index = 0; index < 6; index++) {
        expect(sampleRoutine(routine, index * 10000 + 5000).step?.poseId).toBe(
          BASIC_POSE_IDS[index],
        );
      }
      expect(sampleRoutine(routine, 60000).done).toBe(true);
      expect(routine.steps.some((step) => step.animationClip === "wave")).toBe(
        false,
      );
    }
    expect(getBabyPosingRoutine("invalid", "trainer_upper")).toBeUndefined();
    expect(
      getBabyPosingRoutine(posingRoutines[0].id, "trainer_free"),
    ).toBeUndefined();
  });

  it.each(["trainer_lower", "trainer_upper", "trainer_free", "trainer_yoga"])(
    "%s 실제 0.7배 GLB의 네 본이 6포즈 방향을 따르며 크기는 보존된다",
    async (id) => {
      const bytes = readFileSync(
        new URL(
          `../../../public/models/characters/${id}/lod0.glb`,
          import.meta.url,
        ),
      );
      const model = await new GLTFLoader()
        .setMeshoptDecoder(MeshoptDecoder)
        .parseAsync(
          bytes.buffer.slice(
            bytes.byteOffset,
            bytes.byteOffset + bytes.byteLength,
          ),
          "",
        );
      const root = model.scene;
      const baby = root.getObjectByName("TrainerBaby")!;
      expect(baby.userData.relativeToT16).toBe(0.7);
      expect(baby.userData.headScale).toBe(0.8);
      const scale = baby.scale.clone();
      const rig = createPoseRig(root);
      expect(rig.jointCount).toBe(4);
      const arm = root.getObjectByName("arm-left")!;
      for (const poseId of BASIC_POSE_IDS) {
        const preset = getPosePreset(poseId);
        rig.apply(preset);
        const actual = arm
          .localToWorld(new Vector3(1, 0, 0))
          .sub(arm.getWorldPosition(new Vector3()))
          .normalize();
        const expected = new Vector3(0, -1, 0).applyEuler(
          new Euler(...preset.leftArm),
        );
        expect(actual.distanceTo(expected)).toBeLessThan(1e-5);
        expect(baby.scale.equals(scale)).toBe(true);
        if (poseId === "front_double_biceps")
          expect(actual.y).toBeGreaterThan(0);
      }
      expect(model.animations.map((clip) => clip.name).sort()).toEqual([
        "idle",
        "walk",
      ]);
      expect(getPosePreset("wave")).toEqual(getPosePreset(null));
    },
  );
});

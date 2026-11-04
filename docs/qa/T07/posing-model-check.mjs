import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createPoseRig } from "../../../web/lib/posing/rig.ts";
import { getPosePreset } from "../../../web/lib/posing/presets.ts";
import { BASIC_POSE_IDS } from "../../../web/lib/posing/types.ts";

const require = createRequire(
  new URL("../../../web/package.json", import.meta.url),
);
const { GLTFLoader } = await import(
  pathToFileURL(require.resolve("three/addons/loaders/GLTFLoader.js"))
);
const { MeshoptDecoder } = await import(
  pathToFileURL(require.resolve("three/addons/libs/meshopt_decoder.module.js"))
);
const { Vector3, Euler } = await import(
  new URL("./three.module.js", pathToFileURL(require.resolve("three")))
);
const source =
  process.env.POSING_CHARACTER_SOURCE ||
  fileURLToPath(
    new URL("../../../web/public/models/characters", import.meta.url),
  );
const joints = [
  ["leftArm", "LeftArm", "LeftForeArm"],
  ["rightArm", "RightArm", "RightForeArm"],
  ["leftForeArm", "LeftForeArm", "LeftHand"],
  ["rightForeArm", "RightForeArm", "RightHand"],
  ["leftThigh", "LeftUpLeg", "LeftLeg"],
  ["rightThigh", "RightUpLeg", "RightLeg"],
];
const characters = [];
for (const id of ["trainer_lower", "trainer_upper", "trainer_free"]) {
  const bytes = readFileSync(resolve(source, id, "lod0.glb"));
  const gltf = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .parseAsync(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
      "",
    );
  const rig = createPoseRig(gltf.scene);
  assert.equal(rig.jointCount, 6, `${id} 본 이름 계약`);
  assert.ok(gltf.scene.getObjectByName("Basic_Top"), `${id} 기본 상의`);
  assert.ok(gltf.scene.getObjectByName("Posing_Top"), `${id} 포징 상의`);
  const poses = [];
  for (const poseId of BASIC_POSE_IDS) {
    const preset = getPosePreset(poseId);
    rig.apply(preset);
    let maxDirectionError = 0;
    for (const [key, joint, child] of joints) {
      const bone = gltf.scene.getObjectByName(joint),
        tip = gltf.scene.getObjectByName(child);
      const actual = tip
        .getWorldPosition(new Vector3())
        .sub(bone.getWorldPosition(new Vector3()))
        .normalize();
      const expected = new Vector3(0, -1, 0).applyEuler(
        new Euler(...preset[key]),
      );
      if (key.endsWith("ForeArm"))
        expected.applyEuler(
          new Euler(...preset[key.startsWith("left") ? "leftArm" : "rightArm"]),
        );
      maxDirectionError = Math.max(
        maxDirectionError,
        actual.distanceTo(expected),
      );
    }
    assert.ok(
      maxDirectionError < 1e-5,
      `${id} ${poseId} 축 보정 오차 ${maxDirectionError}`,
    );
    poses.push({ poseId, maxDirectionError });
  }
  characters.push({
    id,
    bytes: bytes.length,
    sha256: createHash("sha256").update(bytes).digest("hex"),
    jointCount: rig.jointCount,
    wardrobe: ["Basic_Top", "Posing_Top"],
    poses,
  });
}
const report = {
  checkedAt: new Date().toISOString(),
  source,
  scopeKo:
    "실제 Meshopt GLB 디코딩·상의 노드·포즈 6종 본 방향 검증. 렌더 이미지 검증은 포함하지 않음.",
  characters,
};
writeFileSync(
  new URL("./posing-models.json", import.meta.url),
  JSON.stringify(report, null, 2),
);
console.log(
  `실제 GLB ${characters.length}종 × 포즈 ${BASIC_POSE_IDS.length}종: 디코딩·6개 본 축·상의 계약 통과`,
);

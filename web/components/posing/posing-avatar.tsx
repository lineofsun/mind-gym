"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Box3, Group, Mesh, MeshStandardMaterial, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { getPosePreset, nextPoseYaw } from "../../lib/posing/presets.ts";
import { createPoseRig } from "../../lib/posing/rig.ts";
import {
  applyCharacterToonMaterials,
  disposeCharacterModel,
} from "../../lib/characters/toon-material.ts";

export interface PosingAvatarProps {
  poseId?: string | null;
  color?: string;
  gender?: "male" | "female";
  npcId?: string;
  hideHead?: boolean;
  instant?: boolean;
  facing?: string;
  mirror?: boolean;
}
/** GLB 로딩 중에는 성인 크기 마네킹을 표시하지 않습니다. */
function useCharacterModel(id: string | undefined, color: string) {
  const [loaded, setLoaded] = useState<{ id: string; object: Group } | null>(
    null,
  );
  useEffect(() => {
    if (!id || !/^[a-z0-9_]+$/.test(id)) return;
    let cancelled = false;
    const controller = new AbortController();
    const url = `/models/characters/${id}/lod0.glb`;
    fetch(url, { method: "HEAD", signal: controller.signal })
      .then(async (response) => {
        if (
          !response.ok ||
          response.headers.get("content-type")?.includes("text/html")
        )
          return;
        const gltf = await new GLTFLoader()
          .setMeshoptDecoder(MeshoptDecoder)
          .loadAsync(url);
        if (cancelled) {
          disposeCharacterModel(gltf.scene);
          return;
        }
        setLoaded({ id, object: gltf.scene });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [id]);
  const model = useMemo(() => {
    if (!loaded || loaded.id !== id) return null;
    const object = clone(loaded.object);
    const bounds = new Box3().setFromObject(object),
      size = bounds.getSize(new Vector3());
    const heights: Record<string, number> = {
      trainer_lower: 1.78,
      trainer_upper: 1.79,
      trainer_free: 1.76,
      trainer_yoga: 1.65,
      visitor_base: 1.74,
    };
    let bakedBabySize = false;
    object.traverse((node) => {
      if (node.userData.body === "T16") bakedBabySize = true;
    });
    const factor = bakedBabySize
      ? 1
      : size.y > 0
        ? (heights[id ?? ""] ?? 1.78) / size.y
        : 1;
    object.scale.multiplyScalar(factor);
    object.position.set(
      (-(bounds.min.x + bounds.max.x) * factor) / 2,
      -bounds.min.y * factor,
      (-(bounds.min.z + bounds.max.z) * factor) / 2,
    );
    let hasPosingTop = false;
    object.traverse((child) => {
      if (
        child.name === "Posing_Top" ||
        child.userData.wardrobe_role === "posing_top"
      )
        hasPosingTop = true;
    });
    object.traverse((child) => {
      child.castShadow = false;
      child.receiveShadow = false;
      if (
        hasPosingTop &&
        (child.name === "Basic_Top" ||
          child.userData.wardrobe_role === "basic_top")
      )
        child.visible = false;
      if (
        child.name === "Posing_Top" ||
        child.userData.wardrobe_role === "posing_top"
      )
        child.visible = true;
      if (child instanceof Mesh) {
        const multiple = Array.isArray(child.material);
        const copies = (
          Array.isArray(child.material) ? child.material : [child.material]
        ).map((material) => {
          const copy = material.clone();
          if (
            copy instanceof MeshStandardMaterial &&
            !/trim/i.test(material.name) &&
            /shirt|tank|top|outfit|torso/i.test(
              `${child.name} ${material.name}`,
            )
          )
            copy.color.set(color);
          return copy;
        });
        child.material = multiple ? copies : copies[0];
      }
    });
    applyCharacterToonMaterials(object);
    return object;
  }, [loaded, id, color]);
  useEffect(
    () => () => {
      model?.traverse((o) => {
        if (o instanceof Mesh)
          (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) =>
            m.dispose(),
          );
      });
    },
    [model],
  );
  useEffect(
    () => () => {
      if (loaded) disposeCharacterModel(loaded.object);
    },
    [loaded],
  );
  return model;
}

export function PosingAvatar({
  poseId = null,
  color = "#4bb9ca",
  npcId,
  instant = false,
  facing,
  mirror = false,
}: PosingAvatarProps) {
  const root = useRef<Group>(null);
  const model = useCharacterModel(npcId ?? "visitor_base", color);
  const rig = useMemo(() => (model ? createPoseRig(model) : null), [model]);
  const preset = useMemo(
    () => getPosePreset(poseId, { facing, mirror }),
    [poseId, facing, mirror],
  );
  const turn = useRef({ input: 0, target: 0 });
  useFrame((_, delta) => {
    if (!root.current) return;
    const speed = instant ? 1 : 1 - Math.exp(-12 * delta);
    if (turn.current.input !== preset.yaw) {
      turn.current.target = nextPoseYaw(
        turn.current.target,
        preset.yaw,
        !!facing,
      );
      turn.current.input = preset.yaw;
    }
    root.current.rotation.y +=
      (turn.current.target - root.current.rotation.y) * speed;
    const joints = [
      "leftArm",
      "rightArm",
      "leftForeArm",
      "rightForeArm",
      "leftThigh",
      "rightThigh",
    ] as const;
    for (const name of joints) {
      const joint = root.current.getObjectByName(name);
      if (joint) {
        const target = preset[name];
        joint.rotation.x += (target[0] - joint.rotation.x) * speed;
        joint.rotation.y += (target[1] - joint.rotation.y) * speed;
        joint.rotation.z += (target[2] - joint.rotation.z) * speed;
      }
    }
    rig?.apply(preset, speed);
  }, -0.6);
  return (
    <group ref={root} name="posing-avatar-rig">
      {model && <primitive object={model} />}
    </group>
  );
}

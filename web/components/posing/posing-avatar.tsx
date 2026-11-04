"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Box3, Group, Mesh, MeshStandardMaterial, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { getPosePreset, nextPoseYaw } from "../../lib/posing/presets.ts";
import { createPoseRig } from "../../lib/posing/rig.ts";
import type { PosingVector3 } from "../../lib/posing/types.ts";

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
const skin = "#e8bb97";
function Part({
  size,
  position = [0, 0, 0],
  color,
}: {
  size: PosingVector3;
  position?: PosingVector3;
  color: string;
}) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.92} />
    </mesh>
  );
}

/** 존재하는 GLB만 시도하고, 로드 실패·부재 시 같은 관절 프리셋의 마네킹을 유지합니다. */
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
          gltf.scene.traverse((o) => {
            if (o instanceof Mesh) {
              o.geometry.dispose();
              (Array.isArray(o.material) ? o.material : [o.material]).forEach(
                (m) => m.dispose(),
              );
            }
          });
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
    const factor = size.y > 0 ? 1.78 / size.y : 1;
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
      loaded?.object.traverse((o) => {
        if (o instanceof Mesh) {
          o.geometry.dispose();
          (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) =>
            m.dispose(),
          );
        }
      });
    },
    [loaded],
  );
  return model;
}

export function PosingAvatar({
  poseId = null,
  color = "#4bb9ca",
  gender = "male",
  npcId,
  hideHead = false,
  instant = false,
  facing,
  mirror = false,
}: PosingAvatarProps) {
  const root = useRef<Group>(null);
  const model = useCharacterModel(npcId, color);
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
  const shoulder =
    gender === "female" ? 0.22 : npcId === "trainer_free" ? 0.3 : 0.26;
  return (
    <group ref={root} name="posing-avatar-rig">
      {model ? (
        <primitive object={model} />
      ) : (
        <group name="posing-mannequin">
          <Part
            size={[shoulder * 2, 0.47, 0.27]}
            position={[0, 1.24, 0]}
            color={color}
          />
          <Part
            size={[0.34, 0.22, 0.24]}
            position={[0, 0.91, 0]}
            color="#263f55"
          />
          <group name="posing-head" visible={!hideHead}>
            <Part
              size={[0.12, 0.12, 0.12]}
              position={[0, 1.53, 0]}
              color={skin}
            />
            <mesh position={[0, 1.7, 0]}>
              <sphereGeometry args={[0.16, 10, 8]} />
              <meshStandardMaterial color={skin} roughness={0.9} />
            </mesh>
            <Part
              size={[0.065, 0.04, 0.04]}
              position={[0, 1.69, 0.155]}
              color="#b57c60"
            />
            {gender === "female" && (
              <mesh position={[0, 1.72, -0.12]}>
                <sphereGeometry args={[0.11, 8, 6]} />
                <meshStandardMaterial color="#42312e" />
              </mesh>
            )}
          </group>
          {([1, -1] as const).map((side) => (
            <group key={side}>
              <group
                name={side === 1 ? "leftArm" : "rightArm"}
                position={[side * shoulder, 1.42, 0]}
              >
                <Part
                  size={[0.15, 0.28, 0.16]}
                  position={[0, -0.14, 0]}
                  color={skin}
                />
                <group
                  name={side === 1 ? "leftForeArm" : "rightForeArm"}
                  position={[0, -0.28, 0]}
                >
                  <Part
                    size={[0.12, 0.26, 0.13]}
                    position={[0, -0.13, 0]}
                    color={skin}
                  />
                  <Part
                    size={[0.12, 0.11, 0.12]}
                    position={[0, -0.29, 0]}
                    color={skin}
                  />
                </group>
              </group>
              <group
                name={side === 1 ? "leftThigh" : "rightThigh"}
                position={[side * 0.12, 0.83, 0]}
              >
                <Part
                  size={[npcId === "trainer_lower" ? 0.24 : 0.19, 0.37, 0.21]}
                  position={[0, -0.18, 0]}
                  color="#263f55"
                />
                <Part
                  size={[0.14, 0.34, 0.15]}
                  position={[0, -0.52, 0]}
                  color={skin}
                />
                <Part
                  size={[0.17, 0.1, 0.29]}
                  position={[0, -0.73, 0.06]}
                  color="#e8eff4"
                />
              </group>
            </group>
          ))}
        </group>
      )}
    </group>
  );
}

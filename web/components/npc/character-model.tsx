"use client";
import { useEffect, useState } from "react";
import { useFrame } from "@react-three/fiber";
import {
  AnimationMixer,
  DataTexture,
  LoopOnce,
  LoopRepeat,
  Mesh,
  MeshToonMaterial,
  NearestFilter,
  RGBAFormat,
  type MeshStandardMaterial,
} from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { animationFor } from "@/lib/npc/anim-contract";
import type { NpcId, NpcState } from "@/lib/npc/types";
import { NpcMannequin } from "./mannequin";
import { useWorldValue } from "../world/world-context";

function LoadedCharacter({
  model,
  state,
  id,
}: {
  model: GLTF;
  state: NpcState;
  id: NpcId;
}) {
  const [mixer] = useState(() => new AnimationMixer(model.scene));
  useEffect(() => {
    const name = animationFor(
      id,
      state,
      model.animations.map((c) => c.name),
    );
    const clip = model.animations.find((c) => c.name === name);
    mixer.stopAllAction();
    const action = clip ? mixer.clipAction(clip).reset() : null;
    if (action) {
      action.setLoop(
        clip!.name === "wave" ? LoopOnce : LoopRepeat,
        clip!.name === "wave" ? 1 : Infinity,
      );
      action.clampWhenFinished = true;
      action.fadeIn(0.2).play();
    }
    model.scene.traverse((node) => {
      if (node.name === "Zipup" || node.userData.wardrobe_role === "zipup")
        node.visible = state !== "Class";
      if (node.name === "Basic_Top") node.visible = true;
      if (node.name === "Posing_Top") node.visible = false;
    });
    return () => {
      action?.stop();
    };
  }, [id, mixer, model, state]);
  useEffect(
    () => () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(model.scene);
    },
    [mixer, model],
  );
  useFrame((_, dt) => mixer.update(Math.min(dt, 0.1)));
  return <primitive object={model.scene} />;
}
export function NpcCharacter({ id, state }: { id: NpcId; state: NpcState }) {
  const low = useWorldValue((s) => s.quality === "low");
  return (
    <CharacterAsset key={`${id}:${low}`} id={id} state={state} low={low} />
  );
}
function disposeModel(model: GLTF) {
  model.scene.traverse((node) => {
    if (node instanceof Mesh) {
      node.geometry.dispose();
      const materials = Array.isArray(node.material)
        ? node.material
        : [node.material];
      materials.forEach((m) => m.dispose());
    }
  });
}
function CharacterAsset({
  id,
  state,
  low,
}: {
  id: NpcId;
  state: NpcState;
  low: boolean;
}) {
  const [model, setModel] = useState<GLTF | null>(null);
  useEffect(() => {
    if (id.startsWith("ai_")) return;
    let live = true;
    const abort = new AbortController();
    let loaded: GLTF | null = null;
    const gradient = new DataTexture(
      new Uint8Array([90, 90, 90, 255, 170, 170, 170, 255, 255, 255, 255, 255]),
      3,
      1,
      RGBAFormat,
    );
    gradient.minFilter = NearestFilter;
    gradient.magFilter = NearestFilter;
    gradient.needsUpdate = true;
    const load = async () => {
      const lods = low ? [1, 0] : [0];
      for (const lod of lods) {
        const url = `/models/characters/${id}/lod${lod}.glb`;
        const response = await fetch(url, {
          method: "HEAD",
          signal: abort.signal,
        });
        if (!response.ok || !live) continue;
        const gltf = await new GLTFLoader()
          .setMeshoptDecoder(MeshoptDecoder)
          .loadAsync(url);
        if (!live) {
          disposeModel(gltf);
          return;
        }
        loaded = gltf;
        gltf.scene.traverse((node) => {
          if (node instanceof Mesh) {
            const originals = Array.isArray(node.material)
              ? node.material
              : [node.material];
            const materials = originals.map(
              (original: MeshStandardMaterial) => {
                const toon = new MeshToonMaterial({
                  color: original.color,
                  gradientMap: gradient,
                  side: original.side,
                });
                original.dispose();
                return toon;
              },
            );
            node.material = Array.isArray(node.material)
              ? materials
              : materials[0];
            node.castShadow = false;
            node.receiveShadow = false;
          }
        });
        if (live) setModel(gltf);
        return;
      }
    };
    void load().catch(() => {
      /* Missing / invalid assets retain the working mannequin. */
    });
    return () => {
      live = false;
      abort.abort();
      gradient.dispose();
      if (loaded) disposeModel(loaded);
    };
  }, [id, low]);
  const needsPlaceholder =
    model &&
    (state === "Class" || state === "Demonstrate") &&
    !animationFor(
      id,
      state,
      model.animations.map((c) => c.name),
      false,
    );
  return model && !needsPlaceholder ? (
    <LoadedCharacter model={model} id={id} state={state} />
  ) : (
    <NpcMannequin id={id} state={state} seated={state === "Class"} />
  );
}

"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import {
  AnimationMixer,
  CanvasTexture,
  Group,
  Mesh,
  SRGBColorSpace,
} from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { NpcMannequin } from "../npc/mannequin";
import { useWorldValue } from "./world-context";
import type { WorldCanvasProps } from "@/lib/world/types";
import { applyCharacterToonMaterials } from "@/lib/characters/toon-material";

function dispose(model: GLTF) {
  model.scene.traverse((node) => {
    if (node instanceof Mesh) {
      node.geometry.dispose();
      (Array.isArray(node.material) ? node.material : [node.material]).forEach(
        (m) => m.dispose(),
      );
    }
  });
}

export function VisitorAvatar({
  nickname = "방문자",
  gender = "male",
}: WorldCanvasProps) {
  const low = useWorldValue((s) => s.quality === "low");
  return (
    <VisitorModel
      key={`${gender}:${low}`}
      nickname={nickname}
      gender={gender}
      low={low}
    />
  );
}
function VisitorModel({
  nickname,
  gender,
  low,
}: {
  nickname: string;
  gender: string;
  low: boolean;
}) {
  const root = useRef<Group>(null);
  const moving = useWorldValue((s) => s.moving);
  const view = useWorldValue((s) => s.view);
  const [model, setModel] = useState<GLTF | null>(null);
  const mixer = useRef<AnimationMixer | null>(null);
  const nameTexture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 80;
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#17222d";
    context.beginPath();
    context.roundRect(0, 0, 512, 80, 35);
    context.fill();
    context.font = "500 32px sans-serif";
    context.textAlign = "center";
    context.fillStyle = "#f2f5f7";
    context.fillText(`나 · ${nickname}`, 256, 51, 470);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  }, [nickname]);
  useEffect(() => () => nameTexture.dispose(), [nameTexture]);
  useEffect(() => {
    let active = true;
    let loaded: GLTF | null = null;
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    void loader
      .loadAsync(`/models/characters/visitor_${gender}/lod${low ? 1 : 0}.glb`)
      .then((asset) => {
        if (!active) return dispose(asset);
        loaded = asset;
        applyCharacterToonMaterials(asset.scene);
        setModel(asset);
      })
      .catch(() => {
        /* 에셋 오류 시 마네킹으로 계속 둘러봅니다. */
      });
    return () => {
      active = false;
      if (loaded) dispose(loaded);
    };
  }, [gender, low]);
  useEffect(() => {
    root.current?.traverse((node) => node.layers.set(1));
    if (!model) return;
    const animation = new AnimationMixer(model.scene);
    mixer.current = animation;
    return () => {
      animation.stopAllAction();
      animation.uncacheRoot(model.scene);
      mixer.current = null;
    };
  }, [model]);
  useEffect(() => {
    if (!model || !mixer.current) return;
    const clip = model.animations.find(
      (a) => a.name === (moving ? "walk" : "idle"),
    );
    const action = clip
      ? mixer.current.clipAction(clip).reset().fadeIn(0.15).play()
      : null;
    return () => {
      action?.fadeOut(0.15);
    };
  }, [model, moving]);
  useFrame((_, delta) => mixer.current?.update(Math.min(delta, 0.1)));
  return (
    <group ref={root}>
      {model ? (
        <primitive object={model.scene} />
      ) : (
        <NpcMannequin id="visitor" state={moving ? "Wander" : "Idle"} />
      )}
      {view === "third" && (
        <sprite position={[0, 1.95, 0]} scale={[0.65, 0.11, 1]}>
          <spriteMaterial map={nameTexture} transparent depthWrite={false} />
        </sprite>
      )}
    </group>
  );
}

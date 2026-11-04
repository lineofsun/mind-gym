"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  AnimationMixer,
  CanvasTexture,
  Group,
  SRGBColorSpace,
  LinearFilter,
  LinearMipmapLinearFilter,
} from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { useWorldValue } from "./world-context";
import { BABY_VISITOR_LABEL_Y } from "@/lib/characters/baby-dimensions";
import type { WorldCanvasProps } from "@/lib/world/types";
import {
  applyCharacterToonMaterials,
  disposeCharacterModel,
} from "@/lib/characters/toon-material";

function dispose(model: GLTF) {
  disposeCharacterModel(model.scene);
}

export function VisitorAvatar({ nickname = "방문자" }: WorldCanvasProps) {
  const low = useWorldValue((s) => s.quality === "low");
  return <VisitorModel key={String(low)} nickname={nickname} low={low} />;
}
function VisitorModel({ nickname, low }: { nickname: string; low: boolean }) {
  const gl = useThree((s) => s.gl);
  const root = useRef<Group>(null);
  const moving = useWorldValue((s) => s.moving);
  const view = useWorldValue((s) => s.view);
  const [model, setModel] = useState<GLTF | null>(null);
  const mixer = useRef<AnimationMixer | null>(null);
  const nameTexture = useMemo(() => {
    const canvas = document.createElement("canvas");
    const scale = 2 * Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    canvas.width = 512 * scale;
    canvas.height = 80 * scale;
    const context = canvas.getContext("2d")!;
    context.scale(scale, scale);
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
    texture.generateMipmaps = true;
    texture.minFilter = LinearMipmapLinearFilter;
    texture.magFilter = LinearFilter;
    texture.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    return texture;
  }, [gl, nickname]);
  useEffect(() => () => nameTexture.dispose(), [nameTexture]);
  useEffect(() => {
    let active = true;
    let loaded: GLTF | null = null;
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    void loader
      .loadAsync(`/models/characters/visitor_base/lod${low ? 1 : 0}.glb`)
      .then((asset) => {
        if (!active) return dispose(asset);
        loaded = asset;
        applyCharacterToonMaterials(asset.scene);
        setModel(asset);
      })
      .catch(() => {
        /* 로딩·오류 중에는 성인 크기 폴백을 표시하지 않습니다. */
      });
    return () => {
      active = false;
      if (loaded) dispose(loaded);
    };
  }, [low]);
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
      {model && <primitive object={model.scene} />}
      {view === "third" && (
        <sprite position={[0, BABY_VISITOR_LABEL_Y, 0]} scale={[0.65, 0.11, 1]}>
          <spriteMaterial
            map={nameTexture}
            toneMapped={false}
            transparent
            depthWrite={false}
          />
        </sprite>
      )}
    </group>
  );
}

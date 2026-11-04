"use client";
import { InteriorFloors, useInteriorWall } from "./interior/surfaces";
import { InteriorFixtures } from "./interior/fixtures";
import { InteriorSigns } from "./interior/signage";
import { InteriorArtworks } from "./interior/artworks";
import { InteriorDaylight } from "./interior/daylight";
import { interiorWalls } from "./interior/walls";
import { WorldMaterial } from "./world-material";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  CanvasTexture,
  Object3D,
  SRGBColorSpace,
  Sprite,
  Vector3,
} from "three";
import { layout } from "@/lib/world/layout";
import type { Vec3 } from "@/lib/world/types";
import { useWorldValue } from "./world-context";
import { StaticBoxes, type StaticBox } from "./static-boxes";

const frames: StaticBox[] = [
  ...Array.from({ length: 17 }, (_, i) => ({
    position: [i * 2, layout.building.ceiling / 2, 0.02] as Vec3,
    size: [0.06, layout.building.ceiling, 0.08] as Vec3,
    color: "#64727d",
  })),
  ...Array.from({ length: 11 }, (_, i) => ({
    position: [0.02, layout.building.ceiling / 2, i * 2] as Vec3,
    size: [0.08, layout.building.ceiling, 0.06] as Vec3,
    color: "#64727d",
  })),
];
const lines: StaticBox[] = layout.zones.flatMap((zone) =>
  zone.polygon.map((a, i) => {
    const b = zone.polygon[(i + 1) % 4];
    return {
      position: [(a[0] + b[0]) / 2, 0.022, (a[1] + b[1]) / 2] as Vec3,
      size: [Math.hypot(b[0] - a[0], b[1] - a[1]), 0.02, 0.035] as Vec3,
      rotation: -Math.atan2(b[1] - a[1], b[0] - a[0]),
      color: zone.color,
    };
  }),
);
const city: StaticBox[] = [
  ...Array.from({ length: 18 }, (_, i) => {
    const h = 5 + ((i * 7) % 14);
    return {
      position: [-20 + i * 4.4, h / 2 - 3, -10 - (i % 3) * 4] as Vec3,
      size: [2.6, h, 3.2] as Vec3,
      color: i % 2 ? "#506e7e" : "#6b8491",
    };
  }),
  ...Array.from({ length: 8 }, (_, i) => {
    const h = 5 + ((i * 3) % 12);
    return {
      position: [-10 - (i % 2) * 5, h / 2 - 3, i * 4] as Vec3,
      size: [3, h, 2.5] as Vec3,
      color: "#557180",
    };
  }),
];

export function Sign({
  text,
  subtitle,
  color,
  position,
  width = 3.4,
}: {
  text: string;
  subtitle: string;
  color: string;
  position: Vec3;
  width?: number;
}) {
  const sprite = useRef<Sprite>(null);
  const target = useRef(new Vector3(...position));
  const view = useWorldValue((s) => s.view);
  useFrame(({ camera }) => {
    if (sprite.current)
      sprite.current.visible =
        view === "dollhouse" ||
        camera.position.distanceTo(target.current) <= 12;
  });
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = 192;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#151d26";
    ctx.fillRect(0, 0, 768, 192);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 12, 192);
    ctx.fillStyle = "#f3f7fa";
    ctx.font = "600 43px sans-serif";
    ctx.fillText(text, 34, 82, 700);
    ctx.fillStyle = "#b5c2ce";
    ctx.font = "25px sans-serif";
    ctx.fillText(subtitle, 36, 138, 700);
    const t = new CanvasTexture(canvas);
    t.colorSpace = SRGBColorSpace;
    return t;
  }, [text, subtitle, color]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <sprite ref={sprite} position={position} scale={[width, width / 4, 1]}>
      <spriteMaterial map={texture} toneMapped={false} depthTest />
    </sprite>
  );
}
export function Building() {
  const view = useWorldValue((s) => s.view);
  const flying = useWorldValue((s) => s.flying);
  const inPosingRoom = useWorldValue(
    (s) => s.position[0] >= 24.5 && s.position[2] >= 17.3,
  );
  const wall = useInteriorWall();
  // 입장 카메라가 천장 위에서 내려오는 동안 내부 배치를 가리지 않습니다.
  const overview = view === "dollhouse" || flying;
  const solidWalls = useMemo(() => interiorWalls(overview, false), [overview]);
  const glassWalls = useMemo(() => interiorWalls(overview, true), [overview]);
  const stageTarget = useMemo(() => {
    const target = new Object3D();
    target.position.set(29.4, 0, 18.65);
    return target;
  }, []);
  return (
    <group name="building-shell">
      {!overview && <InteriorDaylight />}
      <mesh position={[16, -0.17, 10]} receiveShadow>
        <boxGeometry args={[32.2, 0.3, 20.2]} />
        <WorldMaterial color="#1b242d" roughness={0.9} />
      </mesh>
      <InteriorFloors />
      <InteriorSigns overview={overview} />
      <InteriorArtworks />
      <StaticBoxes boxes={lines} unlit />
      <StaticBoxes boxes={frames} />
      <StaticBoxes
        boxes={solidWalls}
        tileSize={3}
        material={{
          map: wall.color,
          normalMap: wall.normal,
          normalScale: [0.18, 0.18],
          roughness: 0.9,
          metalness: 0,
        }}
      />
      <StaticBoxes
        boxes={glassWalls}
        material={{
          transparent: true,
          opacity: 0.1,
          depthWrite: false,
          roughness: 0.12,
          metalness: 0.05,
        }}
      />
      {!overview && (
        <mesh position={[16, layout.building.ceiling + 0.05, 10]}>
          <boxGeometry args={[32, 0.1, 20]} />
          <WorldMaterial color="#263139" roughness={0.95} />
        </mesh>
      )}
      <InteriorFixtures overview={overview} />
      <mesh position={[5, layout.building.ceiling - 0.45, 13]}>
        <boxGeometry args={[6, 0.035, 0.12]} />
        <meshBasicMaterial color="#ffd7a1" />
      </mesh>
      <pointLight
        position={[4, layout.building.ceiling - 0.9, 13]}
        intensity={18}
        distance={7}
        color="#ffd2a0"
        decay={2}
      />
      <primitive object={stageTarget} />
      {/* 조명 개수를 고정해 포징룸 진입 때 모든 실내 셰이더를 다시 컴파일하지 않습니다. */}
      <pointLight
        position={[29.4, 2.9, 19.1]}
        intensity={inPosingRoom ? 5 : 0}
        distance={5}
        decay={2}
        castShadow={false}
      />
      <spotLight
        position={[29.4, layout.building.ceiling - 0.3, 18.65]}
        target={stageTarget}
        intensity={30}
        distance={6}
        angle={0.7}
        penumbra={0.5}
        color="#ffe4b8"
      />
    </group>
  );
}
/** 원본 사진이나 상표를 사용하지 않는 시티뷰 블록아웃 자리. */
export function CityBackdrop() {
  return (
    <group name="city-placeholder">
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[16, -0.38, 8]}>
        <planeGeometry args={[180, 180]} />
        <meshBasicMaterial color="#233741" />
      </mesh>
      <StaticBoxes boxes={city} />
    </group>
  );
}

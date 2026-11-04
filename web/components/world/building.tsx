"use client";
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
    position: [i * 2, 2.1, 0.02] as Vec3,
    size: [0.06, 4.2, 0.08] as Vec3,
    color: "#64727d",
  })),
  ...Array.from({ length: 11 }, (_, i) => ({
    position: [0.02, 2.1, i * 2] as Vec3,
    size: [0.08, 4.2, 0.06] as Vec3,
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
const wood: StaticBox[] = Array.from({ length: 15 }, (_, i) => ({
  position: [0.4 + i * 0.65, 0.02, 13],
  size: [0.015, 0.01, 5.8],
  color: "#7b654e",
}));
const beams: StaticBox[] = Array.from({ length: 6 }, (_, i) => ({
  position: [2 + i * 5.5, 4.04, 10],
  size: [0.14, 0.28, 20],
  color: "#1b252d",
}));
const leds: StaticBox[] = Array.from({ length: 6 }, (_, i) => ({
  position: [2.3 + i * 5.5, 3.87, 10],
  size: [0.05, 0.025, 18],
  color: "#e5f2ed",
}));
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
  // 입장 카메라가 천장 위에서 내려오는 동안 내부 배치를 가리지 않습니다.
  const overview = view === "dollhouse" || flying;
  const stageTarget = useMemo(() => {
    const target = new Object3D();
    target.position.set(29.4, 0, 18.65);
    return target;
  }, []);
  return (
    <group name="building-shell">
      <mesh position={[16, -0.17, 10]} receiveShadow>
        <boxGeometry args={[32.2, 0.3, 20.2]} />
        <WorldMaterial color="#1b242d" roughness={0.9} />
      </mesh>
      {layout.zones.map((zone) => {
        const p = zone.polygon,
          w = p[2][0] - p[0][0],
          d = p[2][1] - p[0][1];
        return (
          <group key={zone.id}>
            <mesh
              userData={{ floor: true }}
              rotation={[-Math.PI / 2, 0, 0]}
              position={[p[0][0] + w / 2, 0.005, p[0][1] + d / 2]}
              receiveShadow
            >
              <planeGeometry args={[w, d]} />
              <WorldMaterial
                color={
                  zone.surface === "wood"
                    ? "#a18460"
                    : zone.id === "posing"
                      ? "#29282b"
                      : zone.id === "reception"
                        ? "#57616a"
                        : "#303a43"
                }
                roughness={0.94}
              />
            </mesh>
            {zone.id !== "office" && (
              <Sign
                text={zone.nameKo}
                subtitle={zone.nameEn}
                color={zone.color}
                position={[
                  p[0][0] + w / 2,
                  overview ? 2 : 3.15,
                  p[0][1] + (d > 6 ? 7.5 : d / 2),
                ]}
                width={zone.id === "posing" ? 3.7 : 3.4}
              />
            )}
          </group>
        );
      })}
      <StaticBoxes boxes={lines} unlit />
      <StaticBoxes boxes={frames} />
      <StaticBoxes boxes={wood} unlit />
      {layout.walls.map((wall) => {
        const isCut =
          overview &&
          (wall.id.startsWith("south") ||
            wall.id === "east" ||
            wall.id.startsWith("posing"));
        const height = isCut ? 0.35 : wall.height;
        return (
          <mesh
            key={wall.id}
            position={[
              (wall.from[0] + wall.to[0]) / 2,
              height / 2,
              (wall.from[1] + wall.to[1]) / 2,
            ]}
            rotation={[
              0,
              -Math.atan2(wall.to[1] - wall.from[1], wall.to[0] - wall.from[0]),
              0,
            ]}
          >
            <boxGeometry
              args={[
                Math.hypot(
                  wall.to[0] - wall.from[0],
                  wall.to[1] - wall.from[1],
                ),
                height,
                wall.thickness,
              ]}
            />
            <WorldMaterial
              color={wall.material === "glass" ? "#a5ced8" : "#687984"}
              transparent={wall.material === "glass"}
              opacity={wall.material === "glass" ? 0.15 : 1}
              depthWrite={wall.material !== "glass"}
              roughness={wall.material === "glass" ? 0.1 : 0.85}
              metalness={0.2}
            />
          </mesh>
        );
      })}
      {!overview && (
        <group name="exposed-ceiling">
          <mesh position={[16, 4.25, 10]}>
            <boxGeometry args={[32, 0.1, 20]} />
            <WorldMaterial color="#45545e" />
          </mesh>
          <StaticBoxes boxes={beams} />
          <StaticBoxes boxes={leds} unlit />
        </group>
      )}
      <mesh position={[5, 3.75, 13]}>
        <boxGeometry args={[6, 0.035, 0.12]} />
        <meshBasicMaterial color="#ffd7a1" />
      </mesh>
      <pointLight
        position={[4, 3.3, 13]}
        intensity={18}
        distance={7}
        color="#ffd2a0"
        decay={2}
      />
      <primitive object={stageTarget} />
      <spotLight
        position={[29.4, 3.9, 18.65]}
        target={stageTarget}
        intensity={30}
        distance={5}
        angle={0.7}
        penumbra={0.5}
        color="#ffe4b8"
      />
      <Sign
        text="처음이어도 괜찮아요"
        subtitle="MIND GYM"
        color="#7c5cff"
        position={[17.5, 2.55, 18.7]}
        width={3.4}
      />
      <Sign
        text="헐크호건의 요가·명상"
        subtitle="천천히, 나의 호흡으로"
        color="#8fbf9f"
        position={[4, 2.7, 12.5]}
        width={3.2}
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

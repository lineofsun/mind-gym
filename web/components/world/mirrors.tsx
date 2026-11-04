"use client";
import { WorldMaterial } from "./world-material";
/* eslint-disable react-hooks/immutability -- Reflector는 React 상태가 아닌 Three 렌더 자원이며 렌더 콜백에서 다른 거울의 재귀 반사를 차단합니다. */
import { useEffect, useMemo } from "react";
import { CubeTexture, PlaneGeometry, SRGBColorSpace } from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { layout } from "@/lib/world/layout";
import { QUALITY_PRESETS } from "@/lib/world/quality";
import { useWorldValue } from "./world-context";

export function Mirrors() {
  const quality = useWorldValue((s) => s.quality),
    zone = useWorldValue((s) => s.zone),
    view = useWorldValue((s) => s.view);
  const resolution = QUALITY_PRESETS[quality].mirrorResolution;
  const staticCube = useMemo(() => {
    const faces = Array.from({ length: 6 }, (_, i) => {
      const c = document.createElement("canvas");
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext("2d")!;
      const gradient = ctx.createLinearGradient(0, 0, 0, 128);
      gradient.addColorStop(0, "#9cafb7");
      gradient.addColorStop(0.5, i % 2 ? "#3f5666" : "#607685");
      gradient.addColorStop(1, "#222a32");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = "#a9b8bd";
      ctx.fillRect(16, 12, 3, 88);
      ctx.fillRect(90, 12, 3, 88);
      return c;
    });
    const texture = new CubeTexture(faces);
    texture.colorSpace = SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  }, []);
  useEffect(() => () => staticCube.dispose(), [staticCube]);
  const mirrors = useMemo(
    () =>
      layout.mirrors.map((m) => {
        const width = Math.hypot(m.to[0] - m.from[0], m.to[1] - m.from[1]);
        const geometry = new PlaneGeometry(width, m.height);
        const mirror = new Reflector(geometry, {
          textureWidth: resolution || 128,
          textureHeight: resolution || 128,
          color: 0xbac8ce,
          clipBias: 0.003,
        });
        mirror.position.set(
          (m.from[0] + m.to[0]) / 2,
          m.bottom + m.height / 2,
          (m.from[1] + m.to[1]) / 2,
        );
        mirror.rotation.y =
          m.facing === "east"
            ? Math.PI / 2
            : m.facing === "west"
              ? -Math.PI / 2
              : 0;
        mirror.userData.zone = m.zone;
        return mirror;
      }),
    [resolution],
  );
  useEffect(() => {
    for (const mirror of mirrors) {
      const render = mirror.onBeforeRender.bind(mirror);
      mirror.onBeforeRender = (
        renderer,
        scene,
        camera,
        geometry,
        material,
        group,
      ) => {
        const visible = mirrors.map((m) => m.visible);
        for (const other of mirrors)
          if (other !== mirror) other.visible = false;
        mirror.getReflectionCamera(camera).layers.enable(1);
        try {
          render(renderer, scene, camera, geometry, material, group);
        } finally {
          mirrors.forEach((m, i) => {
            m.visible = visible[i];
          });
        }
      };
    }
    return () =>
      mirrors.forEach((m) => {
        m.geometry.dispose();
        m.dispose();
      });
  }, [mirrors]);
  return (
    <group name="mirror-walls">
      {layout.mirrors.map((m, i) => {
        // Medium은 한 면만 갱신하고 나머지는 정적 반사로 유지합니다.
        const active =
          resolution > 0 &&
          view !== "dollhouse" &&
          zone === m.zone &&
          (quality === "high" ||
            m.id === "posing-north" ||
            m.zone !== "posing");
        return active ? (
          <primitive key={m.id} object={mirrors[i]} />
        ) : (
          <mesh
            key={m.id}
            position={mirrors[i].position}
            rotation={mirrors[i].rotation}
          >
            <planeGeometry
              args={[
                Math.hypot(m.to[0] - m.from[0], m.to[1] - m.from[1]),
                m.height,
              ]}
            />
            <WorldMaterial
              color="#b4c1c8"
              envMap={staticCube}
              metalness={1}
              roughness={0.18}
            />
          </mesh>
        );
      })}
    </group>
  );
}

"use client";
import { WorldMaterial } from "./world-material";
import type { ThreeElements } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { BoxGeometry, Color, Float32BufferAttribute, Matrix4 } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Vec3 } from "@/lib/world/types";
export interface StaticBox {
  position: Vec3;
  size: Vec3;
  color: string;
  rotation?: number;
}
/** 정적 건축 부재는 정점 색상을 가진 메시 하나로 합쳐 드로우콜을 줄입니다. */
export function StaticBoxes({
  boxes,
  unlit = false,
  material,
  tileSize,
}: {
  boxes: StaticBox[];
  unlit?: boolean;
  material?: ThreeElements["meshStandardMaterial"];
  tileSize?: number;
}) {
  const geometry = useMemo(() => {
    const pieces = boxes.map((b) => {
      const g = new BoxGeometry(...b.size);
      if (b.rotation) g.applyMatrix4(new Matrix4().makeRotationY(b.rotation));
      g.translate(...b.position);
      if (tileSize) {
        const p = g.attributes.position,
          n = g.attributes.normal,
          uv = g.attributes.uv;
        for (let i = 0; i < p.count; i++) {
          const u = Math.abs(n.getX(i)) > 0.5 ? p.getZ(i) : p.getX(i);
          const v = Math.abs(n.getY(i)) > 0.5 ? p.getZ(i) : p.getY(i);
          uv.setXY(i, u / tileSize, v / tileSize);
        }
      }
      const color = new Color(b.color);
      const colors = [];
      for (let i = 0; i < g.attributes.position.count; i++)
        colors.push(color.r, color.g, color.b);
      g.setAttribute("color", new Float32BufferAttribute(colors, 3));
      return g;
    });
    const merged = mergeGeometries(pieces);
    pieces.forEach((g) => g.dispose());
    return merged;
  }, [boxes, tileSize]);
  useEffect(() => () => geometry?.dispose(), [geometry]);
  return geometry ? (
    <mesh geometry={geometry}>
      {unlit ? (
        <meshBasicMaterial vertexColors toneMapped={false} />
      ) : (
        <WorldMaterial
          vertexColors
          roughness={0.85}
          metalness={0.12}
          {...material}
        />
      )}
    </mesh>
  ) : null;
}

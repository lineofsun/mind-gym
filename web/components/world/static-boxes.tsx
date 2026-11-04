"use client";
import { WorldMaterial } from "./world-material";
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
}: {
  boxes: StaticBox[];
  unlit?: boolean;
}) {
  const geometry = useMemo(() => {
    const pieces = boxes.map((b) => {
      const g = new BoxGeometry(...b.size);
      if (b.rotation) g.applyMatrix4(new Matrix4().makeRotationY(b.rotation));
      g.translate(...b.position);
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
  }, [boxes]);
  useEffect(() => () => geometry?.dispose(), [geometry]);
  return geometry ? (
    <mesh geometry={geometry}>
      {unlit ? (
        <meshBasicMaterial vertexColors />
      ) : (
        <WorldMaterial vertexColors roughness={0.85} metalness={0.12} />
      )}
    </mesh>
  ) : null;
}

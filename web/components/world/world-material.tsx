"use client";
import type { ThreeElements } from "@react-three/fiber";
import { useWorldValue } from "./world-context";

/** Low에서는 픽셀마다 계산하는 PBR 대신 가벼운 정점 조명을 사용합니다. */
export function WorldMaterial(props: ThreeElements["meshStandardMaterial"]) {
  const quality = useWorldValue((s) => s.quality);
  return quality === "low" ? (
    <meshLambertMaterial
      color={props.color}
      map={props.map}
      alphaMap={props.alphaMap}
      emissive={props.emissive}
      emissiveIntensity={props.emissiveIntensity}
      emissiveMap={props.emissiveMap}
      side={props.side}
      toneMapped={props.toneMapped}
      vertexColors={props.vertexColors}
      transparent={props.transparent}
      opacity={props.opacity}
      depthWrite={props.depthWrite}
      depthTest={props.depthTest}
      envMap={props.envMap}
      reflectivity={0.45}
    />
  ) : (
    <meshStandardMaterial {...props} />
  );
}

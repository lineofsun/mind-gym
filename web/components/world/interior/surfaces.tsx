"use client";
import { useEffect, useMemo } from "react";
import { useLoader } from "@react-three/fiber";
import {
  Color,
  Float32BufferAttribute,
  PlaneGeometry,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { layout } from "@/lib/world/layout";
import { WorldMaterial } from "../world-material";

class InteriorTextureLoader extends TextureLoader {
  override load(...args: Parameters<TextureLoader["load"]>) {
    const texture = super.load(...args);
    texture.wrapS = texture.wrapT = RepeatWrapping;
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }
}

class InteriorDataTextureLoader extends TextureLoader {
  override load(...args: Parameters<TextureLoader["load"]>) {
    const texture = super.load(...args);
    texture.wrapS = texture.wrapT = RepeatWrapping;
    texture.anisotropy = 4;
    return texture;
  }
}

export function useInteriorTiles() {
  return useLoader(InteriorTextureLoader, [
    "/textures/interior/rubber-tiles-color-1k.webp",
    "/textures/interior/wood-floor-color-1k.webp",
    "/textures/interior/turf-fibers-1k.webp",
  ]);
}

export function useInteriorWall() {
  const color = useLoader(
    InteriorTextureLoader,
    "/textures/interior/painted-wall-color-1k.webp",
  );
  const normal = useLoader(
    InteriorDataTextureLoader,
    "/textures/interior/painted-wall-normal-1k.webp",
  );
  return { color, normal };
}

const floorColors: Record<string, string> = {
  cardio: "#7d9297",
  lower: "#8d8582",
  upper: "#7b8898",
  conditioning: "#8e897b",
  free: "#767c80",
  recovery: "#8a9490",
  locker: "#9b9d9a",
  reception: "#b0b4b1",
  office: "#9a9e9d",
  posing: "#555d63",
  yoga: "#e4d5b9",
};

/** UV를 미터 기준으로 만들고 구역 색을 정점에 담아 바닥 전체를 두 번만 그립니다. */
export function InteriorFloors() {
  const [rubber, wood, turf] = useInteriorTiles();
  const [rubberRough, rubberNormal, woodRough, woodNormal] = useLoader(
    InteriorDataTextureLoader,
    [
      "/textures/interior/rubber-tiles-rough-1k.webp",
      "/textures/interior/rubber-tiles-normal-1k.webp",
      "/textures/interior/wood-floor-rough-1k.webp",
      "/textures/interior/wood-floor-normal-1k.webp",
    ],
  );
  const geometries = useMemo(
    () =>
      [false, true].map((wooden) => {
        const pieces = layout.zones
          .filter((z) => (z.surface === "wood") === wooden)
          .map((z) => {
            const [x, z0] = z.polygon[0],
              width = z.polygon[2][0] - x,
              depth = z.polygon[2][1] - z0;
            const g = new PlaneGeometry(width, depth);
            g.rotateX(-Math.PI / 2);
            g.translate(x + width / 2, 0.006, z0 + depth / 2);
            const uv = g.attributes.uv,
              pos = g.attributes.position,
              colors = [];
            const color = new Color(floorColors[z.id] ?? "#8c9497");
            for (let i = 0; i < pos.count; i++) {
              uv.setXY(i, pos.getX(i) / 2, pos.getZ(i) / 2);
              colors.push(color.r, color.g, color.b);
            }
            g.setAttribute("color", new Float32BufferAttribute(colors, 3));
            return g;
          });
        const merged = mergeGeometries(pieces)!;
        pieces.forEach((g) => g.dispose());
        return merged;
      }),
    [],
  );
  useEffect(() => () => geometries.forEach((g) => g.dispose()), [geometries]);
  const track = useMemo(() => {
    const geometry = new PlaneGeometry(5.5, 3.9);
    const uv = geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, uv.getX(i) * 5.5, uv.getY(i) * 3.9);
    geometry.rotateX(-Math.PI / 2);
    geometry.translate(28.95, 0.013, 6.1);
    return geometry;
  }, []);
  useEffect(() => () => track.dispose(), [track]);
  return (
    <group name="interior-tiled-floors">
      {geometries.map((geometry, index) => (
        <mesh key={index} geometry={geometry} userData={{ floor: true }}>
          <WorldMaterial
            map={index ? wood : rubber}
            normalMap={index ? woodNormal : rubberNormal}
            normalScale={[0.28, 0.28]}
            roughnessMap={index ? woodRough : rubberRough}
            vertexColors
            roughness={index ? 0.82 : 0.96}
            metalness={0}
          />
        </mesh>
      ))}
      <mesh
        geometry={track}
        userData={{ floor: true }}
        name="conditioning-turf-track"
      >
        <WorldMaterial map={turf} color="#b8c6a7" roughness={1} metalness={0} />
      </mesh>
    </group>
  );
}

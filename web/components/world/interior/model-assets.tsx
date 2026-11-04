"use client";
import { useEffect, useMemo, useState } from "react";
import { type ThreeEvent } from "@react-three/fiber";
import {
  Box3,
  Float32BufferAttribute,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  type Raycaster,
  type Intersection,
  Vector3,
  type BufferGeometry,
} from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import manifest from "../../../public/models/interior/manifest.json";
import { layout } from "../../../lib/world/layout";
import { WorldMaterial } from "../world-material";
import { useWorld } from "../world-context";
import { interiorModelPlacements, type ModelPlacement } from "./model-layout";

const placements = interiorModelPlacements(layout, manifest.models);
const required = manifest.models.filter((asset) =>
  placements.some((p) => p.assetId === asset.id),
);
type Library = Map<string, GLTF>;
function disposeLibrary(library: Library) {
  library.forEach((gltf) =>
    gltf.scene.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      object.geometry.dispose();
      for (const material of Array.isArray(object.material)
        ? object.material
        : [object.material]) {
        if (material instanceof MeshStandardMaterial) {
          new Set([
            material.map,
            material.metalnessMap,
            material.roughnessMap,
            material.normalMap,
          ]).forEach((texture) => texture?.dispose());
        }
        material.dispose();
      }
    }),
  );
}
export function useInteriorModelLibrary() {
  const [library, setLibrary] = useState<Library>(() => new Map());
  useEffect(() => {
    let live = true,
      owned: Library | null = null;
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    Promise.all(
      required.map(async (asset) => {
        try {
          return [asset.id, await loader.loadAsync(asset.url)] as const;
        } catch {
          return null;
        } // 다운로드 실패 시 기존 장비 프록시를 계속 표시합니다.
      }),
    ).then((entries) => {
      const loaded = new Map(entries.filter((entry) => entry !== null));
      if (!live) {
        disposeLibrary(loaded);
        return;
      }
      owned = loaded;
      setLibrary(loaded);
    });
    return () => {
      live = false;
      if (owned) disposeLibrary(owned);
    };
  }, []);
  const replaced = useMemo(
    () =>
      new Set(
        placements
          .filter((p) => p.replacement && library.has(p.assetId))
          .map((p) => p.equipmentId),
      ),
    [library],
  );
  return { library, replaced };
}

/** T15 공통 팔레트로 정적 장비를 한 번에 그립니다. 삼각형 구간은 클릭 ID를 보존합니다. */
export function InteriorModelBatch({ library }: { library: Library }) {
  const { store } = useWorld();
  const data = useMemo(() => {
    if (!library.size) return null;
    const parts: BufferGeometry[] = [],
      ends: { end: number; id: string }[] = [];
    let triangles = 0,
      material: MeshStandardMaterial | null = null;
    const matrix = new Matrix4(),
      rotation = new Quaternion(),
      size = new Vector3();
    const append = (p: ModelPlacement) => {
      const gltf = library.get(p.assetId);
      if (!gltf) return;
      gltf.scene.updateMatrixWorld(true);
      const bounds = new Box3().setFromObject(gltf.scene),
        center = bounds.getCenter(new Vector3());
      rotation.setFromAxisAngle(new Vector3(0, 1, 0), p.rotationY);
      matrix.compose(
        new Vector3(...p.position),
        rotation,
        size.setScalar(p.scale),
      );
      gltf.scene.traverse((object) => {
        if (!(object instanceof Mesh)) return;
        const source = Array.isArray(object.material)
          ? object.material[0]
          : object.material;
        if (!(source instanceof MeshStandardMaterial)) return;
        material ??= source;
        const geometry = object.geometry.index
          ? object.geometry.toNonIndexed()
          : object.geometry.clone();
        // meshopt 정규화 정수 속성을 월드 좌표로 구울 때 먼저 float로 풀어야 범위가 잘리지 않습니다.
        for (const name of ["position", "normal", "uv"]) {
          const attribute = geometry.attributes[name];
          if (!attribute) continue;
          const values = new Float32Array(attribute.count * attribute.itemSize);
          for (let i = 0; i < attribute.count; i++) {
            values[i * attribute.itemSize] = attribute.getX(i);
            values[i * attribute.itemSize + 1] = attribute.getY(i);
            if (attribute.itemSize > 2)
              values[i * attribute.itemSize + 2] = attribute.getZ(i);
          }
          geometry.setAttribute(
            name,
            new Float32BufferAttribute(values, attribute.itemSize),
          );
        }
        geometry.applyMatrix4(object.matrixWorld);
        geometry.translate(-center.x, -bounds.min.y, -center.z);
        geometry.applyMatrix4(matrix);
        for (const name of Object.keys(geometry.attributes))
          if (!["position", "normal", "uv"].includes(name))
            geometry.deleteAttribute(name);
        geometry.clearGroups();
        parts.push(geometry);
        triangles += geometry.attributes.position.count / 3;
        ends.push({ end: triangles, id: p.equipmentId });
      });
    };
    placements.forEach(append);
    if (!parts.length) return null;
    const geometry = mergeGeometries(parts)!;
    parts.forEach((part) => part.dispose());
    geometry.computeBoundingSphere();
    return { geometry, material: material!, ends };
  }, [library]);
  useEffect(() => () => data?.geometry.dispose(), [data]);
  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;
    const host = window as unknown as Record<string, unknown>;
    host.__MIND_GYM_INTERIOR_QA__ = {
      snapshot: () => ({
        loaded: library.size,
        expected: required.length,
        placements: placements.length,
        replacedIds: placements
          .filter((p) => p.replacement && library.has(p.assetId))
          .map((p) => p.equipmentId),
        triangles: data ? data.geometry.attributes.position.count / 3 : 0,
      }),
    };
    return () => {
      delete host.__MIND_GYM_INTERIOR_QA__;
    };
  }, [library, data]);
  if (!data) return null;
  const rangeForFace = (face: number) => {
    let low = 0,
      high = data.ends.length - 1;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (face < data.ends[mid].end) high = mid;
      else low = mid + 1;
    }
    return low;
  };
  // 터치 컨트롤러도 기존 ids[instanceId] 계약을 쓰므로 병합 삼각형 구간을 같은 식별자로 돌려줍니다.
  const raycast = function (
    this: Mesh,
    raycaster: Raycaster,
    hits: Intersection[],
  ) {
    const start = hits.length;
    Mesh.prototype.raycast.call(this, raycaster, hits);
    for (let i = start; i < hits.length; i++) {
      const face = hits[i].faceIndex;
      if (face != null) hits[i].instanceId = rangeForFace(face);
    }
  };
  const select = (event: ThreeEvent<MouseEvent>) => {
    const face = event.faceIndex;
    if (face == null) return;
    event.stopPropagation();
    store.setState({ selected: data.ends[rangeForFace(face)].id });
  };
  return (
    <mesh
      name="interior-library-models"
      geometry={data.geometry}
      raycast={raycast}
      onClick={select}
      userData={{
        equipment: true,
        ids: data.ends.map((e) => e.id),
        modelAssets: library.size,
      }}
    >
      <WorldMaterial
        map={data.material.map}
        color={data.material.color}
        metalnessMap={data.material.metalnessMap}
        roughnessMap={data.material.roughnessMap}
        metalness={data.material.metalness}
        roughness={data.material.roughness}
      />
    </mesh>
  );
}

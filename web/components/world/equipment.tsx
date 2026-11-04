"use client";
import { WorldMaterial } from "./world-material";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { type ThreeEvent } from "@react-three/fiber";
import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  InstancedMesh,
  Object3D,
  SphereGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { layout } from "@/lib/world/layout";
import { equipmentParts } from "@/lib/world/proxies";
import { useWorld, useWorldValue } from "./world-context";
import {
  interiorEquipmentParts,
  type InteriorPart,
} from "./interior/equipment-details";
import { useInteriorTiles } from "./interior/surfaces";
import {
  InteriorModelBatch,
  useInteriorModelLibrary,
} from "./interior/model-assets";

function Batch({ parts }: { parts: InteriorPart[] }) {
  const mesh = useRef<InstancedMesh>(null);
  const { store } = useWorld();
  const quality = useWorldValue((s) => s.quality);
  const shape = parts[0].shape;
  const geometry = useMemo(
    () =>
      shape === "box"
        ? quality === "low"
          ? new BoxGeometry()
          : new RoundedBoxGeometry(1, 1, 1, 1, 0.025)
        : shape === "cylinder"
          ? new CylinderGeometry(0.5, 0.5, 1, quality === "low" ? 10 : 16)
          : new SphereGeometry(
              0.5,
              quality === "low" ? 8 : 14,
              quality === "low" ? 6 : 10,
            ),
    [shape, quality],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  const [, wood] = useInteriorTiles();
  useLayoutEffect(() => {
    if (!mesh.current) return;
    const dummy = new Object3D();
    parts.forEach((p, i) => {
      dummy.position.set(...p.pos);
      dummy.scale.set(...p.size);
      dummy.rotation.set(p.rotX ?? 0, p.rotY, p.rotZ ?? 0, "YXZ");
      dummy.updateMatrix();
      mesh.current!.setMatrixAt(i, dummy.matrix);
      mesh.current!.setColorAt(i, new Color(p.color));
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    if (mesh.current.instanceColor)
      mesh.current.instanceColor.needsUpdate = true;
    mesh.current.computeBoundingSphere();
  }, [parts]);
  const select = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    // V-final: 시점 드래그 종료(7px 이상 이동)는 기구 선택으로 보지 않는다(컨트롤러의 클릭 임계와 동일).
    if (event.delta > 7) return;
    const id = parts[event.instanceId ?? 0]?.equipmentId;
    if (id) store.setState({ selected: id });
  };
  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, undefined, parts.length]}
      onClick={select}
      userData={{ equipment: true, ids: parts.map((p) => p.equipmentId) }}
    >
      <primitive attach="geometry" object={geometry} />
      <WorldMaterial
        map={parts[0].finish === "wood" ? wood : undefined}
        metalness={parts[0].finish === "metal" ? 0.45 : 0}
        roughness={parts[0].finish === "metal" ? 0.38 : 0.9}
      />
    </instancedMesh>
  );
}
export function EquipmentProxies() {
  const { library, replaced: modelsReplaced } = useInteriorModelLibrary();
  const batches = useMemo(() => {
    const groups = new Map<string, InteriorPart[]>();
    const replaced = new Set(
      layout.equipment
        .filter((e) =>
          [
            "dumbbell_rack",
            "plate_rack",
            "dumbbell_set",
            "plate_set",
            "kettlebell_set",
          ].includes(e.type),
        )
        .map((e) => e.id),
    );
    const base: InteriorPart[] = equipmentParts(layout)
      .filter(
        (p) =>
          !replaced.has(p.equipmentId) && !modelsReplaced.has(p.equipmentId),
      )
      .map((p) => ({
        ...p,
        finish: p.color === "#11171d" ? "soft" : "metal",
        color:
          p.color === "#11171d"
            ? "#263740"
            : p.color === "#73818c"
              ? "#53636d"
              : p.color,
      }));
    for (const part of [
      ...base,
      ...interiorEquipmentParts(layout).filter(
        (p) => !modelsReplaced.has(p.equipmentId),
      ),
    ]) {
      const key = `${part.shape}/${part.finish ?? "metal"}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(part);
    }
    return [...groups.entries()];
  }, [modelsReplaced]);
  return (
    <group name="equipment-proxies">
      <InteriorModelBatch library={library} />
      {batches.map(([key, parts]) => (
        <Batch key={key} parts={parts} />
      ))}
    </group>
  );
}

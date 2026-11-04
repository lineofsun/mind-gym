"use client";
import { WorldMaterial } from "./world-material";
import { useLayoutEffect, useMemo, useRef } from "react";
import { type ThreeEvent } from "@react-three/fiber";
import { InstancedMesh, Object3D } from "three";
import { layout } from "@/lib/world/layout";
import { equipmentParts, type ProxyPart } from "@/lib/world/proxies";
import { useWorld } from "./world-context";

function Batch({ parts }: { parts: ProxyPart[] }) {
  const mesh = useRef<InstancedMesh>(null);
  const { store } = useWorld();
  useLayoutEffect(() => {
    if (!mesh.current) return;
    const dummy = new Object3D();
    parts.forEach((p, i) => {
      dummy.position.set(...p.pos);
      dummy.scale.set(...p.size);
      dummy.rotation.set(0, p.rotY, 0);
      dummy.updateMatrix();
      mesh.current!.setMatrixAt(i, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.computeBoundingSphere();
  }, [parts]);
  const select = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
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
      {parts[0].shape === "box" ? (
        <boxGeometry />
      ) : parts[0].shape === "cylinder" ? (
        <cylinderGeometry args={[0.5, 0.5, 1, 12]} />
      ) : (
        <sphereGeometry args={[0.5, 10, 8]} />
      )}
      <WorldMaterial color={parts[0].color} metalness={0.3} roughness={0.62} />
    </instancedMesh>
  );
}
export function EquipmentProxies() {
  const batches = useMemo(() => {
    const groups = new Map<string, ProxyPart[]>();
    for (const part of equipmentParts(layout)) {
      const key = `${part.shape}/${part.color}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(part);
    }
    return [...groups.entries()];
  }, []);
  return (
    <group name="equipment-proxies">
      {batches.map(([key, parts]) => (
        <Batch key={key} parts={parts} />
      ))}
    </group>
  );
}

"use client";
import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  AlwaysDepth,
  AlwaysStencilFunc,
  DoubleSide,
  EqualStencilFunc,
  Group,
  KeepStencilOp,
  Material,
  Matrix4,
  Mesh,
  Object3D,
  ReplaceStencilOp,
  Sprite,
  Vector3,
} from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { layout } from "../../lib/world/layout";
import type { Mirror } from "../../lib/world/types.ts";
import { insidePosingRoom } from "../../lib/posing/reflection.ts";
import { useWorld } from "../world/world-context";

interface ActorCopy {
  source: Object3D;
  object: Object3D;
  pairs: [Object3D, Object3D][];
  materials: Material[];
}
function VirtualMirror({
  mirror,
  stencilId,
}: {
  mirror: Mirror;
  stencilId: number;
}) {
  const { scene } = useThree();
  const { runtime, store } = useWorld();
  const copies = useRef(new Map<string, ActorCopy>());
  const actors = useRef<Group>(null);
  const virtualRoom = useRef<Group>(null);
  const scratchPosition = useMemo(() => new Vector3(), []);
  const frames = useRef(0);
  const axis = mirror.facing === "south" ? "z" : "x";
  const cx = (mirror.from[0] + mirror.to[0]) / 2;
  const cz = (mirror.from[1] + mirror.to[1]) / 2;
  const width = Math.hypot(
    mirror.to[0] - mirror.from[0],
    mirror.to[1] - mirror.from[1],
  );
  const angle =
    mirror.facing === "east"
      ? Math.PI / 2
      : mirror.facing === "west"
        ? -Math.PI / 2
        : 0;
  const order = 100 + stencilId * 10;
  const reflection = useMemo(
    () =>
      new Matrix4().set(
        axis === "x" ? -1 : 1,
        0,
        0,
        axis === "x" ? 2 * cx : 0,
        0,
        1,
        0,
        0,
        0,
        0,
        axis === "z" ? -1 : 1,
        axis === "z" ? 2 * cz : 0,
        0,
        0,
        0,
        1,
      ),
    [axis, cx, cz],
  );
  const stencilMaterial = useMemo(
    () => ({
      stencilWrite: true,
      stencilRef: stencilId,
      stencilFunc: EqualStencilFunc,
      stencilFail: KeepStencilOp,
      stencilZFail: KeepStencilOp,
      stencilZPass: KeepStencilOp,
      depthTest: true,
      depthWrite: true,
      side: DoubleSide,
    }),
    [stencilId],
  );
  useEffect(() => {
    const cache = copies.current;
    return () => {
      for (const copy of cache.values()) {
        copy.object.removeFromParent();
        copy.materials.forEach((m) => m.dispose());
      }
      cache.clear();
    };
  }, []);
  useFrame(() => {
    const active =
      insidePosingRoom(
        runtime.position.toArray() as [number, number, number],
      ) && store.getState().view !== "dollhouse";
    if (actors.current) actors.current.visible = active;
    if (virtualRoom.current) virtualRoom.current.visible = active;
    if (!active || !actors.current) return; // 방 밖에서는 탐색·행렬·본 복사 모두 중단합니다.
    const updateStartedAt = performance.now();
    frames.current++;
    scene.updateMatrixWorld(true);
    const sources: Object3D[] = [];
    scene.traverse((object) => {
      if (
        object.userData.posingMirrorActor &&
        !object.userData.posingMirrorClone &&
        object.visible
      ) {
        const p = object.getWorldPosition(scratchPosition);
        if (insidePosingRoom([p.x, p.y, p.z])) sources.push(object);
      }
    });
    const liveIds = new Set(sources.map((source) => source.uuid));
    for (const [id, copy] of copies.current)
      if (!liveIds.has(id)) {
        copy.object.removeFromParent();
        copy.materials.forEach((m) => m.dispose());
        copies.current.delete(id);
      }
    for (const source of sources) {
      let copy = copies.current.get(source.uuid);
      // GLB의 비동기 교체 등 메시 구조 변경도 감지합니다.
      const sourceNodes: Object3D[] = [];
      source.traverse((node) => sourceNodes.push(node));
      if (
        copy &&
        (copy.pairs.length !== sourceNodes.length ||
          copy.pairs.some(([a], i) => a !== sourceNodes[i]))
      ) {
        copy.object.removeFromParent();
        copy.materials.forEach((m) => m.dispose());
        copies.current.delete(source.uuid);
        copy = undefined;
      }
      if (!copy) {
        const object = clone(source);
        const copyNodes: Object3D[] = [],
          materials: Material[] = [];
        object.traverse((node) => {
          node.userData = {
            ...node.userData,
            posingMirrorActor: false,
            posingMirrorClone: true,
          };
          node.layers.set(0);
          node.renderOrder = order + 3;
          node.castShadow = false;
          node.receiveShadow = false;
          copyNodes.push(node);
          if (node instanceof Mesh) {
            const multiple = Array.isArray(node.material);
            const originals = Array.isArray(node.material)
              ? node.material
              : [node.material];
            const cloned = originals.map((m) => {
              const material = m.clone();
              Object.assign(material, stencilMaterial);
              material.transparent = false;
              material.opacity = 1;
              material.needsUpdate = true;
              materials.push(material);
              return material;
            });
            node.material = multiple ? cloned : cloned[0];
          }
        });
        object.name = `mirror-copy-${mirror.id}-${source.name}`;
        object.matrixAutoUpdate = false;
        actors.current.add(object);
        copy = {
          source,
          object,
          materials,
          pairs: sourceNodes.map((node, index) => [node, copyNodes[index]]),
        };
        copies.current.set(source.uuid, copy);
      }
      for (const [original, duplicate] of copy.pairs) {
        if (original !== source) {
          duplicate.position.copy(original.position);
          duplicate.quaternion.copy(original.quaternion);
          duplicate.scale.copy(original.scale);
          // 빌보드 안내 카드는 UI이므로 복제하지 않습니다(거울 밖으로 새는 투명 패스 방지).
          duplicate.visible =
            original instanceof Sprite
              ? false
              : original.name === "posing-head"
                ? true
                : original.visible;
          duplicate.updateMatrix();
        }
        if (
          original instanceof Mesh &&
          duplicate instanceof Mesh &&
          original.morphTargetInfluences
        )
          duplicate.morphTargetInfluences = [...original.morphTargetInfluences];
      }
      copy.object.matrix.multiplyMatrices(reflection, source.matrixWorld);
      copy.object.matrixWorldNeedsUpdate = true;
    }
    actors.current.userData.updateFrames = frames.current;
    actors.current.userData.updateMs = performance.now() - updateStartedAt;
  });
  return (
    <group name={`fake-${mirror.id}`}>
      <mesh
        position={[cx, mirror.bottom + mirror.height / 2, cz]}
        rotation={[0, angle, 0]}
        renderOrder={order}
      >
        <planeGeometry args={[width, mirror.height]} />
        <meshBasicMaterial
          color="#718894"
          side={DoubleSide}
          depthWrite={false}
          stencilWrite
          stencilRef={stencilId}
          stencilFunc={AlwaysStencilFunc}
          stencilZPass={ReplaceStencilOp}
          stencilFail={KeepStencilOp}
          stencilZFail={KeepStencilOp}
        />
      </mesh>
      {/* 거울에 보이는 픽셀만 깊이를 비워 벽 뒤 복제본을 그립니다.
          복제본끼리는 정상 깊이 검사를 하므로 뒤통수·뒷팔이 얼굴을 덮지 않습니다. */}
      <mesh
        position={[cx, mirror.bottom + mirror.height / 2, cz]}
        rotation={[0, angle, 0]}
        renderOrder={order + 1}
      >
        <planeGeometry args={[width, mirror.height]} />
        <shaderMaterial
          {...stencilMaterial}
          depthFunc={AlwaysDepth}
          colorWrite={false}
          toneMapped={false}
          vertexShader="void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }"
          fragmentShader="void main() { gl_FragColor = vec4(0.0); gl_FragDepth = 1.0; }"
        />
      </mesh>
      <group ref={virtualRoom} matrix={reflection} matrixAutoUpdate={false}>
        <mesh position={[28.25, 0.025, 18.1]} renderOrder={order + 2}>
          <boxGeometry args={[7.5, 0.05, 4]} />
          <meshBasicMaterial color="#263b49" {...stencilMaterial} />
        </mesh>
        <mesh position={[28.25, 1.5, 20.04]} renderOrder={order + 2}>
          <boxGeometry args={[7.5, 3, 0.06]} />
          <meshBasicMaterial color="#475c69" {...stencilMaterial} />
        </mesh>
        <mesh position={[29.4, 0.13, 18.65]} renderOrder={order + 2}>
          <cylinderGeometry args={[1.05, 1.05, 0.24, 24]} />
          <meshBasicMaterial color="#a88b49" {...stencilMaterial} />
        </mesh>
        <mesh position={[28.25, 2.8, 20]} renderOrder={order + 2}>
          <boxGeometry args={[7.1, 0.05, 0.08]} />
          <meshBasicMaterial color="#d6e3df" {...stencilMaterial} />
        </mesh>
      </group>
      <group ref={actors} name={`reflection-actors-${mirror.id}`} />
      <mesh position={[cx, mirror.bottom - 0.025, cz]} rotation={[0, angle, 0]}>
        <boxGeometry args={[width + 0.06, 0.05, 0.06]} />
        <meshStandardMaterial color="#d9b965" />
      </mesh>
      <mesh
        position={[cx, mirror.bottom + mirror.height + 0.025, cz]}
        rotation={[0, angle, 0]}
      >
        <boxGeometry args={[width + 0.06, 0.05, 0.06]} />
        <meshStandardMaterial color="#d9b965" />
      </mesh>
    </group>
  );
}

/** Canvas gl={{ stencil: true }} 필수. 화면 버퍼의 스텐실만 사용하며 RenderTarget은 만들지 않습니다. */
export function PosingMirrors() {
  return (
    <group name="posing-fake-mirrors">
      {layout.mirrors
        .filter((mirror) => mirror.zone === "posing")
        .map((mirror, index) => (
          <VirtualMirror
            key={mirror.id}
            mirror={mirror}
            stencilId={index + 1}
          />
        ))}
      {layout.mirrors
        .filter((mirror) => mirror.zone !== "posing")
        .map((mirror) => (
          <mesh
            key={mirror.id}
            position={[
              (mirror.from[0] + mirror.to[0]) / 2,
              mirror.bottom + mirror.height / 2,
              (mirror.from[1] + mirror.to[1]) / 2,
            ]}
          >
            <planeGeometry
              args={[
                Math.hypot(
                  mirror.to[0] - mirror.from[0],
                  mirror.to[1] - mirror.from[1],
                ),
                mirror.height,
              ]}
            />
            <meshStandardMaterial color="#718894" roughness={0.7} />
          </mesh>
        ))}
    </group>
  );
}

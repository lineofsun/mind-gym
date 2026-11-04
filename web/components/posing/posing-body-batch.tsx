"use client";
import {
  useEffect,
  useMemo,
  useLayoutEffect,
  useRef,
  type RefObject,
} from "react";
import { useFrame } from "@react-three/fiber";
import {
  BoxGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  Object3D,
  SphereGeometry,
  Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** 머리의 기존 기하와 색을 유지하고 목·얼굴·코·헤어를 한 재질로 공유합니다. */
export function PosingHeadBatch({ female }: { female: boolean }) {
  const geometry = useMemo(() => {
    const parts = [
      {
        g: new BoxGeometry(0.12, 0.12, 0.12).translate(0, 1.53, 0),
        color: "#e8bb97",
      },
      {
        g: new SphereGeometry(0.16, 10, 8).translate(0, 1.7, 0),
        color: "#e8bb97",
      },
      {
        g: new BoxGeometry(0.065, 0.04, 0.04).translate(0, 1.69, 0.155),
        color: "#b57c60",
      },
      ...(female
        ? [
            {
              g: new SphereGeometry(0.11, 8, 6).translate(0, 1.72, -0.12),
              color: "#42312e",
            },
          ]
        : []),
    ];
    for (const { g, color } of parts) {
      const c = new Color(color),
        colors = [];
      for (let i = 0; i < g.attributes.position.count; i++)
        colors.push(c.r, c.g, c.b);
      g.setAttribute("color", new Float32BufferAttribute(colors, 3));
    }
    const merged = mergeGeometries(parts.map((p) => p.g))!;
    parts.forEach((p) => p.g.dispose());
    return merged;
  }, [female]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial vertexColors roughness={0.9} />
    </mesh>
  );
}

/** 원래 관절 그룹의 변환을 그대로 쓰고, 같은 상자 몸통·팔다리만 한 번에 그립니다. */
export function PosingBodyBatch({ root }: { root: RefObject<Group | null> }) {
  const mesh = useRef<InstancedMesh>(null);
  const parts = useRef<Object3D[]>([]);
  const scratch = useRef({
    inverse: new Matrix4(),
    matrix: new Matrix4(),
    scale: new Matrix4(),
    size: new Vector3(),
  });
  useLayoutEffect(() => {
    if (!mesh.current || !root.current) return;
    const found: Object3D[] = [];
    root.current.traverse((node) => {
      if (node.userData.posingBodyPart) found.push(node);
    });
    parts.current = found;
    mesh.current.count = found.length;
    found.forEach((part, i) =>
      mesh.current!.setColorAt(i, new Color(part.userData.color)),
    );
    if (mesh.current.instanceColor)
      mesh.current.instanceColor.needsUpdate = true;
  }, [root]);
  useFrame(() => {
    if (!mesh.current || !root.current) return;
    if (!parts.current.length) {
      root.current.traverse((node) => {
        if (node.userData.posingBodyPart) parts.current.push(node);
      });
      mesh.current.count = parts.current.length;
      parts.current.forEach((part, i) =>
        mesh.current!.setColorAt(i, new Color(part.userData.color)),
      );
      if (mesh.current.instanceColor)
        mesh.current.instanceColor.needsUpdate = true;
    }
    root.current.updateMatrixWorld(true);
    const { inverse, matrix, scale, size } = scratch.current;
    inverse.copy(mesh.current.matrixWorld).invert();
    parts.current.forEach((part, i) => {
      size.fromArray(part.userData.size);
      scale.makeScale(size.x, size.y, size.z);
      matrix.multiplyMatrices(inverse, part.matrixWorld).multiply(scale);
      mesh.current!.setMatrixAt(i, matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  }, -0.5);
  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, undefined, 14]}
      frustumCulled={false}
      name="posing-body-batch"
    >
      <boxGeometry />
      <meshStandardMaterial roughness={0.92} />
    </instancedMesh>
  );
}

"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Mesh } from "three";

function RotatingBox({ animate }: { animate: boolean }) {
  const mesh = useRef<Mesh>(null);

  useFrame((_, delta) => {
    if (!animate || !mesh.current) return;

    const step = Math.min(delta, 0.1);
    mesh.current.rotation.x += step * 0.2;
    mesh.current.rotation.y += step * 0.4;
  });

  return (
    <mesh ref={mesh} rotation={[0.4, 0.6, 0]}>
      <boxGeometry args={[1.7, 1.7, 1.7]} />
      <meshStandardMaterial color="#ffb627" roughness={0.35} metalness={0.15} />
    </mesh>
  );
}

export default function SmokeScene({ animate }: { animate: boolean }) {
  return (
    <Canvas
      camera={{ position: [0, 0, 5], fov: 42 }}
      dpr={[1, 1.5]}
      frameloop={animate ? "always" : "demand"}
      fallback={
        <p role="status" className="p-6 text-muted">
          이 브라우저에서는 3D 미리보기를 표시할 수 없어요.
        </p>
      }
    >
      <color attach="background" args={["#1a2028"]} />
      <ambientLight intensity={0.8} />
      <directionalLight position={[3, 4, 5]} intensity={3} />
      <directionalLight position={[-3, -2, 1]} intensity={0.5} />
      <RotatingBox animate={animate} />
    </Canvas>
  );
}

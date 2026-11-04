"use client";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";
import type { NpcId, NpcState } from "@/lib/npc/types";

export function NpcMannequin({
  id,
  state = "Idle",
  seated = false,
}: {
  id: NpcId | "visitor";
  state?: NpcState;
  seated?: boolean;
}) {
  const root = useRef<Group>(null);
  const robot = id.startsWith("ai_"),
    holo = id.endsWith("holo");
  const bulk =
    id === "trainer_free"
      ? 1.32
      : id === "trainer_lower"
        ? 1.24
        : id === "trainer_upper"
          ? 1.2
          : 0.85;
  const leg =
    id === "trainer_lower" ? 0.19 : id === "trainer_upper" ? 0.1 : 0.14;
  const color = robot
    ? "#d9d5f0"
    : id === "trainer_lower"
      ? "#888b91"
      : id === "trainer_upper"
        ? "#e5ebf3"
        : id === "trainer_free"
          ? "#20252c"
          : "#a59ac2";
  const skin = robot ? "#9383ef" : "#dca783";
  useFrame(({ clock }) => {
    if (!root.current) return;
    const t = clock.elapsedTime;
    const left = root.current.getObjectByName("LeftArm"),
      right = root.current.getObjectByName("RightArm");
    const ll = root.current.getObjectByName("LeftUpLeg"),
      rl = root.current.getObjectByName("RightUpLeg");
    const walking = state === "Wander";
    if (left) {
      left.rotation.x = walking ? Math.sin(t * 7) * 0.35 : seated ? -0.5 : 0.05;
      left.rotation.z = 0.12;
    }
    if (right) {
      right.rotation.x = walking ? -Math.sin(t * 7) * 0.35 : -0.05;
      right.rotation.z =
        state === "Attend" || state === "Talk"
          ? -2 + Math.sin(t * 5) * 0.15
          : -0.12;
    }
    if (ll) {
      ll.rotation.x = walking ? -Math.sin(t * 7) * 0.35 : seated ? -1.3 : 0;
      ll.rotation.z = seated ? -0.5 : 0;
    }
    if (rl) {
      rl.rotation.x = walking ? Math.sin(t * 7) * 0.35 : seated ? -1.3 : 0;
      rl.rotation.z = seated ? 0.5 : 0;
    }
    const demonstrating = state === "Demonstrate";
    const hips = root.current.getObjectByName("Hips"),
      leftKnee = root.current.getObjectByName("LeftLeg"),
      rightKnee = root.current.getObjectByName("RightLeg");
    const bend =
      demonstrating && id === "trainer_lower"
        ? (0.5 + 0.5 * Math.sin(t * 1.8)) * 0.45
        : 0;
    if (hips) hips.position.y = 0.9 - bend * 0.25;
    if (leftKnee) leftKnee.rotation.x = bend;
    if (rightKnee) rightKnee.rotation.x = bend;
    if (demonstrating) {
      if (ll) ll.rotation.x = -bend;
      if (rl) rl.rotation.x = -bend;
      if (left) {
        left.rotation.x = -0.55;
        left.rotation.z = id === "trainer_upper" ? 0.75 : 0.12;
      }
      if (right) {
        right.rotation.x = -0.55;
        right.rotation.z = id === "trainer_upper" ? -0.75 : -0.12;
      }
    }
  });
  const material = (c: string) => (
    <meshStandardMaterial
      color={c}
      roughness={0.9}
      transparent={holo}
      opacity={holo ? 0.65 : 1}
    />
  );
  return (
    <group
      ref={root}
      name={`npc-body-${id}`}
      position={[0, seated ? -0.55 : 0, 0]}
    >
      <group name="Hips" position={[0, 0.9, 0]}>
        <mesh>
          <boxGeometry args={[0.32 * bulk, 0.2, 0.22]} />
          {material(color)}
        </mesh>
        <group name="Spine" position={[0, 0.28, 0]}>
          <group name="Spine2">
            <mesh>
              <boxGeometry args={[0.42 * bulk, 0.43, 0.25 * bulk]} />
              {material(color)}
            </mesh>
            <group name="Neck" position={[0, 0.3, 0]}>
              <group name="Head" position={[0, 0.14, 0]}>
                <mesh>
                  {robot ? (
                    <boxGeometry args={[0.33, 0.29, 0.24]} />
                  ) : (
                    <sphereGeometry args={[0.17, 10, 8]} />
                  )}
                  {material(skin)}
                </mesh>
                {robot && (
                  <>
                    <mesh position={[0, 0, 0.127]}>
                      <boxGeometry args={[0.26, 0.18, 0.015]} />
                      <meshBasicMaterial color="#142331" />
                    </mesh>
                    {[-0.07, 0.07].map((x) => (
                      <mesh key={x} position={[x, 0.025, 0.14]}>
                        <boxGeometry args={[0.045, 0.05, 0.015]} />
                        <meshBasicMaterial color="#8affd3" />
                      </mesh>
                    ))}
                    <mesh position={[0, -0.055, 0.14]}>
                      <boxGeometry args={[0.12, 0.015, 0.015]} />
                      <meshBasicMaterial color="#a898f5" />
                    </mesh>
                  </>
                )}
              </group>
            </group>
            {[-1, 1].map((side) => (
              <group
                key={side}
                name={side < 0 ? "LeftArm" : "RightArm"}
                position={[side * 0.29 * bulk, 0.14, 0]}
              >
                <mesh position={[0, -0.16, 0]}>
                  <capsuleGeometry args={[0.085 * bulk, 0.21, 3, 6]} />
                  {material(color)}
                </mesh>
                <group
                  name={side < 0 ? "LeftForeArm" : "RightForeArm"}
                  position={[0, -0.36, 0]}
                >
                  <mesh position={[0, -0.1, 0]}>
                    <capsuleGeometry args={[0.07 * bulk, 0.17, 3, 6]} />
                    {material(skin)}
                  </mesh>
                </group>
              </group>
            ))}
          </group>
        </group>
        {[-1, 1].map((side) => (
          <group
            key={side}
            name={side < 0 ? "LeftUpLeg" : "RightUpLeg"}
            position={[side * 0.13 * bulk, -0.06, 0]}
          >
            <mesh position={[0, -0.18, 0]}>
              <capsuleGeometry args={[leg, 0.22, 3, 6]} />
              {material("#28333e")}
            </mesh>
            <group
              name={side < 0 ? "LeftLeg" : "RightLeg"}
              position={[0, -0.42, 0]}
            >
              <mesh position={[0, -0.16, 0]}>
                <capsuleGeometry args={[leg * 0.72, 0.21, 3, 6]} />
                {material(skin)}
              </mesh>
              <mesh position={[0, -0.34, 0.06]}>
                <boxGeometry args={[0.18, 0.1, 0.3]} />
                {material("#343a45")}
              </mesh>
            </group>
          </group>
        ))}
      </group>
      {robot && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
          <ringGeometry args={[0.33, 0.39, 20]} />
          <meshBasicMaterial color="#ab99ff" transparent opacity={0.7} />
        </mesh>
      )}
    </group>
  );
}

"use client";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { Group } from "three";
import type { NpcId, NpcState } from "@/lib/npc/types";

export function NpcMannequin({ id, state = "Idle", seated = false }: { id: NpcId | "visitor"; state?: NpcState; seated?: boolean }) {
  const root = useRef<Group>(null);
  const robot = id.startsWith("ai_"), holo = id.endsWith("holo");
  const bulk = id === "trainer_free" ? 1.32 : id === "trainer_lower" ? 1.24 : id === "trainer_upper" ? 1.2 : .85;
  const leg = id === "trainer_lower" ? .19 : id === "trainer_upper" ? .1 : .14;
  const color = robot ? "#d9d5f0" : id === "trainer_lower" ? "#888b91" : id === "trainer_upper" ? "#e5ebf3" : id === "trainer_free" ? "#20252c" : "#a59ac2";
  const skin = robot ? "#9383ef" : "#dca783";
  useFrame(({ clock }) => {
    if (!root.current) return;
    const t = clock.elapsedTime;
    const left = root.current.getObjectByName("LeftArm"), right = root.current.getObjectByName("RightArm");
    const ll = root.current.getObjectByName("LeftUpLeg"), rl = root.current.getObjectByName("RightUpLeg");
    const walking = state === "Wander";
    if (left) { left.rotation.x = walking ? Math.sin(t * 7) * .35 : seated ? -.5 : .05; left.rotation.z = .12; }
    if (right) { right.rotation.x = walking ? -Math.sin(t * 7) * .35 : -.05; right.rotation.z = state === "Attend" || state === "Talk" ? -2 + Math.sin(t * 5) * .15 : -.12; }
    if (ll) { ll.rotation.x = walking ? -Math.sin(t * 7) * .35 : seated ? -1.3 : 0; ll.rotation.z = seated ? -.5 : 0; }
    if (rl) { rl.rotation.x = walking ? Math.sin(t * 7) * .35 : seated ? -1.3 : 0; rl.rotation.z = seated ? .5 : 0; }
  });
  const material = (c: string) => <meshStandardMaterial color={c} roughness={.9} transparent={holo} opacity={holo ? .65 : 1} />;
  return <group ref={root} name={`npc-body-${id}`} position={[0, seated ? -.55 : 0, 0]}>
    <group name="Hips" position={[0, .9, 0]}>
      <mesh><boxGeometry args={[.32 * bulk, .2, .22]} />{material(color)}</mesh>
      <group name="Spine" position={[0, .28, 0]}><group name="Spine2">
        <mesh><boxGeometry args={[.42 * bulk, .43, .25 * bulk]} />{material(color)}</mesh>
        <group name="Neck" position={[0, .3, 0]}><group name="Head" position={[0, .14, 0]}>
          <mesh>{robot ? <boxGeometry args={[.33, .29, .24]} /> : <sphereGeometry args={[.17, 10, 8]} />}{material(skin)}</mesh>
          {robot && <><mesh position={[0, 0, .127]}><boxGeometry args={[.26, .18, .015]} /><meshBasicMaterial color="#142331" /></mesh>{[-.07, .07].map(x => <mesh key={x} position={[x, .025, .14]}><boxGeometry args={[.045, .05, .015]} /><meshBasicMaterial color="#8affd3" /></mesh>)}<mesh position={[0, -.055, .14]}><boxGeometry args={[.12, .015, .015]} /><meshBasicMaterial color="#a898f5" /></mesh></>}
        </group></group>
        {[-1, 1].map(side => <group key={side} name={side < 0 ? "LeftArm" : "RightArm"} position={[side * .29 * bulk, .14, 0]}>
          <mesh position={[0, -.16, 0]}><capsuleGeometry args={[.085 * bulk, .21, 3, 6]} />{material(color)}</mesh>
          <group name={side < 0 ? "LeftForeArm" : "RightForeArm"} position={[0, -.36, 0]}><mesh position={[0, -.1, 0]}><capsuleGeometry args={[.07 * bulk, .17, 3, 6]} />{material(skin)}</mesh></group>
        </group>)}
      </group></group>
      {[-1, 1].map(side => <group key={side} name={side < 0 ? "LeftUpLeg" : "RightUpLeg"} position={[side * .13 * bulk, -.06, 0]}>
        <mesh position={[0, -.18, 0]}><capsuleGeometry args={[leg, .22, 3, 6]} />{material("#28333e")}</mesh>
        <group name={side < 0 ? "LeftLeg" : "RightLeg"} position={[0, -.42, 0]}><mesh position={[0, -.16, 0]}><capsuleGeometry args={[leg * .72, .21, 3, 6]} />{material(skin)}</mesh><mesh position={[0, -.34, .06]}><boxGeometry args={[.18, .1, .3]} />{material("#343a45")}</mesh></group>
      </group>)}
    </group>
    {robot && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, .025, 0]}><ringGeometry args={[.33, .39, 20]} /><meshBasicMaterial color="#ab99ff" transparent opacity={.7} /></mesh>}
  </group>;
}

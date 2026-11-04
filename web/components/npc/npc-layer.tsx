"use client";
/* eslint-disable react-hooks/immutability -- Actors and Three nodes are the imperative frame runtime. */
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { Vector3, type Group } from "three";
import { layout } from "@/lib/world/layout";
import type { Vec3 } from "@/lib/world/types";
import { tickNpc } from "@/lib/npc/machine";
import { nextNpcBatch } from "@/lib/npc/frame-budget";
import { profileById } from "@/lib/npc/profiles";
import type { NpcActor, NpcId } from "@/lib/npc/types";
import { useWorld } from "../world/world-context";
import { useNpc, useNpcValue } from "./npc-context";
import { NpcCharacter } from "./character-model";
import { TrainerCard } from "./trainer-card";
import { NpcMannequin } from "./mannequin";
import { PosingShow } from "../posing/posing-show";
import { posingRoutines } from "@/lib/posing/catalog";
import type { PosingNpcId } from "@/lib/posing/types";

function Actor({
  actor,
  onSelect,
}: {
  actor: NpcActor;
  onSelect: (id: NpcId) => void;
}) {
  const group = useRef<Group>(null);
  const snapshot = useNpcValue((s) => s.actors.find((a) => a.id === actor.id)!);
  useFrame(() => {
    if (group.current) {
      group.current.position.set(...actor.position);
      group.current.rotation.y = actor.yaw;
    }
  });
  const showing = snapshot.posingPhase === "show";
  const routine = showing
    ? posingRoutines.find((r) => r.trainerId === actor.id)
    : null;
  return (
    <>
      <group
        ref={group}
        name={`npc-${actor.id}`}
        userData={{ npcId: actor.id, posingMirrorActor: !showing }}
        onClick={(e) => {
          e.stopPropagation();
          // V-final: 시점 드래그가 NPC 위에서 끝나도 프로필을 열지 않는다(7px 이동 임계).
          if (e.delta > 7) return;
          onSelect(actor.id);
        }}
      >
        {!showing && (
          <NpcCharacter
            id={actor.id}
            state={
              snapshot.state === "PosingTime" ||
              (snapshot.state === "Demonstrate" && snapshot.path.length > 0)
                ? "Wander"
                : snapshot.state
            }
          />
        )}
        <TrainerCard profile={profileById[actor.id]} state={snapshot.state} />
      </group>
      {showing && routine && (
        <PosingShow
          key={snapshot.eventId}
          npcId={actor.id as PosingNpcId}
          routineId={routine.id}
          onDone={() => {
            actor.posingPhase = "return";
            actor.path = [];
          }}
        />
      )}
    </>
  );
}
function YogaCamera() {
  const { runtime, store: worldStore } = useWorld();
  const yoga = useNpcValue((s) => s.yoga),
    status = useNpcValue((s) => s.yogaStatus);
  const active = yoga !== null && status === "joined";
  const mat: Vec3 = [7.8, 0, 12.1];
  useFrame(({ camera }) => {
    if (!active) return;
    runtime.stop();
    runtime.position.set(...mat);
    camera.position.set(8.7, 1.65, 10.6);
    camera.lookAt(7.8, 1, 13.4);
    // Layer 1 is the standing world avatar; our seated mannequin remains on layer 0.
    camera.layers.disable(1);
    worldStore.setState({ moving: false });
  });
  return active ? (
    <group position={mat}>
      <NpcMannequin id="visitor" seated />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <planeGeometry args={[0.9, 1.8]} />
        <meshStandardMaterial color="#a89ac8" />
      </mesh>
    </group>
  ) : null;
}
export function NpcLayer() {
  const { runtime, store: worldStore } = useWorld();
  const { actors, clock, store } = useNpc();
  const publication = useRef(0);
  const logicPeak = useRef(0);
  const tickCursor = useRef(0);
  const navFrom = useRef(new Vector3());
  useFrame(() => {
    if (!runtime.navigation || worldStore.getState().view === "dollhouse")
      return;
    const now = clock(),
      player = runtime.position.toArray() as Vec3;
    const begin = performance.now();
    const next = nextNpcBatch(actors, player, now, tickCursor.current);
    tickCursor.current = next.cursor;
    for (const actor of next.batch) {
      const elapsed = now - actor.lastTickAt;
      tickNpc(actor, {
        now,
        delta: Math.max(0, elapsed) / 1000,
        layout,
        player,
        others: actors,
        talkingTo: store.getState().selectedId,
        findPath: (from, to) =>
          runtime
            .navigation!.path(navFrom.current.set(...from), to)
            ?.map((p) => p.toArray() as Vec3) ?? null,
      });
    }
    logicPeak.current = Math.max(logicPeak.current, performance.now() - begin);
    if (now - publication.current >= 250 || now < publication.current) {
      publication.current = now;
      store.setState({
        actors: actors.map((a) => ({ ...a, position: [...a.position] })),
        logicMs: logicPeak.current,
      });
      logicPeak.current = 0;
    }
  });
  const select = (id: NpcId) => {
    runtime.stop();
    if (document.pointerLockElement) document.exitPointerLock();
    store.setState({ selectedId: id, focusedId: id });
  };
  return (
    <group name="npc-layer">
      {actors.map((actor) => (
        <Actor key={actor.id} actor={actor} onSelect={select} />
      ))}
      <YogaCamera />
    </group>
  );
}

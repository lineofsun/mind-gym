"use client";
import { useEffect } from "react";
import { distance } from "@/lib/npc/machine";
import { profileById } from "@/lib/npc/profiles";
import type { NpcId } from "@/lib/npc/types";
import { useWorld, useWorldValue } from "../world/world-context";
import { useNpc, useNpcValue } from "./npc-context";
import { NpcProfilePanel } from "./profile-panel";
import { YogaClass } from "./yoga-class";
import { layout } from "@/lib/world/layout";
import "./npc.css";

export function NpcOverlay() {
  const { store, actors } = useNpc(),
    { runtime, store: worldStore } = useWorld();
  const selected = useNpcValue((s) => s.selectedId),
    focused = useNpcValue((s) => s.focusedId),
    snapshots = useNpcValue((s) => s.actors);
  const position = useWorldValue((s) => s.position),
    view = useWorldValue((s) => s.view),
    mobile = useWorldValue((s) => s.mobile);
  const nearby = snapshots.filter((a) => distance(a.position, position) <= 4);
  const open = (id: NpcId) => {
    runtime.stop();
    if (document.pointerLockElement) document.exitPointerLock();
    store.setState({ selectedId: id, focusedId: id });
  };
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (store.getState().selectedId || view === "dollhouse") return;
      if (
        !(event.target instanceof HTMLCanvasElement) &&
        !document.pointerLockElement
      )
        return;
      const closeActors = actors.filter(
        (a) => distance(a.position, runtime.position.toArray()) <= 4,
      );
      if (!closeActors.length) return;
      if (event.key === "Tab") {
        const current = closeActors.findIndex(
          (a) => a.id === store.getState().focusedId,
        );
        // Escape or Shift+Tab from the first card leaves the scene focus cycle.
        if (event.shiftKey && current <= 0) {
          store.setState({ focusedId: null });
          return;
        }
        event.preventDefault();
        event.stopImmediatePropagation();
        const index =
          (current + (event.shiftKey ? -1 : 1) + closeActors.length) %
          closeActors.length;
        store.setState({ focusedId: closeActors[index].id });
      } else if (
        ["Enter", "e", "E"].includes(event.key) &&
        store.getState().focusedId
      ) {
        event.preventDefault();
        event.stopImmediatePropagation();
        runtime.stop();
        if (document.pointerLockElement) document.exitPointerLock();
        store.setState({ selectedId: store.getState().focusedId });
      } else if (event.key === "Escape") store.setState({ focusedId: null });
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [actors, runtime, store, view]);
  if (view === "dollhouse") return null;
  const gag = snapshots.find(
    (a) => a.state === "Gag" && distance(a.position, position) < 12,
  );
  const posing = snapshots.find(
    (a) => a.posingPhase && a.posingPhase !== "return",
  );
  return (
    <>
      {nearby.length > 0 && !selected && (
        <aside className="npc-nearby npc-panel" aria-label="근처 트레이너">
          <p>트레이너 선택 {!mobile && <small>Tab · Enter</small>}</p>
          {nearby.map((a) => (
            <button
              key={a.id}
              aria-pressed={focused === a.id}
              onClick={() => open(a.id)}
            >
              {profileById[a.id].displayName}
            </button>
          ))}
          {focused && (
            <span className="npc-sr-only" role="status">
              {profileById[focused].displayName} 선택됨.
              {mobile ? " 버튼을 눌러 프로필 열기." : " Enter로 프로필 열기."}
            </span>
          )}
        </aside>
      )}
      {gag && (
        <p className="npc-gag" role="status">
          상체 트레이너: 하체는… 내일 할게요 😅
        </p>
      )}
      {posing &&
        distance(position, layout.waypoints.posing) < 12 &&
        (posing.posingPhase !== "show" ||
          distance(position, layout.waypoints.posing) > 4) &&
        !selected && (
          <div className="npc-posing-toast npc-toast" role="status">
            <p>
              포징 타임! {profileById[posing.id].displayName}가 Posing Room에서
              함께해요
            </p>
            <button
              onClick={() =>
                runtime.requestMove(layout.waypoints.posing, worldStore)
              }
            >
              보러 가기
            </button>
          </div>
        )}
      {selected && (
        <NpcProfilePanel
          key={selected}
          profile={profileById[selected]}
          close={() => store.setState({ selectedId: null })}
        />
      )}
      <YogaClass />
    </>
  );
}

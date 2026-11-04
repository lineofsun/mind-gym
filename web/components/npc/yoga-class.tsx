"use client";
import { useCallback, useEffect, useRef } from "react";
import { breathAt, getNpcSchedule } from "@/lib/npc/schedule";
import { distance } from "@/lib/npc/machine";
import { joinYoga, observeYoga, saveYogaCompletion } from "@/lib/npc/yoga";
import { layout } from "@/lib/world/layout";
import { useWorld, useWorldValue } from "../world/world-context";
import { useNpc, useNpcValue } from "./npc-context";

export function YogaClass() {
  const { api, clock, store } = useNpc(),
    { runtime, store: worldStore } = useWorld();
  const now = useNpcValue((s) => s.now),
    yoga = useNpcValue((s) => s.yoga),
    status = useNpcValue((s) => s.yogaStatus),
    message = useNpcValue((s) => s.yogaMessage),
    reminder = useNpcValue((s) => s.reminder);
  const position = useWorldValue((s) => s.position),
    view = useWorldValue((s) => s.view);
  const busy = useRef(false);
  const schedule = getNpcSchedule(now);
  const nearby = distance(position, layout.waypoints.yoga) < 9;
  const save = useCallback(async () => {
    const participation = store.getState().yoga;
    if (!participation || busy.current) return;
    busy.current = true;
    store.setState({
      yogaStatus: "saving",
      yogaMessage: "참여 기록을 저장하고 있어요.",
    });
    try {
      await saveYogaCompletion(api, participation);
      store.setState({
        yogaStatus: "saved",
        yogaMessage: "요가 3분 기록과 성장 포인트를 저장했어요.",
      });
      window.dispatchEvent(
        new CustomEvent("mindgym:workout-saved", {
          detail: { source: "yoga", eventId: participation.eventId },
        }),
      );
    } catch (error) {
      store.setState({
        yogaStatus: "error",
        yogaMessage:
          error instanceof Error
            ? error.message
            : "저장하지 못했어요. 다시 시도해 주세요.",
      });
    } finally {
      busy.current = false;
    }
  }, [api, store]);
  useEffect(() => {
    const timer = setInterval(() => {
      const state = store.getState(),
        p = state.yoga;
      if (!p || state.yogaStatus !== "joined") return;
      const instant = clock();
      const complete = observeYoga(
        p,
        instant,
        !document.hidden && worldStore.getState().view !== "dollhouse",
      );
      if (complete) void save();
      else if (instant >= p.end)
        store.setState({
          yogaStatus: "incomplete",
          yogaMessage:
            "이번에는 따라 하기만 마쳤어요. 3분 전체에 참여하면 기록과 포인트가 저장돼요.",
        });
    }, 250);
    return () => clearInterval(timer);
  }, [clock, save, store, worldStore]);
  const join = () => {
    runtime.stop();
    if (document.pointerLockElement) document.exitPointerLock();
    const start = schedule.yoga.active
      ? schedule.yoga.start
      : schedule.upcomingYoga.start;
    store.setState({
      yoga: joinYoga(start, clock()),
      yogaStatus: "joined",
      yogaMessage: "",
      selectedId: null,
    });
  };
  const leave = () => {
    runtime.stop();
    store.setState({ yoga: null, yogaStatus: "idle", yogaMessage: "" });
  };
  if (view === "dollhouse") return null;
  if (yoga && status !== "idle") {
    const waiting = now < yoga.start,
      remaining = Math.max(0, Math.ceil((yoga.end - now) / 1000)),
      breath = breathAt(now - yoga.start);
    return (
      <section
        className="npc-yoga npc-panel"
        aria-label="헐크호건의 3분 호흡 클래스"
        data-testid="yoga-class"
        data-status={status}
      >
        <span className="npc-eyebrow">CLASS · 요가·명상</span>
        <h2>헐크호건의 3분 호흡 클래스</h2>
        {status === "joined" ? (
          <>
            <p>
              {waiting
                ? "곧 시작해요. 매트에서 잠시 기다려 주세요."
                : "지금부터 수업입니다. 숨부터 맞춥니다. 들이마시고— 내쉬고."}
            </p>
            <div className="npc-breath" aria-live="off">
              <strong>
                {waiting
                  ? Math.max(0, Math.ceil((yoga.start - now) / 1000))
                  : breath.count}
              </strong>
              <span>{waiting ? "초 뒤 시작" : breath.phase}</span>
            </div>
            <p aria-live="off">
              {waiting
                ? "KST 매시 정각·30분"
                : `남은 시간 ${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`}
            </p>
            {!yoga.eligible && (
              <p>중간 참여 · 이번에는 따라 하기만 진행해요.</p>
            )}
            <button onClick={leave}>클래스 나가기</button>
          </>
        ) : (
          <>
            <p role="status">{message}</p>
            {status === "error" && (
              <button onClick={() => void save()}>기록 저장 다시 시도</button>
            )}
            <button disabled={status === "saving"} onClick={leave}>
              닫기
            </button>
          </>
        )}
      </section>
    );
  }
  if ((nearby || reminder) && schedule.upcomingYoga.reminder)
    return (
      <div className="npc-toast" role="status">
        <p>헐크호건의 3분 호흡 클래스가 곧 시작돼요</p>
        <button onClick={join}>참여하기</button>
      </div>
    );
  if (nearby && schedule.yoga.active)
    return (
      <div className="npc-toast" role="status">
        <p>헐크호건의 3분 호흡 클래스 진행 중</p>
        <button onClick={join}>따라 하기</button>
      </div>
    );
  return null;
}

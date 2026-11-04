"use client";

/**
 * `useMachineSimulator` — T09L↔T09V 규약 훅.
 *
 * - `spec`: zod 검증된 §7.4 스펙(`web/content/sim/<id>.json`)
 * - `state`: 매 프레임 갱신되는 불변 스냅샷(useSyncExternalStore)
 * - `input`/`controls`: 엔진으로 바로 전달되는 안정적인 함수 객체
 * - `lesson`/`summary`: additive — 3대 운동 레슨 뷰와 완료 요약
 *
 * exerciseId·mode가 바뀌면 엔진을 새로 만든다. 렌더링 코드는 없다(three.js import 금지).
 */
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { createSimEngine, type SimEngine } from "./engine";
import { getSimSpec } from "./spec-registry";
import type { UseMachineSimulatorOptions, UseMachineSimulatorResult } from "./types";

const MAX_FRAME_SEC = 0.1;

interface EngineBox {
  key: string;
  engine: SimEngine;
}

export function useMachineSimulator(opts: UseMachineSimulatorOptions): UseMachineSimulatorResult {
  const { exerciseId, mode, loadKg, autoPlay, onComplete, logAdapter } = opts;
  const spec = useMemo(() => getSimSpec(exerciseId), [exerciseId]);
  const key = `${spec.id}:${mode}`;

  const [box, setBox] = useState<EngineBox>(() => ({
    key,
    engine: createSimEngine({ spec, mode, loadKg, autoPlay }),
  }));
  let engine = box.engine;
  if (box.key !== key) {
    // 운동·모드가 바뀌면 엔진을 새로 만든다(React 문서의 "props 변화에 state 맞추기" 패턴)
    const next = { key, engine: createSimEngine({ spec, mode, loadKg, autoPlay }) };
    setBox(next);
    engine = next.engine;
  }

  // 콜백·어댑터는 렌더마다 최신 값으로 바꿔 끼운다(엔진 재생성 없음)
  useEffect(() => {
    engine.setCallbacks({ onComplete, logAdapter });
  }, [engine, onComplete, logAdapter]);

  // 부모가 무게를 바꾸면 엔진에 반영한다(요약·HUD 표시용)
  useEffect(() => {
    if (loadKg !== undefined) engine.controls.setLoad(loadKg);
  }, [engine, loadKg]);

  useEffect(() => {
    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(MAX_FRAME_SEC, (now - last) / 1000);
      last = now;
      engine.tick(dt);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [engine]);

  const state = useSyncExternalStore(engine.subscribe, engine.getState, engine.getState);
  const lesson = useSyncExternalStore(engine.subscribe, engine.getLesson, engine.getLesson);
  const summary = useSyncExternalStore(engine.subscribe, engine.getSummary, engine.getSummary);

  return { spec, state, input: engine.input, controls: engine.controls, lesson, summary };
}

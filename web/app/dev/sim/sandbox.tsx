"use client";

import { useState } from "react";
import Link from "next/link";
import { Activity, ChevronDown } from "lucide-react";
import { MachineSim } from "@/components/sim";
import { SIM_EXERCISES } from "@/components/sim/catalog";
import type { SimMode, SimSummary } from "@/lib/sim";

export function SimSandbox() {
  const [exerciseId, setExerciseId] = useState<string>("back_squat");
  const [mode, setMode] = useState<SimMode>("demo");
  const [lastSummary, setLastSummary] = useState<SimSummary | null>(null);
  const groups = [...new Set(SIM_EXERCISES.map((e) => e.group))];
  return (
    <main className="sim-shell">
      <header className="sim-topbar">
        <span className="sim-brand-mark">
          <Activity size={22} aria-hidden />
        </span>
        <Link href="/" className="sim-brand">
          MIND GYM
        </Link>
        <p>나만의 속도로 익히는 운동</p>
      </header>
      <div className="sim-page-title">
        <div>
          <span className="sim-eyebrow">움직임을 배우는 공간</span>
          <h1>운동 스튜디오</h1>
          <p>먼저 눈으로 익히고, 내 리듬으로 한 번 더.</p>
        </div>
      </div>
      <div className="sim-picker">
        <div>
          <label htmlFor="exercise-picker">오늘 배울 운동</label>
          <div className="sim-select-wrap">
            <select
              id="exercise-picker"
              data-testid="exercise-select"
              value={exerciseId}
              onChange={(e) => {
                setExerciseId(e.target.value);
                setLastSummary(null);
              }}
            >
              {groups.map((group) => (
                <optgroup key={group} label={group}>
                  {SIM_EXERCISES.filter((e) => e.group === group).map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.nameKo}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <ChevronDown size={17} aria-hidden />
          </div>
        </div>
        <div className="sim-modes" role="group" aria-label="학습 모드">
          <button
            type="button"
            aria-pressed={mode === "demo"}
            onClick={() => {
              setMode("demo");
              setLastSummary(null);
            }}
            data-testid="mode-demo"
          >
            시연 보기
          </button>
          <button
            type="button"
            aria-pressed={mode === "experience"}
            onClick={() => {
              setMode("experience");
              setLastSummary(null);
            }}
            data-testid="mode-experience"
          >
            체험하기
          </button>
        </div>
      </div>
      <MachineSim
        exerciseId={exerciseId}
        mode={mode}
        onComplete={setLastSummary}
      />
      {lastSummary && (
        <p className="sim-completion-note" data-testid="sandbox-completion">
          체험 결과 수신: {lastSummary.reps}회. 샌드박스에서는 계정의 운동기록에
          저장하지 않습니다.
        </p>
      )}
      <footer className="sim-footer">
        <p>
          동작과 기구 사용 순서를 익히는 가상 연습입니다.
          <br />
          실제 운동은 자신의 상태에 맞게 진행하고, 자세는 현장 지도자에게
          확인하세요.
        </p>
        <p>
          기구 {SIM_EXERCISES.length}종 · 시연 / 체험
          <br />
          마우스·터치로 회전, 카메라 버튼으로 시점 선택
        </p>
      </footer>
    </main>
  );
}

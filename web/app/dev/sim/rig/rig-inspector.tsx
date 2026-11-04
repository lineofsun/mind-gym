"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { SIM_EXERCISES, type RenderSpec } from "@/components/sim/catalog";
import "@/components/sim/sim.css";

const SimScene = dynamic(() => import("@/components/sim/SimScene"), {
  ssr: false,
});
export function RigInspector({ specs }: { specs: RenderSpec[] }) {
  const [id, setId] = useState("back_squat"),
    [t, setT] = useState(0.5),
    [playing, setPlaying] = useState(false),
    [ghost, setGhost] = useState(false);
  const spec = specs.find((s) => s.id === id)!;
  useEffect(() => {
    if (!playing) return;
    let frame = 0,
      elapsed = 0,
      last = performance.now();
    const tick = (now: number) => {
      elapsed += Math.min((now - last) / 1000, 0.1);
      last = now;
      setT((1 - Math.cos((elapsed * Math.PI) / 2.5)) / 2);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);
  return (
    <main className="sim-shell" data-visual-qa="true">
      <h1>기구 자세 검사</h1>
      <p>
        기구 리그·앵커 검증용 화면 · 체험 판정과 운동기록은 생성하지 않습니다.
      </p>
      <div className="sim-picker">
        <label>
          기구
          <select
            aria-label="검사 기구"
            value={id}
            onChange={(e) => setId(e.target.value)}
          >
            {SIM_EXERCISES.map((e) => (
              <option key={e.id} value={e.id}>
                {e.nameKo}
              </option>
            ))}
          </select>
        </label>
        <div className="sim-segments">
          <button
            type="button"
            aria-pressed={playing}
            onClick={() => setPlaying(!playing)}
          >
            검사 재생
          </button>
          <button
            type="button"
            aria-pressed={ghost}
            onClick={() => setGhost(!ghost)}
          >
            고스트 검사
          </button>
        </div>
      </div>
      <div className="sim-stage">
        <SimScene
          key={id}
          spec={spec}
          t={t}
          phaseIndex={1}
          phaseName="eccentric"
          activeMistake={ghost ? (spec.mistakes[0]?.id ?? null) : null}
          highlight
          loadKg={40}
          playing={playing}
          speed={1}
          view="threeQuarter"
          orbit={false}
          reducedMotion={false}
          onOrbitEnd={() => {}}
          onStats={() => {}}
        />
      </div>
      <label>
        동작 위치{" "}
        <input
          aria-label="검사 동작 위치"
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={t}
          onChange={(e) => {
            setPlaying(false);
            setT(Number(e.target.value));
          }}
        />
        {t.toFixed(2)}
      </label>
    </main>
  );
}

"use client";

import dynamic from "next/dynamic";
import {
  Component,
  useCallback,
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Eye,
  Layers3,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Wind,
} from "lucide-react";
import { useReducedMotion } from "@/lib/world/use-reduced-motion";
import { useMachineSimulator, type SimMode, type SimSummary } from "@/lib/sim";
import { BIG_THREE, CARDIO, muscleName, SIM_EXERCISES } from "./catalog";
import type { CameraView, SceneProps } from "./SimScene";
import "./sim.css";

const SimScene = dynamic(() => import("./SimScene"), {
  ssr: false,
  loading: () => (
    <div className="sim-fallback" role="status">
      운동 장면을 준비하고 있어요…
    </div>
  ),
});
const LESSONS = [
  "세팅 확인",
  "브레이싱·호흡",
  "동작 체크",
  "템포 체험",
  "실수 비교",
  "결과 요약",
];
const PHASES: Record<string, string> = {
  setup: "준비",
  eccentric: "이완",
  bottom: "하단 정지",
  concentric: "수축",
  peak: "정점",
  top: "상단",
  rest: "휴식",
  complete: "완료",
};

class SceneBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="sim-fallback" role="alert">
        3D 화면을 열지 못했어요. 자막과 단계 안내는 계속 사용할 수 있습니다.
        <button type="button" onClick={() => this.setState({ failed: false })}>
          3D 다시 열기
        </button>
      </div>
    ) : (
      this.props.children
    );
  }
}

export interface MachineSimProps {
  exerciseId: string;
  mode: SimMode;
  onComplete?: (summary: SimSummary) => void;
}

/** Public integration entry point. A change of exercise/mode starts a fresh session. */
export function MachineSim(props: MachineSimProps) {
  if (!SIM_EXERCISES.some((exercise) => exercise.id === props.exerciseId))
    return (
      <section className="machine-sim" role="status">
        <p>이 운동의 시연은 준비 중입니다. 다른 운동을 선택해 주세요.</p>
      </section>
    );
  return <Session key={`${props.exerciseId}:${props.mode}`} {...props} />;
}

function Session({ exerciseId, mode, onComplete }: MachineSimProps) {
  const id = useId();
  const exercise = SIM_EXERCISES.find((e) => e.id === exerciseId);
  const reducedMotion = useReducedMotion();
  const [summary, setSummary] = useState<SimSummary | null>(null);
  const complete = useCallback(
    (result: SimSummary) => {
      setSummary(result);
      onComplete?.(result);
    },
    [onComplete],
  );
  const { spec, state, input, controls, lesson } = useMachineSimulator({
    exerciseId,
    mode,
    onComplete: complete,
    autoPlay: !reducedMotion,
  });
  const load = state.loadKg;
  const [highlight, setHighlight] = useState(true);
  const [view, setView] = useState<CameraView>(
    mode === "experience" && spec.camera.experience.includes("side")
      ? "side"
      : "threeQuarter",
  );
  const [orbit, setOrbit] = useState(false);
  const [held, setHeld] = useState(false);
  const [dragTarget, setDragTarget] = useState<number | null>(null);
  const shortcutHeld = useRef(false);
  const [stats, setStats] = useState<
    Parameters<SceneProps["onStats"]>[0] | null
  >(null);
  const currentMistake = spec.mistakes.find(
    (m) => m.id === state.activeMistake,
  );
  const isExperience = mode === "experience",
    bigThree = BIG_THREE.has(exerciseId),
    cardio = CARDIO.has(exerciseId);
  const loadUnit =
    spec.experience.loadUnit === "level"
      ? "단계"
      : (spec.experience.loadUnit ?? "kg");
  const canInput =
    isExperience &&
    !summary &&
    (!state.lessonStep || state.lessonStep === 2 || state.lessonStep === 4);
  const supportsDrag = spec.experience.inputs.includes("drag");
  const startHold = () => {
    setHeld(true);
    setDragTarget(null);
    input.holdStart();
    if (state.lessonStep !== 2) controls.play();
  };
  const release = () => {
    setHeld(false);
    input.holdEnd();
  };
  const pauseForPreference = useEffectEvent(() => {
    if (reducedMotion) {
      controls.pause();
      setOrbit(false);
    }
  });
  const cancelInput = useEffectEvent(() => {
    shortcutHeld.current = false; // V1 리뷰(L1): blur 중 keyup 유실 시 다음 Space가 삼켜지지 않게
    setHeld(false);
    input.holdEnd();
    controls.pause();
  });
  const keyDown = useEffectEvent((event: KeyboardEvent) => {
    if (
      event.code !== "Space" ||
      event.repeat ||
      !canInput ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    )
      return;
    const target = event.target;
    if (
      target instanceof Element &&
      target.closest("button, input, select, textarea, [contenteditable=true]")
    )
      return;
    event.preventDefault();
    shortcutHeld.current = true;
    startHold();
  });
  const keyUp = useEffectEvent((event: KeyboardEvent) => {
    if (event.code !== "Space" || !shortcutHeld.current) return;
    event.preventDefault();
    shortcutHeld.current = false;
    setHeld(false);
    input.holdEnd();
  });
  useEffect(() => {
    const frame = requestAnimationFrame(pauseForPreference);
    return () => cancelAnimationFrame(frame);
  }, [reducedMotion]);
  useEffect(() => {
    const hidden = () => {
      if (document.hidden) cancelInput();
    };
    const blur = () => cancelInput();
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("blur", blur);
    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    return () => {
      document.removeEventListener("visibilitychange", hidden);
      window.removeEventListener("blur", blur);
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
    };
  }, []);

  const chooseLoad = (kg: number) => controls.setLoad(kg);
  const reset = () => {
    release();
    setDragTarget(null);
    controls.reset();
    setSummary(null);
  };
  const chooseMistake = (value: string) =>
    controls.toggleMistake(value || null);
  const step = state.lessonStep;
  const canNext = lesson?.canAdvance ?? true;
  return (
    <section
      className="machine-sim"
      aria-label={`${exercise?.nameKo ?? exerciseId} ${isExperience ? "체험" : "시연"}`}
      data-testid="machine-sim"
      data-mode={mode}
      data-exercise={exerciseId}
      data-phase={state.phaseName}
      data-rep={state.rep}
      data-lesson={state.lessonStep ?? "none"}
      data-playing={state.playing}
      data-t={state.t.toFixed(5)}
      data-completed={state.completed}
    >
      <div className="sim-stage-column">
        <div
          className="sim-stage"
          data-testid="sim-stage"
          role="img"
          aria-label={`${exercise?.nameKo ?? "운동"} 기구와 아바타의 동작. 아래 자막과 카메라 버튼으로 살펴볼 수 있습니다.`}
        >
          <div className="sim-stage-label">
            <span className="sim-dot" />
            {isExperience ? "직접 움직여 보기" : "동작 살펴보기"}
            <span className="sim-stage-tag">{exercise?.equipment}</span>
          </div>
          <SceneBoundary>
            <SimScene
              spec={spec}
              t={state.t}
              phaseIndex={state.phaseIndex}
              phaseName={state.phaseName}
              activeMistake={state.activeMistake}
              highlight={highlight}
              loadKg={load}
              playing={state.playing}
              speed={state.speed}
              view={view}
              orbit={orbit}
              reducedMotion={reducedMotion}
              onOrbitEnd={() => setOrbit(false)}
              onStats={setStats}
            />
          </SceneBoundary>
          {isExperience && (
            <div className="sim-stage-cue">
              {summary ? (
                <>체험 완료 · {summary.reps}회</>
              ) : (
                <>
                  {PHASES[state.phaseName] ?? "동작 연습"} ·{" "}
                  {state.breath === "in"
                    ? "들이마시기"
                    : state.breath === "out"
                      ? "내쉬기"
                      : "호흡 확인"}{" "}
                  · {state.rep}회
                </>
              )}
            </div>
          )}
          <div className="sim-stage-bottom">
            <span>
              <span className="sim-key-dot primary" />
              주동근 <span className="sim-key-dot secondary" />
              보조근{" "}
              {currentMistake && (
                <>
                  <span className="sim-key-dot ghost" />
                  실수 비교
                </>
              )}
            </span>
            <span className="sim-fps" data-testid="fps">
              {!state.playing && !orbit
                ? "정지됨"
                : stats
                  ? process.env.NODE_ENV === "development"
                    ? `${stats.fps} fps`
                    : "재생 중"
                  : "장면 준비 중"}
            </span>
          </div>
        </div>
        <div className="sim-camera" role="group" aria-label="카메라 조작">
          <div className="sim-segments">
            {(
              [
                ["threeQuarter", "입체"],
                ["front", "정면"],
                ["side", "측면"],
                ["auto", "단계별"],
              ] as const
            ).map(([value, label]) => (
              <button
                type="button"
                key={value}
                aria-pressed={view === value}
                onClick={() => {
                  setView(value);
                  setOrbit(false);
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            className="sim-icon-button"
            type="button"
            aria-pressed={orbit}
            disabled={reducedMotion}
            onClick={() => setOrbit(!orbit)}
          >
            <RotateCw size={16} aria-hidden />
            자동 회전
          </button>
          <button
            className="sim-icon-button"
            type="button"
            aria-pressed={highlight}
            onClick={() => setHighlight(!highlight)}
          >
            <Layers3 size={16} aria-hidden />
            근육 보기
          </button>
        </div>
        <div
          className="sim-caption"
          data-testid="sim-caption"
          aria-live="polite"
          aria-atomic="true"
        >
          <span>{PHASES[state.phaseName] ?? "동작 안내"}</span>
          <p>{state.captionKo}</p>
        </div>
        <div className="sim-muscles">
          <div>
            <span className="sim-eyebrow">주동근</span>
            <p>{spec.muscleHighlight.primary.map(muscleName).join(" · ")}</p>
          </div>
          <div>
            <span className="sim-eyebrow">보조근</span>
            <p>
              {spec.muscleHighlight.secondary.map(muscleName).join(" · ") ||
                "—"}
            </p>
          </div>
        </div>
      </div>

      <aside className="sim-controls" aria-label="시뮬레이터 조작">
        <div className="sim-control-heading">
          <span className="sim-eyebrow">
            {isExperience ? "나의 움직임 연습" : "움직임을 익히는 시간"}
          </span>
          <h2>
            {isExperience ? "천천히, 내 리듬으로." : "한 번의 움직임을 자세히."}
          </h2>
          <p>
            {isExperience
              ? "화면에서 동작과 호흡의 순서를 연습해 보세요."
              : "카메라를 돌려 보고, 느리게 재생하며 동작을 살펴보세요."}
          </p>
        </div>
        {isExperience && step && (
          <div className="sim-lesson" data-testid="lesson-panel">
            <div className="sim-lesson-heading">
              <strong>
                {step}. {LESSONS[step - 1]}
              </strong>
              <span>{step} / 6</span>
            </div>
            <ol className="sim-steps" aria-label="레슨 진행">
              {LESSONS.map((name, i) => (
                <li
                  key={name}
                  aria-current={step === i + 1 ? "step" : undefined}
                  className={step > i + 1 ? "done" : ""}
                >
                  <span>
                    {step > i + 1 ? <Check size={13} aria-hidden /> : i + 1}
                  </span>
                  <small>{name}</small>
                </li>
              ))}
            </ol>
            {lesson && <p>{lesson.instructionKo}</p>}
            {!!lesson?.items.length && (
              <div className="sim-checks">
                {lesson.items.map((item) => (
                  <label key={item.id}>
                    <input
                      type="checkbox"
                      checked={item.done}
                      onChange={() => controls.confirmLessonItem(item.id)}
                    />
                    <span>
                      {item.labelKo}
                      {item.detailKo && (
                        <small className="sim-check-detail">
                          {item.detailKo}
                        </small>
                      )}
                    </span>
                  </label>
                ))}
              </div>
            )}
            {step === 2 && lesson && (
              <p>
                호흡 연습 {lesson.breathCyclesDone} /{" "}
                {lesson.breathCyclesTarget}회 · 아래 버튼을 누르고 떼며 안내를
                따라가요.
              </p>
            )}
            {step === 6 && !summary && <p>체험 결과를 정리하고 있어요.</p>}
            {step < 6 && (
              <button
                type="button"
                className="sim-next"
                disabled={!canNext}
                onClick={() => {
                  release();
                  controls.nextLessonStep();
                }}
              >
                {step === 4
                  ? "실수 비교로"
                  : step === 5
                    ? "결과 보기"
                    : "확인했어요, 다음"}
                <ArrowRight size={16} aria-hidden />
              </button>
            )}
            {lesson?.blockedReasonKo && (
              <p className="sim-score-note">{lesson.blockedReasonKo}</p>
            )}
            {step > 1 && step < 6 && (
              <button
                type="button"
                className="sim-icon-button"
                onClick={() => {
                  release();
                  controls.prevLessonStep();
                }}
              >
                이전 단계
              </button>
            )}
          </div>
        )}

        {!summary && (
          <>
            <div className="sim-tempo">
              <div
                className="sim-ring"
                role="img"
                aria-label={`템포 진행 ${Math.round(state.phaseProgress * 100)}퍼센트`}
              >
                <svg viewBox="0 0 100 100" aria-hidden>
                  <circle cx="50" cy="50" r="43" className="sim-ring-track" />
                  <circle
                    cx="50"
                    cy="50"
                    r="43"
                    className="sim-ring-value"
                    strokeDasharray={`${state.phaseProgress * 270.18} 270.18`}
                  />
                </svg>
                <div>
                  <strong>
                    {isExperience
                      ? state.rep
                      : state.speed === 0.5
                        ? "0.5"
                        : "1"}
                    <small>{isExperience ? "반복" : "배속"}</small>
                  </strong>
                </div>
              </div>
              <div className="sim-tempo-text">
                <strong>{PHASES[state.phaseName] ?? "동작 연습"}</strong>
                <p>
                  {spec.experience.tempo.concentric}초 수축 ·{" "}
                  {spec.experience.tempo.pause}초 정지
                  <br />
                  {spec.experience.tempo.eccentric}초 이완
                </p>
                <span className="sim-breath">
                  <Wind size={16} aria-hidden />
                  {state.breath === "in"
                    ? "들이마시기"
                    : state.breath === "out"
                      ? "내쉬기"
                      : state.breath === "hold"
                        ? "짧게 지지 · 호흡 확인"
                        : "편하게 호흡하기"}
                </span>
              </div>
            </div>
            <div className="sim-playback">
              <button
                className="sim-primary"
                type="button"
                onClick={() => {
                  release();
                  if (state.playing) controls.pause();
                  else controls.play();
                }}
              >
                {state.playing ? (
                  <Pause size={17} aria-hidden />
                ) : (
                  <Play size={17} aria-hidden />
                )}
                {state.playing ? "일시정지" : "재생"}
              </button>
              <div className="sim-segments" role="group" aria-label="재생 속도">
                {([0.5, 1] as const).map((s) => (
                  <button
                    type="button"
                    key={s}
                    aria-pressed={state.speed === s}
                    onClick={() => controls.setSpeed(s)}
                  >
                    {s}×
                  </button>
                ))}
              </div>
              <button
                className="sim-reset"
                type="button"
                onClick={reset}
                aria-label="처음부터 다시"
              >
                <RotateCcw size={18} aria-hidden />
              </button>
            </div>

            {isExperience && (
              <div className="sim-experience" data-testid="experience-hud">
                <div className="sim-inputs">
                  <button
                    type="button"
                    className={`sim-hold ${held ? "held" : ""}`}
                    disabled={!canInput}
                    aria-pressed={held}
                    data-testid="hold-button"
                    onPointerDown={(e) => {
                      if (!canInput || e.button !== 0) return; // V1 리뷰(L3): 우클릭·휠클릭은 홀드 아님
                      try {
                        e.currentTarget.setPointerCapture(e.pointerId);
                      } catch {
                        // V1 리뷰(L2): 합성 pointerdown(테스트)이나 비활성 포인터는 캡처 없이 진행
                      }
                      startHold();
                    }}
                    onPointerUp={release}
                    onPointerCancel={() => {
                      release();
                      controls.pause();
                    }}
                    onLostPointerCapture={release}
                    onKeyDown={(e) => {
                      if (
                        (e.code === "Space" || e.code === "Enter") &&
                        !e.repeat
                      ) {
                        e.preventDefault();
                        startHold();
                      }
                    }}
                    onKeyUp={(e) => {
                      if (e.code === "Space" || e.code === "Enter") {
                        e.preventDefault();
                        release();
                      }
                    }}
                    onBlur={release}
                  >
                    <span>
                      {cardio
                        ? "리듬에 맞춰 누르기"
                        : held
                          ? "계속 누르기"
                          : step === 2
                            ? "누르며 호흡 연습"
                            : "누르고 움직이기"}
                    </span>
                    <small>
                      Space 또는 터치 ·{" "}
                      {cardio
                        ? "박자에 맞춰 누르기"
                        : step === 2
                          ? "떼며 내쉬기"
                          : "떼면 이완"}
                    </small>
                  </button>
                  {supportsDrag && (
                    <label className="sim-drag" htmlFor={`${id}-motion`}>
                      <span>동작</span>
                      <input
                        id={`${id}-motion`}
                        type="range"
                        min="0"
                        max="1"
                        step="0.01"
                        value={dragTarget ?? state.t}
                        disabled={!canInput || step === 2}
                        aria-label="동작 위치"
                        aria-orientation="vertical"
                        onFocus={() => setDragTarget(state.t)}
                        onBlur={() => setDragTarget(null)}
                        onChange={(e) => {
                          const target = Number(e.target.value);
                          setDragTarget(target);
                          controls.play();
                          input.drag(target);
                        }}
                      />
                      <span>{Math.round((dragTarget ?? state.t) * 100)}%</span>
                    </label>
                  )}
                </div>
                <p className="sim-feedback" aria-live="polite">
                  {state.feedbackKo ||
                    (canInput
                      ? "목표 템포에 맞춰 천천히 움직여요."
                      : "위 레슨 안내를 확인한 뒤 체험을 시작해요.")}
                </p>
                {state.phaseName === "rest" && (
                  <button
                    type="button"
                    className="sim-next"
                    onClick={controls.skipRest}
                  >
                    휴식 {Math.ceil(state.restRemainingSec)}초 · 다음 세트
                  </button>
                )}
                <dl className="sim-scores">
                  <div>
                    <dt>세트</dt>
                    <dd>
                      {state.set}
                      <small> / {state.targetSets}</small>
                    </dd>
                  </div>
                  <div>
                    <dt>템포 정확도</dt>
                    <dd>
                      {Math.round(state.tempoAccuracy * 100)}
                      <small>%</small>
                    </dd>
                  </div>
                  <div>
                    <dt>입력 연습 점수</dt>
                    <dd>
                      {Math.round(state.formScore)}
                      <small>점</small>
                    </dd>
                  </div>
                </dl>
                <p className="sim-score-note">
                  화면 입력을 평가한 결과이며 실제 신체 자세를 측정하지
                  않습니다.
                </p>
              </div>
            )}
            <fieldset className="sim-load">
              <legend>
                {cardio
                  ? "강도·속도 선택"
                  : bigThree
                    ? "바벨·원판 선택"
                    : "무게 선택"}
                <span>
                  {load} {loadUnit}
                </span>
              </legend>
              <div className="sim-load-options">
                {spec.experience.loadOptionsKg.map((kg) => (
                  <button
                    type="button"
                    key={kg}
                    aria-pressed={load === kg}
                    onClick={() => chooseLoad(kg)}
                  >
                    <span
                      className={bigThree ? "sim-plate-icon" : "sim-pin-icon"}
                      aria-hidden
                    />
                    {kg}
                    <small>{loadUnit}</small>
                  </button>
                ))}
              </div>
              <p>
                {spec.experience.loadGuideKo ??
                  `시작 안내 ${spec.experience.beginnerLoadKg}${loadUnit} · 화면 연습용 선택입니다.`}
                {exerciseId === "conventional_deadlift" &&
                  " 얇은 원판은 시작 높이를 표시합니다."}
              </p>
            </fieldset>
          </>
        )}

        <div className="sim-mistake">
          <label htmlFor={`${id}-mistake`}>
            <Eye size={16} aria-hidden />
            흔한 실수 비교
          </label>
          <div className="sim-select-wrap">
            <select
              id={`${id}-mistake`}
              value={state.activeMistake ?? ""}
              onChange={(e) => chooseMistake(e.target.value)}
              data-testid="mistake-select"
            >
              <option value="">정상 동작만 보기</option>
              {spec.mistakes.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.labelKo}
                </option>
              ))}
            </select>
            <ChevronDown size={16} aria-hidden />
          </div>
          {currentMistake && (
            <p className="sim-ghost-note">
              분홍 고스트: {currentMistake.labelKo}
            </p>
          )}
        </div>
        {summary && (
          <div className="sim-summary" data-testid="sim-summary" role="status">
            <span className="sim-eyebrow">체험 완료</span>
            <h3>한 걸음 더 익숙해졌어요.</h3>
            <dl className="sim-scores">
              <div>
                <dt>완료 세트</dt>
                <dd>{summary.sets}</dd>
              </div>
              <div>
                <dt>반복</dt>
                <dd>{summary.reps}</dd>
              </div>
              <div>
                <dt>템포</dt>
                <dd>
                  {Math.round(summary.tempoAccuracy * 100)}
                  <small>%</small>
                </dd>
              </div>
            </dl>
            <p>
              {summary.loadKg}
              {loadUnit} · 입력 연습 점수 {Math.round(summary.formScore)}점
            </p>
            <ul>
              {summary.tipsKo.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
            <p className="sim-score-note">
              이 화면의 결과를 연동 화면에 전달했어요. 실제 운동기록 저장 여부는
              연결된 화면에서 확인해 주세요.
            </p>
            <button type="button" className="sim-primary" onClick={reset}>
              <RotateCcw size={16} aria-hidden />
              다시 연습하기
            </button>
          </div>
        )}
        {reducedMotion && (
          <p className="sim-score-note">
            움직임 줄이기 설정을 적용했어요. 필요할 때 재생을 선택할 수
            있습니다.
          </p>
        )}
      </aside>
    </section>
  );
}

export default MachineSim;

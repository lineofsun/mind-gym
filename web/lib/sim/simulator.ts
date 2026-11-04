/**
 * MachineSimulator — 렌더링과 무관한 순수 상태 머신.
 *
 * - demo: 스펙 위상을 목표 템포(0.5×/1×)로 재생하며 t·자막·호흡·반복을 노출한다.
 * - experience(rep): 홀드(누름=수축/뗌=이완)·드래그(t 직접) 입력으로 위상을 진행하고
 *   목표 템포 대비 오차율로 피드백·템포 정확도·자세 점수를 낸다.
 * - experience(cyclic): 탭 케이던스로 유산소 스테이지를 진행한다.
 *
 * 시간은 외부에서 `tick(dtSec)`로 공급한다(React 훅은 rAF, 테스트는 고정 dt).
 *
 * 일시정지: `pause()` 동안 체험 모드는 시간을 완전히 멈춘다(위상 t·위상 경과·휴식 카운트다운·
 * 케이던스·elapsedSec). 일시정지 중의 뗌은 재개 때 한 번 처리하고, 누름·드래그는 일시정지를
 * 풀고 평소처럼 처리한다. 데모 모드는 기존대로 `playing`이 재생 여부를 정한다.
 */
import type { SimSpec } from "./schema";
import {
  buildPhaseCycle,
  clamp01,
  findCyclePhase,
  interpolateT,
  type CyclePhase,
  type PhaseCycle,
} from "./phase-cycle";
import {
  cycleAccuracy,
  deriveVerbs,
  emptyStats,
  FEEDBACK,
  formScore,
  judgeCadence,
  judgePhase,
  sessionTempoAccuracy,
  summaryTips,
  type MovementVerbs,
  type PhaseJudgement,
  type SessionStats,
} from "./tempo-judge";
import type { SimMode, SimSpeed, SimState, SimSummary } from "./types";

export interface MachineSimulatorOptions {
  spec: SimSpec;
  mode: SimMode;
  loadKg?: number;
  /** 데모 자동 재생(기본 true). 체험은 입력으로 시작한다 */
  autoPlay?: boolean;
  /** 레슨 등에서 세트·반복 목표를 덮어쓴다 */
  targetSets?: number;
  targetReps?: number;
  onComplete?: (summary: SimSummary) => void;
}

type Listener = () => void;
type ExperienceStage = "setup" | "cycle" | "rest" | "complete";

export const SETUP_DEMO_SEC = 1.2;
export const FEEDBACK_TTL_SEC = 2.5;
export const DEFAULT_REST_SEC = 60;
export const DRAG_EPSILON = 0.03;
export const TAP_DEBOUNCE_SEC = 0.15;
const T_EPSILON = 1e-4;

export const CAPTION = {
  armed: "준비됐어요. 버튼을 떼면 시작해요",
  pressToStart: "준비되면 버튼을 누르세요",
  rest: (sec: number) => `휴식 ${Math.ceil(sec)}초 · 버튼을 누르면 바로 다음 세트`,
  complete: "완료! 요약 카드를 확인해요",
} as const;

export class MachineSimulator {
  readonly spec: SimSpec;
  readonly mode: SimMode;
  readonly cycle: PhaseCycle;
  readonly verbs: MovementVerbs;

  private readonly listeners = new Set<Listener>();
  private readonly opts: MachineSimulatorOptions;
  private state: SimState;
  private summary: SimSummary | null = null;
  private stats: SessionStats = emptyStats();
  private completedSets = 0;
  private totalReps = 0;
  private feedbackAge = 0;

  // demo
  private demoIdx = -1;
  private demoElapsed = 0;
  private demoCyclePos = 0;

  // experience(rep)
  private exStage: ExperienceStage = "setup";
  private holding = false;
  private armed = false;
  private exIdx = 0;
  private waitingFlip = false;
  private phaseElapsed = 0;
  private extremeT = 0;
  private cycleJudgements: PhaseJudgement[] = [];
  private cyclePartial = false;
  private cycleHasPause = false;
  private cyclePauseRespected = true;
  private restRemaining = 0;
  private dragMode = false;
  private dragT = 0;
  private dragHolding: boolean | null = null;
  /** pause()로 멈춘 상태(체험 모드의 시간 진행을 막는다) */
  private paused = false;
  /** 일시정지 중 들어온 뗌 입력 — 재개 때 한 번 처리한다 */
  private pendingRelease = false;

  // experience(cyclic)
  private stageIdx = -1;
  private stageElapsed = 0;
  private sinceLastTap = 0;
  private taps = 0;
  private estCycleSec = 1;

  constructor(opts: MachineSimulatorOptions) {
    this.opts = opts;
    this.spec = opts.spec;
    this.mode = opts.mode;
    this.cycle = buildPhaseCycle(opts.spec);
    this.verbs = deriveVerbs(opts.spec);
    this.state = this.initialState();
    this.resetInternal();
  }

  // ---------------------------------------------------------------------
  // 스냅샷·구독
  // ---------------------------------------------------------------------
  getState = (): SimState => this.state;
  getSummary = (): SimSummary | null => this.summary;
  getStats(): SessionStats {
    return this.stats;
  }

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private commit(patch: Partial<SimState>) {
    this.state = { ...this.state, ...patch };
    for (const listener of this.listeners) listener();
  }

  private initialState(): SimState {
    const { spec, mode, opts } = this;
    const setup = this.cycle.setup;
    return {
      phaseIndex: 0,
      phaseName: setup.name,
      t: this.cycle.startT,
      captionKo: mode === "experience" ? `${setup.captionKo} · ${CAPTION.pressToStart}` : setup.captionKo,
      breath: null,
      set: 1,
      rep: 0,
      tempoAccuracy: 1,
      formScore: 100,
      feedbackKo: null,
      lessonStep: null,
      activeMistake: null,
      speed: 1,
      playing: mode === "demo" ? (opts.autoPlay ?? true) : false,
      mode,
      phaseProgress: 0,
      holding: false,
      loadKg: opts.loadKg ?? spec.experience.beginnerLoadKg,
      targetSets: opts.targetSets ?? (this.cycle.movement === "cyclic" ? 1 : spec.experience.defaultSets),
      targetReps: opts.targetReps ?? spec.experience.defaultReps,
      completed: false,
      restRemainingSec: 0,
      elapsedSec: 0,
    };
  }

  private resetInternal() {
    this.summary = null;
    this.stats = emptyStats();
    this.completedSets = 0;
    this.totalReps = 0;
    this.feedbackAge = 0;
    this.demoIdx = -1;
    this.demoElapsed = 0;
    this.demoCyclePos = 0;
    this.exStage = "setup";
    this.holding = false;
    this.armed = false;
    this.exIdx = 0;
    this.waitingFlip = false;
    this.phaseElapsed = 0;
    this.extremeT = this.cycle.startT;
    this.cycleJudgements = [];
    this.cyclePartial = false;
    this.cycleHasPause = false;
    this.cyclePauseRespected = true;
    this.restRemaining = 0;
    this.dragMode = false;
    this.dragT = this.cycle.startT;
    this.dragHolding = null;
    this.paused = false;
    this.pendingRelease = false;
    this.stageIdx = -1;
    this.stageElapsed = 0;
    this.sinceLastTap = 0;
    this.taps = 0;
    this.estCycleSec = this.cycle.phases[0]?.cycleSec ?? 1;
  }

  // ---------------------------------------------------------------------
  // 컨트롤
  // ---------------------------------------------------------------------
  play() {
    if (this.state.completed) return;
    const wasPaused = this.paused;
    this.paused = false;
    this.commit({ playing: true });
    if (wasPaused && this.pendingRelease) {
      // 일시정지 중에 뗀 입력을 지금 반영한다(시간은 멈춰 있었으므로 판정은 일시정지 시점 기준)
      this.pendingRelease = false;
      if (this.mode === "experience" && this.cycle.movement !== "cyclic") this.onInputChange(false);
    }
  }

  pause() {
    this.paused = true;
    this.commit({ playing: false });
  }

  setSpeed(speed: SimSpeed) {
    if (speed !== 0.5 && speed !== 1) return;
    this.commit({ speed });
  }

  toggleMistake(id: string | null) {
    if (id !== null && !this.spec.mistakes.some((m) => m.id === id)) return;
    const activeMistake = id === null || this.state.activeMistake === id ? null : id;
    this.commit({ activeMistake });
  }

  setLoad(kg: number) {
    if (!Number.isFinite(kg) || kg < 0) return;
    this.commit({ loadKg: kg });
  }

  reset() {
    const { loadKg, speed, activeMistake } = this.state;
    this.resetInternal();
    this.state = { ...this.initialState(), loadKg, speed, activeMistake };
    this.commit({});
  }

  skipRest() {
    if (this.exStage !== "rest") return;
    this.startSet();
  }

  /** 데모 타임라인을 특정 위상의 시작/끝으로 옮기고 멈춘다(레슨 체크포인트·고스트 비교). */
  seekPhase(name: string, position: "start" | "end" = "end") {
    const phase = findCyclePhase(this.cycle, name);
    if (!phase) return;
    if (phase === this.cycle.setup) {
      this.demoIdx = -1;
      this.demoElapsed = 0;
      this.commit({
        playing: false,
        phaseIndex: 0,
        phaseName: phase.name,
        captionKo: phase.captionKo,
        breath: phase.breath,
        phaseProgress: 0,
        t: this.cycle.startT,
      });
      return;
    }
    const index = this.cycle.phases.indexOf(phase);
    this.demoIdx = index;
    const progress = position === "end" ? 1 : 0;
    this.demoElapsed = progress * phase.durationSec;
    this.commit({
      playing: false,
      phaseIndex: phase.specIndex,
      phaseName: phase.name,
      captionKo: phase.captionKo,
      breath: phase.breath,
      phaseProgress: progress,
      t: interpolateT(phase, progress),
    });
  }

  // ---------------------------------------------------------------------
  // 입력
  // ---------------------------------------------------------------------
  holdStart() {
    if (this.mode !== "experience") {
      this.commit({ holding: true });
      return;
    }
    // 누름은 일시정지를 풀고 평소처럼 처리한다
    if (this.paused) this.play();
    this.dragMode = false;
    this.dragHolding = null;
    if (this.holding) return;
    this.holding = true;
    if (this.cycle.movement === "cyclic") {
      this.cyclicTap();
      this.commit({ holding: true });
      return;
    }
    this.onInputChange(true);
    this.commit({ holding: true });
  }

  holdEnd() {
    if (this.mode !== "experience") {
      this.commit({ holding: false });
      return;
    }
    if (!this.holding) return;
    this.holding = false;
    if (this.paused) {
      // 일시정지 중의 뗌은 위상을 움직이지 않고 재개 때 처리한다
      if (this.cycle.movement !== "cyclic") this.pendingRelease = true;
      this.commit({ holding: false });
      return;
    }
    if (this.cycle.movement !== "cyclic") this.onInputChange(false);
    this.commit({ holding: false });
  }

  drag(t: number) {
    if (!Number.isFinite(t)) return;
    const clamped = clamp01(t);
    if (this.mode !== "experience" || this.cycle.movement === "cyclic") {
      this.commit({ t: clamped });
      return;
    }
    if (!this.spec.experience.inputs.includes("drag")) return;
    if (this.paused) this.play();
    this.dragMode = true;
    this.dragT = clamped;
  }

  /** 홀드 입력 변화(드래그는 방향으로 환산) */
  private onInputChange(holding: boolean) {
    const phases = this.cycle.phases;
    if (!phases.length) return;
    switch (this.exStage) {
      case "setup": {
        const first = phases[0];
        if (holding) {
          if (first.drive === "hold") this.enterPhase(0);
          else {
            this.armed = true;
            this.commit({ captionKo: CAPTION.armed, playing: true });
          }
        } else if (this.armed && first.drive === "release") {
          this.armed = false;
          this.enterPhase(0);
        }
        return;
      }
      case "rest":
        if (holding) this.startSet();
        return;
      case "complete":
        return;
      case "cycle":
        break;
    }
    const phase = phases[this.exIdx];
    const matches = (holding ? "hold" : "release") === phase.drive;
    if (this.waitingFlip) {
      if (matches) {
        this.waitingFlip = false;
        this.enterPhase(this.exIdx, true);
      }
      return;
    }
    if (matches) return;
    if (phase.isMotion) this.cutMotionPhase(holding);
    else this.completePausePhase();
  }

  // ---------------------------------------------------------------------
  // 시간 진행
  // ---------------------------------------------------------------------
  tick(dtSec: number) {
    if (!Number.isFinite(dtSec) || dtSec <= 0) return;
    // 체험 모드 일시정지: 위상·휴식·케이던스·경과 시간을 모두 멈춘다(T09V 실터치 QA: 일시정지 중 t 진행 결함)
    if (this.mode === "experience" && this.paused) return;
    const dt = Math.min(dtSec, 0.25);
    const patch: Partial<SimState> = { elapsedSec: this.state.elapsedSec + dt };
    if (this.state.feedbackKo) {
      this.feedbackAge += dt;
      if (this.feedbackAge >= FEEDBACK_TTL_SEC) patch.feedbackKo = null;
    }
    if (this.mode === "demo") {
      if (this.state.playing) {
        Object.assign(patch, this.cycle.movement === "cyclic" ? this.demoCyclicTick(dt * this.state.speed) : this.demoRepTick(dt * this.state.speed));
      }
    } else if (this.cycle.movement === "cyclic") {
      Object.assign(patch, this.cyclicTick(dt));
    } else {
      Object.assign(patch, this.experienceTick(dt));
    }
    this.commit(patch);
  }

  private phasePatch(phase: CyclePhase, progress: number, t: number): Partial<SimState> {
    return {
      phaseIndex: phase.specIndex,
      phaseName: phase.name,
      captionKo: phase.captionKo,
      breath: phase.breath,
      phaseProgress: clamp01(progress),
      t,
    };
  }

  // ---- demo -------------------------------------------------------------
  private demoRepTick(step: number): Partial<SimState> {
    const phases = this.cycle.phases;
    if (this.demoIdx < 0) {
      this.demoElapsed += step;
      if (this.demoElapsed < SETUP_DEMO_SEC) {
        return this.phasePatch(this.cycle.setup, this.demoElapsed / SETUP_DEMO_SEC, this.cycle.startT);
      }
      this.demoIdx = 0;
      this.demoElapsed = 0;
    }
    let phase = phases[this.demoIdx];
    this.demoElapsed += step;
    let rep = this.state.rep;
    let set = this.state.set;
    let guard = 0;
    while (this.demoElapsed >= phase.durationSec && guard < 64) {
      guard += 1;
      this.demoElapsed -= phase.durationSec;
      this.demoIdx += 1;
      if (this.demoIdx >= phases.length) {
        this.demoIdx = 0;
        rep += 1;
        if (rep > this.state.targetReps) {
          rep = 1;
          set = set >= this.state.targetSets ? 1 : set + 1;
        }
      }
      phase = phases[this.demoIdx];
    }
    const progress = phase.durationSec > 0 ? this.demoElapsed / phase.durationSec : 1;
    return { ...this.phasePatch(phase, progress, interpolateT(phase, progress, true)), rep, set };
  }

  private demoCyclicTick(step: number): Partial<SimState> {
    const stages = this.cycle.phases;
    if (this.demoIdx < 0) {
      this.demoElapsed += step;
      if (this.demoElapsed < SETUP_DEMO_SEC) {
        return this.phasePatch(this.cycle.setup, this.demoElapsed / SETUP_DEMO_SEC, 0);
      }
      this.demoIdx = 0;
      this.demoElapsed = 0;
      this.demoCyclePos = 0;
    }
    let stage = stages[this.demoIdx];
    this.demoElapsed += step;
    let set = this.state.set;
    if (this.demoElapsed >= stage.durationSec) {
      this.demoElapsed = 0;
      this.demoIdx = (this.demoIdx + 1) % stages.length;
      stage = stages[this.demoIdx];
      set = this.demoIdx + 1;
    }
    const cycleSec = stage.cycleSec ?? 1;
    let rep = this.state.rep;
    const prev = this.demoCyclePos;
    this.demoCyclePos = (this.demoCyclePos + step / cycleSec) % 1;
    if (this.demoCyclePos < prev) rep += 1;
    return {
      ...this.phasePatch(stage, this.demoElapsed / stage.durationSec, this.demoCyclePos),
      rep,
      set,
    };
  }

  // ---- experience(rep) ----------------------------------------------------
  private experienceTick(dt: number): Partial<SimState> {
    // 드래그는 setup에서 첫 위상을 시작시키고, 사이클 중에는 방향을 홀드 입력으로 환산한다
    if (this.dragMode && (this.exStage === "setup" || this.exStage === "cycle")) this.applyDrag();
    switch (this.exStage) {
      case "setup":
        return { t: this.cycle.startT, phaseProgress: 0, restRemainingSec: 0 };
      case "rest": {
        this.restRemaining = Math.max(0, this.restRemaining - dt);
        if (this.restRemaining <= 0) {
          this.startSet();
          return {};
        }
        return { restRemainingSec: this.restRemaining, captionKo: CAPTION.rest(this.restRemaining) };
      }
      case "complete":
        return {};
      case "cycle":
        break;
    }

    const phases = this.cycle.phases;
    const phase = phases[this.exIdx];
    if (this.waitingFlip) {
      return { ...this.phasePatch(phase, 0, this.state.t), holding: this.effectiveHolding() };
    }
    this.phaseElapsed += dt;
    let t = this.state.t;
    if (phase.isMotion) {
      if (this.dragMode) {
        t = this.dragT;
        const dir = Math.sign(phase.tTo - phase.tFrom);
        if (dir * (t - this.extremeT) > 0) this.extremeT = t;
        if (Math.abs(t - phase.tTo) <= DRAG_EPSILON) {
          t = phase.tTo;
          this.completeMotionPhase(phase);
        }
      } else {
        const span = Math.abs(phase.tTo - phase.tFrom);
        const rate = phase.durationSec > 0 ? span / phase.durationSec : span * 1000;
        const dir = Math.sign(phase.tTo - phase.tFrom);
        t += dir * rate * dt;
        if (dir * (t - phase.tTo) >= -T_EPSILON) {
          t = phase.tTo;
          this.completeMotionPhase(phase);
        }
        this.extremeT = t;
      }
    }
    // 위상 완료로 휴식·완료 단계에 들어갔으면 그 커밋을 덮어쓰지 않는다
    if (this.exStage !== "cycle") return {};
    const current = phases[this.exIdx];
    const progress = current.durationSec > 0 ? this.phaseElapsed / current.durationSec : 1;
    return {
      ...this.phasePatch(current, this.waitingFlip ? 0 : progress, t),
      holding: this.effectiveHolding(),
      restRemainingSec: 0,
    };
  }

  private effectiveHolding(): boolean {
    return this.dragMode ? (this.dragHolding ?? false) : this.holding;
  }

  /** 드래그 방향을 홀드 입력으로 환산한다(수축 방향 = 누름). */
  private applyDrag() {
    const delta = this.dragT - this.state.t;
    if (Math.abs(delta) < DRAG_EPSILON / 3) return;
    const towardContract = Math.sign(delta) === this.cycle.contractDir;
    if (this.dragHolding !== towardContract) {
      this.dragHolding = towardContract;
      if (this.exStage === "setup") {
        // 첫 드래그: 사이클 첫 위상 방향으로 움직이면 시작
        const first = this.cycle.phases[0];
        const firstDir = Math.sign(first.tTo - first.tFrom);
        if (Math.sign(delta) === firstDir) this.enterPhase(0);
        return;
      }
      this.onInputChange(towardContract);
    }
  }

  private enterPhase(index: number, fromCurrentT = false) {
    const phase = this.cycle.phases[index];
    this.exStage = "cycle";
    this.exIdx = index;
    this.waitingFlip = false;
    this.phaseElapsed = 0;
    const t = fromCurrentT ? this.state.t : phase.tFrom;
    this.extremeT = t;
    this.commit({ ...this.phasePatch(phase, 0, t), playing: true, restRemainingSec: 0 });
  }

  private completeMotionPhase(phase: CyclePhase) {
    const judgement = judgePhase({ phase, actualSec: this.phaseElapsed, rom: 1, verbs: this.verbs });
    this.recordJudgement(judgement);
    this.advanceAfter(phase, phase.drive);
  }

  private cutMotionPhase(newHolding: boolean) {
    const phase = this.cycle.phases[this.exIdx];
    const span = Math.abs(phase.tTo - phase.tFrom) || 1;
    const rom = clamp01(Math.abs(this.extremeT - phase.tFrom) / span);
    if (rom >= 0.9) {
      // 끝까지 간 것으로 인정하고, 뒤따르는 정지 위상은 0초로 판정된다(=반동)
      this.commit({ t: phase.tTo });
      this.completeMotionPhase(phase);
      const next = this.cycle.phases[this.exIdx];
      if (this.exStage === "cycle" && !this.waitingFlip && next && !next.isMotion && next.drive !== (newHolding ? "hold" : "release")) {
        this.completePausePhase();
      }
      return;
    }
    const judgement = judgePhase({ phase, actualSec: this.phaseElapsed, rom, verbs: this.verbs });
    this.recordJudgement(judgement);
    this.cyclePartial = true;
    // 새 입력에 맞는 다음 운동 위상으로 현재 t에서 이어간다
    const wanted = newHolding ? "hold" : "release";
    const phases = this.cycle.phases;
    for (let step = 1; step <= phases.length; step += 1) {
      const idx = (this.exIdx + step) % phases.length;
      if (idx === 0 || idx <= this.exIdx) {
        // 사이클을 한 바퀴 넘어감 → 부분 반복으로 마감
        if (idx <= this.exIdx && step <= phases.length) {
          this.finishCycle();
          if (this.exStage !== "cycle") return;
        }
      }
      const candidate = phases[idx];
      if (candidate.isMotion && candidate.drive === wanted) {
        this.enterPhase(idx, true);
        return;
      }
    }
  }

  private completePausePhase() {
    const phase = this.cycle.phases[this.exIdx];
    const prevMotion = this.cycle.phases[(this.exIdx - 1 + this.cycle.phases.length) % this.cycle.phases.length];
    const pauseSideKo = prevMotion.role === "eccentric" ? "하단" : "상단";
    const judgement = judgePhase({ phase, actualSec: this.phaseElapsed, rom: 1, verbs: this.verbs, pauseSideKo });
    this.cycleHasPause = true;
    if (judgement.verdict === "bounce") this.cyclePauseRespected = false;
    this.recordJudgement(judgement);
    this.advanceAfter(phase, phase.drive === "hold" ? "release" : "hold");
  }

  /** 위상 완료 후 다음 위상으로. `currentInput`은 지금 들어와 있는 입력 */
  private advanceAfter(phase: CyclePhase, currentInput: "hold" | "release") {
    const phases = this.cycle.phases;
    let next = this.exIdx + 1;
    if (next >= phases.length) {
      next = 0;
      this.finishCycle();
      if (this.exStage !== "cycle") return;
    }
    const nextPhase = phases[next];
    this.exIdx = next;
    this.phaseElapsed = 0;
    if (nextPhase.drive === currentInput) {
      this.enterPhase(next, true);
    } else {
      this.waitingFlip = true;
      this.commit({ ...this.phasePatch(nextPhase, 0, this.state.t) });
    }
  }

  private recordJudgement(judgement: PhaseJudgement) {
    this.cycleJudgements.push(judgement);
    this.stats.verdictCounts[judgement.verdict] += 1;
    this.setFeedback(judgement.feedbackKo);
  }

  private setFeedback(feedbackKo: string | null) {
    this.feedbackAge = 0;
    this.commit({ feedbackKo });
  }

  private finishCycle() {
    const motionCount = this.cycle.phases.filter((p) => p.isMotion).length;
    const judgedMotion = this.cycleJudgements.filter((j) => j.role !== "pause").length;
    const complete = !this.cyclePartial && judgedMotion >= motionCount;
    this.stats.attempted += 1;
    this.stats.cycleAccuracies.push(cycleAccuracy(this.cycleJudgements));
    if (this.cycleHasPause) {
      this.stats.pauseCycles += 1;
      if (this.cyclePauseRespected) this.stats.pauseRespected += 1;
    }
    let rep = this.state.rep;
    if (complete) {
      this.stats.completed += 1;
      this.totalReps += 1;
      rep += 1;
      const lastVerdict = this.cycleJudgements[this.cycleJudgements.length - 1]?.verdict;
      if (lastVerdict === "perfect") this.setFeedback(`${FEEDBACK.repDone(rep)} · ${FEEDBACK.perfect}`);
    }
    this.cycleJudgements = [];
    this.cyclePartial = false;
    this.cycleHasPause = false;
    this.cyclePauseRespected = true;
    this.commit({
      rep,
      tempoAccuracy: sessionTempoAccuracy(this.stats),
      formScore: formScore(this.stats),
    });
    if (complete && rep >= this.state.targetReps) this.finishSet();
  }

  private finishSet() {
    this.completedSets += 1;
    if (this.state.set >= this.state.targetSets) {
      this.complete();
      return;
    }
    this.exStage = "rest";
    this.restRemaining = this.spec.experience.restSec ?? DEFAULT_REST_SEC;
    this.waitingFlip = false;
    this.setFeedback(FEEDBACK.setDone);
    this.commit({
      phaseIndex: 0,
      phaseName: "rest",
      captionKo: CAPTION.rest(this.restRemaining),
      breath: null,
      phaseProgress: 0,
      restRemainingSec: this.restRemaining,
      t: this.cycle.startT,
    });
  }

  private startSet() {
    this.exStage = "setup";
    this.armed = false;
    this.exIdx = 0;
    this.waitingFlip = false;
    this.phaseElapsed = 0;
    this.restRemaining = 0;
    this.dragHolding = null;
    this.commit({
      set: this.completedSets + 1,
      rep: 0,
      phaseIndex: 0,
      phaseName: this.cycle.setup.name,
      captionKo: `${this.cycle.setup.captionKo} · ${CAPTION.pressToStart}`,
      breath: null,
      phaseProgress: 0,
      restRemainingSec: 0,
      t: this.cycle.startT,
    });
  }

  private complete() {
    this.exStage = "complete";
    this.summary = this.buildSummary();
    this.commit({
      phaseIndex: 0,
      phaseName: "complete",
      captionKo: CAPTION.complete,
      breath: null,
      playing: false,
      completed: true,
      restRemainingSec: 0,
      tempoAccuracy: this.summary.tempoAccuracy,
      formScore: this.summary.formScore,
    });
    this.opts.onComplete?.(this.summary);
  }

  buildSummary(): SimSummary {
    const stats = this.stats;
    return {
      exerciseId: this.spec.id,
      sets: this.completedSets,
      reps: this.totalReps,
      loadKg: this.state.loadKg,
      tempoAccuracy: stats.attempted ? Number(sessionTempoAccuracy(stats).toFixed(3)) : 0,
      formScore: stats.attempted ? formScore(stats) : 0,
      tipsKo: summaryTips(this.spec, stats, this.verbs),
    };
  }

  // ---- experience(cyclic) -------------------------------------------------
  private cyclicTap() {
    const stages = this.cycle.phases;
    if (this.exStage === "complete") return;
    if (this.exStage === "setup") {
      this.exStage = "cycle";
      this.stageIdx = 0;
      this.stageElapsed = 0;
      this.sinceLastTap = 0;
      this.taps = 1;
      this.estCycleSec = stages[0].cycleSec ?? 1;
      this.commit({ ...this.phasePatch(stages[0], 0, 0), playing: true, rep: 1, set: 1 });
      return;
    }
    if (this.sinceLastTap < TAP_DEBOUNCE_SEC) return;
    const stage = stages[this.stageIdx];
    const target = stage.cycleSec ?? 1;
    const { accuracy, feedbackKo } = judgeCadence(this.sinceLastTap, target);
    this.estCycleSec = 0.7 * this.estCycleSec + 0.3 * this.sinceLastTap;
    this.sinceLastTap = 0;
    this.taps += 1;
    this.totalReps = this.taps;
    this.stats.attempted += 1;
    this.stats.completed += 1;
    this.stats.cycleAccuracies.push(accuracy);
    this.stats.verdictCounts[accuracy >= 1 ? "perfect" : "fast"] += accuracy >= 1 ? 1 : 0;
    this.setFeedback(feedbackKo);
    this.commit({ rep: this.taps, tempoAccuracy: sessionTempoAccuracy(this.stats), formScore: formScore(this.stats) });
  }

  private cyclicTick(dt: number): Partial<SimState> {
    if (this.exStage !== "cycle") return {};
    const stages = this.cycle.phases;
    let stage = stages[this.stageIdx];
    this.stageElapsed += dt;
    this.sinceLastTap += dt;
    let set = this.state.set;
    if (this.stageElapsed >= stage.durationSec) {
      if (this.stageIdx + 1 >= stages.length) {
        this.completedSets = 1;
        this.complete();
        return {};
      }
      this.stageIdx += 1;
      this.stageElapsed = 0;
      stage = stages[this.stageIdx];
      set = this.stageIdx + 1;
    }
    let t = this.state.t;
    if (this.sinceLastTap < 2 * this.estCycleSec) t = (t + dt / this.estCycleSec) % 1;
    return { ...this.phasePatch(stage, this.stageElapsed / stage.durationSec, t), set, holding: this.holding };
  }
}

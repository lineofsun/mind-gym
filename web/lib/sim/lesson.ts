/**
 * 3대 운동 6단계 레슨 상태 머신(마스터 §6.9 + Argon 인계서 Step 3).
 *
 * ① 세팅 검증(체크리스트) → ② 브레이싱·호흡(홀드=들숨·브레이싱, 뗌=날숨 드릴)
 * → ③ 정량 체크포인트(항목 확인 시 데모가 해당 위상에 멈춤) → ④ 템포 체험(빈 봉 20kg, 1세트)
 * → ⑤ 흔한 실수 고스트 비교(전부 열람) → ⑥ 결과 요약 + onComplete.
 *
 * 내부적으로 데모용 시뮬레이터(①②③⑤⑥)와 체험용 시뮬레이터(④)를 번갈아 노출한다.
 */
import type { SimLesson, SimLessonStep, SimSpec } from "./schema";
import { MachineSimulator } from "./simulator";
import type { LessonStep, LessonView, SimSpeed, SimState, SimSummary } from "./types";

export interface LessonRunnerOptions {
  spec: SimSpec;
  loadKg?: number;
  onComplete?: (summary: SimSummary) => void;
}

type Listener = () => void;

export const BRACING = {
  /** 들숨 유지로 인정하는 최소 비율(목표 inSec 대비) */
  holdRatio: 0.6,
  releaseRatio: 0.6,
  captionKo: (inSec: number, outSec: number) =>
    `버튼을 누른 채 코로 ${inSec}초 들이마셔 배를 360도로 부풀리고, 떼면서 ${outSec}초 내쉬어요`,
} as const;

export class LessonRunner {
  readonly spec: SimSpec;
  readonly lesson: SimLesson;
  readonly mode = "experience" as const;

  private readonly opts: LessonRunnerOptions;
  private readonly listeners = new Set<Listener>();
  private readonly demoSim: MachineSimulator;
  private exSim: MachineSimulator | null = null;
  private unsubscribeInner: (() => void) | null = null;
  private step: LessonStep = 1;
  private done = new Set<string>();
  private exDone = false;
  private summary: SimSummary | null = null;
  private completedFired = false;
  private loadKg: number;
  private speed: SimSpeed = 1;

  // ② 브레이싱 드릴
  private breathHolding = false;
  private holdElapsed = 0;
  private releaseElapsed = 0;
  private holdQualified = false;
  private cyclesDone = 0;

  private state: SimState;
  private view: LessonView;

  constructor(opts: LessonRunnerOptions) {
    if (!opts.spec.lesson) throw new Error(`레슨이 없는 스펙: ${opts.spec.id}`);
    this.opts = opts;
    this.spec = opts.spec;
    this.lesson = opts.spec.lesson;
    this.loadKg = opts.loadKg ?? this.experienceStep().loadKg ?? 20;
    this.demoSim = new MachineSimulator({ spec: opts.spec, mode: "demo", autoPlay: false, loadKg: this.loadKg });
    this.state = this.deriveState();
    this.view = this.deriveView();
    this.enterStep(1);
  }

  // ---------------------------------------------------------------------
  getState = (): SimState => this.state;
  getLesson = (): LessonView => this.view;
  getSummary = (): SimSummary | null => this.summary;

  subscribe = (listener: Listener): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private emit() {
    this.state = this.deriveState();
    this.view = this.deriveView();
    for (const listener of this.listeners) listener();
  }

  private get inner(): MachineSimulator {
    return this.step === 4 && this.exSim ? this.exSim : this.demoSim;
  }

  private stepSpec(step: LessonStep = this.step): SimLessonStep {
    return this.lesson.steps[step - 1];
  }

  private experienceStep(): SimLessonStep {
    return this.lesson.steps[3];
  }

  private attachInner() {
    this.unsubscribeInner?.();
    this.unsubscribeInner = this.inner.subscribe(() => this.emit());
  }

  // ---------------------------------------------------------------------
  // 단계 전이
  // ---------------------------------------------------------------------
  private enterStep(step: LessonStep) {
    this.step = step;
    const spec = this.stepSpec(step);
    switch (spec.kind) {
      case "setup":
      case "bracing":
        this.demoSim.toggleMistake(null);
        this.demoSim.seekPhase(this.spec.phases[0].name, "start");
        this.breathHolding = false;
        this.holdElapsed = 0;
        this.releaseElapsed = 0;
        this.holdQualified = false;
        break;
      case "checkpoints":
        this.demoSim.toggleMistake(null);
        this.demoSim.seekPhase(this.spec.phases[0].name, "start");
        break;
      case "experience":
        if (!this.exSim || this.exDone) {
          this.exDone = false;
          this.exSim = new MachineSimulator({
            spec: this.spec,
            mode: "experience",
            loadKg: this.loadKg,
            targetSets: spec.sets ?? 1,
            targetReps: spec.reps ?? 5,
            onComplete: () => {
              this.exDone = true;
            },
          });
          this.exSim.setSpeed(this.speed);
        }
        break;
      case "mistakes":
        this.demoSim.seekPhase(this.spec.phases[0].name, "start");
        break;
      case "summary":
        this.demoSim.toggleMistake(null);
        this.demoSim.seekPhase(this.spec.phases[0].name, "start");
        this.summary = this.exSim?.buildSummary() ?? {
          exerciseId: this.spec.id,
          sets: 0,
          reps: 0,
          loadKg: this.loadKg,
          tempoAccuracy: 0,
          formScore: 0,
          tipsKo: this.lesson.safetyKo.slice(0, 1),
        };
        if (!this.completedFired) {
          this.completedFired = true;
          this.opts.onComplete?.(this.summary);
        }
        break;
    }
    this.attachInner();
    this.emit();
  }

  nextLessonStep() {
    if (!this.view.canAdvance || this.step >= 6) return;
    this.enterStep((this.step + 1) as LessonStep);
  }

  prevLessonStep() {
    if (this.step <= 1) return;
    this.enterStep((this.step - 1) as LessonStep);
  }

  confirmLessonItem(itemId: string) {
    const spec = this.stepSpec();
    const item = spec.items?.find((i) => i.id === itemId);
    if (!item) return;
    if (this.done.has(this.key(itemId))) {
      if (spec.kind === "setup") this.done.delete(this.key(itemId));
      this.emit();
      return;
    }
    this.done.add(this.key(itemId));
    if (spec.kind === "checkpoints") {
      this.demoSim.seekPhase(item.phase ?? this.defaultFocusPhase(), "end");
    } else if (spec.kind === "mistakes") {
      this.focusMistake(itemId);
    }
    this.emit();
  }

  private key(itemId: string) {
    return `${this.step}:${itemId}`;
  }

  private defaultFocusPhase(): string {
    return this.spec.phases.find((p) => p.role === "pause")?.name ?? this.spec.phases[1].name;
  }

  private focusMistake(id: string) {
    const mistake = this.spec.mistakes.find((m) => m.id === id);
    if (!mistake) return;
    if (this.demoSim.getState().activeMistake !== id) this.demoSim.toggleMistake(id);
    this.demoSim.seekPhase(mistake.phase ?? this.defaultFocusPhase(), "end");
  }

  // ---------------------------------------------------------------------
  // 컨트롤·입력 (단계에 맞는 내부 시뮬레이터로 전달)
  // ---------------------------------------------------------------------
  play() {
    if (this.step === 2) return;
    this.inner.play();
  }
  pause() {
    this.inner.pause();
  }
  setSpeed(speed: SimSpeed) {
    this.speed = speed;
    this.demoSim.setSpeed(speed);
    this.exSim?.setSpeed(speed);
  }
  setLoad(kg: number) {
    if (!Number.isFinite(kg) || kg < 0) return;
    this.loadKg = kg;
    this.demoSim.setLoad(kg);
    this.exSim?.setLoad(kg);
    this.emit();
  }
  toggleMistake(id: string | null) {
    if (this.step === 5 && id !== null) {
      if (this.spec.mistakes.some((m) => m.id === id)) this.done.add(this.key(id));
      if (this.demoSim.getState().activeMistake === id) this.demoSim.toggleMistake(null);
      else this.focusMistake(id);
      this.emit();
      return;
    }
    this.inner.toggleMistake(id);
  }
  skipRest() {
    this.exSim?.skipRest();
  }
  reset() {
    this.done.clear();
    this.exSim = null;
    this.exDone = false;
    this.summary = null;
    this.completedFired = false;
    this.cyclesDone = 0;
    this.demoSim.reset();
    this.demoSim.setLoad(this.loadKg);
    this.enterStep(1);
  }

  holdStart() {
    if (this.step === 2) {
      if (this.breathHolding) return;
      this.breathHolding = true;
      this.holdElapsed = 0;
      this.holdQualified = false;
      this.emit();
      return;
    }
    this.inner.holdStart();
  }
  holdEnd() {
    if (this.step === 2) {
      if (!this.breathHolding) return;
      this.breathHolding = false;
      this.releaseElapsed = 0;
      this.emit();
      return;
    }
    this.inner.holdEnd();
  }
  drag(t: number) {
    if (this.step === 2) return;
    this.inner.drag(t);
  }

  tick(dtSec: number) {
    if (!Number.isFinite(dtSec) || dtSec <= 0) return;
    if (this.step === 2) {
      const drill = this.stepSpec().breathDrill ?? { inSec: 3, outSec: 2, cycles: 2 };
      if (this.breathHolding) {
        this.holdElapsed += dtSec;
        if (this.holdElapsed >= drill.inSec * BRACING.holdRatio) this.holdQualified = true;
      } else if (this.holdQualified) {
        this.releaseElapsed += dtSec;
        if (this.releaseElapsed >= drill.outSec * BRACING.releaseRatio) {
          this.holdQualified = false;
          this.cyclesDone += 1;
        }
      }
      this.emit();
      return;
    }
    this.inner.tick(dtSec);
    if (this.step === 4 && this.exDone && !this.view.canAdvance) this.emit();
  }

  // ---------------------------------------------------------------------
  // 뷰 모델
  // ---------------------------------------------------------------------
  private deriveState(): SimState {
    const base = this.inner.getState();
    const stepSpec = this.stepSpec();
    const drill = stepSpec.breathDrill ?? { inSec: 3, outSec: 2, cycles: 2 };
    const patch: Partial<SimState> = {
      mode: "experience",
      lessonStep: this.step,
      loadKg: this.loadKg,
      completed: this.step === 6,
      targetSets: this.experienceStep().sets ?? 1,
      targetReps: this.experienceStep().reps ?? 5,
    };
    if (this.step !== 4) {
      const ex = this.exSim?.getState();
      Object.assign(patch, {
        set: 1,
        rep: 0,
        tempoAccuracy: ex?.tempoAccuracy ?? 1,
        formScore: ex?.formScore ?? 100,
        restRemainingSec: 0,
        holding: this.step === 2 ? this.breathHolding : base.holding,
      });
    }
    if (this.step === 2) {
      Object.assign(patch, {
        breath: this.breathHolding ? "in" : this.holdQualified ? "out" : null,
        captionKo: BRACING.captionKo(drill.inSec, drill.outSec),
        phaseProgress: this.breathHolding
          ? Math.min(1, this.holdElapsed / drill.inSec)
          : this.holdQualified
            ? Math.min(1, this.releaseElapsed / drill.outSec)
            : 0,
        playing: false,
      });
    }
    if (this.step === 6) {
      Object.assign(patch, { captionKo: "레슨 완료! 요약 카드를 확인하고 운동기록에 저장해요", playing: false });
    }
    return { ...base, ...patch };
  }

  private deriveView(): LessonView {
    const stepSpec = this.stepSpec();
    const drill = stepSpec.breathDrill ?? { inSec: 3, outSec: 2, cycles: 2 };
    const items = (stepSpec.items ?? []).map((item) => ({
      id: item.id,
      labelKo: item.labelKo,
      detailKo: item.detailKo,
      done: this.done.has(this.key(item.id)),
    }));
    const remaining = items.filter((i) => !i.done).length;
    let canAdvance = true;
    let blockedReasonKo: string | null = null;
    switch (stepSpec.kind) {
      case "setup":
        canAdvance = remaining === 0;
        blockedReasonKo = canAdvance ? null : `세팅 항목 ${remaining}개를 더 확인해요`;
        break;
      case "bracing":
        canAdvance = this.cyclesDone >= drill.cycles;
        blockedReasonKo = canAdvance ? null : `호흡 사이클 ${drill.cycles - this.cyclesDone}회 더 연습해요`;
        break;
      case "checkpoints":
        canAdvance = remaining === 0;
        blockedReasonKo = canAdvance ? null : `체크포인트 ${remaining}개를 더 확인해요`;
        break;
      case "experience":
        canAdvance = this.exDone;
        blockedReasonKo = canAdvance ? null : "세트를 끝내면 다음으로 넘어가요";
        break;
      case "mistakes":
        canAdvance = remaining === 0;
        blockedReasonKo = canAdvance ? null : `실수 ${remaining}개를 더 비교해요`;
        break;
      case "summary":
        canAdvance = false;
        blockedReasonKo = null;
        break;
    }
    return {
      step: this.step,
      totalSteps: 6,
      kind: stepSpec.kind,
      titleKo: stepSpec.titleKo,
      instructionKo: stepSpec.instructionKo,
      items,
      canAdvance,
      blockedReasonKo,
      breathCyclesDone: this.cyclesDone,
      breathCyclesTarget: drill.cycles,
    };
  }
}

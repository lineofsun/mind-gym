/**
 * 템포 판정기: 목표 템포 대비 실제 소요 시간의 오차율로 정확도(0..1)와 한국어 피드백을 만든다.
 * 피드백 카피 원칙(마스터 §6.11): 짧고 친절하게, 비난·겁주는 표현 금지.
 */
import type { SimSpec } from "./schema";
import type { CyclePhase } from "./phase-cycle";

export type TempoVerdict = "perfect" | "fast" | "slow" | "partial" | "bounce" | "long_pause";

export interface PhaseJudgement {
  phaseName: string;
  role: CyclePhase["role"];
  targetSec: number;
  actualSec: number;
  /** 가동 범위 도달률 0..1 (pause는 1) */
  rom: number;
  /** 0..1 */
  accuracy: number;
  verdict: TempoVerdict;
  feedbackKo: string;
}

/** ±tolerance 안이면 1, 비율이 3배(또는 1/3) 이상 어긋나면 0으로 선형 감소 */
export function tempoAccuracy(actualSec: number, targetSec: number, tolerance = 0.2): number {
  if (targetSec <= 0) return 1;
  if (actualSec <= 0) return 0;
  const error = Math.abs(Math.log(actualSec / targetSec));
  const tol = Math.log(1 + tolerance);
  const max = Math.log(3);
  if (error <= tol) return 1;
  return Math.min(1, Math.max(0, 1 - (error - tol) / (max - tol)));
}

export interface MovementVerbs {
  /** 수축 동사(예: 밀어요·당겨요·일어나요) */
  concentric: string;
  /** 이완 동사(예: 내려오세요·펴세요) */
  eccentric: string;
}

const CONCENTRIC_VERBS: [RegExp, string][] = [
  [/일어나/, "일어나요"],
  [/밀/, "밀어요"],
  [/당겨|당기/, "당겨요"],
  [/접/, "접어요"],
  [/모아|모으/, "모아요"],
  [/벌려|벌리/, "벌려요"],
  [/올려|올리/, "올려요"],
  [/펴/, "펴요"],
  [/드라이브/, "밀어요"],
];
const ECCENTRIC_VERBS: [RegExp, string][] = [
  [/내려|내리/, "내려오세요"],
  [/돌아/, "돌아오세요"],
  [/열/, "열어요"],
  [/펴/, "펴세요"],
  [/모아|모으/, "모아요"],
  [/벌려|벌리/, "벌려요"],
  [/접/, "접어요"],
  [/리커버리/, "돌아오세요"],
];

/** 위상 자막의 핵심 동사를 뽑아 피드백 문장에 쓴다. */
export function deriveVerbs(spec: SimSpec): MovementVerbs {
  const concentricCaption = spec.phases.find((p) => (p.role ?? p.name) === "concentric")?.captionKo ?? "";
  const eccentricCaption = spec.phases.find((p) => (p.role ?? p.name) === "eccentric")?.captionKo ?? "";
  const concentric = CONCENTRIC_VERBS.find(([re]) => re.test(concentricCaption))?.[1] ?? "움직여요";
  const eccentric = ECCENTRIC_VERBS.find(([re]) => re.test(eccentricCaption))?.[1] ?? "이완하세요";
  return { concentric, eccentric };
}

export const FEEDBACK = {
  perfect: "좋아요! 템포 완벽",
  repDone: (rep: number) => `${rep}회 완료`,
  setDone: "세트 완료! 잠시 쉬어요",
  partial: (verb: string) => `끝까지 ${verb}`,
  eccentricFast: (verb: string) => `너무 빨라요, 천천히 ${verb}`,
  eccentricSlow: (verb: string) => `좋아요, 조금 더 리듬 있게 ${verb}`,
  concentricFast: (verb: string) => `너무 빨라요, 반동 없이 ${verb}`,
  concentricSlow: (verb: string) => `조금 더 힘차게 ${verb}`,
  bounce: (where: string, sec: number) => `${where}에서 잠깐 멈춰요 (${formatSec(sec)}초)`,
  longPause: "좋아요, 이제 이어가요",
  cadenceGood: "리듬이 좋아요",
  cadenceFast: "너무 빨라요, 보폭을 줄여요",
  cadenceSlow: "조금 더 빠르게 걸어요",
} as const;

export function formatSec(sec: number): string {
  return Number.isInteger(sec) ? String(sec) : sec.toFixed(1).replace(/\.0$/, "");
}

export interface JudgeInput {
  phase: CyclePhase;
  actualSec: number;
  /** 도달한 가동 범위 비율(0..1). pause는 1 */
  rom: number;
  verbs: MovementVerbs;
  /** 이 pause가 어느 쪽 끝인지(피드백 문구용) */
  pauseSideKo?: string;
}

export const ROM_COMPLETE_THRESHOLD = 0.9;
export const BOUNCE_RATIO = 0.5;
export const LONG_PAUSE_EXTRA_SEC = 1.5;

/** 운동·정지 위상 하나를 판정한다. */
export function judgePhase(input: JudgeInput): PhaseJudgement {
  const { phase, actualSec, rom, verbs } = input;
  const targetSec = phase.durationSec;
  const base = {
    phaseName: phase.name,
    role: phase.role,
    targetSec,
    actualSec,
    rom,
  };

  if (phase.role === "pause") {
    if (targetSec > 0 && actualSec < targetSec * BOUNCE_RATIO) {
      return {
        ...base,
        accuracy: tempoAccuracy(actualSec, targetSec),
        verdict: "bounce",
        feedbackKo: FEEDBACK.bounce(input.pauseSideKo ?? "하단", targetSec),
      };
    }
    if (actualSec > targetSec + LONG_PAUSE_EXTRA_SEC) {
      return { ...base, accuracy: Math.max(0.6, tempoAccuracy(actualSec, targetSec)), verdict: "long_pause", feedbackKo: FEEDBACK.longPause };
    }
    return { ...base, accuracy: tempoAccuracy(actualSec, targetSec), verdict: "perfect", feedbackKo: FEEDBACK.perfect };
  }

  const isConcentric = phase.role === "concentric";
  const verb = isConcentric ? verbs.concentric : verbs.eccentric;
  if (rom < ROM_COMPLETE_THRESHOLD) {
    // 부분 가동 범위: 템포 점수는 도달률만큼만 인정
    const accuracy = tempoAccuracy(actualSec, targetSec * Math.max(rom, 0.05)) * rom;
    return { ...base, accuracy, verdict: "partial", feedbackKo: FEEDBACK.partial(verb) };
  }
  const accuracy = tempoAccuracy(actualSec, targetSec);
  if (accuracy >= 1) return { ...base, accuracy, verdict: "perfect", feedbackKo: FEEDBACK.perfect };
  if (actualSec < targetSec) {
    return {
      ...base,
      accuracy,
      verdict: "fast",
      feedbackKo: isConcentric ? FEEDBACK.concentricFast(verb) : FEEDBACK.eccentricFast(verb),
    };
  }
  return {
    ...base,
    accuracy,
    verdict: "slow",
    feedbackKo: isConcentric ? FEEDBACK.concentricSlow(verb) : FEEDBACK.eccentricSlow(verb),
  };
}

/** 케이던스(탭 간격) 판정 — cyclic 운동 */
export function judgeCadence(intervalSec: number, targetCycleSec: number): { accuracy: number; feedbackKo: string } {
  const accuracy = tempoAccuracy(intervalSec, targetCycleSec, 0.25);
  if (accuracy >= 1) return { accuracy, feedbackKo: FEEDBACK.cadenceGood };
  return { accuracy, feedbackKo: intervalSec < targetCycleSec ? FEEDBACK.cadenceFast : FEEDBACK.cadenceSlow };
}

/** 한 반복(사이클)의 판정 묶음을 목표 시간 가중 평균으로 합친다. */
export function cycleAccuracy(judgements: PhaseJudgement[]): number {
  let weight = 0;
  let sum = 0;
  for (const j of judgements) {
    const w = Math.max(j.targetSec, 0.25);
    weight += w;
    sum += j.accuracy * w;
  }
  return weight > 0 ? sum / weight : 1;
}

export interface SessionStats {
  /** 시도한 사이클 수(부분 반복 포함) */
  attempted: number;
  /** 완료(가동 범위 충족) 반복 수 */
  completed: number;
  cycleAccuracies: number[];
  verdictCounts: Record<TempoVerdict, number>;
  /** pause 위상을 가진 사이클 중 반동 없이 멈춘 수 / pause 사이클 수 */
  pauseCycles: number;
  pauseRespected: number;
}

export function emptyStats(): SessionStats {
  return {
    attempted: 0,
    completed: 0,
    cycleAccuracies: [],
    verdictCounts: { perfect: 0, fast: 0, slow: 0, partial: 0, bounce: 0, long_pause: 0 },
    pauseCycles: 0,
    pauseRespected: 0,
  };
}

export function sessionTempoAccuracy(stats: SessionStats): number {
  if (!stats.cycleAccuracies.length) return 1;
  return stats.cycleAccuracies.reduce((a, b) => a + b, 0) / stats.cycleAccuracies.length;
}

/** 자세 점수 0..100: 템포 60% · 가동 범위 25% · 정지(반동 억제) 15% */
export function formScore(stats: SessionStats): number {
  if (!stats.attempted) return 100;
  const tempo = sessionTempoAccuracy(stats);
  const rom = stats.completed / stats.attempted;
  const pause = stats.pauseCycles ? stats.pauseRespected / stats.pauseCycles : 1;
  return Math.round(100 * (0.6 * tempo + 0.25 * rom + 0.15 * pause));
}

/** 요약 카드용 자세 팁(최대 3개, 출처 기반 안전 문구 포함) */
export function summaryTips(spec: SimSpec, stats: SessionStats, verbs: MovementVerbs): string[] {
  const tips: string[] = [];
  const counts = stats.verdictCounts;
  const tempo = spec.experience.tempo;
  if (counts.partial >= 1) tips.push(`가동 범위를 끝까지 써야 1회로 세요. 끝까지 ${verbs.eccentric.replace(/세요$/, "고")} ${verbs.concentric}`);
  if (counts.fast >= 2) tips.push(`내리는 동작은 ${formatSec(tempo.eccentric)}초를 세며 천천히. 통제된 이완이 근육과 관절을 지켜요`);
  if (counts.bounce >= 2 && tempo.pause > 0) tips.push(`하단에서 ${formatSec(tempo.pause)}초 멈추면 반동 없이 더 안전해요`);
  if (counts.slow >= 2) tips.push(`수축 구간은 ${formatSec(tempo.concentric)}초 안에 조금 더 힘차게 ${verbs.concentric}`);
  if (!tips.length && stats.completed > 0) {
    tips.push("템포가 안정적이에요. 자세가 무너지지 않는 선에서 다음엔 무게를 한 단계 올려 봐요");
  }
  // 출처 기반 안전 문구는 항상 마지막 한 자리를 차지한다
  const safety = spec.lesson?.safetyKo[0] ?? spec.research?.safety?.[0];
  const corrective = tips.slice(0, safety ? 2 : 3);
  return safety ? [...corrective, safety] : corrective;
}

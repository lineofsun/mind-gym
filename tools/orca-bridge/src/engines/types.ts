import type { BotJob } from "../types.ts";
import type { GuideBundle } from "../guide.ts";

/**
 * 답변 엔진 추상화(D10 §1·§6.6). Orca 기반 3종(agy·Codex·Claude)과 정식 API 엔진 슬롯이 이 인터페이스를
 * 구현한다. 브리지 스케줄러는 name 으로 서버 stage 와 짝을 맞추고 maxConcurrency 로 동시 처리를 제한한다.
 */
export interface EngineResult {
  answer: unknown;
  model: string;
  risk: boolean;
}

export interface AnswerEngine {
  readonly name: string;
  readonly model: string;
  readonly maxConcurrency: number;
  run(job: BotJob, guide: GuideBundle, signal: AbortSignal): Promise<EngineResult>;
}

export type EngineErrorKind = "transient" | "permanent" | "timeout" | "invalid_output";

export class EngineError extends Error {
  readonly kind: EngineErrorKind;

  constructor(kind: EngineErrorKind, message: string) {
    super(message);
    this.name = "EngineError";
    this.kind = kind;
  }
}

/** 답변 JSON 의 최상위 risk 플래그를 꺼낸다(없으면 false). */
export function extractRisk(answer: unknown): boolean {
  if (typeof answer !== "object" || answer === null) return false;
  return (answer as Record<string, unknown>).risk === true;
}

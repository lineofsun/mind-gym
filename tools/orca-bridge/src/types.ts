// T11 orca-bridge 공용 타입. Node 24 직접 실행 규칙(AGENTS.md 11-1): 타입만 export, enum 금지.
// 서버 계약은 T05(mg-backend feat/backend: web/lib/server/bot/{schema,service,privacy,gates}.ts, 202611040003_bot.sql).

export type EngineName = string;

export type JobCategory = "diet" | "exercise" | "cardio" | "other" | "pain" | (string & {});
export type RequestType = "diet_plan" | "routine_plan";

/** 서버가 넘겨 주는 선택 입력(T05 privateBotPayload). PIN·닉네임·계정 식별자·연락처는 절대 포함되지 않는다(D10 §4). */
export interface BotJobMeta {
  heightCm?: number;
  weightKg?: number;
  experience?: string;
  goal?: string;
  availableDaysPerWeek?: number;
  availableMinutesPerDay?: number;
  eatingHabits?: string;
  dietaryRestrictions?: string;
  requestType?: RequestType;
}

export interface BotJobPayload {
  category: JobCategory;
  /** 수신 NPC. 서버는 ai_honeyram / ai_honeyram_holo 만 대기열에 넣고, 브리지도 그 둘만 처리한다. 서버 페이로드에 없으면 ai_honeyram 으로 본다. */
  recipient: string;
  requestType?: RequestType;
  /** 서버가 연락처·URL·닉네임을 마스킹한 뒤의 고민 본문 */
  content: string;
  meta?: BotJobMeta;
  /** 서버가 해석한 수준(모르면 beginner) */
  level?: "beginner" | "intermediate" | (string & {});
}

export interface BotJob {
  id: string;
  /** 서버가 기대하는 현재 단계(엔진 이름): agy | codex | claude */
  stage: EngineName;
  /** 클레임 때 받은 리스 토큰(uuid). answer/fail 에 그대로 싣는다(펜싱). */
  leaseToken: string;
  /** ISO 8601. 이 시각이 지나면 서버가 작업을 회수한다. */
  leaseUntil: string;
  guideVersion?: string;
  answerSchemaVersion?: string;
  payload: BotJobPayload;
}

/** POST /api/bot/jobs/:id/answer 본문(T05 botSubmissionSchema, strict) */
export interface AnswerSubmission {
  leaseToken: string;
  engine: EngineName;
  model: string;
  guideVersion: string;
  answer: unknown;
  risk?: boolean;
}

/** 브리지 내부 실패 분류 */
export type FailReason =
  | "timeout"
  | "engine_error"
  | "invalid_output"
  | "transient"
  | "ineligible_recipient"
  | "ineligible_category"
  | "unsupported_stage"
  | "bridge_shutdown";

/** 서버가 허용하는 실패 코드(T05 BotService.fail). transient 는 network/dispatch 계열에서만 인정된다. */
export type ServerFailReason =
  | "timeout"
  | "network_error"
  | "dispatch_failed"
  | "engine_error"
  | "quota"
  | "invalid_output"
  | "cancelled";

/** POST /api/bot/jobs/:id/fail 본문 */
export interface FailSubmission {
  leaseToken: string;
  engine: EngineName;
  reason: ServerFailReason;
  transient?: boolean;
}

export interface BridgeCounters {
  polls: number;
  claimed: number;
  submitted: number;
  published: number;
  held: number;
  failed: number;
  rejected: number;
  timeouts: number;
  conflicts: number;
  errors: number;
}

export interface BridgeStatusSnapshot {
  bridgeId: string;
  startedAt: string;
  now: string;
  inFlight: number;
  inFlightByEngine: Record<string, number>;
  counters: BridgeCounters;
  lastPollAt?: string;
  lastHeartbeatAt?: string;
  lastError?: string;
}

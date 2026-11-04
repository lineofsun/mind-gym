import type {
  AnswerSubmission,
  BotJob,
  BotJobPayload,
  BridgeStatusSnapshot,
  FailSubmission,
} from "./types.ts";

/**
 * T05 봇 엔드포인트 클라이언트(봇 토큰 Bearer, 스코프 bot:jobs). 계약(코디네이터 msg_4e71fffd3c65, T05 router/service):
 *   GET  /api/bot/jobs?max=2&engine=agy   → { jobs: [{ id, engine, stage, leaseToken, leaseUntil, guideVersion, answerSchemaVersion, payload }] }
 *                                           max 는 1..2 만 허용(그 밖은 400).
 *   POST /api/bot/jobs/:id/answer         → { status: "held" | "published" }   본문 { leaseToken, engine, model, guideVersion, answer, risk? }
 *   POST /api/bot/jobs/:id/fail           → { status: "queued" | "needs_human" } 본문 { leaseToken, engine, reason, transient? }
 *   POST /api/bot/heartbeat               → { bridge: "online" }
 *   오류: HTTP 4xx/5xx + { error: { code, message } }. 리스 만료·토큰 불일치·stage 불일치·지침 버전 불일치 = 409 LEASE_CONFLICT.
 */
export interface BotApi {
  claimJobs(engine: string, max: number): Promise<BotJob[]>;
  submitAnswer(jobId: string, submission: AnswerSubmission): Promise<{ status: string }>;
  failJob(jobId: string, failure: FailSubmission): Promise<{ status: string; stage?: string }>;
  heartbeat(status: BridgeStatusSnapshot): Promise<void>;
}

export class ApiHttpError extends Error {
  readonly status: number;
  readonly code: string | undefined;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = "ApiHttpError";
    this.status = status;
    this.code = code;
  }

  /** 리스 펜싱 거부(409). 재제출하지 않는다. */
  get isLeaseConflict(): boolean {
    return this.status === 409;
  }
}

type FetchLike = (input: string, init: RequestInit) => Promise<Response>;

export interface HttpBotApiOptions {
  baseUrl: string;
  token: string;
  fetchImpl?: FetchLike;
  timeoutMs?: number;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

function pick(record: Record<string, unknown> | undefined, ...keys: string[]): unknown {
  if (!record) return undefined;
  for (const key of keys) {
    if (record[key] !== undefined && record[key] !== null) return record[key];
  }
  return undefined;
}

export const DEFAULT_RECIPIENT = "ai_honeyram";

/** 서버 작업 행 → BotJob. 필수 필드(id·stage·leaseToken·leaseUntil·payload.content·category)가 없으면 null. */
export function normalizeJob(raw: unknown): BotJob | null {
  const row = asRecord(raw);
  if (!row) return null;
  const id = pick(row, "id", "jobId", "job_id");
  const stage = pick(row, "stage", "engine");
  const leaseToken = pick(row, "leaseToken", "lease_token");
  const leaseRaw = pick(row, "leaseUntil", "lease_until");
  const payloadRecord = asRecord(pick(row, "payload"));
  if (typeof id !== "string" || typeof stage !== "string" || typeof leaseToken !== "string" || !payloadRecord) {
    return null;
  }
  const leaseUntil =
    typeof leaseRaw === "string"
      ? leaseRaw
      : typeof leaseRaw === "number"
        ? new Date(leaseRaw).toISOString()
        : undefined;
  if (!leaseUntil || Number.isNaN(Date.parse(leaseUntil))) return null;
  const content = pick(payloadRecord, "content", "body");
  const category = pick(payloadRecord, "category");
  if (typeof content !== "string" || typeof category !== "string") return null;
  const meta = asRecord(pick(payloadRecord, "meta"));
  const recipient =
    pick(payloadRecord, "recipient", "trainerId", "trainer_id") ?? pick(row, "recipient", "trainerId") ?? DEFAULT_RECIPIENT;
  const payload: BotJobPayload = {
    category,
    recipient: typeof recipient === "string" ? recipient : DEFAULT_RECIPIENT,
    content,
  };
  const requestType = pick(payloadRecord, "requestType", "request_type") ?? pick(meta, "requestType", "request_type");
  if (requestType === "diet_plan" || requestType === "routine_plan") payload.requestType = requestType;
  const level = pick(payloadRecord, "level");
  if (typeof level === "string") payload.level = level;
  if (meta) {
    const target: Record<string, unknown> = {};
    const numberKeys: Array<[string, string[]]> = [
      ["heightCm", ["heightCm", "height_cm"]],
      ["weightKg", ["weightKg", "weight_kg"]],
      ["availableDaysPerWeek", ["availableDaysPerWeek", "available_days_per_week"]],
      ["availableMinutesPerDay", ["availableMinutesPerDay", "available_minutes_per_day"]],
    ];
    for (const [key, aliases] of numberKeys) {
      const value = pick(meta, ...aliases);
      if (typeof value === "number" && Number.isFinite(value)) target[key] = value;
    }
    const stringKeys: Array<[string, string[]]> = [
      ["experience", ["experience"]],
      ["goal", ["goal"]],
      ["eatingHabits", ["eatingHabits", "eating_habits"]],
      ["dietaryRestrictions", ["dietaryRestrictions", "dietary_restrictions"]],
    ];
    for (const [key, aliases] of stringKeys) {
      const value = pick(meta, ...aliases);
      if (typeof value === "string" && value.trim()) target[key] = value;
    }
    if (payload.requestType) target.requestType = payload.requestType;
    payload.meta = target as BotJobPayload["meta"];
  }
  const job: BotJob = { id, stage, leaseToken, leaseUntil, payload };
  const guideVersion = pick(row, "guideVersion", "guide_version") ?? pick(payloadRecord, "guideVersion");
  if (typeof guideVersion === "string") job.guideVersion = guideVersion;
  const schemaVersion = pick(row, "answerSchemaVersion", "answer_schema_version") ?? pick(payloadRecord, "schemaVersion");
  if (typeof schemaVersion === "string") job.answerSchemaVersion = schemaVersion;
  return job;
}

function errorCode(data: unknown): string | undefined {
  const record = asRecord(data);
  if (!record) return undefined;
  if (typeof record.error === "string") return record.error;
  const nested = asRecord(record.error);
  return typeof nested?.code === "string" ? nested.code : undefined;
}

export class HttpBotApi implements BotApi {
  private readonly baseUrl: string;
  private readonly token: string;
  private readonly fetchImpl: FetchLike;
  private readonly timeoutMs: number;

  constructor(options: HttpBotApiOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, "");
    this.token = options.token;
    this.fetchImpl = options.fetchImpl ?? ((input, init) => fetch(input, init));
    this.timeoutMs = options.timeoutMs ?? 15_000;
  }

  private async request(method: string, path: string, body?: unknown): Promise<unknown> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const response = await this.fetchImpl(`${this.baseUrl}${path}`, {
        method,
        headers: {
          authorization: `Bearer ${this.token}`,
          accept: "application/json",
          ...(body !== undefined ? { "content-type": "application/json" } : {}),
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });
      const text = await response.text();
      let data: unknown = undefined;
      if (text) {
        try {
          data = JSON.parse(text);
        } catch {
          data = undefined;
        }
      }
      if (!response.ok) {
        const code = errorCode(data);
        throw new ApiHttpError(
          response.status,
          `HTTP ${response.status} ${method} ${path}${code ? ` (${code})` : ""}`,
          code,
        );
      }
      return data;
    } finally {
      clearTimeout(timer);
    }
  }

  async claimJobs(engine: string, max: number): Promise<BotJob[]> {
    const bounded = Math.min(2, Math.floor(max));
    if (bounded < 1) return [];
    const query = new URLSearchParams({ max: String(bounded), engine });
    const data = asRecord(await this.request("GET", `/api/bot/jobs?${query.toString()}`));
    const rows = Array.isArray(data?.jobs) ? data.jobs : [];
    const jobs: BotJob[] = [];
    for (const row of rows) {
      const job = normalizeJob(row);
      if (job) jobs.push(job);
    }
    return jobs;
  }

  async submitAnswer(jobId: string, submission: AnswerSubmission): Promise<{ status: string }> {
    const data = asRecord(
      await this.request("POST", `/api/bot/jobs/${encodeURIComponent(jobId)}/answer`, submission),
    );
    return { status: typeof data?.status === "string" ? data.status : "unknown" };
  }

  async failJob(jobId: string, failure: FailSubmission): Promise<{ status: string; stage?: string }> {
    const data = asRecord(
      await this.request("POST", `/api/bot/jobs/${encodeURIComponent(jobId)}/fail`, failure),
    );
    const result: { status: string; stage?: string } = {
      status: typeof data?.status === "string" ? data.status : "unknown",
    };
    if (typeof data?.stage === "string") result.stage = data.stage;
    return result;
  }

  async heartbeat(status: BridgeStatusSnapshot): Promise<void> {
    await this.request("POST", "/api/bot/heartbeat", status);
  }
}

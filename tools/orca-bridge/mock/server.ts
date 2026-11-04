import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import type { IncomingMessage, Server, ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { fileURLToPath } from "node:url";
import type { BotJobPayload } from "../src/types.ts";
import type { JsonSchema } from "../src/validator.ts";
import { gateAnswer } from "./gate.ts";
import type { GateValidation } from "./gate.ts";

/**
 * T05 봇 엔드포인트 목(mock) 서버 — 브리지 E2E 전용(실제 서비스 아님).
 * mg-backend 의 router/service/202611040003_bot.sql 의미를 그대로 흉내 낸다:
 * 클레임 용량(≤2, 총 3, agy 2·그 외 1), 리스 = min(10분, 단계 시작+15분, 첫 클레임+45분), leaseToken 펜싱(409 LEASE_CONFLICT),
 * fail 허용 코드·transient(dispatch/network 계열만, 단계당 1회), 단계 전환 agy→codex→claude→needs_human,
 * 회수(리스 만료·45분)는 다음 단계로, 게이트(스키마·risk·금칙어·카드·영양·exerciseId·D6), autoPublish 기본 OFF, 하트비트 5분 오프라인.
 */
export type MockJobStatus = "queued" | "claimed" | "held" | "published" | "needs_human" | "cancelled";

export interface MockAttempt {
  engine: string;
  model?: string;
  startedAt: string;
  endedAt?: string;
  outcome: string;
  error?: string;
}

export interface MockJobRecord {
  id: string;
  status: MockJobStatus;
  stage: string;
  leaseToken: string | null;
  leaseUntil: number | null;
  firstClaimedAt: number | null;
  stageStartedAt: number | null;
  stageRetryCount: number;
  attempts: MockAttempt[];
  payload: BotJobPayload & { guideVersion: string; schemaVersion: string };
  guideVersion: string;
  answerSchemaVersion: string;
  answer?: unknown;
  answerMeta?: { engine: string; model: string; guideVersion: string; risk: boolean };
  validation?: GateValidation;
  riskFlag: boolean;
  publishedAt?: string;
  createdAt: string;
}

export interface MockServerOptions {
  botToken: string;
  leaseMs?: number;
  stageCapMs?: number;
  totalBudgetMs?: number;
  offlineAfterMs?: number;
  stageOrder?: string[];
  models?: Record<string, string>;
  autoPublish?: boolean;
  schema: JsonSchema;
  exerciseIds: ReadonlySet<string>;
  guideVersion?: string;
  schemaVersion?: string;
  now?: () => number;
  log?: (line: string) => void;
}

export interface MockBridgeState {
  lastHeartbeatAt: string | null;
  status: "online" | "offline";
  heartbeats: number;
}

export interface MockCounters {
  claims: number;
  claimedJobs: number;
  answers: number;
  fails: number;
  leaseConflicts: number;
  leaseReclaimed: number;
  budgetExceeded: number;
  unauthorized: number;
  validationErrors: number;
}

export interface EnqueueOptions {
  id?: string;
  guideVersion?: string;
}

export interface MockServer {
  listen(port?: number, host?: string): Promise<string>;
  close(): Promise<void>;
  enqueue(payload: BotJobPayload, options?: EnqueueOptions): MockJobRecord;
  getJob(id: string): MockJobRecord | undefined;
  jobs(): MockJobRecord[];
  reclaim(): void;
  setAutoPublish(value: boolean): void;
  bridge(): MockBridgeState;
  counters(): MockCounters;
  reset(): void;
  readonly baseUrl: string | null;
}

export const DEFAULT_STAGES = ["agy", "codex", "claude"];
export const DEFAULT_MODELS: Record<string, string> = {
  agy: "gemini-3.8-flash-high",
  codex: "gpt-6-astra",
  claude: "claude-sonnet-5-5",
};
const ALLOWED_FAIL_REASONS = [
  "timeout",
  "network",
  "network_error",
  "dispatch",
  "dispatch_failed",
  "engine_error",
  "quota",
  "invalid_output",
  "cancelled",
];
const TRANSIENT_REASONS = ["DISPATCH_FAILED", "NETWORK", "NETWORK_ERROR", "TRANSIENT"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function json(response: ServerResponse, status: number, body: unknown): void {
  const text = JSON.stringify(body);
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(text),
  });
  response.end(text);
}

function apiError(response: ServerResponse, status: number, code: string, message: string): void {
  json(response, status, { error: { code, message } });
}

async function readBody(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk as Buffer);
  if (chunks.length === 0) return undefined;
  const text = Buffer.concat(chunks).toString("utf8");
  if (!text.trim()) return undefined;
  return JSON.parse(text);
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
}

function strictKeys(record: Record<string, unknown>, allowed: string[]): boolean {
  return Object.keys(record).every((key) => allowed.includes(key));
}

export function createMockServer(options: MockServerOptions): MockServer {
  const now = options.now ?? (() => Date.now());
  const leaseMs = options.leaseMs ?? 10 * 60_000;
  const stageCapMs = options.stageCapMs ?? 15 * 60_000;
  const totalBudgetMs = options.totalBudgetMs ?? 45 * 60_000;
  const offlineAfterMs = options.offlineAfterMs ?? 5 * 60_000;
  const stageOrder = options.stageOrder ?? DEFAULT_STAGES;
  const models = options.models ?? DEFAULT_MODELS;
  const guideVersion = options.guideVersion ?? "1.0";
  const schemaVersion = options.schemaVersion ?? "1.0";
  const log = options.log ?? (() => {});
  let autoPublish = options.autoPublish ?? false;
  let sequence = 0;
  const jobs = new Map<string, MockJobRecord>();
  const bridgeState: MockBridgeState = { lastHeartbeatAt: null, status: "offline", heartbeats: 0 };
  let lastHeartbeatMs: number | null = null;
  const counters: MockCounters = {
    claims: 0,
    claimedJobs: 0,
    answers: 0,
    fails: 0,
    leaseConflicts: 0,
    leaseReclaimed: 0,
    budgetExceeded: 0,
    unauthorized: 0,
    validationErrors: 0,
  };
  let server: Server | null = null;
  let baseUrl: string | null = null;

  function closeAttempt(job: MockJobRecord, outcome: string, error?: string, model?: string): void {
    const attempt = job.attempts[job.attempts.length - 1];
    if (!attempt || attempt.endedAt) return;
    attempt.endedAt = new Date(now()).toISOString();
    attempt.outcome = outcome;
    if (error) attempt.error = error;
    if (model) attempt.model = model;
  }

  /** mg_bot_advance: transient 재시도(단계당 1회, 단계 15분·전체 45분 안) 또는 다음 단계 / needs_human */
  function advance(job: MockJobRecord, reason: string, transient: boolean): void {
    const current = now();
    const first = job.firstClaimedAt ?? current;
    const stageStart = job.stageStartedAt ?? current;
    const retry =
      transient && job.stageRetryCount === 0 && current < stageStart + stageCapMs && current < first + totalBudgetMs;
    const lastStage = job.stage === stageOrder[stageOrder.length - 1];
    const status: MockJobStatus = current >= first + totalBudgetMs || (lastStage && !retry) ? "needs_human" : "queued";
    const index = stageOrder.indexOf(job.stage);
    const stage = retry || status === "needs_human" ? job.stage : (stageOrder[index + 1] ?? job.stage);
    closeAttempt(job, "failed", reason);
    job.status = status;
    job.stage = stage;
    job.leaseToken = null;
    job.leaseUntil = null;
    job.stageRetryCount = retry ? 1 : 0;
    job.stageStartedAt = retry ? job.stageStartedAt : null;
    log(`[mock] job ${job.id} ${reason}${transient ? "(transient)" : ""} → ${status}${status === "queued" ? `/${stage}` : ""}`);
  }

  /** mg_bot_reclaim: 리스 만료·45분 초과 회수 + 브리지 온라인 판정 */
  function reclaim(): void {
    const current = now();
    for (const job of jobs.values()) {
      const expired = job.status === "claimed" && job.leaseUntil !== null && job.leaseUntil <= current;
      const overBudget =
        (job.status === "queued" || job.status === "claimed") &&
        job.firstClaimedAt !== null &&
        job.firstClaimedAt <= current - totalBudgetMs;
      if (!expired && !overBudget) continue;
      if (overBudget) counters.budgetExceeded += 1;
      else counters.leaseReclaimed += 1;
      advance(job, overBudget ? "TOTAL_TIMEOUT" : "LEASE_TIMEOUT", false);
    }
    bridgeState.status = lastHeartbeatMs !== null && current - lastHeartbeatMs <= offlineAfterMs ? "online" : "offline";
  }

  function claim(engine: string, max: number): MockJobRecord[] {
    reclaim();
    const current = now();
    const engineLimit = engine === "agy" ? 2 : 1;
    const totalClaimed = [...jobs.values()].filter((job) => job.status === "claimed").length;
    const engineClaimed = [...jobs.values()].filter((job) => job.status === "claimed" && job.stage === engine).length;
    const capacity = Math.min(2, Math.max(max, 0), 3 - totalClaimed, engineLimit - engineClaimed);
    const claimed: MockJobRecord[] = [];
    if (capacity <= 0) return claimed;
    const queue = [...jobs.values()]
      .filter((job) => job.status === "queued" && job.stage === engine)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
    for (const job of queue) {
      if (claimed.length >= capacity) break;
      job.firstClaimedAt = job.firstClaimedAt ?? current;
      job.stageStartedAt = job.stageStartedAt ?? current;
      job.status = "claimed";
      job.leaseToken = randomUUID();
      job.leaseUntil = Math.min(current + leaseMs, job.stageStartedAt + stageCapMs, job.firstClaimedAt + totalBudgetMs);
      job.attempts.push({ engine, startedAt: new Date(current).toISOString(), outcome: "running" });
      if (job.leaseUntil <= current) {
        advance(job, "STAGE_TIMEOUT", false);
        continue;
      }
      claimed.push(job);
    }
    counters.claims += 1;
    counters.claimedJobs += claimed.length;
    return claimed;
  }

  function leaseValid(job: MockJobRecord, token: unknown, engine: unknown): boolean {
    return (
      job.status === "claimed" &&
      job.stage === engine &&
      job.leaseToken === token &&
      job.leaseUntil !== null &&
      job.leaseUntil > now()
    );
  }

  function authorized(request: IncomingMessage): boolean {
    return (request.headers.authorization ?? "") === `Bearer ${options.botToken}`;
  }

  async function handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const url = new URL(request.url ?? "/", "http://mock.local");
    const method = request.method ?? "GET";
    const path = url.pathname.replace(/\/$/, "");
    try {
      if (path.startsWith("/api/")) {
        if (!authorized(request)) {
          counters.unauthorized += 1;
          apiError(response, 401, "UNAUTHENTICATED", "봇 토큰이 필요합니다.");
          return;
        }
        if (method === "GET" && path === "/api/bot/jobs") {
          const engine = url.searchParams.get("engine") ?? "agy";
          const max = Number(url.searchParams.get("max") ?? "2");
          if (!stageOrder.includes(engine) || !Number.isInteger(max) || max < 1 || max > 2) {
            counters.validationErrors += 1;
            apiError(response, 400, "VALIDATION", "대기열 요청을 확인해 주세요.");
            return;
          }
          const claimed = claim(engine, max);
          json(response, 200, {
            jobs: claimed.map((job) => ({
              id: job.id,
              engine: job.stage,
              stage: job.stage,
              leaseToken: job.leaseToken,
              leaseUntil: new Date(job.leaseUntil ?? now()).toISOString(),
              guideVersion: job.guideVersion,
              answerSchemaVersion: job.answerSchemaVersion,
              payload: job.payload,
            })),
          });
          return;
        }
        if (method === "POST" && path === "/api/bot/heartbeat") {
          await readBody(request).catch(() => undefined);
          const current = now();
          lastHeartbeatMs = current;
          bridgeState.lastHeartbeatAt = new Date(current).toISOString();
          bridgeState.status = "online";
          bridgeState.heartbeats += 1;
          json(response, 200, { bridge: "online", server_time: new Date(current).toISOString(), offline_after_seconds: Math.round(offlineAfterMs / 1000) });
          return;
        }
        const match = /^\/api\/bot\/jobs\/([a-f0-9-]{36})\/(answer|fail)$/i.exec(path);
        if (method === "POST" && match) {
          const job = jobs.get(match[1] ?? "");
          if (!job) {
            apiError(response, 404, "NOT_FOUND", "작업을 찾을 수 없습니다.");
            return;
          }
          const body = asRecord(await readBody(request));
          reclaim();
          if (match[2] === "answer") {
            if (
              !strictKeys(body, ["leaseToken", "engine", "model", "guideVersion", "answer", "risk"]) ||
              typeof body.leaseToken !== "string" || !UUID.test(body.leaseToken) ||
              !stageOrder.includes(String(body.engine)) ||
              typeof body.model !== "string" || !body.model.trim() ||
              typeof body.guideVersion !== "string" || !body.guideVersion.trim() ||
              !("answer" in body) ||
              (body.risk !== undefined && typeof body.risk !== "boolean")
            ) {
              counters.validationErrors += 1;
              apiError(response, 400, "VALIDATION", "답변 제출 형식을 확인해 주세요.");
              return;
            }
            if (!leaseValid(job, body.leaseToken, body.engine)) {
              counters.leaseConflicts += 1;
              apiError(response, 409, "LEASE_CONFLICT", "작업 리스가 만료되거나 변경되었습니다.");
              return;
            }
            if (body.guideVersion !== job.guideVersion || body.model !== models[String(body.engine)]) {
              counters.leaseConflicts += 1;
              apiError(response, 409, "LEASE_CONFLICT", "배정된 엔진과 지침 버전을 확인해 주세요.");
              return;
            }
            counters.answers += 1;
            const gate = gateAnswer(body.answer, job.payload, options.exerciseIds, options.schema, body.risk === true);
            job.answer = body.answer;
            job.answerMeta = { engine: String(body.engine), model: body.model, guideVersion: body.guideVersion, risk: gate.risk };
            job.validation = gate.validation;
            job.riskFlag = gate.risk;
            job.leaseToken = null;
            job.leaseUntil = null;
            closeAttempt(job, "answered", undefined, body.model);
            const safe = gate.validation.valid && !gate.risk;
            job.status = autoPublish && safe ? "published" : "held";
            if (job.status === "published") job.publishedAt = new Date(now()).toISOString();
            log(`[mock] job ${job.id} 답변(${String(body.engine)}) → ${job.status}${safe ? "" : ` [${gate.validation.reasons.join(", ")}]`}`);
            json(response, 200, { status: job.status, validation: gate.validation });
            return;
          }
          // fail
          if (
            !strictKeys(body, ["leaseToken", "engine", "reason", "transient"]) ||
            typeof body.leaseToken !== "string" || !UUID.test(body.leaseToken) ||
            !stageOrder.includes(String(body.engine)) ||
            typeof body.reason !== "string" || body.reason.length > 50 ||
            (body.transient !== undefined && typeof body.transient !== "boolean")
          ) {
            counters.validationErrors += 1;
            apiError(response, 400, "VALIDATION", "실패 보고 형식을 확인해 주세요.");
            return;
          }
          const reasonLower = body.reason.toLowerCase();
          if (!ALLOWED_FAIL_REASONS.includes(reasonLower)) {
            counters.validationErrors += 1;
            apiError(response, 400, "VALIDATION", "허용된 실패 코드가 필요합니다.");
            return;
          }
          if (!leaseValid(job, body.leaseToken, body.engine)) {
            counters.leaseConflicts += 1;
            apiError(response, 409, "LEASE_CONFLICT", "작업 리스가 만료되거나 변경되었습니다.");
            return;
          }
          counters.fails += 1;
          const serviceTransient = body.transient === true && ["network", "network_error", "dispatch", "dispatch_failed"].includes(reasonLower);
          const normalized = (reasonLower === "dispatch" ? "dispatch_failed" : reasonLower).toUpperCase();
          advance(job, normalized, serviceTransient && TRANSIENT_REASONS.includes(normalized));
          json(response, 200, { status: job.status, stage: job.stage });
          return;
        }
        apiError(response, 404, "NOT_FOUND", "경로를 찾을 수 없습니다.");
        return;
      }

      // 테스트 보조 엔드포인트(인증 없음, 로컬 전용)
      if (path.startsWith("/mock")) {
        if (method === "POST" && path === "/mock/jobs") {
          const body = asRecord(await readBody(request));
          const record = enqueue(asRecord(body.payload) as unknown as BotJobPayload, typeof body.id === "string" ? { id: body.id } : {});
          json(response, 201, { id: record.id, status: record.status, stage: record.stage });
          return;
        }
        if (method === "GET" && path === "/mock/state") {
          reclaim();
          json(response, 200, { autoPublish, bridge: bridgeState, counters, jobs: [...jobs.values()] });
          return;
        }
        if (method === "POST" && path === "/mock/settings") {
          const body = asRecord(await readBody(request));
          if (typeof body.autoPublish === "boolean") autoPublish = body.autoPublish;
          json(response, 200, { autoPublish });
          return;
        }
        if (method === "POST" && path === "/mock/reclaim") {
          reclaim();
          json(response, 200, { ok: true });
          return;
        }
        if (method === "POST" && path === "/mock/reset") {
          reset();
          json(response, 200, { ok: true });
          return;
        }
      }
      apiError(response, 404, "NOT_FOUND", "경로를 찾을 수 없습니다.");
    } catch (error) {
      apiError(response, 500, "INTERNAL", (error as Error).message);
    }
  }

  function enqueue(payload: BotJobPayload, opts: EnqueueOptions = {}): MockJobRecord {
    sequence += 1;
    const id = opts.id ?? randomUUID();
    const level = payload.level === "intermediate" ? "intermediate" : "beginner";
    const record: MockJobRecord = {
      id,
      status: "queued",
      stage: stageOrder[0] ?? "agy",
      leaseToken: null,
      leaseUntil: null,
      firstClaimedAt: null,
      stageStartedAt: null,
      stageRetryCount: 0,
      attempts: [],
      payload: {
        category: payload.category,
        recipient: payload.recipient,
        content: payload.content,
        meta: { ...(payload.meta ?? {}), ...(payload.requestType ? { requestType: payload.requestType } : {}) },
        level,
        guideVersion: opts.guideVersion ?? guideVersion,
        schemaVersion,
      },
      guideVersion: opts.guideVersion ?? guideVersion,
      answerSchemaVersion: schemaVersion,
      riskFlag: false,
      createdAt: new Date(now() + sequence).toISOString(),
    };
    jobs.set(id, record);
    return record;
  }

  function reset(): void {
    jobs.clear();
    sequence = 0;
    lastHeartbeatMs = null;
    bridgeState.lastHeartbeatAt = null;
    bridgeState.status = "offline";
    bridgeState.heartbeats = 0;
    for (const key of Object.keys(counters) as Array<keyof MockCounters>) counters[key] = 0;
  }

  return {
    get baseUrl() {
      return baseUrl;
    },
    listen(port = 0, host = "127.0.0.1") {
      return new Promise((resolve, reject) => {
        server = createServer((request, response) => void handle(request, response));
        server.on("error", reject);
        server.listen(port, host, () => {
          const address = server?.address() as AddressInfo;
          baseUrl = `http://${host}:${address.port}`;
          resolve(baseUrl);
        });
      });
    },
    close() {
      return new Promise((resolve) => {
        if (!server) {
          resolve();
          return;
        }
        server.close(() => resolve());
        server.closeAllConnections?.();
        server = null;
        baseUrl = null;
      });
    },
    enqueue,
    getJob: (id) => jobs.get(id),
    jobs: () => [...jobs.values()],
    reclaim,
    setAutoPublish: (value) => {
      autoPublish = value;
    },
    bridge: () => {
      reclaim();
      return { ...bridgeState };
    },
    counters: () => ({ ...counters }),
    reset,
  };
}

export const SAMPLE_PAYLOADS: Record<"diet" | "routine", BotJobPayload> = {
  diet: {
    category: "diet",
    recipient: "ai_honeyram",
    requestType: "diet_plan",
    content:
      "식단 설계를 요청합니다. 체지방을 줄이고 싶은데 아침을 자주 거르고 저녁에 야식을 먹어요. 한식 위주로 부탁드려요.",
    meta: {
      heightCm: 172,
      weightKg: 78,
      experience: "헬스 3개월",
      goal: "체지방 감량",
      eatingHabits: "아침 거름, 저녁 야식",
      dietaryRestrictions: "없음",
    },
    level: "beginner",
  },
  routine: {
    category: "exercise",
    recipient: "ai_honeyram",
    requestType: "routine_plan",
    content: "운동 루틴 설계를 요청합니다. 주 3일, 하루 60분 정도 가능하고 근력을 키우고 싶어요. 기구는 처음이에요.",
    meta: {
      heightCm: 165,
      weightKg: 58,
      experience: "없음",
      goal: "근력 향상",
      availableDaysPerWeek: 3,
      availableMinutesPerDay: 60,
    },
    level: "beginner",
  },
};

// 단독 실행: node mock/server.ts --port 8787 --token dev-token --seed
const isMain = process.argv[1] !== undefined && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const argv = process.argv.slice(2);
  const read = (flag: string, fallback: string): string => {
    const index = argv.indexOf(flag);
    return index !== -1 && argv[index + 1] !== undefined ? (argv[index + 1] as string) : fallback;
  };
  const schemaPath = read("--schema", fileURLToPath(new URL("../fixtures/answer-schema.json", import.meta.url)));
  const schema = JSON.parse(readFileSync(schemaPath, "utf8")) as JsonSchema;
  const exercisesDir = read("--exercises", fileURLToPath(new URL("../../../web/content/exercises/", import.meta.url)));
  const { loadExerciseIndex } = await import("../src/exercise-index.ts");
  const index = loadExerciseIndex([exercisesDir]);
  const token = read("--token", process.env.BRIDGE_BOT_TOKEN ?? "dev-token");
  const mock = createMockServer({
    botToken: token,
    schema,
    exerciseIds: index.ids,
    leaseMs: Number(read("--lease-ms", String(10 * 60_000))),
    offlineAfterMs: Number(read("--offline-ms", String(5 * 60_000))),
    autoPublish: read("--auto-publish", "0") === "1",
    stageOrder: read("--stages", DEFAULT_STAGES.join(",")).split(",").map((s) => s.trim()).filter(Boolean),
    log: (line) => process.stdout.write(`${line}\n`),
  });
  if (argv.includes("--seed")) {
    mock.enqueue(SAMPLE_PAYLOADS.diet);
    mock.enqueue(SAMPLE_PAYLOADS.routine);
  }
  const base = await mock.listen(Number(read("--port", "8787")));
  process.stdout.write(`[mock] T05 봇 엔드포인트 목 서버 ${base} (exerciseId ${index.ids.size}개, token=${token === "dev-token" ? "dev-token" : "<env>"})\n`);
}

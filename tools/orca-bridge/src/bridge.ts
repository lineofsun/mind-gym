import { randomUUID } from "node:crypto";
import type { BotApi } from "./api-client.ts";
import { ApiHttpError } from "./api-client.ts";
import type { AnswerEngine } from "./engines/types.ts";
import { EngineError } from "./engines/types.ts";
import type { GuideBundle } from "./guide.ts";
import type { Logger } from "./logger.ts";
import type {
  BotJob,
  BridgeCounters,
  BridgeStatusSnapshot,
  FailReason,
  ServerFailReason,
} from "./types.ts";
import { formatValidationErrors, validateAgainstSchema } from "./validator.ts";

export interface BridgeOptions {
  pollIntervalMs: number;
  heartbeatIntervalMs: number;
  stageLeaseMs: number;
  leaseSafetyMarginMs: number;
  minimumWindowMs: number;
  maxInFlight: number;
  claimMax: number;
  allowedRecipients: string[];
  allowedCategories: string[];
  submitRetries?: number;
  submitRetryDelayMs?: number;
}

export interface JobSettledEvent {
  jobId: string;
  engine: string;
  outcome: "submitted" | "failed" | "rejected" | "conflict" | "error";
  reason?: FailReason;
  status?: string;
}

export interface BridgeDeps {
  api: BotApi;
  engines: AnswerEngine[];
  guide: GuideBundle;
  log: Logger;
  options: BridgeOptions;
  now?: () => number;
  bridgeId?: string;
  onJobSettled?: (event: JobSettledEvent) => void;
}

/** 서버 클레임 상한(T05 router: max 1..2) */
export const SERVER_CLAIM_MAX = 2;

/** 통증/부상·사람 트레이너 NPC 문의는 어떤 경우에도 엔진에 보내지 않는다(분류·수신자 검사). */
export function checkEligibility(
  job: BotJob,
  allowedRecipients: string[],
  allowedCategories: string[],
): FailReason | null {
  if (!allowedRecipients.includes(job.payload.recipient)) return "ineligible_recipient";
  if (job.payload.category === "pain" || !allowedCategories.includes(job.payload.category)) {
    return "ineligible_category";
  }
  return null;
}

/** 브리지 내부 실패 분류 → 서버 실패 코드(T05 허용 목록)와 transient 플래그 */
export function toServerFailure(reason: FailReason): { reason: ServerFailReason; transient?: boolean } {
  switch (reason) {
    case "timeout":
      return { reason: "timeout" };
    case "invalid_output":
      return { reason: "invalid_output" };
    case "engine_error":
      return { reason: "engine_error" };
    case "transient":
      // 디스패치·네트워크 계열 일시 오류: 같은 단계 1회 재시도(서버가 15분·45분 한도 안에서 판단)
      return { reason: "dispatch_failed", transient: true };
    case "bridge_shutdown":
    case "ineligible_recipient":
    case "ineligible_category":
    case "unsupported_stage":
      // T05 계약(bot/README.md): 정리·shutdown 은 cancelled
      return { reason: "cancelled" };
    default:
      return { reason: "engine_error" };
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * 브리지 본체: 30초 폴링 → 엔진 순서대로 여유 슬롯만큼 클레임(≤2) → 작업별 처리(리스 안 시간 초과 → fail) →
 * 1차 스키마 검증 → POST answer / fail(leaseToken 펜싱). 60초 하트비트. 상태 카운터 제공.
 */
export class Bridge {
  readonly bridgeId: string;
  private readonly api: BotApi;
  private readonly engines: AnswerEngine[];
  private readonly guide: GuideBundle;
  private readonly log: Logger;
  private readonly options: BridgeOptions;
  private readonly now: () => number;
  private readonly onJobSettled: ((event: JobSettledEvent) => void) | undefined;
  private readonly inFlight = new Map<
    string,
    { engine: string; controller: AbortController; done: Promise<void> }
  >();
  private readonly counters: BridgeCounters = {
    polls: 0,
    claimed: 0,
    submitted: 0,
    published: 0,
    held: 0,
    failed: 0,
    rejected: 0,
    timeouts: 0,
    conflicts: 0,
    errors: 0,
  };
  private startedAt = 0;
  private lastPollAt: number | undefined;
  private lastHeartbeatAt: number | undefined;
  private lastError: string | undefined;
  private running = false;
  private pollTimer: NodeJS.Timeout | null = null;
  private heartbeatTimer: NodeJS.Timeout | null = null;
  private tickInProgress: Promise<void> | null = null;

  constructor(deps: BridgeDeps) {
    this.api = deps.api;
    this.engines = deps.engines;
    this.guide = deps.guide;
    this.log = deps.log;
    this.options = deps.options;
    this.now = deps.now ?? (() => Date.now());
    this.bridgeId = deps.bridgeId ?? `bridge_${randomUUID().slice(0, 8)}`;
    this.onJobSettled = deps.onJobSettled;
    if (this.engines.length === 0) throw new Error("엔진이 하나도 없습니다");
  }

  get isRunning(): boolean {
    return this.running;
  }

  get inFlightCount(): number {
    return this.inFlight.size;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.startedAt = this.now();
    this.log.info(
      `브리지 시작(${this.bridgeId}) 엔진=${this.engines
        .map((engine) => `${engine.name}:${engine.model}×${engine.maxConcurrency}`)
        .join(", ")} 지침 v${this.guide.guideVersion} 스키마=${this.guide.schemaIsFixture ? "fixture(T05 사본)" : "T05"} exerciseId=${this.guide.exerciseIds.size}`,
    );
    void this.heartbeat();
    this.schedulePoll(0);
    this.heartbeatTimer = setInterval(() => void this.heartbeat(), this.options.heartbeatIntervalMs);
  }

  /** 폴링·하트비트를 멈추고 진행 중 작업을 중단한다(작업자 worker-stop → cancelled 로 반납, T05 계약). */
  async stop(): Promise<void> {
    const wasRunning = this.running;
    this.running = false;
    if (this.pollTimer) clearTimeout(this.pollTimer);
    if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
    this.pollTimer = null;
    this.heartbeatTimer = null;
    if (this.tickInProgress) await this.tickInProgress.catch(() => {});
    for (const entry of this.inFlight.values()) entry.controller.abort("bridge_shutdown");
    await Promise.allSettled([...this.inFlight.values()].map((entry) => entry.done));
    if (wasRunning) this.log.info(`브리지 정지(${this.bridgeId}) ${this.summary()}`);
  }

  /** 진행 중인 작업이 모두 끝날 때까지 기다린다(--once 모드·테스트용). */
  async drain(): Promise<void> {
    while (this.inFlight.size > 0) {
      await Promise.allSettled([...this.inFlight.values()].map((entry) => entry.done));
    }
  }

  private schedulePoll(delayMs: number): void {
    if (!this.running) return;
    this.pollTimer = setTimeout(() => {
      this.tickInProgress = this.tick()
        .catch((error: unknown) => {
          this.recordError(`폴링 오류: ${(error as Error).message}`);
        })
        .finally(() => {
          this.tickInProgress = null;
          this.schedulePoll(this.options.pollIntervalMs);
        });
    }, delayMs);
  }

  private inFlightByEngine(): Record<string, number> {
    const counts: Record<string, number> = {};
    for (const engine of this.engines) counts[engine.name] = 0;
    for (const entry of this.inFlight.values()) counts[entry.engine] = (counts[entry.engine] ?? 0) + 1;
    return counts;
  }

  /** 한 번의 폴링: 엔진 순서대로 여유 슬롯만큼(최대 2) 클레임하고 처리 시작. */
  async tick(): Promise<void> {
    this.counters.polls += 1;
    this.lastPollAt = this.now();
    for (const engine of this.engines) {
      const totalFree = this.options.maxInFlight - this.inFlight.size;
      const engineFree = engine.maxConcurrency - (this.inFlightByEngine()[engine.name] ?? 0);
      const want = Math.min(this.options.claimMax, SERVER_CLAIM_MAX, totalFree, engineFree);
      if (want <= 0) continue;
      let jobs: BotJob[];
      try {
        jobs = await this.api.claimJobs(engine.name, want);
      } catch (error) {
        this.recordError(`클레임 실패(${engine.name}): ${(error as Error).message}`);
        continue;
      }
      for (const job of jobs) {
        if (this.inFlight.has(job.id)) {
          this.log.warn(`이미 처리 중인 작업을 다시 받음(job ${job.id}) — 무시`);
          continue;
        }
        if (this.inFlight.size >= this.options.maxInFlight) {
          this.log.warn(`동시 처리 상한 초과로 작업 보류(job ${job.id}) — 리스 만료로 회수됨`);
          continue;
        }
        this.counters.claimed += 1;
        this.launch(job, engine);
      }
    }
    this.log.info(`폴링 #${this.counters.polls} ${this.summary()}`);
  }

  private launch(job: BotJob, engine: AnswerEngine): void {
    const controller = new AbortController();
    const done = this.processJob(job, engine, controller)
      .catch((error: unknown) => {
        this.recordError(`작업 처리 예외(job ${job.id}): ${(error as Error).message}`);
      })
      .finally(() => {
        this.inFlight.delete(job.id);
      });
    this.inFlight.set(job.id, { engine: engine.name, controller, done });
  }

  private async processJob(job: BotJob, engine: AnswerEngine, controller: AbortController): Promise<void> {
    const ineligible = checkEligibility(job, this.options.allowedRecipients, this.options.allowedCategories);
    if (ineligible) {
      this.counters.rejected += 1;
      this.log.warn(`처리 대상 아님(job ${job.id}, ${ineligible}) → fail(cancelled)`);
      await this.fail(job, engine, ineligible);
      this.onJobSettled?.({ jobId: job.id, engine: engine.name, outcome: "rejected", reason: ineligible });
      return;
    }
    if (job.stage !== engine.name) {
      this.log.warn(`stage 불일치(job ${job.id}: ${job.stage} ≠ ${engine.name}) → fail`);
      await this.fail(job, engine, "unsupported_stage");
      this.onJobSettled?.({ jobId: job.id, engine: engine.name, outcome: "failed", reason: "unsupported_stage" });
      return;
    }
    if (job.guideVersion && job.guideVersion !== this.guide.guideVersion) {
      this.recordError(
        `지침 버전 불일치(job ${job.id}: 서버 ${job.guideVersion} ≠ 브리지 ${this.guide.guideVersion}) → cancelled. docs/bot/hanibot-answer-guide.md 버전을 서버와 맞추세요`,
      );
      await this.fail(job, engine, "unsupported_stage");
      this.onJobSettled?.({ jobId: job.id, engine: engine.name, outcome: "failed", reason: "unsupported_stage" });
      return;
    }

    const startedAt = this.now();
    const leaseDeadline = Date.parse(job.leaseUntil) - this.options.leaseSafetyMarginMs;
    const deadline = Math.min(leaseDeadline, startedAt + this.options.stageLeaseMs);
    if (deadline - startedAt < this.options.minimumWindowMs) {
      this.log.warn(`남은 리스가 너무 짧음(job ${job.id}) → dispatch_failed/transient 반납`);
      await this.fail(job, engine, "transient");
      this.onJobSettled?.({ jobId: job.id, engine: engine.name, outcome: "failed", reason: "transient" });
      return;
    }
    const timer = setTimeout(() => controller.abort("timeout"), deadline - startedAt);
    this.log.info(
      `작업 시작(job ${job.id}, engine ${engine.name}, 리스 ${Math.round((deadline - startedAt) / 1000)}s)`,
    );

    let result: Awaited<ReturnType<AnswerEngine["run"]>>;
    try {
      result = await engine.run(job, this.guide, controller.signal);
    } catch (error) {
      clearTimeout(timer);
      const reason = this.classify(error, controller);
      if (reason === "timeout") this.counters.timeouts += 1;
      const message = error instanceof Error ? error.message : String(error);
      this.log.warn(`엔진 실패(job ${job.id}, ${engine.name}, ${reason}): ${message}`);
      await this.fail(job, engine, reason);
      this.onJobSettled?.({ jobId: job.id, engine: engine.name, outcome: "failed", reason });
      return;
    }
    clearTimeout(timer);

    const errors = validateAgainstSchema(this.guide.schema, result.answer);
    if (errors.length > 0) {
      this.log.warn(`1차 스키마 검증 실패(job ${job.id}, ${engine.name}): ${formatValidationErrors(errors)}`);
      await this.fail(job, engine, "invalid_output");
      this.onJobSettled?.({ jobId: job.id, engine: engine.name, outcome: "failed", reason: "invalid_output" });
      return;
    }

    // model 은 서버의 엔진별 기대 모델과 같아야 하므로(T05 service.answer) 설정값을 보낸다.
    if (result.model !== engine.model) {
      this.log.warn(`실제 기동 모델(${result.model})이 설정(${engine.model})과 다름 — 제출은 설정값으로`);
    }
    const submission = {
      leaseToken: job.leaseToken,
      engine: engine.name,
      model: engine.model,
      guideVersion: this.guide.guideVersion,
      answer: result.answer,
      risk: result.risk,
    };
    const retries = this.options.submitRetries ?? 2;
    for (let attempt = 0; ; attempt += 1) {
      try {
        const response = await this.api.submitAnswer(job.id, submission);
        this.counters.submitted += 1;
        if (response.status === "published") this.counters.published += 1;
        else if (response.status === "held") this.counters.held += 1;
        this.log.info(`답변 제출(job ${job.id}, ${engine.name}/${engine.model}, risk=${result.risk}) → ${response.status}`);
        this.onJobSettled?.({ jobId: job.id, engine: engine.name, outcome: "submitted", status: response.status });
        return;
      } catch (error) {
        if (error instanceof ApiHttpError && (error.isLeaseConflict || error.status === 400 || error.status === 403)) {
          this.counters.conflicts += 1;
          this.log.warn(`제출 거부 ${error.status}(job ${job.id}, ${error.code ?? "?"}): 재제출하지 않음 — 서버 회수에 맡김`);
          this.onJobSettled?.({ jobId: job.id, engine: engine.name, outcome: "conflict", status: error.code });
          return;
        }
        if (attempt >= retries) {
          this.recordError(`제출 실패(job ${job.id}): ${(error as Error).message}`);
          this.onJobSettled?.({ jobId: job.id, engine: engine.name, outcome: "error" });
          return;
        }
        await sleep(this.options.submitRetryDelayMs ?? 1_000);
      }
    }
  }

  private classify(error: unknown, controller: AbortController): FailReason {
    if (controller.signal.aborted) {
      return controller.signal.reason === "bridge_shutdown" ? "bridge_shutdown" : "timeout";
    }
    if (error instanceof EngineError) {
      if (error.kind === "timeout") return "timeout";
      if (error.kind === "invalid_output") return "invalid_output";
      if (error.kind === "transient") return "transient";
      return "engine_error";
    }
    return "engine_error";
  }

  private async fail(job: BotJob, engine: AnswerEngine, reason: FailReason): Promise<void> {
    this.counters.failed += 1;
    const mapped = toServerFailure(reason);
    try {
      const response = await this.api.failJob(job.id, {
        leaseToken: job.leaseToken,
        engine: engine.name,
        reason: mapped.reason,
        ...(mapped.transient ? { transient: true } : {}),
      });
      this.log.info(
        `실패 보고(job ${job.id}, ${reason}→${mapped.reason}${mapped.transient ? "/transient" : ""}) → ${response.status}${response.stage ? `/${response.stage}` : ""}`,
      );
    } catch (error) {
      if (error instanceof ApiHttpError && error.isLeaseConflict) {
        this.counters.conflicts += 1;
        this.log.warn(`실패 보고 409(job ${job.id}): 리스가 이미 만료·변경됨`);
        return;
      }
      this.recordError(`실패 보고 실패(job ${job.id}): ${(error as Error).message}`);
    }
  }

  async heartbeat(): Promise<void> {
    try {
      await this.api.heartbeat(this.status());
      this.lastHeartbeatAt = this.now();
    } catch (error) {
      this.recordError(`하트비트 실패: ${(error as Error).message}`);
    }
  }

  private recordError(message: string): void {
    this.counters.errors += 1;
    this.lastError = message;
    this.log.error(message);
  }

  summary(): string {
    const byEngine = Object.entries(this.inFlightByEngine())
      .map(([name, count]) => `${name}=${count}`)
      .join(" ");
    const c = this.counters;
    return `진행 ${this.inFlight.size}(${byEngine}) 클레임 ${c.claimed} 제출 ${c.submitted}(게시 ${c.published}/보류 ${c.held}) 실패 ${c.failed} 거절 ${c.rejected} 시간초과 ${c.timeouts} 거부 ${c.conflicts} 오류 ${c.errors}`;
  }

  status(): BridgeStatusSnapshot {
    const snapshot: BridgeStatusSnapshot = {
      bridgeId: this.bridgeId,
      startedAt: new Date(this.startedAt || this.now()).toISOString(),
      now: new Date(this.now()).toISOString(),
      inFlight: this.inFlight.size,
      inFlightByEngine: this.inFlightByEngine(),
      counters: { ...this.counters },
    };
    if (this.lastPollAt !== undefined) snapshot.lastPollAt = new Date(this.lastPollAt).toISOString();
    if (this.lastHeartbeatAt !== undefined) {
      snapshot.lastHeartbeatAt = new Date(this.lastHeartbeatAt).toISOString();
    }
    if (this.lastError !== undefined) snapshot.lastError = this.lastError;
    return snapshot;
  }
}

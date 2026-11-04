import assert from "node:assert/strict";
import { test } from "node:test";
import type { BotApi } from "../src/api-client.ts";
import { ApiHttpError } from "../src/api-client.ts";
import { Bridge, checkEligibility, toServerFailure } from "../src/bridge.ts";
import type { BridgeOptions, JobSettledEvent } from "../src/bridge.ts";
import type { AnswerEngine, EngineResult } from "../src/engines/types.ts";
import { EngineError } from "../src/engines/types.ts";
import { silentLogger } from "../src/logger.ts";
import type { AnswerSubmission, BotJob, BridgeStatusSnapshot, FailSubmission } from "../src/types.ts";
import { DIET_ANSWER, DIET_PAYLOAD, ROUTINE_PAYLOAD, makeJob, testGuide } from "./helpers/fixtures.ts";

/** 엔진별 대기열을 가진 가짜 서버 API */
class FakeApi implements BotApi {
  readonly queues = new Map<string, BotJob[]>();
  readonly claims: Array<{ engine: string; max: number }> = [];
  readonly answers: Array<{ jobId: string; submission: AnswerSubmission }> = [];
  readonly fails: Array<{ jobId: string; failure: FailSubmission }> = [];
  readonly heartbeats: BridgeStatusSnapshot[] = [];
  answerError: Error | null = null;
  async claimJobs(engine: string, max: number): Promise<BotJob[]> {
    this.claims.push({ engine, max });
    const queue = this.queues.get(engine) ?? [];
    return queue.splice(0, max);
  }
  async submitAnswer(jobId: string, submission: AnswerSubmission): Promise<{ status: string }> {
    if (this.answerError) throw this.answerError;
    this.answers.push({ jobId, submission });
    return { status: "held" };
  }
  async failJob(jobId: string, failure: FailSubmission): Promise<{ status: string; stage?: string }> {
    this.fails.push({ jobId, failure });
    return { status: "queued", stage: "codex" };
  }
  async heartbeat(status: BridgeStatusSnapshot): Promise<void> {
    this.heartbeats.push(status);
  }
}

type Behaviour = (job: BotJob, signal: AbortSignal) => Promise<EngineResult>;

class FakeEngine implements AnswerEngine {
  readonly name: string;
  readonly model: string;
  readonly maxConcurrency: number;
  readonly behaviour: Behaviour;
  readonly runs: BotJob[] = [];
  constructor(name: string, model: string, maxConcurrency: number, behaviour: Behaviour) {
    this.name = name;
    this.model = model;
    this.maxConcurrency = maxConcurrency;
    this.behaviour = behaviour;
  }
  run(job: BotJob, _guide: unknown, signal: AbortSignal): Promise<EngineResult> {
    this.runs.push(job);
    return this.behaviour(job, signal);
  }
}

const succeed: Behaviour = async () => ({ answer: DIET_ANSWER, model: "gemini-3.8-flash-high", risk: false });
const hang: Behaviour = (_job, signal) =>
  new Promise((_resolve, reject) => {
    signal.addEventListener("abort", () => reject(new EngineError("timeout", "aborted")), { once: true });
  });

const baseOptions: BridgeOptions = {
  pollIntervalMs: 10_000,
  heartbeatIntervalMs: 10_000,
  stageLeaseMs: 10_000,
  leaseSafetyMarginMs: 0,
  minimumWindowMs: 0,
  maxInFlight: 3,
  claimMax: 2,
  allowedRecipients: ["ai_honeyram", "ai_honeyram_holo"],
  allowedCategories: ["diet", "exercise", "cardio", "other"],
  submitRetries: 0,
};

function jobsFor(engine: string, count: number): BotJob[] {
  return Array.from({ length: count }, (_, index) =>
    makeJob({ id: `${engine}0000-0000-4000-8000-${String(index).padStart(12, "0")}`.slice(0, 36).padEnd(36, "0"), stage: engine }),
  );
}

function build(api: FakeApi, engines: AnswerEngine[], overrides: Partial<BridgeOptions> = {}, events: JobSettledEvent[] = []) {
  return new Bridge({
    api,
    engines,
    guide: testGuide(),
    log: silentLogger,
    options: { ...baseOptions, ...overrides },
    bridgeId: "bridge_test",
    onJobSettled: (event) => events.push(event),
  });
}

test("checkEligibility / toServerFailure 매핑", () => {
  assert.equal(checkEligibility(makeJob(), ["ai_honeyram"], ["diet"]), null);
  assert.equal(checkEligibility(makeJob({ payload: { ...DIET_PAYLOAD, category: "pain" } }), ["ai_honeyram"], ["diet", "pain"]), "ineligible_category");
  assert.equal(checkEligibility(makeJob({ payload: { ...DIET_PAYLOAD, recipient: "trainer_lower" } }), ["ai_honeyram"], ["diet"]), "ineligible_recipient");
  assert.deepEqual(toServerFailure("timeout"), { reason: "timeout" });
  assert.deepEqual(toServerFailure("transient"), { reason: "dispatch_failed", transient: true });
  assert.deepEqual(toServerFailure("bridge_shutdown"), { reason: "dispatch_failed", transient: true });
  assert.deepEqual(toServerFailure("invalid_output"), { reason: "invalid_output" });
  assert.deepEqual(toServerFailure("ineligible_category"), { reason: "cancelled" });
});

test("동시 처리: 엔진 순서대로 agy 2 · codex 1 · claude 1, 총 3 을 넘지 않고 클레임 max ≤ 2", async () => {
  const api = new FakeApi();
  api.queues.set("agy", jobsFor("agy", 5));
  api.queues.set("codex", jobsFor("codex", 5));
  api.queues.set("claude", jobsFor("claude", 5));
  const engines = [
    new FakeEngine("agy", "gemini-3.8-flash-high", 2, hang),
    new FakeEngine("codex", "gpt-6-astra", 1, hang),
    new FakeEngine("claude", "claude-sonnet-5-5", 1, hang),
  ];
  const bridge = build(api, engines, { claimMax: 5 });
  await bridge.tick();
  assert.deepEqual(api.claims, [{ engine: "agy", max: 2 }, { engine: "codex", max: 1 }]);
  assert.equal(bridge.inFlightCount, 3);
  assert.deepEqual(bridge.status().inFlightByEngine, { agy: 2, codex: 1, claude: 0 });
  await bridge.tick();
  assert.equal(api.claims.length, 2, "여유 슬롯이 없으면 클레임하지 않는다");
  await bridge.stop();
  await bridge.tick();
  // 종료 시 진행 중 작업은 dispatch_failed/transient 로 반납
  assert.equal(api.fails.length, 3);
  assert.ok(api.fails.every((fail) => fail.failure.reason === "dispatch_failed" && fail.failure.transient === true));
});

test("정상 제출: leaseToken·엔진·설정 모델·지침 버전·risk 를 담아 answer 를 보낸다", async () => {
  const api = new FakeApi();
  const job = makeJob({ leaseToken: "30000000-0000-4000-8000-000000000003" });
  api.queues.set("agy", [job]);
  const events: JobSettledEvent[] = [];
  const engine = new FakeEngine("agy", "gemini-3.8-flash-high", 2, async () => ({ answer: DIET_ANSWER, model: "gemini-3.8-flash-high-preview", risk: false }));
  const bridge = build(api, [engine], {}, events);
  await bridge.tick();
  await bridge.drain();
  assert.equal(api.answers.length, 1);
  const { submission } = api.answers[0]!;
  assert.equal(submission.leaseToken, "30000000-0000-4000-8000-000000000003");
  assert.equal(submission.engine, "agy");
  assert.equal(submission.model, "gemini-3.8-flash-high", "제출 모델은 서버 기대값(설정값)");
  assert.equal(submission.guideVersion, "1.0");
  assert.equal(submission.risk, false);
  assert.deepEqual(submission.answer, DIET_ANSWER);
  assert.deepEqual(events.map((e) => e.outcome), ["submitted"]);
  const status = bridge.status();
  assert.equal(status.counters.submitted, 1);
  assert.equal(status.counters.held, 1);
});

test("처리 대상 아님: 통증·사람 트레이너 작업은 엔진 호출 없이 cancelled 로 반납", async () => {
  const api = new FakeApi();
  api.queues.set("agy", [
    makeJob({ id: "a0000000-0000-4000-8000-000000000001", payload: { ...ROUTINE_PAYLOAD, category: "pain" } }),
    makeJob({ id: "a0000000-0000-4000-8000-000000000002", payload: { ...ROUTINE_PAYLOAD, recipient: "trainer_free" } }),
  ]);
  const engine = new FakeEngine("agy", "gemini-3.8-flash-high", 2, succeed);
  const bridge = build(api, [engine]);
  await bridge.tick();
  await bridge.drain();
  assert.equal(engine.runs.length, 0);
  assert.equal(api.fails.length, 2);
  assert.ok(api.fails.every((fail) => fail.failure.reason === "cancelled"));
  assert.equal(bridge.status().counters.rejected, 2);
});

test("시간 초과: 단계 리스 안에 끝나지 않으면 중단하고 timeout 으로 보고", async () => {
  const api = new FakeApi();
  api.queues.set("agy", [makeJob()]);
  const engine = new FakeEngine("agy", "gemini-3.8-flash-high", 2, hang);
  const bridge = build(api, [engine], { stageLeaseMs: 30 });
  await bridge.tick();
  await bridge.drain();
  assert.equal(api.fails.length, 1);
  assert.equal(api.fails[0]?.failure.reason, "timeout");
  assert.equal(api.fails[0]?.failure.transient, undefined);
  assert.equal(bridge.status().counters.timeouts, 1);
});

test("서버 리스가 먼저 끝나면 그 시각(안전 여유 포함)을 마감으로 쓴다", async () => {
  const api = new FakeApi();
  api.queues.set("agy", [makeJob({ leaseUntil: new Date(Date.now() + 60).toISOString() })]);
  const engine = new FakeEngine("agy", "gemini-3.8-flash-high", 2, hang);
  const bridge = build(api, [engine], { stageLeaseMs: 10_000, leaseSafetyMarginMs: 10 });
  const started = Date.now();
  await bridge.tick();
  await bridge.drain();
  assert.ok(Date.now() - started < 1_000);
  assert.equal(api.fails[0]?.failure.reason, "timeout");
});

test("1차 스키마 검증 실패 → invalid_output, 일시 오류 → dispatch_failed/transient, 영구 오류 → engine_error", async () => {
  const api = new FakeApi();
  api.queues.set("agy", [
    makeJob({ id: "b0000000-0000-4000-8000-000000000001" }),
    makeJob({ id: "b0000000-0000-4000-8000-000000000002" }),
  ]);
  api.queues.set("codex", [makeJob({ id: "b0000000-0000-4000-8000-000000000003", stage: "codex" })]);
  const agy = new FakeEngine("agy", "gemini-3.8-flash-high", 2, async (job) => {
    if (job.id.endsWith("1")) return { answer: { schemaVersion: "1.0", body: "x" }, model: "m", risk: false };
    throw new EngineError("transient", "worker-start 실패");
  });
  const codex = new FakeEngine("codex", "gpt-6-astra", 1, async () => {
    throw new EngineError("permanent", "작업자 failed");
  });
  const bridge = build(api, [agy, codex]);
  await bridge.tick();
  await bridge.drain();
  const byJob = new Map(api.fails.map((fail) => [fail.jobId, fail.failure]));
  assert.equal(byJob.get("b0000000-0000-4000-8000-000000000001")?.reason, "invalid_output");
  assert.deepEqual(byJob.get("b0000000-0000-4000-8000-000000000002"), { leaseToken: "20000000-0000-4000-8000-000000000002", engine: "agy", reason: "dispatch_failed", transient: true });
  assert.equal(byJob.get("b0000000-0000-4000-8000-000000000003")?.reason, "engine_error");
  assert.equal(api.answers.length, 0);
});

test("제출 409(리스 펜싱 거부)는 재제출하지 않고 거부 카운트만 올린다", async () => {
  const api = new FakeApi();
  api.queues.set("agy", [makeJob()]);
  api.answerError = new ApiHttpError(409, "HTTP 409", "LEASE_CONFLICT");
  const events: JobSettledEvent[] = [];
  const bridge = build(api, [new FakeEngine("agy", "gemini-3.8-flash-high", 2, succeed)], { submitRetries: 3 }, events);
  await bridge.tick();
  await bridge.drain();
  assert.equal(api.answers.length, 0);
  assert.equal(bridge.status().counters.conflicts, 1);
  assert.deepEqual(events.map((e) => e.outcome), ["conflict"]);
});

test("지침 버전 불일치는 엔진을 부르지 않고 cancelled 로 보고한다", async () => {
  const api = new FakeApi();
  api.queues.set("agy", [makeJob({ guideVersion: "0.9" })]);
  const engine = new FakeEngine("agy", "gemini-3.8-flash-high", 2, succeed);
  const bridge = build(api, [engine]);
  await bridge.tick();
  await bridge.drain();
  assert.equal(engine.runs.length, 0);
  assert.equal(api.fails[0]?.failure.reason, "cancelled");
});

test("하트비트와 상태 스냅숏", async () => {
  const api = new FakeApi();
  const bridge = build(api, [new FakeEngine("agy", "gemini-3.8-flash-high", 2, succeed)]);
  await bridge.heartbeat();
  assert.equal(api.heartbeats.length, 1);
  assert.equal(api.heartbeats[0]?.bridgeId, "bridge_test");
  assert.equal(api.heartbeats[0]?.inFlight, 0);
  assert.ok(bridge.status().lastHeartbeatAt);
  assert.ok(bridge.summary().includes("클레임 0"));
});

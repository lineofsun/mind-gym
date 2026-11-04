import assert from "node:assert/strict";
import { test } from "node:test";
import { createMockServer } from "../mock/server.ts";
import type { MockServer } from "../mock/server.ts";
import { HttpBotApi, ApiHttpError, normalizeJob } from "../src/api-client.ts";
import { DIET_ANSWER, DIET_PAYLOAD, ROUTINE_ANSWER, ROUTINE_PAYLOAD, loadFixtureSchema, testGuide } from "./helpers/fixtures.ts";

const TOKEN = "test-token";

async function withServer<T>(
  options: Partial<Parameters<typeof createMockServer>[0]>,
  run: (mock: MockServer, api: HttpBotApi, base: string) => Promise<T>,
): Promise<T> {
  const mock = createMockServer({ botToken: TOKEN, schema: loadFixtureSchema(), exerciseIds: testGuide().exerciseIds, ...options });
  const base = await mock.listen();
  try {
    return await run(mock, new HttpBotApi({ baseUrl: base, token: TOKEN, timeoutMs: 2_000 }), base);
  } finally {
    await mock.close();
  }
}

test("인증·검증: 토큰 없으면 401, max=3 은 400, 클레임 응답은 T05 계약 필드를 담는다", async () => {
  await withServer({}, async (mock, api, base) => {
    const anon = await fetch(`${base}/api/bot/jobs?max=2&engine=agy`);
    assert.equal(anon.status, 401);
    const tooMany = await fetch(`${base}/api/bot/jobs?max=3&engine=agy`, { headers: { authorization: `Bearer ${TOKEN}` } });
    assert.equal(tooMany.status, 400);
    const record = mock.enqueue(DIET_PAYLOAD);
    const raw = await (await fetch(`${base}/api/bot/jobs?max=2&engine=agy`, { headers: { authorization: `Bearer ${TOKEN}` } })).json() as { jobs: Record<string, unknown>[] };
    const row = raw.jobs[0]!;
    assert.deepEqual(Object.keys(row).sort(), ["answerSchemaVersion", "engine", "guideVersion", "id", "leaseToken", "leaseUntil", "payload", "stage"]);
    assert.equal(row.id, record.id);
    assert.equal(row.guideVersion, "1.0");
    const job = normalizeJob(row)!;
    assert.equal(job.leaseToken, row.leaseToken);
    assert.equal(job.payload.requestType, "diet_plan");
    assert.equal(job.payload.recipient, "ai_honeyram");
    assert.equal(job.payload.meta?.weightKg, 78);
    assert.ok(!("pin" in (row.payload as object)));
    // 같은 작업은 다시 클레임되지 않는다
    assert.deepEqual(await api.claimJobs("agy", 2), []);
  });
});

test("클레임 용량: agy 2 · codex 1 · 총 3, 엔진이 다른 작업은 주지 않는다", async () => {
  await withServer({}, async (mock, api) => {
    for (let i = 0; i < 4; i += 1) mock.enqueue(DIET_PAYLOAD);
    assert.equal((await api.claimJobs("agy", 2)).length, 2);
    assert.equal((await api.claimJobs("agy", 2)).length, 0, "agy 동시 2 초과 금지");
    assert.equal((await api.claimJobs("codex", 2)).length, 0, "codex 단계 작업이 없다");
  });
});

test("answer: 토큰·모델·지침 버전 불일치는 409, 유효하면 held(승인 모드) / published(autoPublish)", async () => {
  await withServer({}, async (mock, api) => {
    const record = mock.enqueue(DIET_PAYLOAD);
    const [job] = await api.claimJobs("agy", 1);
    assert.ok(job);
    const base = { leaseToken: job!.leaseToken, engine: "agy", model: "gemini-3.8-flash-high", guideVersion: "1.0", answer: DIET_ANSWER, risk: false };
    await assert.rejects(api.submitAnswer(job!.id, { ...base, leaseToken: "99999999-0000-4000-8000-000000000009" }), (e: ApiHttpError) => e.status === 409 && e.code === "LEASE_CONFLICT");
    await assert.rejects(api.submitAnswer(job!.id, { ...base, model: "gemini-other" }), (e: ApiHttpError) => e.status === 409);
    await assert.rejects(api.submitAnswer(job!.id, { ...base, guideVersion: "0.9" }), (e: ApiHttpError) => e.status === 409);
    await assert.rejects(api.submitAnswer(job!.id, { ...base, engine: "codex" }), (e: ApiHttpError) => e.status === 409);
    assert.deepEqual(await api.submitAnswer(job!.id, base), { status: "held" });
    assert.equal(mock.getJob(record.id)?.status, "held");
    assert.deepEqual(mock.getJob(record.id)?.validation, { valid: true, reasons: [] });
    await assert.rejects(api.submitAnswer(job!.id, base), (e: ApiHttpError) => e.status === 409, "제출 후 리스는 끝난다");

    mock.setAutoPublish(true);
    const second = mock.enqueue(ROUTINE_PAYLOAD);
    const [job2] = await api.claimJobs("agy", 1);
    assert.deepEqual(await api.submitAnswer(job2!.id, { ...base, leaseToken: job2!.leaseToken, answer: ROUTINE_ANSWER }), { status: "published" });
    assert.equal(mock.getJob(second.id)?.status, "published");

    const third = mock.enqueue(DIET_PAYLOAD);
    const [job3] = await api.claimJobs("agy", 1);
    assert.deepEqual(await api.submitAnswer(job3!.id, { ...base, leaseToken: job3!.leaseToken, risk: true }), { status: "held" });
    assert.equal(mock.getJob(third.id)?.riskFlag, true, "autoPublish 라도 risk 면 보류");
  });
});

test("fail: 단계 전환 agy→codex→claude→needs_human, transient 는 같은 단계 1회만, 허용 코드 검증", async () => {
  await withServer({}, async (mock, api) => {
    const record = mock.enqueue(ROUTINE_PAYLOAD);
    let [job] = await api.claimJobs("agy", 1);
    await assert.rejects(api.failJob(job!.id, { leaseToken: job!.leaseToken, engine: "agy", reason: "bogus" as never }), (e: ApiHttpError) => e.status === 400);
    assert.deepEqual(await api.failJob(job!.id, { leaseToken: job!.leaseToken, engine: "agy", reason: "dispatch_failed", transient: true }), { status: "queued", stage: "agy" });
    assert.equal(mock.getJob(record.id)?.stageRetryCount, 1);
    [job] = await api.claimJobs("agy", 1);
    assert.ok(job, "같은 단계에서 다시 클레임된다");
    assert.deepEqual(await api.failJob(job!.id, { leaseToken: job!.leaseToken, engine: "agy", reason: "dispatch_failed", transient: true }), { status: "queued", stage: "codex" });
    [job] = await api.claimJobs("codex", 1);
    // engine_error 에 transient 를 붙여도 무시된다(T05 service)
    assert.deepEqual(await api.failJob(job!.id, { leaseToken: job!.leaseToken, engine: "codex", reason: "engine_error", transient: true }), { status: "queued", stage: "claude" });
    [job] = await api.claimJobs("claude", 1);
    assert.deepEqual(await api.failJob(job!.id, { leaseToken: job!.leaseToken, engine: "claude", reason: "timeout" }), { status: "needs_human", stage: "claude" });
    const final = mock.getJob(record.id)!;
    assert.equal(final.status, "needs_human");
    assert.deepEqual(final.attempts.map((a) => a.outcome), ["failed", "failed", "failed", "failed"]);
    assert.deepEqual(final.attempts.map((a) => a.error), ["DISPATCH_FAILED", "DISPATCH_FAILED", "ENGINE_ERROR", "TIMEOUT"]);
    await assert.rejects(api.failJob(job!.id, { leaseToken: job!.leaseToken, engine: "claude", reason: "timeout" }), (e: ApiHttpError) => e.status === 409);
  });
});

test("리스 만료 회수: 만료된 claimed 작업은 다음 단계로 넘어가고 늦은 answer 는 409", async () => {
  await withServer({ leaseMs: 40 }, async (mock, api) => {
    const record = mock.enqueue(DIET_PAYLOAD);
    const [job] = await api.claimJobs("agy", 1);
    await new Promise((resolve) => setTimeout(resolve, 60));
    mock.reclaim();
    const after = mock.getJob(record.id)!;
    assert.equal(after.status, "queued");
    assert.equal(after.stage, "codex");
    assert.equal(after.attempts[0]?.error, "LEASE_TIMEOUT");
    assert.equal(mock.counters().leaseReclaimed, 1);
    await assert.rejects(
      api.submitAnswer(job!.id, { leaseToken: job!.leaseToken, engine: "agy", model: "gemini-3.8-flash-high", guideVersion: "1.0", answer: DIET_ANSWER }),
      (e: ApiHttpError) => e.status === 409,
    );
    assert.equal((await api.claimJobs("codex", 1)).length, 1, "다음 단계에서 다시 클레임된다");
  });
});

test("45분 전체 예산 초과 → needs_human", async () => {
  await withServer({ totalBudgetMs: 30 }, async (mock, api) => {
    const record = mock.enqueue(DIET_PAYLOAD);
    await api.claimJobs("agy", 1);
    await new Promise((resolve) => setTimeout(resolve, 50));
    mock.reclaim();
    assert.equal(mock.getJob(record.id)?.status, "needs_human");
    assert.equal(mock.counters().budgetExceeded, 1);
  });
});

test("하트비트: 수신하면 online, 끊기면 offline", async () => {
  await withServer({ offlineAfterMs: 40 }, async (mock, api) => {
    assert.equal(mock.bridge().status, "offline");
    await api.heartbeat({ bridgeId: "b", startedAt: "", now: "", inFlight: 0, inFlightByEngine: {}, counters: { polls: 0, claimed: 0, submitted: 0, published: 0, held: 0, failed: 0, rejected: 0, timeouts: 0, conflicts: 0, errors: 0 } });
    assert.equal(mock.bridge().status, "online");
    assert.equal(mock.bridge().heartbeats, 1);
    await new Promise((resolve) => setTimeout(resolve, 60));
    assert.equal(mock.bridge().status, "offline");
  });
});

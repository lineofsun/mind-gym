import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { OrcaAnswerEngine } from "../src/engines/orca-engine.ts";
import { EngineError } from "../src/engines/types.ts";
import { stripFence } from "../src/engines/orca-engine.ts";
import { silentLogger } from "../src/logger.ts";
import { RunInbox } from "../src/run-inbox.ts";
import { FakeOrca } from "./helpers/fake-orca.ts";
import type { WorkerPlan } from "./helpers/fake-orca.ts";
import { DIET_ANSWER, makeJob, testGuide } from "./helpers/fixtures.ts";

async function withEngine<T>(
  plan: WorkerPlan | ((engine: string) => WorkerPlan),
  run: (engine: OrcaAnswerEngine, orca: FakeOrca, workDir: string) => Promise<T>,
  nudgeDelayMs = 180_000,
): Promise<T> {
  const workDir = mkdtempSync(join(tmpdir(), "bridge-engine-"));
  const orca = new FakeOrca((context) => (typeof plan === "function" ? plan(context.engine) : plan));
  const inbox = new RunInbox({ orca, log: silentLogger, waitMs: 40, errorBackoffMs: 5 });
  inbox.start();
  const engine = new OrcaAnswerEngine(
    { name: "agy", agent: "antigravity", model: "gemini-3.8-flash-high", maxConcurrency: 2 },
    { orca, inbox, log: silentLogger, workDir, worktree: "current", runId: "run_fake", workerStartTimeoutMs: 500, stopTimeoutMs: 500, nudgeDelayMs },
  );
  try {
    return await run(engine, orca, workDir);
  } finally {
    await inbox.stop();
    orca.dispose();
    rmSync(workDir, { recursive: true, force: true });
  }
}

test("정상: 작업자가 쓴 답변 JSON 을 읽고 작업 디렉터리를 즉시 삭제하며 worker-release 한다", async () => {
  await withEngine({ kind: "succeed", answer: DIET_ANSWER }, async (engine, orca, workDir) => {
    const result = await engine.run(makeJob(), testGuide(), new AbortController().signal);
    assert.deepEqual(result.answer, DIET_ANSWER);
    assert.equal(result.model, "gemini-3.8-flash-high");
    assert.equal(result.risk, false);
    assert.deepEqual(readdirSync(join(workDir, "jobs")), [], "작업 디렉터리는 완료 즉시 삭제");
    await new Promise((resolve) => setTimeout(resolve, 20));
    assert.deepEqual(orca.released, ["ctx_fake_1"]);
    assert.deepEqual(orca.stopped, []);
    const start = orca.calls.find((call) => call[1] === "worker-start")!;
    assert.ok(start.includes("--agent") && start.includes("antigravity") && start.includes("--model") && start.includes("--run"));
    const spec = start[start.indexOf("--spec") + 1] ?? "";
    assert.ok(!spec.includes("한식"), "Task 사양에는 페이로드가 없다");
    assert.ok(spec.includes(join(workDir, "jobs")));
  });
});

test("시간 초과(signal abort): worker-stop 으로 정리하고 timeout 오류, 파일 삭제", async () => {
  await withEngine({ kind: "hang" }, async (engine, orca, workDir) => {
    const controller = new AbortController();
    setTimeout(() => controller.abort("timeout"), 60);
    await assert.rejects(engine.run(makeJob(), testGuide(), controller.signal), (error: EngineError) => error.kind === "timeout");
    assert.deepEqual(orca.stopped, ["ctx_fake_1"]);
    assert.ok(!existsSync(join(workDir, "jobs")) || readdirSync(join(workDir, "jobs")).length === 0);
  });
});

test("작업자 failed 보고 → permanent, escalation → permanent + worker-stop, launch 실패 → transient", async () => {
  await withEngine({ kind: "fail" }, async (engine) => {
    await assert.rejects(engine.run(makeJob(), testGuide(), new AbortController().signal), (error: EngineError) => error.kind === "permanent");
  });
  await withEngine({ kind: "escalate" }, async (engine, orca) => {
    await assert.rejects(engine.run(makeJob(), testGuide(), new AbortController().signal), (error: EngineError) => error.kind === "permanent");
    assert.deepEqual(orca.stopped, ["ctx_fake_1"]);
  });
  await withEngine({ kind: "launch_error", code: "runtime_error" }, async (engine) => {
    await assert.rejects(engine.run(makeJob(), testGuide(), new AbortController().signal), (error: EngineError) => error.kind === "transient");
  });
});

test("출력 파일이 JSON 이 아니면 invalid_output, 코드펜스는 벗긴다, question 은 자동 회신 뒤 진행", async () => {
  await withEngine({ kind: "succeed", rawText: "죄송해요, 작성할 수 없었어요" }, async (engine) => {
    await assert.rejects(engine.run(makeJob(), testGuide(), new AbortController().signal), (error: EngineError) => error.kind === "invalid_output");
  });
  await withEngine({ kind: "succeed", rawText: "```json\n" + JSON.stringify(DIET_ANSWER) + "\n```" }, async (engine) => {
    const result = await engine.run(makeJob(), testGuide(), new AbortController().signal);
    assert.deepEqual(result.answer, DIET_ANSWER);
  });
  await withEngine({ kind: "question", then: { kind: "succeed", answer: DIET_ANSWER } }, async (engine, orca) => {
    const result = await engine.run(makeJob(), testGuide(), new AbortController().signal);
    assert.deepEqual(result.answer, DIET_ANSWER);
    assert.equal(orca.replies.length, 1);
  });
  await withEngine({ kind: "succeed", answer: DIET_ANSWER, reportPath: false }, async (engine) => {
    const result = await engine.run(makeJob(), testGuide(), new AbortController().signal);
    assert.deepEqual(result.answer, DIET_ANSWER, "report-path 가 없어도 지정 경로에서 읽는다");
  });
  assert.equal(stripFence("﻿```json\n{\"a\":1}\n```"), '{"a":1}');
});

test("outcome_unknown(입력 수락·턴 미관측): 중복 기동 없이 기다려 답변을 받고, 오래 걸리면 Enter 한 번을 보낸다", async () => {
  // 턴이 늦게 시작되는 경우: 3분 대신 20ms 뒤 늦은 Enter → worker-show 가 미관측이면 Enter 1회
  await withEngine({ kind: "start_unknown", then: { kind: "succeed", answer: DIET_ANSWER, delayMs: 150 } }, async (engine, orca) => {
    const result = await engine.run(makeJob(), testGuide(), new AbortController().signal);
    assert.deepEqual(result.answer, DIET_ANSWER);
    assert.equal(orca.started.length, 1, "작업자를 다시 띄우지 않는다");
    assert.deepEqual(orca.stopped, []);
    assert.deepEqual(orca.nudges, ["term_fake_1"]);
    assert.deepEqual(orca.shown, ["ctx_fake_1"]);
  }, 20);
  // 제때 답이 오면 Enter 를 보내지 않는다
  await withEngine({ kind: "start_unknown", then: { kind: "succeed", answer: DIET_ANSWER, delayMs: 20 } }, async (engine, orca) => {
    const result = await engine.run(makeJob(), testGuide(), new AbortController().signal);
    assert.deepEqual(result.answer, DIET_ANSWER);
    assert.deepEqual(orca.nudges, []);
  }, 5_000);
  // 끝내 답이 없으면 리스 만료(abort) → worker-stop
  await withEngine({ kind: "start_unknown", then: { kind: "hang" } }, async (engine, orca) => {
    const controller = new AbortController();
    setTimeout(() => controller.abort("timeout"), 80);
    await assert.rejects(engine.run(makeJob(), testGuide(), controller.signal), (error: EngineError) => error.kind === "timeout");
    assert.deepEqual(orca.stopped, ["ctx_fake_1"]);
  }, 5_000);
});

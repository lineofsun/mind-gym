import assert from "node:assert/strict";
import { test } from "node:test";
import { silentLogger } from "../src/logger.ts";
import type { OrcaCli, OrcaResult } from "../src/orca-cli.ts";
import { parseOrcaJson } from "../src/orca-cli.ts";
import { RunInbox, WorkerEscalation, normalizeMail } from "../src/run-inbox.ts";

test("normalizeMail: 실제 Orca 메일(payload JSON 문자열, camelCase)과 snake_case 객체를 모두 읽는다", () => {
  const real = normalizeMail({
    id: "msg_974ee2633284",
    from_handle: "term_1960e143",
    subject: "done",
    type: "worker_done",
    payload: '{"taskId":"task_5cfcfde87ff1","dispatchId":"ctx_04a86fdb2db5","outcome":"succeeded","reportPath":"C:\\\\x\\\\answer.json"}',
  });
  assert.deepEqual(real, {
    id: "msg_974ee2633284",
    type: "worker_done",
    subject: "done",
    fromHandle: "term_1960e143",
    taskId: "task_5cfcfde87ff1",
    dispatchId: "ctx_04a86fdb2db5",
    outcome: "succeeded",
    reportPath: "C:\\x\\answer.json",
  });
  const snake = normalizeMail({ id: "m2", type: "escalation", payload: { task_id: "t", dispatch_id: "d", files_modified: "a.ts,b.ts" } });
  assert.equal(snake?.dispatchId, "d");
  assert.deepEqual(snake?.filesModified, ["a.ts", "b.ts"]);
  assert.equal(normalizeMail({ type: "x" }), null);
  assert.equal(normalizeMail("junk"), null);
});

test("parseOrcaJson: 앞뒤 잡음 속 마지막 JSON 객체를 찾는다", () => {
  assert.deepEqual(parseOrcaJson('warn\n{"ok":true,"result":{"a":1}}\n'), { ok: true, result: { a: 1 } });
  assert.equal(parseOrcaJson(""), undefined);
  assert.equal(parseOrcaJson("no json here"), undefined);
});

/** check 호출마다 미리 준비한 응답을 돌려주는 스텁 */
function scriptedOrca(responses: Array<Record<string, unknown>>): OrcaCli & { calls: string[][] } {
  const calls: string[][] = [];
  return {
    calls,
    async run(args): Promise<OrcaResult> {
      calls.push(args);
      if (args[1] === "reply") return { ok: true, exitCode: 0, result: {}, raw: "", stderr: "" };
      const next = responses.shift() ?? { deliveryId: null, messages: [], timedOut: true };
      await new Promise((resolve) => setTimeout(resolve, 5));
      return { ok: true, exitCode: 0, result: next, raw: "", stderr: "" };
    },
  };
}

test("RunInbox: worker_done 전달, ack 전파, question 자동 회신, escalation 거부, abort", async () => {
  const mail = (id: string, type: string, dispatchId: string, extra: Record<string, unknown> = {}) => ({
    id,
    type,
    subject: type,
    payload: JSON.stringify({ taskId: "t", dispatchId, ...extra }),
  });
  const orca = scriptedOrca([
    { deliveryId: "d1", messages: [mail("m1", "question", "ctx_a"), mail("m2", "worker_done", "ctx_a", { outcome: "succeeded", reportPath: "p" })] },
    { deliveryId: "d2", messages: [mail("m3", "escalation", "ctx_b"), mail("m4", "worker_done", "ctx_early", { outcome: "failed" })] },
  ]);
  const inbox = new RunInbox({ orca, log: silentLogger, waitMs: 50, errorBackoffMs: 5, runId: "run_x" });
  const waitA = inbox.waitFor("ctx_a");
  const waitB = inbox.waitFor("ctx_b");
  inbox.start();
  const doneA = await waitA;
  assert.equal(doneA.outcome, "succeeded");
  assert.equal(doneA.reportPath, "p");
  await assert.rejects(waitB, WorkerEscalation);
  // 메일이 waitFor 보다 먼저 와도 보관했다가 돌려준다
  const early = await inbox.waitFor("ctx_early");
  assert.equal(early.outcome, "failed");

  const controller = new AbortController();
  const waitC = inbox.waitFor("ctx_c", controller.signal);
  controller.abort();
  await assert.rejects(waitC, (error: Error) => error.name === "AbortError");

  await new Promise((resolve) => setTimeout(resolve, 80));
  await inbox.stop();
  const checks = orca.calls.filter((call) => call[1] === "check");
  assert.ok(checks.length >= 2);
  assert.ok(checks[0]?.includes("--run") && checks[0]?.includes("run_x"));
  assert.ok(checks[1]?.includes("--ack") && checks[1]?.includes("d1"), "두 번째 check 는 첫 배송을 ack 한다");
  const replies = orca.calls.filter((call) => call[1] === "reply");
  assert.equal(replies.length, 1);
  assert.ok(replies[0]?.includes("m1"));
});

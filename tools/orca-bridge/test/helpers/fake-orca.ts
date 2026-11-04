import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import type { OrcaCli, OrcaResult, OrcaRunOptions } from "../../src/orca-cli.ts";
import { SPEC_ANSWER_MARKER, SPEC_PROMPT_MARKER } from "../../src/prompt.ts";

/**
 * 가짜 Orca CLI: run-create / worker-start / check --wait / worker-stop / worker-release / reply 를 흉내 낸다.
 * 작업자 행동은 스크립트(WorkerScript)가 정한다 — 답변 파일을 쓰고 worker_done 을 보내거나, 실패·중단·escalation·질문.
 * 실제 Orca 영수증 형태(2026-11-04 프로브: result.dispatchId / result.messages[].payload JSON 문자열)를 따른다.
 */
export type WorkerPlan =
  | { kind: "succeed"; answer?: unknown; rawText?: string; delayMs?: number; reportPath?: boolean }
  | { kind: "fail"; delayMs?: number }
  | { kind: "hang" }
  | { kind: "escalate"; delayMs?: number }
  | { kind: "launch_error"; code?: string }
  | { kind: "question"; then: WorkerPlan; delayMs?: number }
  /** worker-start 가 outcome_unknown(입력 수락, 턴 미관측)을 돌려주지만 작업자는 then 대로 움직인다 */
  | { kind: "start_unknown"; then: WorkerPlan };

export interface WorkerContext {
  index: number;
  dispatchId: string;
  taskId: string;
  spec: string;
  agent: string;
  model: string;
  effort: string | undefined;
  promptPath: string;
  answerPath: string;
  jobId: string;
  engine: string;
}

export type WorkerScript = (context: WorkerContext) => WorkerPlan;

interface Mail {
  id: string;
  run_id: string;
  from_handle: string;
  to_handle: string;
  subject: string;
  body: string;
  type: string;
  payload: string;
  created_at: string;
}

function flag(args: string[], name: string): string | undefined {
  const index = args.indexOf(name);
  return index !== -1 ? args[index + 1] : undefined;
}

function extract(spec: string, marker: string): string {
  const line = spec.split("\n").find((candidate) => candidate.includes(marker));
  if (!line) return "";
  return line.slice(line.indexOf(marker) + marker.length).trim();
}

function ok(result: Record<string, unknown>): OrcaResult {
  return { ok: true, exitCode: 0, result, raw: JSON.stringify({ ok: true, result }), stderr: "" };
}

export class FakeOrca implements OrcaCli {
  readonly calls: string[][] = [];
  readonly started: WorkerContext[] = [];
  readonly stopped: string[] = [];
  readonly released: string[] = [];
  readonly replies: Array<{ id: string; body: string }> = [];
  readonly nudges: string[] = [];
  readonly shown: string[] = [];
  private readonly script: WorkerScript;
  private readonly queue: Mail[] = [];
  private pendingDelivery: { id: string; mails: Mail[] } | null = null;
  private readonly pendingQuestions = new Map<string, { context: WorkerContext; then: WorkerPlan }>();
  private readonly fenced = new Set<string>();
  private readonly timers = new Set<NodeJS.Timeout>();
  private mailSeq = 0;
  private dispatchSeq = 0;
  private deliverySeq = 0;

  constructor(script: WorkerScript) {
    this.script = script;
  }

  /** 테스트 종료 시 남은 타이머 정리 */
  dispose(): void {
    for (const timer of this.timers) clearTimeout(timer);
    this.timers.clear();
  }

  async run(args: string[], options: OrcaRunOptions = {}): Promise<OrcaResult> {
    this.calls.push(args);
    if (args[0] === "terminal" && args[1] === "send") {
      this.nudges.push(flag(args, "--terminal") ?? "");
      return ok({ send: { accepted: true, prompt: { stages: ["input_accepted"] } } });
    }
    const verb = args[1];
    switch (verb) {
      case "run-create":
        return ok({ run: { id: "run_fake", objective: flag(args, "--objective") } });
      case "run-use":
        return ok({ run: { id: flag(args, "--id") } });
      case "worker-start":
        return this.workerStart(args);
      case "check":
        return this.check(args, options);
      case "worker-stop": {
        const dispatchId = flag(args, "--dispatch") ?? "";
        this.stopped.push(dispatchId);
        this.fenced.add(dispatchId);
        return ok({ dispatchId, state: "stopped" });
      }
      case "worker-release": {
        const dispatchId = flag(args, "--dispatch") ?? "";
        this.released.push(dispatchId);
        return ok({ dispatchId, state: "released", processAction: "closed_agent_terminal" });
      }
      case "worker-show": {
        const dispatchId = flag(args, "--dispatch") ?? "";
        this.shown.push(dispatchId);
        return ok({ dispatch: { id: dispatchId, status: "pending" }, worker: { dispatchId, state: "start_unknown", stage: "turn_start_unobserved" } });
      }
      case "reply": {
        const id = flag(args, "--id") ?? "";
        this.replies.push({ id, body: flag(args, "--body") ?? "" });
        const pending = this.pendingQuestions.get(id);
        if (pending) {
          this.pendingQuestions.delete(id);
          this.execute(pending.context, pending.then);
        }
        return ok({ id });
      }
      default:
        return ok({});
    }
  }

  private workerStart(args: string[]): OrcaResult {
    const spec = flag(args, "--spec") ?? "";
    this.dispatchSeq += 1;
    const index = this.dispatchSeq;
    const context: WorkerContext = {
      index,
      dispatchId: `ctx_fake_${index}`,
      taskId: `task_fake_${index}`,
      spec,
      agent: flag(args, "--agent") ?? "",
      model: flag(args, "--model") ?? "",
      effort: flag(args, "--effort"),
      promptPath: extract(spec, SPEC_PROMPT_MARKER),
      answerPath: extract(spec, SPEC_ANSWER_MARKER),
      jobId: /job=(\S+)/.exec(spec)?.[1] ?? "",
      engine: /engine=(\S+)/.exec(spec)?.[1] ?? "",
    };
    this.started.push(context);
    const plan = this.script(context);
    if (plan.kind === "launch_error") {
      return {
        ok: false,
        exitCode: 1,
        error: { code: plan.code ?? "runtime_error", message: "fake launch failure" },
        raw: "",
        stderr: "",
      };
    }
    if (plan.kind === "start_unknown") {
      this.execute(context, plan.then);
      const terminalId = `term_fake_${index}`;
      return {
        ok: false,
        exitCode: 1,
        error: { code: "outcome_unknown", message: "turn start unobserved" },
        result: {
          runId: "run_fake",
          taskId: context.taskId,
          dispatchId: context.dispatchId,
          state: "outcome_unknown",
          failedStage: "turn_start_unobserved",
          effects: [
            { kind: "terminal", role: "agent", action: "created", id: terminalId },
            { kind: "dispatch_input", role: "agent", id: terminalId, state: "accepted" },
            { kind: "dispatch_input", role: "agent", id: terminalId, state: "turn_unobserved" },
          ],
          residualResources: [{ kind: "terminal", role: "agent", id: terminalId }],
        },
        raw: "",
        stderr: "",
      };
    }
    this.execute(context, plan);
    const launch = { agent: context.agent, model: context.model, effort: context.effort };
    return ok({
      runId: "run_fake",
      taskId: context.taskId,
      dispatchId: context.dispatchId,
      state: "ready",
      launch: { requested: launch, effective: launch },
    });
  }

  private later(delayMs: number, action: () => void | Promise<void>): void {
    const timer = setTimeout(() => {
      this.timers.delete(timer);
      void action();
    }, delayMs);
    this.timers.add(timer);
  }

  private execute(context: WorkerContext, plan: WorkerPlan): void {
    switch (plan.kind) {
      case "succeed":
        this.later(plan.delayMs ?? 5, async () => {
          if (this.fenced.has(context.dispatchId)) return;
          await mkdir(dirname(context.answerPath), { recursive: true });
          await writeFile(context.answerPath, plan.rawText ?? JSON.stringify(plan.answer), "utf8");
          this.push("worker_done", context, {
            outcome: "succeeded",
            ...(plan.reportPath === false ? {} : { reportPath: context.answerPath }),
          });
        });
        break;
      case "fail":
        this.later(plan.delayMs ?? 5, () => {
          if (!this.fenced.has(context.dispatchId)) this.push("worker_done", context, { outcome: "failed" });
        });
        break;
      case "escalate":
        this.later(plan.delayMs ?? 5, () => {
          if (!this.fenced.has(context.dispatchId)) this.push("escalation", context, {});
        });
        break;
      case "question":
        this.later(plan.delayMs ?? 5, () => {
          if (this.fenced.has(context.dispatchId)) return;
          const id = this.push("question", context, {});
          this.pendingQuestions.set(id, { context, then: plan.then });
        });
        break;
      case "hang":
      case "launch_error":
      case "start_unknown":
        break;
    }
  }

  private push(type: string, context: WorkerContext, extra: Record<string, unknown>): string {
    this.mailSeq += 1;
    const id = `msg_fake_${this.mailSeq}`;
    this.queue.push({
      id,
      run_id: "run_fake",
      from_handle: `term_fake_${context.index}`,
      to_handle: "run:run_fake",
      subject: `${type} ${context.jobId}`,
      body: "answer written",
      type,
      payload: JSON.stringify({ taskId: context.taskId, dispatchId: context.dispatchId, ...extra }),
      created_at: new Date().toISOString(),
    });
    return id;
  }

  private async check(args: string[], options: OrcaRunOptions): Promise<OrcaResult> {
    const ack = flag(args, "--ack");
    if (ack && this.pendingDelivery?.id === ack) this.pendingDelivery = null;
    if (this.pendingDelivery) return ok(this.delivery(this.pendingDelivery));
    const timeout = Number(flag(args, "--timeout-ms") ?? "1000");
    const deadline = Date.now() + timeout;
    while (this.queue.length === 0) {
      if (options.signal?.aborted) {
        return { ok: false, exitCode: null, error: { code: "aborted", message: "aborted" }, raw: "", stderr: "" };
      }
      if (Date.now() >= deadline) {
        return ok({ runId: "run_fake", deliveryId: null, messages: [], count: 0, timedOut: true });
      }
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    this.deliverySeq += 1;
    this.pendingDelivery = { id: `delivery_fake_${this.deliverySeq}`, mails: this.queue.splice(0) };
    return ok(this.delivery(this.pendingDelivery));
  }

  private delivery(pending: { id: string; mails: Mail[] }): Record<string, unknown> {
    return {
      runId: "run_fake",
      deliveryId: pending.id,
      messages: pending.mails,
      count: pending.mails.length,
      timedOut: false,
    };
  }
}

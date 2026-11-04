import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join, resolve, sep } from "node:path";
import type { AnswerEngine, EngineResult } from "./types.ts";
import { EngineError, extractRisk } from "./types.ts";
import type { BotJob } from "../types.ts";
import type { GuideBundle } from "../guide.ts";
import type { OrcaCli } from "../orca-cli.ts";
import type { RunInbox, WorkerMail } from "../run-inbox.ts";
import { WorkerEscalation } from "../run-inbox.ts";
import type { Logger } from "../logger.ts";
import { buildPrompt, buildTaskSpec } from "../prompt.ts";

export interface OrcaEngineOptions {
  name: string;
  agent: string;
  model: string;
  effort?: string;
  maxConcurrency: number;
}

export interface OrcaEngineDeps {
  orca: OrcaCli;
  inbox: RunInbox;
  log: Logger;
  /** 작업별 프롬프트·답변 임시 파일을 두는 곳(워크트리 안, gitignore). 완료 즉시 삭제. */
  workDir: string;
  /** worker-start --worktree 선택자 */
  worktree: string;
  runId?: string;
  workerStartTimeoutMs?: number;
  stopTimeoutMs?: number;
  /** 턴 시작 미관측 시 Enter 를 보내기까지 기다리는 시간(기본 3분, 테스트에서 줄인다) */
  nudgeDelayMs?: number;
}

/** ```json … ``` 펜스와 BOM 을 벗긴다(작업자가 실수로 펜스를 넣어도 1차 파싱은 시도). */
export function stripFence(text: string): string {
  let body = text.replace(/^﻿/, "").trim();
  const fence = /^```[a-zA-Z]*\s*\n([\s\S]*?)\n```\s*$/.exec(body);
  if (fence && fence[1] !== undefined) body = fence[1].trim();
  return body;
}

function safeId(id: string): string {
  return id.replace(/[^A-Za-z0-9_-]/g, "_").slice(0, 60);
}

function isInside(path: string, dir: string): boolean {
  const normalizedDir = resolve(dir).replace(/[\\/]+$/, "") + sep;
  return resolve(path).startsWith(normalizedDir);
}

/**
 * Orca 작업자 기반 엔진: worker-start(--spec 은 짧은 지시 + 파일 경로) → 작업자가 답변 JSON 을 지정
 * 경로에 저장 → worker_done 메일 → 파일을 읽고 즉시 삭제 → 파싱. 시간 초과(signal)·escalation 은
 * worker-stop 으로 정리하고 EngineError 로 알린다.
 */
export class OrcaAnswerEngine implements AnswerEngine {
  readonly name: string;
  readonly agent: string;
  readonly model: string;
  readonly effort: string | undefined;
  readonly maxConcurrency: number;
  private readonly deps: OrcaEngineDeps;
  private sequence = 0;

  constructor(options: OrcaEngineOptions, deps: OrcaEngineDeps) {
    this.name = options.name;
    this.agent = options.agent;
    this.model = options.model;
    this.effort = options.effort;
    this.maxConcurrency = options.maxConcurrency;
    this.deps = deps;
  }

  async run(job: BotJob, guide: GuideBundle, signal: AbortSignal): Promise<EngineResult> {
    if (signal.aborted) throw new EngineError("timeout", "시작 전에 중단됨");
    this.sequence += 1;
    const jobDir = join(
      this.deps.workDir,
      "jobs",
      `${safeId(job.id)}-${this.name}-${Date.now().toString(36)}-${this.sequence}`,
    );
    const promptPath = join(jobDir, "prompt.md");
    const answerPath = join(jobDir, "answer.json");
    const startTimeout = this.deps.workerStartTimeoutMs ?? 180_000;

    try {
      await mkdir(jobDir, { recursive: true });
      await writeFile(promptPath, buildPrompt(job, guide, this.name), "utf8");

      const spec = buildTaskSpec({
        jobId: job.id,
        engineName: this.name,
        promptPath,
        answerPath,
        guideVersion: guide.guideVersion,
      });
      const startArgs = [
        "orchestration",
        "worker-start",
        "--spec",
        spec,
        "--worktree",
        this.deps.worktree,
        "--agent",
        this.agent,
        "--model",
        this.model,
      ];
      if (this.effort) startArgs.push("--effort", this.effort);
      startArgs.push("--task-title", `하니램봇 답변 ${job.id} (${this.name})`);
      startArgs.push("--timeout-ms", String(startTimeout));
      if (this.deps.runId) startArgs.push("--run", this.deps.runId);

      let lateNudgeHandle: string | undefined;
      const started = await this.deps.orca.run(startArgs, {
        timeoutMs: startTimeout + 60_000,
        signal,
      });
      const startedDispatch =
        typeof started.result?.dispatchId === "string" ? started.result.dispatchId : undefined;
      if (!started.ok || started.result?.state !== "ready") {
        const code = started.error?.code ?? String(started.result?.state ?? "unknown");
        const failedStage = String(started.result?.failedStage ?? started.result?.stage ?? "?");
        const effects = Array.isArray(started.result?.effects) ? (started.result.effects as Array<Record<string, unknown>>) : [];
        const inputAccepted = effects.some((effect) => effect.kind === "dispatch_input" && effect.state === "accepted");
        if (startedDispatch && inputAccepted && !signal.aborted) {
          // outcome_unknown(턴 시작 미관측)이라도 입력이 수락된 작업자는 살아 있을 수 있다.
          // 흔한 원인은 긴 붙여넣기 뒤의 Enter 가 삼켜진 것(실측 2026-11-04) → Enter 만 다시 보내 제출을 유도하고,
          // 중복 작업자를 띄우지 않은 채 완료를 기다린다(리스 안에 안 오면 timeout → worker-stop).
          const terminal = effects.find((effect) => effect.kind === "terminal" && effect.role === "agent");
          const handle = typeof terminal?.id === "string" ? terminal.id : undefined;
          this.deps.log.warn(
            `[${this.name}] worker-start 미확정(job ${job.id}, ${code}, stage=${failedStage}) — 입력 수락됨, 중복 기동 없이 완료를 기다림`,
          );
          if (handle) lateNudgeHandle = handle;
        } else {
          this.deps.log.warn(`[${this.name}] worker-start 실패(job ${job.id}): ${code} stage=${failedStage}`);
          // Dispatch 가 생겼으면 작업자가 남아 있을 수 있다 → 명시적으로 fence+stop
          if (startedDispatch) await this.stop(startedDispatch);
          if (signal.aborted) throw new EngineError("timeout", "worker-start 중 리스 만료");
          throw new EngineError("transient", `worker-start 실패(${code})`);
        }
      }
      if (!startedDispatch) {
        throw new EngineError("transient", "worker-start 영수증에 dispatchId 가 없습니다");
      }
      const dispatchId = startedDispatch;
      const launch = started.result?.launch as { effective?: { model?: string } } | undefined;
      const effectiveModel = launch?.effective?.model ?? this.model;
      this.deps.log.info(
        `[${this.name}] 작업자 시작(job ${job.id}, dispatch ${dispatchId}, model ${effectiveModel})`,
      );

      // 실측(2026-11-04): 메모리 압박 시 Claude TUI 가 긴 붙여넣기를 처리해 제출하기까지 1~2분 걸려 Orca 의 턴 관측(약 60초)을
      // 넘긴다. 그래서 바로 Enter 를 보내지 않고, 충분히 기다린 뒤에도 턴 시작이 관측되지 않을 때만 Enter 한 번을 보낸다.
      const nudgeTimer = lateNudgeHandle
        ? setTimeout(() => void this.lateNudge(dispatchId, lateNudgeHandle as string), this.deps.nudgeDelayMs ?? 180_000)
        : null;
      let mail: WorkerMail;
      try {
        mail = await this.deps.inbox.waitFor(dispatchId, signal);
      } catch (error) {
        if (nudgeTimer) clearTimeout(nudgeTimer);
        if (signal.aborted || (error instanceof Error && error.name === "AbortError")) {
          await this.stop(dispatchId);
          throw new EngineError("timeout", "리스 안에 완료되지 않아 worker-stop 으로 정리");
        }
        if (error instanceof WorkerEscalation) {
          await this.stop(dispatchId);
          throw new EngineError("permanent", "작업자가 escalation 을 보냈습니다");
        }
        throw new EngineError("transient", `작업자 대기 실패: ${(error as Error).message}`);
      }

      if (nudgeTimer) clearTimeout(nudgeTimer);
      // 정상 settle → 사후 정리(터미널 해제)는 기다리지 않는다
      void this.release(dispatchId);

      if (mail.outcome !== "succeeded") {
        throw new EngineError("permanent", `작업자가 outcome=${mail.outcome ?? "?"} 로 보고`);
      }
      const text = await this.readAnswer(answerPath, mail.reportPath, jobDir);
      if (text === null) throw new EngineError("invalid_output", "답변 파일이 없습니다");
      let parsed: unknown;
      try {
        parsed = JSON.parse(stripFence(text));
      } catch {
        throw new EngineError("invalid_output", "답변 파일이 JSON 이 아닙니다");
      }
      return { answer: parsed, model: effectiveModel, risk: extractRisk(parsed) };
    } finally {
      // 프롬프트·답변 임시 파일은 결과와 무관하게 즉시 삭제(디스크 무로그)
      await rm(jobDir, { recursive: true, force: true }).catch(() => {});
    }
  }

  private async readAnswer(
    answerPath: string,
    reportPath: string | undefined,
    jobDir: string,
  ): Promise<string | null> {
    try {
      return await readFile(answerPath, "utf8");
    } catch {
      // 지정 경로에 없으면 작업자가 보고한 경로를 보되, 작업 디렉터리 안일 때만 읽는다
    }
    if (reportPath && isInside(reportPath, jobDir)) {
      try {
        return await readFile(reportPath, "utf8");
      } catch {
        return null;
      }
    }
    return null;
  }

  /** 오래 기다려도 턴 시작이 관측되지 않으면(worker-show stage=turn_start_unobserved) Enter 한 번을 보낸다. */
  private async lateNudge(dispatchId: string, handle: string): Promise<void> {
    const shown = await this.deps.orca.run(["orchestration", "worker-show", "--dispatch", dispatchId], { timeoutMs: 30_000 });
    const worker = shown.result?.worker as { stage?: string; state?: string } | undefined;
    if (!shown.ok || worker?.stage !== "turn_start_unobserved") {
      this.deps.log.info(`[${this.name}] 늦은 Enter 생략(dispatch ${dispatchId}, stage=${worker?.stage ?? "?"})`);
      return;
    }
    const sent = await this.deps.orca.run(["terminal", "send", "--terminal", handle, "--enter"], { timeoutMs: 30_000 });
    this.deps.log.warn(
      `[${this.name}] 턴 시작 미관측이 이어져 Enter 를 보냄(dispatch ${dispatchId}): ${sent.ok ? "accepted" : sent.error?.code ?? "error"}`,
    );
  }

  private async stop(dispatchId: string): Promise<void> {
    const response = await this.deps.orca.run(["orchestration", "worker-stop", "--dispatch", dispatchId], {
      timeoutMs: this.deps.stopTimeoutMs ?? 90_000,
    });
    if (!response.ok) {
      this.deps.log.warn(`[${this.name}] worker-stop 실패(dispatch ${dispatchId}): ${response.error?.code ?? "unknown"}`);
    } else {
      this.deps.log.info(`[${this.name}] worker-stop 완료(dispatch ${dispatchId})`);
    }
  }

  private async release(dispatchId: string): Promise<void> {
    const response = await this.deps.orca.run(
      ["orchestration", "worker-release", "--dispatch", dispatchId],
      { timeoutMs: this.deps.stopTimeoutMs ?? 90_000 },
    );
    if (!response.ok) {
      this.deps.log.warn(`[${this.name}] worker-release 실패(dispatch ${dispatchId}): ${response.error?.code ?? "unknown"}`);
    }
  }
}

/**
 * 실제 Orca 연동 스모크 — 모의 서버 + 실제 Orca CLI 로 작업자 1건을 띄워 브리지 전체 경로를 확인한다.
 * 반드시 Orca 터미널 안에서 실행한다(run-create 가 stable pane identity 를 요구).
 *   SMOKE_ENGINES=claude:claude:claude-haiku-5-5:low:1 node scripts/orca-smoke.ts [--timeout-ms 900000] [--report <path.md>]
 * 비용을 아끼기 위해 기본 엔진은 Claude Haiku 1개이며, 모의 서버의 단계 순서·기대 모델도 그 사양을 따른다.
 * 실서비스 트래픽과는 무관하다(모의 서버만 쓴다).
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { HttpBotApi } from "../src/api-client.ts";
import { Bridge } from "../src/bridge.ts";
import type { JobSettledEvent } from "../src/bridge.ts";
import { parseEngineSpecs } from "../src/config.ts";
import { buildEngines } from "../src/engines/index.ts";
import { loadGuideBundle } from "../src/guide.ts";
import { createLogger } from "../src/logger.ts";
import { OrcaCliProcess } from "../src/orca-cli.ts";
import { ensureRun } from "../src/orca-run.ts";
import { RunInbox } from "../src/run-inbox.ts";
import { createMockServer } from "../mock/server.ts";
import { DIET_PAYLOAD, testConfig } from "../test/helpers/fixtures.ts";

const argv = process.argv.slice(2);
const read = (flag: string, fallback: string): string => {
  const index = argv.indexOf(flag);
  return index !== -1 && argv[index + 1] !== undefined ? (argv[index + 1] as string) : fallback;
};
const timeoutMs = Number(read("--timeout-ms", "900000"));
const reportPath = argv.includes("--report") ? read("--report", "") : "";
const TOKEN = "smoke-token";

async function main(): Promise<void> {
  const specs = parseEngineSpecs(process.env.SMOKE_ENGINES ?? "claude:claude:claude-haiku-5-5:low:1");
  const config = testConfig();
  const guide = loadGuideBundle(config);
  const workDir = resolve(config.workDir);
  mkdirSync(join(workDir, "jobs"), { recursive: true });
  const log = createLogger({});
  const startedAt = Date.now();

  const models: Record<string, string> = {};
  for (const spec of specs) models[spec.name] = spec.model;
  const mock = createMockServer({
    botToken: TOKEN,
    schema: guide.schema,
    exerciseIds: guide.exerciseIds,
    stageOrder: specs.map((spec) => spec.name),
    models,
    autoPublish: false,
    log: (line) => process.stdout.write(`${line}\n`),
  });
  const baseUrl = await mock.listen();
  const job = mock.enqueue(DIET_PAYLOAD);
  log.info(`모의 서버 ${baseUrl}, 작업 ${job.id} 등록(식단 설계, 78 kg)`);

  const orca = new OrcaCliProcess(config.orcaCommand);
  const runId = await ensureRun(orca, "T11 orca-bridge 스모크(모의 서버, 임시)");
  log.info(`Orca Run ${runId}`);
  const inbox = new RunInbox({ orca, log, runId, waitMs: 15_000 });
  const engines = buildEngines(specs, { orca, inbox, log, workDir, worktree: "current", runId, workerStartTimeoutMs: config.workerStartTimeoutMs });
  const api = new HttpBotApi({ baseUrl, token: TOKEN });
  const events: JobSettledEvent[] = [];
  const bridge = new Bridge({
    api,
    engines,
    guide,
    log,
    bridgeId: "bridge_smoke",
    onJobSettled: (event) => events.push(event),
    options: {
      pollIntervalMs: 5_000,
      heartbeatIntervalMs: 60_000,
      stageLeaseMs: Math.min(config.stageLeaseMs, timeoutMs),
      leaseSafetyMarginMs: config.leaseSafetyMarginMs,
      minimumWindowMs: 0,
      maxInFlight: 3,
      claimMax: 2,
      allowedRecipients: config.allowedRecipients,
      allowedCategories: config.allowedCategories,
    },
  });
  inbox.start();
  bridge.start();

  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const current = mock.getJob(job.id);
    if (current && ["held", "published", "needs_human", "cancelled"].includes(current.status)) break;
    await new Promise((resolve) => setTimeout(resolve, 1_000));
  }
  await bridge.stop();
  await inbox.stop();

  const final = mock.getJob(job.id)!;
  const elapsed = Math.round((Date.now() - startedAt) / 1000);
  const summary = {
    runId,
    engines: specs,
    job: { id: final.id, status: final.status, stage: final.stage, validation: final.validation, riskFlag: final.riskFlag, attempts: final.attempts, answerMeta: final.answerMeta },
    events,
    bridge: bridge.summary(),
    elapsedSec: elapsed,
    answerPreview: final.answer ? JSON.stringify(final.answer).slice(0, 600) : null,
  };
  process.stdout.write(`\n=== 스모크 결과 ===\n${JSON.stringify(summary, null, 2)}\n`);
  const ok = final.status === "held" || final.status === "published";
  process.stdout.write(`\n결과: ${ok ? "PASS" : "FAIL"} (status=${final.status}, ${elapsed}s)\n`);
  if (reportPath) {
    mkdirSync(dirname(resolve(reportPath)), { recursive: true });
    writeFileSync(
      resolve(reportPath),
      [
        `# T11 orca-bridge 실제 Orca 스모크 (${new Date().toISOString()})`,
        "",
        `- 결과: **${ok ? "PASS" : "FAIL"}** (status=${final.status}, ${elapsed}s)`,
        `- Orca Run: ${runId} · 엔진: ${specs.map((s) => `${s.name}(${s.agent}/${s.model}${s.effort ? `/${s.effort}` : ""})`).join(", ")}`,
        `- 서버 게이트: ${JSON.stringify(final.validation)} · risk=${final.riskFlag}`,
        `- 시도: ${final.attempts.map((a) => `${a.engine}:${a.outcome}${a.error ? `(${a.error})` : ""}${a.model ? `[${a.model}]` : ""}`).join(" → ")}`,
        `- 브리지 요약: ${bridge.summary()}`,
        "",
        "```json",
        JSON.stringify(summary.job, null, 2),
        "```",
        "",
        "- 답변 미리보기(모의 서버 보관본, 실제 회원 데이터 아님):",
        "",
        "```json",
        summary.answerPreview ?? "null",
        "```",
        "",
      ].join("\n"),
      "utf8",
    );
    process.stdout.write(`보고서: ${resolve(reportPath)}\n`);
  }
  await mock.close();
  rmSync(join(workDir, "jobs"), { recursive: true, force: true });
  process.exitCode = ok ? 0 : 1;
}

main().catch((error: unknown) => {
  process.stderr.write(`스모크 실패: ${(error as Error).stack ?? String(error)}\n`);
  process.exitCode = 1;
});

// 임시 디렉터리 유틸을 쓰지 않지만 workDir 가 없을 때를 대비해 import 를 유지한다
void mkdtempSync;
void tmpdir;

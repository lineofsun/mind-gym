import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { HttpBotApi } from "./api-client.ts";
import { Bridge } from "./bridge.ts";
import { loadConfig } from "./config.ts";
import { buildEngines } from "./engines/index.ts";
import { loadGuideBundle } from "./guide.ts";
import { createLogger } from "./logger.ts";
import { OrcaCliProcess } from "./orca-cli.ts";
import { ensureRun } from "./orca-run.ts";
import { RunInbox } from "./run-inbox.ts";

/**
 * 진입점. 반드시 Orca 터미널 안에서 실행한다(orchestration 명령은 stable pane identity 가 필요).
 *   node src/main.ts            상주(30초 폴링·60초 하트비트)
 *   node src/main.ts --once     한 번 폴링하고 진행 중 작업이 끝나면 종료(점검용)
 */
const args = process.argv.slice(2);
const once = args.includes("--once");

/** 이전 실행이 남긴 작업 디렉터리를 지운다(개인정보: 임시 파일은 어떤 경우에도 머물지 않는다). */
function cleanWorkDir(workDir: string): void {
  rmSync(join(workDir, "jobs"), { recursive: true, force: true });
  mkdirSync(join(workDir, "jobs"), { recursive: true });
}

async function main(): Promise<void> {
  const config = loadConfig();
  const log = createLogger(
    config.debugLog
      ? { debugFile: { dir: config.debugLogDir, retentionDays: config.debugLogRetentionDays } }
      : {},
  );
  cleanWorkDir(config.workDir);

  const guide = loadGuideBundle(config);
  log.info(
    `지침 v${guide.guideVersion} (${guide.guidePath}) · 스키마 ${guide.schemaIsFixture ? "fixture(T05 사본)" : "T05 원본"} (${guide.schemaPath}) · exerciseId ${guide.exerciseIds.size}개 (${guide.exerciseSourceDir})`,
  );

  const orca = new OrcaCliProcess(config.orcaCommand);
  const runId = await ensureRun(orca, config.runObjective, config.runId);
  log.info(`Orca Run ${runId} 바인딩`);

  const inbox = new RunInbox({ orca, log, runId, waitMs: config.checkWaitMs });
  const engines = buildEngines(config.engines, {
    orca,
    inbox,
    log,
    workDir: config.workDir,
    worktree: config.worktree,
    runId,
    workerStartTimeoutMs: config.workerStartTimeoutMs,
  });
  const api = new HttpBotApi({
    baseUrl: config.apiBase,
    token: config.botToken,
    timeoutMs: config.apiTimeoutMs,
  });
  const bridge = new Bridge({
    api,
    engines,
    guide,
    log,
    options: {
      pollIntervalMs: config.pollIntervalMs,
      heartbeatIntervalMs: config.heartbeatIntervalMs,
      stageLeaseMs: config.stageLeaseMs,
      leaseSafetyMarginMs: config.leaseSafetyMarginMs,
      minimumWindowMs: config.minimumWindowMs,
      maxInFlight: config.maxInFlight,
      claimMax: config.claimMax,
      allowedRecipients: config.allowedRecipients,
      allowedCategories: config.allowedCategories,
    },
  });

  let stopping = false;
  const shutdown = async (signal: string): Promise<void> => {
    if (stopping) return;
    stopping = true;
    log.info(`${signal} 수신 → 정리 중`);
    await bridge.stop();
    await inbox.stop();
    cleanWorkDir(config.workDir);
    log.close();
    process.exit(0);
  };
  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));

  inbox.start();
  if (once) {
    log.info("--once: 한 번 폴링한 뒤 진행 중 작업이 끝나면 종료합니다");
    await bridge.heartbeat();
    bridge.start();
    // start() 가 즉시 tick 을 예약하므로 잠깐 기다렸다가 drain
    await new Promise((resolve) => setTimeout(resolve, 50));
    await bridge.drain();
    await shutdown("once-complete");
    return;
  }
  bridge.start();
}

main().catch((error: unknown) => {
  process.stderr.write(`orca-bridge 시작 실패: ${(error as Error).message}\n`);
  process.exit(1);
});

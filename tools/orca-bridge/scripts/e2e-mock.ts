/**
 * 모의 E2E — T05 목 서버 + 실제 Bridge/RunInbox/OrcaAnswerEngine + 가짜 Orca CLI(작업자 행동 스크립트).
 * 실행: node scripts/e2e-mock.ts [--report <path.md>]
 * 시나리오(수용 기준): ① 정상 제출(held, 승인 모드) ② agy 시간 초과 → Codex 승계 ③ 전 엔진 실패 → needs_human
 * ④ 리스 만료 회수 ⑤ autoPublish ON → published ⑥ 하트비트 끊김 → offline ⑦ 페이로드 무로그(디버그 로그 켠 상태에서도).
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { HttpBotApi } from "../src/api-client.ts";
import { Bridge } from "../src/bridge.ts";
import type { JobSettledEvent } from "../src/bridge.ts";
import { buildEngines } from "../src/engines/index.ts";
import { loadGuideBundle } from "../src/guide.ts";
import { createLogger } from "../src/logger.ts";
import { RunInbox } from "../src/run-inbox.ts";
import { createMockServer } from "../mock/server.ts";
import type { MockJobRecord } from "../mock/server.ts";
import { FakeOrca } from "../test/helpers/fake-orca.ts";
import type { WorkerPlan } from "../test/helpers/fake-orca.ts";
import { DIET_ANSWER, DIET_PAYLOAD, ROUTINE_ANSWER, ROUTINE_PAYLOAD, testConfig } from "../test/helpers/fixtures.ts";

const SENTINEL = "SENTINEL_7f3a9c_개인정보표식";
const TOKEN = "e2e-token";
const argv = process.argv.slice(2);
const reportIndex = argv.indexOf("--report");
const reportPath = reportIndex !== -1 ? argv[reportIndex + 1] : undefined;

interface Check {
  name: string;
  ok: boolean;
  detail: string;
}
const checks: Check[] = [];
function check(name: string, ok: boolean, detail = ""): void {
  checks.push({ name, ok, detail });
  process.stdout.write(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}\n`);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitFor(predicate: () => boolean, timeoutMs: number, label: string): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (predicate()) return true;
    await sleep(50);
  }
  process.stdout.write(`  (timeout waiting: ${label})\n`);
  return predicate();
}

function listFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) out.push(...listFiles(path));
    else out.push(path);
  }
  return out;
}

async function main(): Promise<void> {
  const config = testConfig();
  const guide = loadGuideBundle(config);
  const workDir = mkdtempSync(join(tmpdir(), "bridge-e2e-"));
  const logDir = join(workDir, "logs");
  const consoleLines: string[] = [];
  const log = createLogger({
    debugFile: { dir: logDir, retentionDays: 7 },
    sink: (line) => {
      consoleLines.push(line);
      process.stdout.write(`    ${line}\n`);
    },
  });

  const mock = createMockServer({
    botToken: TOKEN,
    schema: guide.schema,
    exerciseIds: guide.exerciseIds,
    leaseMs: 1_500,
    stageCapMs: 60_000,
    totalBudgetMs: 120_000,
    offlineAfterMs: 600,
    autoPublish: false,
    log: (line) => process.stdout.write(`    ${line}\n`),
  });
  const baseUrl = await mock.listen();

  // 작업 등록(페이로드에 표식을 심어 무로그를 검증)
  const jobA = mock.enqueue({ ...DIET_PAYLOAD, content: `${DIET_PAYLOAD.content} ${SENTINEL}`, meta: { ...DIET_PAYLOAD.meta, goal: `체지방 감량 ${SENTINEL}` } });
  const jobB = mock.enqueue(ROUTINE_PAYLOAD);
  const jobC = mock.enqueue(ROUTINE_PAYLOAD);
  const jobD = mock.enqueue(ROUTINE_PAYLOAD);

  // ④ 죽은 브리지가 클레임만 하고 사라진 상황: 직접 클레임해 두고 리스 만료를 기다린다
  const deadClaim = await (await fetch(`${baseUrl}/api/bot/jobs?max=1&engine=agy`, { headers: { authorization: `Bearer ${TOKEN}` } })).json() as { jobs: Array<{ id: string }> };
  check("④ 사전: 죽은 브리지가 작업 1건을 클레임", deadClaim.jobs.length === 1 && deadClaim.jobs[0]?.id === jobA.id, `claimed=${deadClaim.jobs[0]?.id === jobA.id ? "A" : deadClaim.jobs[0]?.id}`);
  const deadJobId = deadClaim.jobs[0]?.id ?? "";

  const plans: Record<string, (engine: string) => WorkerPlan> = {
    [jobA.id]: () => ({ kind: "succeed", answer: DIET_ANSWER, delayMs: 100 }),
    [jobB.id]: (engine) => (engine === "agy" ? { kind: "hang" } : { kind: "succeed", answer: ROUTINE_ANSWER, delayMs: 100 }),
    [jobC.id]: () => ({ kind: "fail", delayMs: 50 }),
    [jobD.id]: () => ({ kind: "succeed", answer: ROUTINE_ANSWER, delayMs: 100 }),
  };
  const orca = new FakeOrca((context) => (plans[context.jobId] ?? (() => ({ kind: "succeed", answer: DIET_ANSWER })))(context.engine));
  const inbox = new RunInbox({ orca, log, runId: "run_fake", waitMs: 100, errorBackoffMs: 20 });
  const engines = buildEngines(config.engines, { orca, inbox, log, workDir, worktree: "current", runId: "run_fake", workerStartTimeoutMs: 1_000, stopTimeoutMs: 1_000 });
  const api = new HttpBotApi({ baseUrl, token: TOKEN, timeoutMs: 2_000 });
  const events: JobSettledEvent[] = [];
  const bridge = new Bridge({
    api,
    engines,
    guide,
    log,
    bridgeId: "bridge_e2e",
    onJobSettled: (event) => events.push(event),
    options: {
      pollIntervalMs: 150,
      heartbeatIntervalMs: 200,
      stageLeaseMs: 700,
      leaseSafetyMarginMs: 100,
      minimumWindowMs: 0,
      maxInFlight: 3,
      claimMax: 2,
      allowedRecipients: config.allowedRecipients,
      allowedCategories: config.allowedCategories,
      submitRetries: 1,
      submitRetryDelayMs: 50,
    },
  });

  inbox.start();
  bridge.start();

  const settled = (id: string) => {
    const job = mock.getJob(id);
    return job !== undefined && ["held", "published", "needs_human", "cancelled"].includes(job.status);
  };
  const okAll = await waitFor(() => [jobA.id, jobB.id, jobC.id, jobD.id].every(settled), 20_000, "A·B·C·D settle");
  check("사전: 4건이 모두 종결 상태에 도달", okAll, [jobA, jobB, jobC, jobD].map((j) => `${j.id.slice(0, 8)}=${mock.getJob(j.id)?.status}`).join(" "));

  const attempts = (job: MockJobRecord | undefined) => (job?.attempts ?? []).map((a) => `${a.engine}:${a.outcome}${a.error ? `(${a.error})` : ""}`).join(" → ");

  // ① 정상 제출 (A 는 죽은 브리지 클레임 → 리스 만료 → codex 로 넘어온 뒤 정상 제출; ④ 와 겹친다)
  const A = mock.getJob(jobA.id)!;
  check("① 정상 제출 → held(첫 주 승인 모드)", A.status === "held" && A.validation?.valid === true && A.riskFlag === false, `status=${A.status} validation=${JSON.stringify(A.validation)} ${attempts(A)}`);
  check("④ 리스 만료 회수: 죽은 클레임이 LEASE_TIMEOUT 으로 회수되어 다음 단계에서 처리됨", deadJobId === jobA.id && A.attempts[0]?.error === "LEASE_TIMEOUT" && A.stage === "codex" && mock.counters().leaseReclaimed >= 1, `${attempts(A)} reclaimed=${mock.counters().leaseReclaimed}`);

  // ② agy 시간 초과 → codex 승계
  const B = mock.getJob(jobB.id)!;
  const bAgyStopped = orca.started.filter((s) => s.jobId === jobB.id && s.engine === "agy").every((s) => orca.stopped.includes(s.dispatchId));
  check("② agy 시간 초과 → worker-stop → Codex 승계 → held", B.status === "held" && B.stage === "codex" && B.attempts[0]?.error === "TIMEOUT" && bAgyStopped, `${attempts(B)} agyStopped=${bAgyStopped}`);

  // ③ 전 엔진 실패 → needs_human
  const C = mock.getJob(jobC.id)!;
  check("③ 전 엔진 실패 → needs_human", C.status === "needs_human" && C.attempts.length === 3 && C.attempts.every((a) => a.error === "ENGINE_ERROR"), attempts(C));

  // D: 정상(agy)
  const D = mock.getJob(jobD.id)!;
  check("보조: 루틴 설계 정상 제출(agy) → held, 게이트 통과", D.status === "held" && D.validation?.valid === true && D.stage === "agy", `${attempts(D)} validation=${JSON.stringify(D.validation)}`);

  // ⑤ autoPublish ON → published
  mock.setAutoPublish(true);
  const jobE = mock.enqueue(DIET_PAYLOAD);
  plans[jobE.id] = () => ({ kind: "succeed", answer: DIET_ANSWER, delayMs: 50 });
  await waitFor(() => settled(jobE.id), 10_000, "E settle");
  const E = mock.getJob(jobE.id)!;
  check("⑤ autoPublish ON + 게이트 통과 → published", E.status === "published" && Boolean(E.publishedAt), `status=${E.status} ${attempts(E)}`);

  // ⑥ 하트비트: 온라인 → 브리지 정지 → offline
  check("⑥-a 브리지 가동 중 서버 bridge=online, 하트비트 수신", mock.bridge().status === "online" && mock.bridge().heartbeats >= 2, `heartbeats=${mock.bridge().heartbeats}`);
  await bridge.stop();
  await inbox.stop();
  await sleep(800);
  check("⑥-b 하트비트 끊김 → 서버 bridge=offline", mock.bridge().status === "offline");

  // ⑦ 무로그: 작업 디렉터리 비었고, 디버그 로그·콘솔·Task 사양·메일 어디에도 표식이 없다
  const jobsDir = join(workDir, "jobs");
  const leftovers = listFiles(jobsDir);
  check("⑦-a 작업 임시 파일(프롬프트·답변)이 완료 후 남지 않음", leftovers.length === 0, `leftovers=${leftovers.length}`);
  const logFiles = listFiles(logDir);
  const logText = logFiles.map((file) => readFileSync(file, "utf8")).join("\n");
  check("⑦-b 디버그 로그(켠 상태)에 페이로드 표식 없음", logFiles.length > 0 && !logText.includes(SENTINEL), `files=${logFiles.length} bytes=${logText.length}`);
  check("⑦-c 콘솔 출력에 페이로드 표식 없음", consoleLines.length > 0 && !consoleLines.some((line) => line.includes(SENTINEL)), `lines=${consoleLines.length}`);
  const specs = orca.calls.filter((call) => call[1] === "worker-start").map((call) => call[call.indexOf("--spec") + 1] ?? "");
  check("⑦-d Orca Task 사양(worker-start --spec)에 페이로드 없음", specs.length > 0 && specs.every((spec) => !spec.includes(SENTINEL) && !spec.includes("한식")), `specs=${specs.length}`);
  const promptWasWritten = orca.started.some((s) => s.jobId === jobA.id && s.promptPath.startsWith(jobsDir));
  check("⑦-e 프롬프트는 작업 디렉터리 안에서만 만들어졌다", promptWasWritten);

  // 요약
  const summary = bridge.summary();
  process.stdout.write(`\n브리지 요약: ${summary}\n`);
  process.stdout.write(`모의 서버 카운터: ${JSON.stringify(mock.counters())}\n`);
  process.stdout.write(`Orca 호출: worker-start ${specs.length}, worker-stop ${orca.stopped.length}, worker-release ${orca.released.length}\n`);
  const failed = checks.filter((c) => !c.ok);
  process.stdout.write(`\n결과: ${checks.length - failed.length}/${checks.length} 통과\n`);

  if (reportPath) {
    const lines = [
      `# T11 orca-bridge 모의 E2E 결과 (${new Date().toISOString()})`,
      "",
      "- 구성: 모의 서버(T05 계약·게이트 이식) + 실제 Bridge/RunInbox/OrcaAnswerEngine + 가짜 Orca CLI(작업자 행동 스크립트)",
      `- 타이밍: 폴링 150 ms · 하트비트 200 ms · 브리지 단계 리스 700 ms · 서버 리스 1,500 ms · 오프라인 판정 600 ms`,
      `- 엔진: ${config.engines.map((e) => `${e.name}(${e.agent}/${e.model}${e.effort ? `/${e.effort}` : ""}×${e.maxConcurrency})`).join(", ")}`,
      `- 지침 v${guide.guideVersion}, 스키마 ${guide.schemaIsFixture ? "fixtures 사본(T05)" : "T05 원본"}, exerciseId ${guide.exerciseIds.size}개`,
      "",
      "| 결과 | 검사 | 상세 |",
      "|---|---|---|",
      ...checks.map((c) => `| ${c.ok ? "PASS" : "FAIL"} | ${c.name} | ${c.detail.replace(/\|/g, "\\|")} |`),
      "",
      `- 브리지 요약: ${summary}`,
      `- 모의 서버 카운터: ${JSON.stringify(mock.counters())}`,
      `- Orca 호출: worker-start ${specs.length}, worker-stop ${orca.stopped.length}, worker-release ${orca.released.length}`,
      `- 통과: ${checks.length - failed.length}/${checks.length}`,
      "",
    ];
    mkdirSync(dirname(resolve(reportPath)), { recursive: true });
    writeFileSync(resolve(reportPath), lines.join("\n"), "utf8");
    process.stdout.write(`보고서: ${resolve(reportPath)}\n`);
  }

  orca.dispose();
  log.close();
  await mock.close();
  rmSync(workDir, { recursive: true, force: true });
  process.exitCode = failed.length === 0 ? 0 : 1;
}

main().catch((error: unknown) => {
  process.stderr.write(`e2e 실패: ${(error as Error).stack ?? String(error)}\n`);
  process.exitCode = 1;
});

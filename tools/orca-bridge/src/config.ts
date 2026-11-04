import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export interface EngineSpec {
  name: string;
  agent: string;
  model: string;
  effort?: string;
  maxConcurrency: number;
}

export interface BridgeConfig {
  apiBase: string;
  botToken: string;
  pollIntervalMs: number;
  heartbeatIntervalMs: number;
  stageLeaseMs: number;
  leaseSafetyMarginMs: number;
  minimumWindowMs: number;
  maxInFlight: number;
  claimMax: number;
  engines: EngineSpec[];
  worktree: string;
  workDir: string;
  guidePath: string;
  schemaPath: string;
  schemaFallbackPath: string;
  exercisesDir: string;
  exercisesFallbackDir: string;
  debugLog: boolean;
  debugLogDir: string;
  debugLogRetentionDays: number;
  runObjective: string;
  runId?: string;
  orcaCommand: string;
  allowedRecipients: string[];
  allowedCategories: string[];
  workerStartTimeoutMs: number;
  checkWaitMs: number;
  apiTimeoutMs: number;
}

export const BRIDGE_ROOT: string = fileURLToPath(new URL("../", import.meta.url));
export const REPO_ROOT: string = resolve(BRIDGE_ROOT, "..", "..");

/** name:agent:model[:effort[:concurrency]] 를 쉼표로 이어 쓴다. effort 는 비워 둘 수 있다. */
export const DEFAULT_ENGINES =
  "agy:antigravity:gemini-3.8-flash-high::2,codex:codex:gpt-6-astra:medium:1,claude:claude:claude-sonnet-5-5:medium:1";

export const DEFAULT_ALLOWED_RECIPIENTS: readonly string[] = ["ai_honeyram", "ai_honeyram_holo"];
export const DEFAULT_ALLOWED_CATEGORIES: readonly string[] = ["diet", "exercise", "cardio", "other"];

export function parseEngineSpecs(text: string): EngineSpec[] {
  const specs: EngineSpec[] = [];
  for (const raw of text.split(",")) {
    const item = raw.trim();
    if (!item) continue;
    const parts = item.split(":").map((part) => part.trim());
    const name = parts[0] ?? "";
    const agent = parts[1] ?? "";
    const model = parts[2] ?? "";
    const effort = parts[3] ?? "";
    const concurrency = parts[4] === undefined || parts[4] === "" ? "1" : parts[4];
    if (!name || !agent || !model) {
      throw new Error(
        `BRIDGE_ENGINES 항목 형식 오류: "${item}" (name:agent:model[:effort[:concurrency]])`,
      );
    }
    const max = Number.parseInt(concurrency, 10);
    if (!Number.isInteger(max) || max < 0 || String(max) !== concurrency) {
      throw new Error(`BRIDGE_ENGINES 동시 처리 수가 올바르지 않습니다: "${item}"`);
    }
    if (specs.some((spec) => spec.name === name)) {
      throw new Error(`BRIDGE_ENGINES 엔진 이름이 중복됩니다: "${name}"`);
    }
    specs.push({ name, agent, model, effort: effort || undefined, maxConcurrency: max });
  }
  if (specs.length === 0) throw new Error("BRIDGE_ENGINES 가 비어 있습니다");
  return specs;
}

function numberEnv(env: NodeJS.ProcessEnv, key: string, fallback: number): number {
  const value = env[key];
  if (value === undefined || value.trim() === "") return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    throw new Error(`${key} 는 0 이상의 숫자여야 합니다: "${value}"`);
  }
  return parsed;
}

function booleanEnv(env: NodeJS.ProcessEnv, key: string, fallback: boolean): boolean {
  const value = env[key];
  if (value === undefined || value.trim() === "") return fallback;
  return ["1", "true", "yes", "on"].includes(value.trim().toLowerCase());
}

function listEnv(env: NodeJS.ProcessEnv, key: string, fallback: readonly string[]): string[] {
  const value = env[key];
  if (value === undefined || value.trim() === "") return [...fallback];
  return value
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export interface LoadConfigOptions {
  /** false 면 서버 주소·토큰 없이도 로드한다(단위 테스트·정적 점검용). */
  requireServer?: boolean;
}

export function loadConfig(
  env: NodeJS.ProcessEnv = process.env,
  options: LoadConfigOptions = {},
): BridgeConfig {
  const requireServer = options.requireServer ?? true;
  const apiBase = (env.BRIDGE_API_BASE ?? "").trim().replace(/\/+$/, "");
  const botToken = (env.BRIDGE_BOT_TOKEN ?? "").trim();
  if (requireServer) {
    if (!apiBase) throw new Error("BRIDGE_API_BASE 가 필요합니다 (예: http://localhost:3000)");
    if (!botToken) throw new Error("BRIDGE_BOT_TOKEN 이 필요합니다 (환경 변수로만 전달)");
  }
  const workDir = resolve(env.BRIDGE_WORK_DIR?.trim() || resolve(BRIDGE_ROOT, ".work"));
  const allowedCategories = listEnv(env, "BRIDGE_ALLOWED_CATEGORIES", DEFAULT_ALLOWED_CATEGORIES);
  if (allowedCategories.includes("pain")) {
    throw new Error(
      "BRIDGE_ALLOWED_CATEGORIES 에 pain(통증/부상)은 넣을 수 없습니다 — 프리웨이트 트레이너(사람) 전담",
    );
  }
  return {
    apiBase,
    botToken,
    pollIntervalMs: numberEnv(env, "BRIDGE_POLL_INTERVAL_MS", 30_000),
    heartbeatIntervalMs: numberEnv(env, "BRIDGE_HEARTBEAT_INTERVAL_MS", 60_000),
    stageLeaseMs: numberEnv(env, "BRIDGE_STAGE_LEASE_MS", 600_000),
    leaseSafetyMarginMs: numberEnv(env, "BRIDGE_LEASE_SAFETY_MARGIN_MS", 30_000),
    minimumWindowMs: numberEnv(env, "BRIDGE_MINIMUM_WINDOW_MS", 20_000),
    maxInFlight: numberEnv(env, "BRIDGE_MAX_IN_FLIGHT", 3),
    claimMax: numberEnv(env, "BRIDGE_CLAIM_MAX", 2),
    engines: parseEngineSpecs(env.BRIDGE_ENGINES?.trim() || DEFAULT_ENGINES),
    worktree: env.BRIDGE_WORKTREE?.trim() || "current",
    workDir,
    guidePath: resolve(
      env.BRIDGE_GUIDE_PATH?.trim() || resolve(REPO_ROOT, "docs/bot/hanibot-answer-guide.md"),
    ),
    schemaPath: resolve(
      env.BRIDGE_SCHEMA_PATH?.trim() || resolve(REPO_ROOT, "web/content/bot/answer-schema.json"),
    ),
    schemaFallbackPath: resolve(BRIDGE_ROOT, "fixtures/answer-schema.json"),
    exercisesDir: resolve(
      env.BRIDGE_EXERCISES_DIR?.trim() || resolve(REPO_ROOT, "web/content/exercises"),
    ),
    exercisesFallbackDir: resolve(REPO_ROOT, "research/out/exercises"),
    debugLog: booleanEnv(env, "BRIDGE_DEBUG_LOG", false),
    debugLogDir: resolve(env.BRIDGE_DEBUG_LOG_DIR?.trim() || resolve(workDir, "logs")),
    debugLogRetentionDays: numberEnv(env, "BRIDGE_DEBUG_LOG_RETENTION_DAYS", 7),
    runObjective: env.BRIDGE_RUN_OBJECTIVE?.trim() || "하니램봇 자동 답변",
    runId: env.BRIDGE_RUN_ID?.trim() || undefined,
    orcaCommand: env.ORCA_CLI_COMMAND?.trim() || "orca",
    allowedRecipients: listEnv(env, "BRIDGE_ALLOWED_RECIPIENTS", DEFAULT_ALLOWED_RECIPIENTS),
    allowedCategories,
    workerStartTimeoutMs: numberEnv(env, "BRIDGE_WORKER_START_TIMEOUT_MS", 180_000),
    checkWaitMs: numberEnv(env, "BRIDGE_CHECK_WAIT_MS", 20_000),
    apiTimeoutMs: numberEnv(env, "BRIDGE_API_TIMEOUT_MS", 15_000),
  };
}

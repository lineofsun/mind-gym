import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_ENGINES, loadConfig, parseEngineSpecs } from "../src/config.ts";

test("기본 엔진 사양: agy(2) → codex(1) → claude(1), 모델·effort 가 D10 과 같다", () => {
  const specs = parseEngineSpecs(DEFAULT_ENGINES);
  assert.deepEqual(
    specs.map((s) => [s.name, s.agent, s.model, s.effort, s.maxConcurrency]),
    [
      ["agy", "antigravity", "gemini-3.8-flash-high", undefined, 2],
      ["codex", "codex", "gpt-6-astra", "medium", 1],
      ["claude", "claude", "claude-sonnet-5-5", "medium", 1],
    ],
  );
});

test("엔진 사양 파서: 잘못된 형식·중복·음수 동시성은 거부", () => {
  assert.throws(() => parseEngineSpecs("agy:antigravity"), /형식 오류/);
  assert.throws(() => parseEngineSpecs("a:x:m::1,a:y:m::1"), /중복/);
  assert.throws(() => parseEngineSpecs("a:x:m::-1"), /동시 처리/);
  assert.throws(() => parseEngineSpecs("  "), /비어/);
  assert.deepEqual(parseEngineSpecs("api:api:gpt-x::0")[0]?.maxConcurrency, 0);
});

test("loadConfig: 서버 설정 필수, pain 분류 금지, 기본값", () => {
  assert.throws(() => loadConfig({}), /BRIDGE_API_BASE/);
  assert.throws(() => loadConfig({ BRIDGE_API_BASE: "http://x" }), /BRIDGE_BOT_TOKEN/);
  assert.throws(
    () => loadConfig({ BRIDGE_API_BASE: "http://x", BRIDGE_BOT_TOKEN: "t", BRIDGE_ALLOWED_CATEGORIES: "diet,pain" }),
    /pain/,
  );
  const config = loadConfig({ BRIDGE_API_BASE: "http://x/", BRIDGE_BOT_TOKEN: "t", BRIDGE_POLL_INTERVAL_MS: "100" });
  assert.equal(config.apiBase, "http://x");
  assert.equal(config.pollIntervalMs, 100);
  assert.equal(config.heartbeatIntervalMs, 60_000);
  assert.equal(config.stageLeaseMs, 600_000);
  assert.equal(config.maxInFlight, 3);
  assert.equal(config.claimMax, 2);
  assert.equal(config.debugLog, false);
  assert.deepEqual(config.allowedRecipients, ["ai_honeyram", "ai_honeyram_holo"]);
  assert.deepEqual(config.allowedCategories, ["diet", "exercise", "cardio", "other"]);
  assert.ok(config.schemaFallbackPath.endsWith("answer-schema.json"));
  assert.throws(() => loadConfig({ BRIDGE_API_BASE: "http://x", BRIDGE_BOT_TOKEN: "t", BRIDGE_MAX_IN_FLIGHT: "abc" }), /숫자/);
});

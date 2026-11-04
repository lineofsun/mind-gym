import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { createLogger, redact, rotateDebugLogs } from "../src/logger.ts";

test("redact: 전화번호·이메일·URL 을 가리고 길이를 자른다", () => {
  const text = "문의 010-1234-5678 / 02-123-4567 / test.user@example.com / https://example.com/x?y=1 끝";
  const out = redact(text);
  assert.ok(!out.includes("1234-5678"));
  assert.ok(!out.includes("example.com/x"));
  assert.ok(!out.includes("test.user@"));
  assert.ok(out.includes("[phone]") && out.includes("[email]") && out.includes("[url]"));
  assert.ok(redact("a".repeat(500), 100).length < 130);
  // ISO 타임스탬프·작업 id 는 그대로
  assert.equal(redact("2026-11-04T04:12:06Z job 10000000-0000-4000-8000-000000000001"), "2026-11-04T04:12:06Z job 10000000-0000-4000-8000-000000000001");
});

test("디버그 파일 로그 기본 off: 파일을 만들지 않고 싱크로만 출력", () => {
  const lines: string[] = [];
  const log = createLogger({ sink: (line) => lines.push(line) });
  log.info("hello");
  log.debug("hidden");
  assert.equal(lines.length, 1);
  assert.ok(lines[0]?.includes("INFO hello"));
  assert.equal(log.debugEnabled, false);
});

test("디버그 파일 로그 on: 일자 파일에 기록하고 7일 지난 파일은 지운다", () => {
  const dir = mkdtempSync(join(tmpdir(), "bridge-log-"));
  try {
    const old = join(dir, "bridge-2020-01-01.log");
    writeFileSync(old, "old\n");
    utimesSync(old, new Date("2020-01-01"), new Date("2020-01-01"));
    const recent = join(dir, "bridge-2026-11-03.log");
    writeFileSync(recent, "recent\n");
    const now = new Date("2026-11-04T10:00:00Z");
    const removed = rotateDebugLogs(dir, 7, now);
    assert.deepEqual(removed, ["bridge-2020-01-01.log"]);
    assert.ok(existsSync(recent));

    const log = createLogger({ debugFile: { dir, retentionDays: 7 }, sink: () => {}, now: () => now });
    log.debug("debug-line 010-9999-8888");
    log.info("info-line");
    const file = join(dir, "bridge-2026-11-04.log");
    const body = readFileSync(file, "utf8");
    assert.ok(body.includes("DEBUG debug-line [phone]"));
    assert.ok(body.includes("INFO info-line"));
    assert.ok(readdirSync(dir).length === 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

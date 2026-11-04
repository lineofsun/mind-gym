import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { FIXED_END_MARKER, FIXED_START_MARKER, parseGuide } from "../src/guide.ts";
import { loadExerciseIndex, renderExerciseIndex, toIndexEntry } from "../src/exercise-index.ts";
import { CONTENT_CLOSE, CONTENT_OPEN, SPEC_ANSWER_MARKER, SPEC_PROMPT_MARKER, buildPrompt, buildTaskSpec } from "../src/prompt.ts";
import type { BotJob } from "../src/types.ts";
import { DIET_PAYLOAD, makeJob, testConfig, testGuide } from "./helpers/fixtures.ts";

test("지침 파일: 버전 마커와 고정부를 읽는다 (v1.0)", () => {
  const config = testConfig();
  const parsed = parseGuide(readFileSync(config.guidePath, "utf8"));
  assert.equal(parsed.version, "1.0");
  assert.ok(parsed.fixedPart.startsWith("## A."));
  assert.ok(parsed.fixedPart.includes("## H."));
  assert.ok(!parsed.fixedPart.includes("운영 메모"));
  assert.ok(!parsed.fixedPart.includes(FIXED_START_MARKER) && !parsed.fixedPart.includes(FIXED_END_MARKER));
  assert.throws(() => parseGuide("# 버전 없음"), /버전 마커/);
  assert.equal(parseGuide('<!-- hanibot-answer-guide version="2.1" -->\n본문').fixedPart, '<!-- hanibot-answer-guide version="2.1" -->\n본문');
});

test("exerciseId 색인: 이름·구역·주근육만 담고 46개 운동을 읽는다", () => {
  const config = testConfig();
  const index = loadExerciseIndex([config.exercisesDir, config.exercisesFallbackDir]);
  assert.ok(index.ids.size >= 40, `색인 수 ${index.ids.size}`);
  assert.ok(index.ids.has("back_squat") && index.ids.has("goblet_squat"));
  const text = renderExerciseIndex(index.entries);
  assert.ok(text.includes("back_squat | 바벨 백스쿼트 | 프리웨이트 Zone | quadriceps, gluteus_maximus | intermediate"));
  assert.ok(!text.includes("세이프티"), "본문 콘텐츠(setup/safety)는 색인에 들어가지 않는다");
  assert.equal(toIndexEntry({ id: "Bad Id" }), null);
  assert.deepEqual(toIndexEntry({ id: "x", nameEn: "X", zone: "lower" }), { id: "x", nameKo: "X", zone: "lower", primaryMuscles: [] });
});

test("프롬프트: 지침 고정부 + 스키마 + 색인 + 화이트리스트 페이로드만 들어간다", () => {
  const guide = testGuide();
  const leaked = {
    ...DIET_PAYLOAD,
    pin: "4821",
    nickname: "근손실방지",
    email: "leak@example.com",
    meta: { ...DIET_PAYLOAD.meta, telegramId: "99887766", goal: "체지방 감량" },
  } as unknown as BotJob["payload"];
  const job = makeJob({ payload: leaked });
  const prompt = buildPrompt(job, guide, "agy");
  assert.ok(prompt.includes("guide v1.0"));
  assert.ok(prompt.includes("## A. 당신은 누구인가"));
  assert.ok(prompt.includes('"schemaVersion"'));
  assert.ok(prompt.includes("goblet_squat |"));
  assert.ok(prompt.includes("- 키: 172 cm") && prompt.includes("- 몸무게: 78 kg") && prompt.includes("- 목표: 체지방 감량"));
  assert.ok(prompt.includes("- 요청 유형: 식단 설계 요청"));
  assert.ok(prompt.includes(CONTENT_OPEN) && prompt.includes(CONTENT_CLOSE));
  assert.ok(prompt.includes("한식 위주로 부탁드려요"));
  for (const forbidden of ["4821", "근손실방지", "leak@example.com", "99887766", "telegramId", "nickname"]) {
    assert.ok(!prompt.includes(forbidden), `프롬프트에 ${forbidden} 가 들어가면 안 된다`);
  }
  assert.ok(prompt.includes("저장·복사·재사용·학습·외부 전송하지 않는다"));
});

test("Task 사양: 경로 마커만 있고 페이로드 본문은 없다", () => {
  const spec = buildTaskSpec({
    jobId: "10000000-0000-4000-8000-000000000001",
    engineName: "codex",
    promptPath: "C:\\work\\jobs\\x\\prompt.md",
    answerPath: "C:\\work\\jobs\\x\\answer.json",
    guideVersion: "1.0",
  });
  assert.ok(spec.includes(`${SPEC_PROMPT_MARKER}C:\\work\\jobs\\x\\prompt.md`));
  assert.ok(spec.includes(`${SPEC_ANSWER_MARKER}C:\\work\\jobs\\x\\answer.json`));
  assert.ok(spec.includes("engine=codex") && spec.includes("--report-path"));
  assert.ok(!spec.includes("한식"));
  assert.ok(spec.length < 1500, `사양 길이 ${spec.length}`);
});

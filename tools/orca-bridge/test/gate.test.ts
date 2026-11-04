import assert from "node:assert/strict";
import { test } from "node:test";
import { gateAnswer } from "../mock/gate.ts";
import { DIET_ANSWER, DIET_PAYLOAD, RISK_ANSWER, ROUTINE_ANSWER, ROUTINE_PAYLOAD, loadFixtureSchema, testGuide } from "./helpers/fixtures.ts";

const schema = loadFixtureSchema();
const ids = () => testGuide().exerciseIds;

test("게이트: 유효한 식단·루틴 답변은 통과, 위험 답변은 WORKER_RISK 로 보류", () => {
  assert.deepEqual(gateAnswer(DIET_ANSWER, DIET_PAYLOAD, ids(), schema), { validation: { valid: true, reasons: [] }, risk: false });
  assert.deepEqual(gateAnswer(ROUTINE_ANSWER, ROUTINE_PAYLOAD, ids(), schema), { validation: { valid: true, reasons: [] }, risk: false });
  const risk = gateAnswer(RISK_ANSWER, ROUTINE_PAYLOAD, ids(), schema);
  assert.equal(risk.risk, true);
  assert.deepEqual(risk.validation.reasons, ["WORKER_RISK"]);
});

test("게이트: 입력 위험 신호, 금칙어, 카드 누락, 영양 불일치, 칼로리 하한, 단백질 범위", () => {
  const pregnant = { ...DIET_PAYLOAD, content: "임신 중인데 식단을 짜 주세요" };
  assert.ok(gateAnswer(DIET_ANSWER, pregnant, ids(), schema).validation.reasons.includes("INPUT_RISK"));
  const prohibited = { ...DIET_ANSWER, body: `${DIET_ANSWER.body} 보충제는 권하지 않아요.` };
  assert.ok(gateAnswer(prohibited, DIET_PAYLOAD, ids(), schema).validation.reasons.includes("PROHIBITED_ADVICE"));
  const noCard = { ...DIET_ANSWER, attachments: [] };
  assert.ok(gateAnswer(noCard, DIET_PAYLOAD, ids(), schema).validation.reasons.includes("DIET_CARD_REQUIRED"));
  const mismatch = { ...DIET_ANSWER, nutrition: { ...DIET_ANSWER.nutrition, dailyKcal: 1950 } };
  assert.ok(gateAnswer(mismatch, DIET_PAYLOAD, ids(), schema).validation.reasons.includes("NUTRITION_TOTAL_MISMATCH"));
  const low = structuredClone(DIET_ANSWER);
  low.attachments[0]!.card.meals = [{ meal: "lunch", foodName: "샐러드", kcal: 300, carbG: 20, proteinG: 10, fatG: 5 }];
  low.nutrition = { ...low.nutrition, dailyKcal: 300, proteinG: 10 };
  const lowReasons = gateAnswer(low, DIET_PAYLOAD, ids(), schema).validation.reasons;
  assert.ok(lowReasons.includes("CALORIES_TOO_LOW") && lowReasons.includes("PROTEIN_OUT_OF_RANGE"));
  const unknownWeight = { ...DIET_PAYLOAD, meta: { ...DIET_PAYLOAD.meta, weightKg: undefined } };
  assert.ok(gateAnswer(DIET_ANSWER, unknownWeight, ids(), schema).validation.reasons.includes("NUTRITION_INPUT_REQUIRED"));
});

test("게이트: 미지의 exerciseId 와 초급 3대 운동 D6 규칙(휴식·RIR·슈퍼세트·데드리프트 반복)", () => {
  const unknown = structuredClone(ROUTINE_ANSWER);
  unknown.attachments[0]!.card.days[0]!.exercises[0]!.exerciseId = "unicorn_press";
  assert.ok(gateAnswer(unknown, ROUTINE_PAYLOAD, ids(), schema).validation.reasons.includes("UNKNOWN_EXERCISE"));
  const unsafe = structuredClone(ROUTINE_ANSWER);
  unsafe.attachments[0]!.card.days[0]!.exercises[0] = {
    exerciseId: "conventional_deadlift",
    name: "컨벤셔널 데드리프트",
    sets: 3,
    reps: "12",
    restSec: 60,
    rir: 1,
    superset: true,
  };
  const reasons = gateAnswer(unsafe, ROUTINE_PAYLOAD, ids(), schema).validation.reasons;
  for (const expected of ["BEGINNER_REST_TOO_SHORT", "BEGINNER_RIR_TOO_LOW", "BEGINNER_SUPERSET_FORBIDDEN", "BEGINNER_DEADLIFT_REPS_UNSAFE"]) {
    assert.ok(reasons.includes(expected), expected);
  }
  const safe = structuredClone(ROUTINE_ANSWER);
  safe.attachments[0]!.card.days[0]!.exercises[0] = {
    exerciseId: "conventional_deadlift",
    name: "컨벤셔널 데드리프트",
    sets: 3,
    reps: "6-8",
    restSec: 150,
    rir: 2,
    superset: false,
  };
  assert.equal(gateAnswer(safe, ROUTINE_PAYLOAD, ids(), schema).validation.valid, true);
  const intermediate = { ...ROUTINE_PAYLOAD, level: "intermediate" as const };
  assert.ok(!gateAnswer(unsafe, intermediate, ids(), schema).validation.reasons.includes("BEGINNER_RIR_TOO_LOW"), "중급은 D6 초급 검사를 받지 않는다");
});

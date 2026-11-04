import assert from "node:assert/strict";
import { test } from "node:test";
import { validateAgainstSchema } from "../src/validator.ts";
import { DIET_ANSWER, RISK_ANSWER, ROUTINE_ANSWER, loadFixtureSchema } from "./helpers/fixtures.ts";

const schema = loadFixtureSchema();

test("T05 스키마: 유효한 식단·루틴·위험 답변은 오류가 없다", () => {
  assert.deepEqual(validateAgainstSchema(schema, DIET_ANSWER), []);
  assert.deepEqual(validateAgainstSchema(schema, ROUTINE_ANSWER), []);
  assert.deepEqual(validateAgainstSchema(schema, RISK_ANSWER), []);
});

test("T05 스키마: 필수 키 누락·추가 키·잘못된 const 를 잡는다", () => {
  const { riskReasons: _dropped, ...missing } = DIET_ANSWER;
  assert.ok(validateAgainstSchema(schema, missing).some((e) => e.path === "$.riskReasons"));
  const extra = { ...DIET_ANSWER, pin: "1234" };
  assert.ok(validateAgainstSchema(schema, extra).some((e) => e.path === "$.pin"));
  const wrongVersion = { ...DIET_ANSWER, schemaVersion: "mock-1" };
  assert.ok(validateAgainstSchema(schema, wrongVersion).some((e) => e.path === "$.schemaVersion"));
});

test("T05 스키마: 첨부 oneOf — 알 수 없는 type, superset 누락, demo true 는 실패", () => {
  const unknownType = { ...ROUTINE_ANSWER, attachments: [{ type: "video", card: {} }] };
  assert.ok(validateAgainstSchema(schema, unknownType).length > 0);
  const routine = structuredClone(ROUTINE_ANSWER) as typeof ROUTINE_ANSWER;
  const firstExercise = routine.attachments[0]!.card.days[0]!.exercises[0] as Record<string, unknown>;
  delete firstExercise.superset;
  assert.ok(validateAgainstSchema(schema, routine).length > 0);
  const demo = structuredClone(DIET_ANSWER) as typeof DIET_ANSWER;
  (demo.attachments[0]!.card as { demo: boolean }).demo = true;
  assert.ok(validateAgainstSchema(schema, demo).length > 0);
});

test("검증기 키워드: $ref, anyOf, not, uniqueItems, pattern, 숫자 범위", () => {
  const mini = {
    $defs: { id: { type: "string", pattern: "^[a-z_]+$" } },
    type: "object",
    properties: {
      id: { $ref: "#/$defs/id" },
      n: { type: "integer", minimum: 1, exclusiveMaximum: 10 },
      tags: { type: "array", uniqueItems: true, items: { type: "string" } },
      either: { anyOf: [{ type: "string" }, { type: "null" }] },
      notBool: { not: { type: "boolean" } },
    },
  };
  assert.deepEqual(validateAgainstSchema(mini, { id: "ok_id", n: 9, tags: ["a", "b"], either: null, notBool: 1 }), []);
  const errors = validateAgainstSchema(mini, { id: "BAD", n: 10, tags: ["a", "a"], either: 1, notBool: true });
  const paths = errors.map((e) => e.path);
  assert.ok(paths.includes("$.id"));
  assert.ok(paths.includes("$.n"));
  assert.ok(paths.includes("$.tags[1]"));
  assert.ok(paths.includes("$.either"));
  assert.ok(paths.includes("$.notBool"));
});

test("검증기: 타입 불일치는 하위 검사를 멈추고 하나의 오류만 낸다", () => {
  const errors = validateAgainstSchema({ type: "object", required: ["a"], properties: { a: { type: "string" } } }, "x");
  assert.equal(errors.length, 1);
  assert.equal(errors[0]?.path, "$");
});

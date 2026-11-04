// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { createEncryption } from "../../lib/server/security/crypto.ts";
import { botAnswerSchema } from "../../lib/server/bot/schema.ts";
import type { BotAnswer } from "../../lib/server/bot/schema.ts";
import { botContext, eligibleForBot, experienceLevel, maskContact, privateBotPayload } from "../../lib/server/bot/privacy.ts";
import type { BotPayload } from "../../lib/server/bot/privacy.ts";
import { AI_DISCLAIMER, gateBotAnswer, visitorBotReply } from "../../lib/server/bot/gates.ts";
import { BotService } from "../../lib/server/bot/service.ts";
import type { BotJob, BotRepository } from "../../lib/server/bot/service.ts";
import type { InquiryInput } from "../../lib/server/inquiries/types.ts";
import { inquiryContext } from "../../lib/server/inquiries/service.ts";

const payload: BotPayload = { category: "diet", content: "하루 식사 구성을 알고 싶습니다.", meta: { weightKg: 70, requestType: "diet_plan", experience: "처음" }, level: "beginner", guideVersion: "1.0", schemaVersion: "1.0" };
const ids = new Set(["back_squat", "bench_press", "conventional_deadlift", "leg_press"]);
function dietAnswer(): BotAnswer {
  return { schemaVersion: "1.0", body: "식사 기록을 참고하여 규칙적인 식사를 계획해 보세요.", risk: false, riskReasons: [],
    attachments: [{ type: "diet", card: { title: "하루 식사 예시", rationale: "입력한 체중과 활동량을 기준으로 제시한 일반 식사 예시입니다.", meals: ["breakfast", "lunch", "dinner"].map((meal) => ({ meal: meal as "breakfast" | "lunch" | "dinner", foodName: "밥, 두부와 채소 반찬", kcal: 600, carbG: 80, proteinG: 35, fatG: 15 })), note: "배고픔과 활동량에 따라 상담해 주세요.", demo: false } }],
    nutrition: { weightKg: 70, tdeeKcal: 2200, tdeeRationale: "입력한 체중과 활동 수준을 참고한 추정 범위이며 미입력 정보는 가정하지 않았습니다.", dailyKcal: 1800, proteinG: 105 },
  };
}
function routineAnswer(): BotAnswer {
  return { schemaVersion: "1.0", body: "자세를 확인한 뒤 무리가 없는 강도로 시작해 주세요.", risk: false, riskReasons: [], attachments: [{ type: "routine", card: { title: "초보 루틴", days: [{ label: "첫째 날", exercises: [{ exerciseId: "conventional_deadlift", name: "컨벤셔널 데드리프트", sets: 3, reps: "6~10", restSec: 120, rir: 2, superset: false }] }], note: "자세를 먼저 익혀 주세요.", demo: false } }] };
}
const routinePayload: BotPayload = { ...payload, category: "exercise", meta: { ...payload.meta, requestType: "routine_plan" } };

describe("T05 D10 최소 정보·동의", () => {
  it("동의한 하니램봇 설계만 포함하며 사람·통증·비동의는 제외한다", () => {
    const input: InquiryInput = { category: "diet", content: "식사 구성을 검토해 주세요.", pin: "1234", aiConsent: true, meta: { requestType: "diet_plan", trainerId: "ai_honeyram" } };
    expect(eligibleForBot(input, "ai_honeyram")).toBe(true);
    expect(eligibleForBot(input, "ai_honeyram_holo")).toBe(true);
    expect(eligibleForBot(input, "trainer_yoga")).toBe(false);
    expect(eligibleForBot({ ...input, category: "pain" }, "ai_honeyram")).toBe(false);
    expect(eligibleForBot({ ...input, aiConsent: false }, "ai_honeyram")).toBe(false);
    expect(eligibleForBot({ ...input, meta: {} }, "ai_honeyram")).toBe(false);
  });

  it("본문과 모든 문자열 선택 항목에서 연락처를 가리고 금지 식별자는 버린다", () => {
    const text = "테스터 010-1234-5678 hello@example.com https://example.com/my-profile";
    const result = privateBotPayload({ category: "diet", content: text, pin: "4821", aiConsent: true, meta: { trainerId: "ai_honeyram_holo", requestType: "diet_plan", weightKg: 70, experience: text, goal: text, eatingHabits: text, dietaryRestrictions: text } }, "테스터");
    const serialized = JSON.stringify(result);
    for (const secret of ["4821", "테스터", "010-1234-5678", "hello@example.com", "example.com", "trainerId", "aiConsent", "user_id", "nickname", "telegram"]) expect(serialized).not.toContain(secret);
    expect(result.meta.weightKg).toBe(70);
    expect(result.content).toContain("회원님");
    expect(maskContact("+82 10 1234 5678 www.example.com example.org/path")).not.toContain("1234");
    expect(maskContact("0212345678 0311234567")).not.toContain("1234");
  });

  it("경력 미상·1년 미만은 초보 규칙으로 처리한다", () => {
    expect(experienceLevel()).toBe("beginner");
    expect(experienceLevel("1년 미만")).toBe("beginner");
    expect(experienceLevel("10개월")).toBe("beginner");
    expect(experienceLevel("0.5년")).toBe("beginner");
    expect(experienceLevel("0.5years")).toBe("beginner");
    expect(experienceLevel("1년차")).toBe("beginner");
    expect(experienceLevel("2년")).toBe("intermediate");
  });
});

describe("T05 D10 서버 게시 게이트", () => {
  it("배포 JSON 스키마와 서버 Zod 계약이 동일하다", () => {
    const stored = JSON.parse(readFileSync(new URL("../../content/bot/answer-schema.json", import.meta.url), "utf8"));
    expect(stored).toEqual(z.toJSONSchema(botAnswerSchema));
  });
  it("정상 식단과 초보 루틴을 통과시키고 서버가 AI 고지를 붙인다", () => {
    expect(gateBotAnswer(dietAnswer(), payload, ids).validation.valid).toBe(true);
    expect(gateBotAnswer(routineAnswer(), routinePayload, ids).validation.valid).toBe(true);
    const published = visitorBotReply(dietAnswer());
    expect(published.body).toContain(AI_DISCLAIMER);
    expect(published.attachments[0].card.note).toContain(AI_DISCLAIMER);
  });
  it("스키마 위반·작업자 위험·입력 위험·보충제 권유는 보류한다", () => {
    expect(gateBotAnswer({ body: "잘못된 JSON" }, payload, ids).validation.reasons).toContain("SCHEMA_INVALID");
    expect(gateBotAnswer({ ...dietAnswer(), risk: true }, payload, ids).validation.reasons).toContain("WORKER_RISK");
    expect(gateBotAnswer(dietAnswer(), { ...payload, content: "임신 중이며 어지럼이 있습니다." }, ids).validation.reasons).toContain("INPUT_RISK");
    expect(gateBotAnswer({ ...dietAnswer(), body: "보충제를 매일 복용하세요." }, payload, ids).validation.reasons).toContain("PROHIBITED_ADVICE");
  });
  it("체중 미입력·가짜 체중·TDEE 근거 누락은 보류한다", () => {
    expect(gateBotAnswer(dietAnswer(), { ...payload, meta: { requestType: "diet_plan" } }, ids).validation.reasons).toContain("NUTRITION_INPUT_REQUIRED");
    const answer = dietAnswer();
    answer.nutrition!.weightKg = 100;
    expect(gateBotAnswer(answer, payload, ids).validation.reasons).toContain("NUTRITION_INPUT_REQUIRED");
    answer.nutrition!.tdeeRationale = "없음";
    expect(gateBotAnswer(answer, payload, ids).validation.reasons).toContain("TDEE_RATIONALE_REQUIRED");
  });
  it("1200kcal 미만·단백질 1.2~2.2g/kg 범위 이탈·합계 불일치를 보류한다", () => {
    const answer = dietAnswer();
    const card = answer.attachments[0];
    if (card.type !== "diet") throw new Error();
    for (const meal of card.card.meals) { meal.kcal = 300; meal.proteinG = 10; }
    expect(gateBotAnswer(answer, payload, ids).validation.reasons).toEqual(expect.arrayContaining(["CALORIES_TOO_LOW", "PROTEIN_OUT_OF_RANGE", "NUTRITION_TOTAL_MISMATCH"]));
    for (const meal of card.card.meals) meal.proteinG = 100;
    expect(gateBotAnswer(answer, payload, ids).validation.reasons).toContain("PROTEIN_OUT_OF_RANGE");
  });
  it.each([
    ["rest", "BEGINNER_REST_TOO_SHORT"], ["rir", "BEGINNER_RIR_TOO_LOW"], ["reps", "BEGINNER_DEADLIFT_REPS_UNSAFE"], ["superset", "BEGINNER_SUPERSET_FORBIDDEN"], ["id", "UNKNOWN_EXERCISE"],
  ])("초보 루틴의 %s 위반을 보류한다", (field, reason) => {
    const answer = routineAnswer();
    const card = answer.attachments[0];
    if (card.type !== "routine") throw new Error();
    const exercise = card.card.days[0].exercises[0];
    if (field === "rest") exercise.restSec = 119;
    if (field === "rir") exercise.rir = 1;
    if (field === "reps") exercise.reps = "12~15";
    if (field === "superset") exercise.superset = true;
    if (field === "id") exercise.exerciseId = "invented_machine";
    expect(gateBotAnswer(answer, routinePayload, ids).validation.reasons).toContain(reason);
  });
});

describe("T05 D10 봇 서비스 리스·암호화 경계", () => {
  function setup() {
    const now = Date.now();
    const id = "90000000-0000-4000-8000-000000000001";
    const token = "90000000-0000-4000-8000-000000000002";
    const cipher = createEncryption(Buffer.alloc(32, 37));
    const job: BotJob = { id, inquiry_id: "private-account-link", status: "claimed", stage: "agy", lease_token: token, lease_until: new Date(now + 600_000).toISOString(), payload_enc: cipher.encrypt(payload, botContext(id, "payload")), answer_enc: null, guide_version: "1.0", answer_schema_version: "1.0", validation: null, risk_flag: false, inquiry_code: "MG-2611-AAAAAAAAAAAAAAAAAAAA", inquiry_consent: true, inquiry_trainer: "ai_honeyram", inquiry_category: "diet" };
    const repository: BotRepository = { claim: vi.fn().mockResolvedValue([job]), get: vi.fn().mockResolvedValue(job), answer: vi.fn().mockResolvedValue({ ok: true, status: "held" }), fail: vi.fn().mockResolvedValue({ ok: true, status: "queued" }), review: vi.fn().mockResolvedValue({ ok: true, status: "published" }), canReview: vi.fn().mockResolvedValue(true) };
    const service = new BotService(repository, { crypto: cipher, exerciseIds: ids, now: () => now });
    const submission = { leaseToken: token, engine: "agy" as const, model: "gemini-3.8-flash-high", guideVersion: "1.0", answer: dietAnswer(), risk: false };
    return { now, id, token, cipher, job, repository, service, submission };
  }
  it("클레임에서 불투명 job ID·리스와 최소 페이로드만 내보낸다", async () => {
    const { service } = setup();
    const claimed = await service.claim("agy", 2);
    expect(claimed).toHaveLength(1);
    expect(JSON.stringify(claimed)).not.toContain("private-account-link");
    expect(JSON.stringify(claimed)).not.toContain("MG-2611");
    expect(claimed[0].payload).toEqual(payload);
  });
  it("검증한 답변과 방문자 열람본을 서로 다른 문맥으로 암호화한다", async () => {
    const { service, repository, cipher, id, job, submission } = setup();
    expect(await service.answer(id, submission)).toEqual({ status: "held" });
    const args = vi.mocked(repository.answer).mock.calls[0][0];
    expect(args.p_validation).toEqual({ valid: true, reasons: [] });
    expect(cipher.decrypt(args.p_answer_enc as string, botContext(id, "answer"))).toEqual(submission.answer);
    expect(cipher.decrypt<{ body: string }>(args.p_body_enc as string, inquiryContext(job.inquiry_code, "reply")).body).toContain(AI_DISCLAIMER);
    expect(() => cipher.decrypt(args.p_answer_enc as string, inquiryContext(job.inquiry_code, "reply"))).toThrow();
  });
  it("잘못된 스키마도 암호화 보류 초안으로 남기고 게시 본문은 만들지 않는다", async () => {
    const { service, repository, id, submission } = setup();
    await service.answer(id, { ...submission, answer: { invalid: true } });
    const args = vi.mocked(repository.answer).mock.calls[0][0];
    expect(args.p_body_enc).toBeNull();
    expect(args.p_validation).toEqual({ valid: false, reasons: ["SCHEMA_INVALID"] });
  });
  it("리스 토큰·시각·stage·모델 위조는 제출하지 않는다", async () => {
    const { service, repository, id, job, submission, now } = setup();
    await expect(service.answer(id, { ...submission, leaseToken: "90000000-0000-4000-8000-000000000003" })).rejects.toMatchObject({ code: "LEASE_CONFLICT" });
    await expect(service.answer(id, { ...submission, engine: "codex" })).rejects.toMatchObject({ code: "LEASE_CONFLICT" });
    await expect(service.answer(id, { ...submission, model: "wrong-model" })).rejects.toMatchObject({ code: "LEASE_CONFLICT" });
    job.lease_until = new Date(now - 1).toISOString();
    await expect(service.answer(id, submission)).rejects.toMatchObject({ code: "LEASE_CONFLICT" });
    expect(repository.answer).not.toHaveBeenCalled();
  });
  it("동의 철회·사람 트레이너·통증 문의는 작업자에게 전송하지 않는다", async () => {
    const { service, job } = setup();
    job.inquiry_consent = false;
    await expect(service.claim("agy")).rejects.toMatchObject({ code: "BOT_INELIGIBLE" });
    job.inquiry_consent = true; job.inquiry_trainer = "trainer_free";
    await expect(service.claim("agy")).rejects.toMatchObject({ code: "BOT_INELIGIBLE" });
    job.inquiry_trainer = "ai_honeyram"; job.inquiry_category = "pain";
    await expect(service.claim("agy")).rejects.toMatchObject({ code: "BOT_INELIGIBLE" });
  });
  it("관리자 PIN 권한과 편집 게이트를 재확인한다", async () => {
    const { service, repository, id } = setup();
    vi.mocked(repository.canReview).mockResolvedValueOnce(false);
    await expect(service.adminOpen("admin", id)).rejects.toMatchObject({ code: "PIN_REQUIRED" });
    await expect(service.adminReview("admin", id, { action: "edit", answer: { invalid: true } })).rejects.toMatchObject({ code: "EDIT_REQUIRED" });
    expect(repository.review).not.toHaveBeenCalled();
    expect(await service.adminReview("admin", id, { action: "edit", answer: dietAnswer() })).toEqual({ status: "published" });
  });
});

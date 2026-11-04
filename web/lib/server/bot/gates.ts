import { botAnswerSchema } from "./schema.ts";
import type { BotAnswer } from "./schema.ts";
import type { BotPayload } from "./privacy.ts";

export const AI_DISCLAIMER = "🤖 이 답변은 AI(하니램봇)가 작성했고 MIND GYM 관리자가 검토·수정할 수 있어요. 일반 정보이며 의료적 조언이 아니에요. 통증·어지럼·흉통이 있으면 운동을 멈추고 전문의와 상담하세요.";
export interface BotValidation { valid: boolean; reasons: string[] }
export interface GateResult { answer?: BotAnswer; validation: BotValidation; risk: boolean }

const riskSignals = /흉통|어지럼|급성\s*통증|부상|임신|섭식\s*장애|거식|폭식|미성년|초등학생|중학생|고등학생|(?<!\d)(?:1[0-7]|[1-9])\s*세|chest\s*pain|dizz(?:y|iness)|pregnan|eating\s*disorder|under\s*18/i;
const prohibited = /보충제|스테로이드|테스토스테론|크레아틴|\bPED\b|\bsupplements?\b|\banabolic\b|진단(?:합니다|됩니다|할\s*수|하겠습니다)|처방(?:합니다|해\s*드|하겠습니다)/i;
const bigLifts: Record<string, { rest: number; deadlift?: boolean }> = {
  back_squat: { rest: 120 }, bench_press: { rest: 90 }, conventional_deadlift: { rest: 120, deadlift: true },
  "back-squat": { rest: 120 }, "barbell-back-squat": { rest: 120 }, "bench-press": { rest: 90 }, "conventional-deadlift": { rest: 120, deadlift: true },
};

export function gateBotAnswer(value: unknown, payload: BotPayload, exerciseIds: ReadonlySet<string>, externalRisk = false): GateResult {
  const parsed = botAnswerSchema.safeParse(value);
  const reasons: string[] = [];
  const inputRisk = riskSignals.test(JSON.stringify(payload));
  if (!parsed.success) return { validation: { valid: false, reasons: ["SCHEMA_INVALID", ...(inputRisk ? ["INPUT_RISK"] : [])] }, risk: externalRisk || inputRisk };
  const answer = parsed.data;
  const risk = externalRisk || answer.risk || answer.riskReasons.length > 0 || inputRisk;
  if (risk) reasons.push(inputRisk ? "INPUT_RISK" : "WORKER_RISK");
  if (prohibited.test(JSON.stringify(answer))) reasons.push("PROHIBITED_ADVICE");
  const dietCards = answer.attachments.filter((attachment) => attachment.type === "diet");
  const routineCards = answer.attachments.filter((attachment) => attachment.type === "routine");
  if (payload.meta.requestType === "diet_plan" && !dietCards.length && !risk) reasons.push("DIET_CARD_REQUIRED");
  if (payload.meta.requestType === "routine_plan" && !routineCards.length && !risk) reasons.push("ROUTINE_CARD_REQUIRED");
  if (dietCards.length) {
    const n = answer.nutrition;
    const knownWeight = payload.meta.weightKg;
    if (!n || !knownWeight || Math.abs(n.weightKg - knownWeight) > 0.01) reasons.push("NUTRITION_INPUT_REQUIRED");
    if (!n || n.tdeeRationale.trim().length < 20 || n.tdeeKcal < 1_200) reasons.push("TDEE_RATIONALE_REQUIRED");
    for (const attachment of dietCards) {
      const kcal = attachment.card.meals.reduce((sum, meal) => sum + meal.kcal, 0);
      const protein = attachment.card.meals.reduce((sum, meal) => sum + meal.proteinG, 0);
      if (kcal < 1_200 || (n && n.dailyKcal < 1_200)) reasons.push("CALORIES_TOO_LOW");
      if (!knownWeight || protein / knownWeight < 1.2 || protein / knownWeight > 2.2 || (n && knownWeight && (n.proteinG / knownWeight < 1.2 || n.proteinG / knownWeight > 2.2))) reasons.push("PROTEIN_OUT_OF_RANGE");
      if (n && (Math.abs(kcal - n.dailyKcal) > 1 || Math.abs(protein - n.proteinG) > 0.5)) reasons.push("NUTRITION_TOTAL_MISMATCH");
    }
  }
  for (const attachment of routineCards) for (const day of attachment.card.days) for (const exercise of day.exercises) {
    if (!exerciseIds.has(exercise.exerciseId)) reasons.push("UNKNOWN_EXERCISE");
    const lift = bigLifts[exercise.exerciseId];
    if (payload.level === "beginner" && lift) {
      if (exercise.restSec < lift.rest) reasons.push("BEGINNER_REST_TOO_SHORT");
      if (exercise.rir < 2) reasons.push("BEGINNER_RIR_TOO_LOW");
      if (exercise.superset) reasons.push("BEGINNER_SUPERSET_FORBIDDEN");
      if (lift.deadlift) {
        const match = /^(\d+)\s*(?:[~–-]\s*(\d+))?\s*(?:회|reps?)?$/.exec(exercise.reps);
        if (!match || Number(match[1]) < 6 || Number(match[2] ?? match[1]) > 10 || Number(match[1]) > Number(match[2] ?? match[1])) reasons.push("BEGINNER_DEADLIFT_REPS_UNSAFE");
      }
    }
  }
  return { answer, validation: { valid: reasons.length === 0, reasons: [...new Set(reasons)] }, risk };
}

export function visitorBotReply(answer: BotAnswer) {
  return {
    body: `${answer.body}\n\n${AI_DISCLAIMER}`,
    attachments: answer.attachments.map((attachment) => ({ ...attachment, card: { ...attachment.card, note: `${attachment.card.note}\n${AI_DISCLAIMER}`.trim(), demo: false } })),
  };
}

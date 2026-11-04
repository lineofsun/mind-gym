import type { BotJobPayload } from "../src/types.ts";
import type { JsonSchema } from "../src/validator.ts";
import { validateAgainstSchema } from "../src/validator.ts";

/**
 * T05 서버 게이트(mg-backend web/lib/server/bot/gates.ts gateBotAnswer)의 브리지 쪽 이식.
 * 모의 서버가 보류/게시를 판정하는 데 쓰고, 지침 자기 점검의 근거 문서이기도 하다. zod 대신 자체 검증기를 쓴다.
 */
export interface GateValidation {
  valid: boolean;
  reasons: string[];
}

export interface GateOutcome {
  validation: GateValidation;
  risk: boolean;
}

export const RISK_SIGNALS =
  /흉통|어지럼|급성\s*통증|부상|임신|섭식\s*장애|거식|폭식|미성년|초등학생|중학생|고등학생|(?<!\d)(?:1[0-7]|[1-9])\s*세|chest\s*pain|dizz(?:y|iness)|pregnan|eating\s*disorder|under\s*18/i;

export const PROHIBITED_ADVICE =
  /보충제|스테로이드|테스토스테론|크레아틴|\bPED\b|\bsupplements?\b|\banabolic\b|진단(?:합니다|됩니다|할\s*수|하겠습니다)|처방(?:합니다|해\s*드|하겠습니다)/i;

const BIG_LIFTS: Record<string, { rest: number; deadlift?: boolean }> = {
  back_squat: { rest: 120 },
  bench_press: { rest: 90 },
  conventional_deadlift: { rest: 120, deadlift: true },
  "back-squat": { rest: 120 },
  "barbell-back-squat": { rest: 120 },
  "bench-press": { rest: 90 },
  "conventional-deadlift": { rest: 120, deadlift: true },
};

type Meal = { kcal: number; proteinG: number };
type Exercise = { exerciseId: string; restSec: number; rir: number; superset: boolean; reps: string };

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
}

export function gateAnswer(
  value: unknown,
  payload: BotJobPayload,
  exerciseIds: ReadonlySet<string>,
  schema: JsonSchema,
  externalRisk = false,
): GateOutcome {
  const reasons: string[] = [];
  const inputRisk = RISK_SIGNALS.test(JSON.stringify(payload));
  const schemaErrors = validateAgainstSchema(schema, value);
  if (schemaErrors.length > 0) {
    return {
      validation: { valid: false, reasons: ["SCHEMA_INVALID", ...(inputRisk ? ["INPUT_RISK"] : [])] },
      risk: externalRisk || inputRisk,
    };
  }
  const answer = asRecord(value);
  const riskReasons = Array.isArray(answer.riskReasons) ? answer.riskReasons : [];
  const risk = externalRisk || answer.risk === true || riskReasons.length > 0 || inputRisk;
  if (risk) reasons.push(inputRisk ? "INPUT_RISK" : "WORKER_RISK");
  if (PROHIBITED_ADVICE.test(JSON.stringify(answer))) reasons.push("PROHIBITED_ADVICE");

  const attachments = Array.isArray(answer.attachments) ? answer.attachments.map(asRecord) : [];
  const dietCards = attachments.filter((attachment) => attachment.type === "diet");
  const routineCards = attachments.filter((attachment) => attachment.type === "routine");
  const requestType = payload.requestType ?? payload.meta?.requestType;
  if (requestType === "diet_plan" && dietCards.length === 0 && !risk) reasons.push("DIET_CARD_REQUIRED");
  if (requestType === "routine_plan" && routineCards.length === 0 && !risk) reasons.push("ROUTINE_CARD_REQUIRED");

  if (dietCards.length > 0) {
    const nutrition = answer.nutrition ? asRecord(answer.nutrition) : undefined;
    const knownWeight = payload.meta?.weightKg;
    const nWeight = typeof nutrition?.weightKg === "number" ? nutrition.weightKg : undefined;
    const nTdee = typeof nutrition?.tdeeKcal === "number" ? nutrition.tdeeKcal : undefined;
    const nRationale = typeof nutrition?.tdeeRationale === "string" ? nutrition.tdeeRationale : "";
    const nDaily = typeof nutrition?.dailyKcal === "number" ? nutrition.dailyKcal : undefined;
    const nProtein = typeof nutrition?.proteinG === "number" ? nutrition.proteinG : undefined;
    if (!nutrition || !knownWeight || nWeight === undefined || Math.abs(nWeight - knownWeight) > 0.01) {
      reasons.push("NUTRITION_INPUT_REQUIRED");
    }
    if (!nutrition || nRationale.trim().length < 20 || nTdee === undefined || nTdee < 1_200) {
      reasons.push("TDEE_RATIONALE_REQUIRED");
    }
    for (const card of dietCards) {
      const meals = (Array.isArray(asRecord(card.card).meals) ? (asRecord(card.card).meals as unknown[]) : []).map(
        (meal) => asRecord(meal) as unknown as Meal,
      );
      const kcal = meals.reduce((sum, meal) => sum + meal.kcal, 0);
      const protein = meals.reduce((sum, meal) => sum + meal.proteinG, 0);
      if (kcal < 1_200 || (nDaily !== undefined && nDaily < 1_200)) reasons.push("CALORIES_TOO_LOW");
      if (
        !knownWeight ||
        protein / knownWeight < 1.2 ||
        protein / knownWeight > 2.2 ||
        (nProtein !== undefined && (nProtein / knownWeight < 1.2 || nProtein / knownWeight > 2.2))
      ) {
        reasons.push("PROTEIN_OUT_OF_RANGE");
      }
      if (
        nutrition &&
        nDaily !== undefined &&
        nProtein !== undefined &&
        (Math.abs(kcal - nDaily) > 1 || Math.abs(protein - nProtein) > 0.5)
      ) {
        reasons.push("NUTRITION_TOTAL_MISMATCH");
      }
    }
  }

  for (const card of routineCards) {
    const days = Array.isArray(asRecord(card.card).days) ? (asRecord(card.card).days as unknown[]) : [];
    for (const day of days) {
      const exercises = Array.isArray(asRecord(day).exercises) ? (asRecord(day).exercises as unknown[]) : [];
      for (const raw of exercises) {
        const exercise = asRecord(raw) as unknown as Exercise;
        if (!exerciseIds.has(exercise.exerciseId)) reasons.push("UNKNOWN_EXERCISE");
        const lift = BIG_LIFTS[exercise.exerciseId];
        if ((payload.level ?? "beginner") === "beginner" && lift) {
          if (exercise.restSec < lift.rest) reasons.push("BEGINNER_REST_TOO_SHORT");
          if (exercise.rir < 2) reasons.push("BEGINNER_RIR_TOO_LOW");
          if (exercise.superset) reasons.push("BEGINNER_SUPERSET_FORBIDDEN");
          if (lift.deadlift) {
            const match = /^(\d+)\s*(?:[~–-]\s*(\d+))?\s*(?:회|reps?)?$/.exec(exercise.reps);
            const low = match ? Number(match[1]) : Number.NaN;
            const high = match ? Number(match[2] ?? match[1]) : Number.NaN;
            if (!match || low < 6 || high > 10 || low > high) reasons.push("BEGINNER_DEADLIFT_REPS_UNSAFE");
          }
        }
      }
    }
  }

  return { validation: { valid: reasons.length === 0, reasons: [...new Set(reasons)] }, risk };
}

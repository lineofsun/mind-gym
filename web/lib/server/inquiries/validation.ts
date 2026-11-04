import { z } from "zod";
import type { InquiryInput, ReplyInput, TrainerId } from "./types.ts";
import { InquiryError } from "./types.ts";

const text = (max: number) => z.string().trim().min(1).max(max);
const trainerId = z.enum(["trainer_lower", "trainer_upper", "trainer_free", "trainer_yoga", "ai_honeyram", "ai_honeyram_holo"]);
const inputSchema = z.object({
  category: z.enum(["exercise", "diet", "pain", "other", "cardio"]),
  content: z.string().trim().min(10).max(2_000),
  pin: z.string().regex(/^\d{4,6}$/),
  aiConsent: z.boolean().optional(),
  meta: z.object({
    heightCm: z.number().finite().min(50).max(250).optional(),
    weightKg: z.number().finite().min(20).max(400).optional(),
    experience: z.string().trim().max(500).optional(),
    goal: z.string().trim().max(500).optional(),
    trainerId: trainerId.optional(),
    requestType: z.enum(["diet_plan", "routine_plan"]).optional(),
    availableDaysPerWeek: z.number().int().min(1).max(7).optional(),
    availableMinutesPerDay: z.number().int().min(1).max(1_440).optional(),
    eatingHabits: z.string().trim().max(1_000).optional(),
    dietaryRestrictions: z.string().trim().max(1_000).optional(),
  }).strict().optional(),
}).strict();
const nutrition = z.number().finite().min(0).max(10_000);
const attachmentSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("diet"), card: z.object({
    title: text(100), rationale: text(1_000),
    meals: z.array(z.object({ meal: z.enum(["breakfast", "lunch", "dinner", "snack"]), foodName: text(200), kcal: nutrition, carbG: nutrition, proteinG: nutrition, fatG: nutrition }).strict()).min(1).max(24),
    note: z.string().max(1_000), demo: z.boolean().default(false),
  }).strict() }).strict(),
  z.object({ type: z.literal("routine"), card: z.object({
    title: text(100),
    days: z.array(z.object({ label: text(100), exercises: z.array(z.object({
      exerciseId: text(100).regex(/^[a-zA-Z0-9_-]+$/), name: text(100), sets: z.number().int().min(1).max(20), reps: text(50), restSec: z.number().int().min(0).max(1_800),
    }).strict()).min(1).max(30) }).strict()).min(1).max(7),
    note: z.string().max(1_000), demo: z.boolean().default(false),
  }).strict() }).strict(),
]);
const replySchema = z.object({ body: text(10_000), attachments: z.array(attachmentSchema).max(4).optional() }).strict();

export function parseInquiryInput(value: unknown): InquiryInput {
  const result = inputSchema.safeParse(value);
  if (!result.success) throw new InquiryError("VALIDATION", "분류, 문의 내용(10~2,000자), 선택 정보와 숫자 PIN(4~6자리)을 확인해 주세요.");
  return result.data;
}

export function parseReplyInput(value: unknown, exerciseIds: ReadonlySet<string>): ReplyInput {
  const result = replySchema.safeParse(value);
  if (!result.success) throw new InquiryError("VALIDATION", "답변과 식단표·루틴표의 항목을 확인해 주세요.");
  for (const attachment of result.data.attachments ?? []) {
    attachment.card.demo = false;
    if (attachment.type === "routine" && attachment.card.days.some((day) => day.exercises.some((exercise) => !exerciseIds.has(exercise.exerciseId)))) {
      throw new InquiryError("VALIDATION", "운동 목록에서 확인된 운동을 선택해 주세요.");
    }
  }
  return result.data;
}

export function resolveTrainer(input: InquiryInput): TrainerId {
  if (input.category === "pain") return "trainer_free";
  return input.meta?.trainerId ?? (input.meta?.requestType ? "ai_honeyram" : input.category === "cardio" ? "ai_honeyram_holo" : "trainer_free");
}

export function recipientTrainer(trainer: string): string {
  return trainer === "ai_honeyram_holo" ? "ai_honeyram" : trainer;
}

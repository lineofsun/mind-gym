import { z } from "zod";

export const BOT_SCHEMA_VERSION = "1.0";
export const BOT_GUIDE_VERSION = "1.0";
const text = (maximum: number) => z.string().trim().min(1).max(maximum);
const nutrient = z.number().finite().min(0).max(10_000);
const dietCard = z.object({
  title: text(100), rationale: text(1_000),
  meals: z.array(z.object({ meal: z.enum(["breakfast", "lunch", "dinner", "snack"]), foodName: text(200), kcal: nutrient, carbG: nutrient, proteinG: nutrient, fatG: nutrient }).strict()).min(1).max(24),
  note: z.string().max(1_000), demo: z.literal(false),
}).strict();
const routineCard = z.object({
  title: text(100),
  days: z.array(z.object({ label: text(100), exercises: z.array(z.object({
    exerciseId: text(100).regex(/^[A-Za-z0-9_-]+$/), name: text(100), sets: z.number().int().min(1).max(20),
    reps: text(50), restSec: z.number().int().min(0).max(1_800), rir: z.number().finite().min(0).max(10), superset: z.boolean(),
  }).strict()).min(1).max(30) }).strict()).min(1).max(7),
  note: z.string().max(1_000), demo: z.literal(false),
}).strict();

export const botAnswerSchema = z.object({
  schemaVersion: z.literal(BOT_SCHEMA_VERSION),
  body: text(10_000),
  attachments: z.array(z.discriminatedUnion("type", [z.object({ type: z.literal("diet"), card: dietCard }).strict(), z.object({ type: z.literal("routine"), card: routineCard }).strict()])).max(4),
  risk: z.boolean(), riskReasons: z.array(text(500)).max(20),
  nutrition: z.object({ weightKg: z.number().finite().min(10).max(500), tdeeKcal: z.number().finite().min(1).max(10_000), tdeeRationale: text(2_000), dailyKcal: z.number().finite().min(0).max(10_000), proteinG: nutrient }).strict().optional(),
}).strict();
export type BotAnswer = z.infer<typeof botAnswerSchema>;

export const botSubmissionSchema = z.object({
  leaseToken: z.uuid(), engine: z.enum(["agy", "codex", "claude"]), model: text(100),
  guideVersion: text(30), answer: z.unknown(), risk: z.boolean().optional(),
}).strict();
export type BotSubmission = z.infer<typeof botSubmissionSchema>;

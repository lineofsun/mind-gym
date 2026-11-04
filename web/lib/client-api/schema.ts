import { z } from "zod";

export const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return (
      Number.isFinite(parsed.getTime()) &&
      parsed.toISOString().slice(0, 10) === value
    );
  });
export const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
export const nicknameSchema = z.string().regex(/^[가-힣a-zA-Z0-9]{2,12}$/);
export const genderSchema = z.enum(["male", "female"]);
export const pinSchema = z.string().regex(/^\d{4,6}$/);
const saltSchema = z.array(z.number().int().min(0).max(255)).length(16);
const hashSchema = z.string().regex(/^[a-f0-9]{64}$/);
const timestampSchema = z.string().datetime();
export const dietSchema = z.object({
  date: dateSchema,
  meal: z.enum(["breakfast", "lunch", "dinner", "snack"]),
  foodName: z.string().trim().min(1).max(100),
  kcal: z.number().min(0).max(10000),
  carbG: z.number().min(0).max(2000),
  proteinG: z.number().min(0).max(2000),
  fatG: z.number().min(0).max(2000),
  waterMl: z.number().min(0).max(20000),
  note: z.string().max(2000).optional(),
});
export const workoutSchema = z.object({
  date: dateSchema,
  exerciseId: z.string().trim().min(1).max(100),
  exerciseName: z.string().trim().min(1).max(100),
  sets: z
    .array(
      z.object({
        reps: z.number().int().min(1).max(1000),
        weightKg: z.number().min(0).max(1500),
        rpe: z.number().min(1).max(10),
      }),
    )
    .max(100),
  durationMin: z.number().min(0).max(1440),
  note: z.string().max(2000).optional(),
  source: z.enum(["manual", "simulation", "yoga", "posing", "routine"]),
  sourceEventId: z.string().trim().min(1).max(200).optional(),
});
export const inquiryMetaSchema = z.object({
  heightCm: z.number().min(50).max(250).optional(),
  weightKg: z.number().min(20).max(400).optional(),
  experience: z.string().max(500).optional(),
  goal: z.string().max(500).optional(),
  requestType: z.enum(["diet_plan", "routine_plan"]).optional(),
  availableDaysPerWeek: z.number().int().min(1).max(7).optional(),
  availableMinutesPerDay: z.number().int().min(1).max(1440).optional(),
  eatingHabits: z.string().max(1000).optional(),
  dietaryRestrictions: z.string().max(1000).optional(),
  trainerId: z
    .enum([
      "trainer_lower",
      "trainer_upper",
      "trainer_free",
      "trainer_yoga",
      "ai_honeyram",
      "ai_honeyram_holo",
    ])
    .optional(),
});
export const inquiryCategorySchema = z.enum([
  "exercise",
  "diet",
  "pain",
  "other",
  "cardio",
]);
export const inquirySchema = z.object({
  category: inquiryCategorySchema,
  content: z.string().trim().min(10).max(2000),
  meta: inquiryMetaSchema.optional(),
  pin: pinSchema,
  aiConsent: z.boolean().optional(),
});
export const inquiryAttachmentSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("diet"),
    card: z.object({
      title: z.string().max(200),
      rationale: z.string().max(2000),
      meals: z
        .array(
          z.object({
            meal: z.enum(["breakfast", "lunch", "dinner", "snack"]),
            foodName: z.string().max(200),
            kcal: z.number().nonnegative(),
            carbG: z.number().nonnegative(),
            proteinG: z.number().nonnegative(),
            fatG: z.number().nonnegative(),
          }),
        )
        .max(20),
      note: z.string().max(2000),
      demo: z.boolean(),
    }),
  }),
  z.object({
    type: z.literal("routine"),
    card: z.object({
      title: z.string().max(200),
      days: z
        .array(
          z.object({
            label: z.string().max(100),
            exercises: z
              .array(
                z.object({
                  exerciseId: z.string().min(1).max(100),
                  name: z.string().max(200),
                  sets: z.number().int().min(1).max(100),
                  reps: z.string().max(100),
                  restSec: z.number().min(0).max(3600),
                }),
              )
              .max(30),
          }),
        )
        .max(7),
      note: z.string().max(2000),
      demo: z.boolean(),
    }),
  }),
]);
const inquiryStoredSchema = z.object({
  code: z.string().regex(/^MG-\d{4}-\d{4,}$/),
  category: inquiryCategorySchema,
  content: z.string().min(10).max(2000),
  meta: inquiryMetaSchema.optional(),
  status: z.enum([
    "received",
    "queued",
    "writing",
    "reviewing",
    "answered",
    "updated",
    "needs_human",
    "revoked",
  ]),
  // Legacy D7 records never granted external AI consent.
  aiConsent: z.boolean().default(false),
  createdAt: timestampSchema,
  answeredAt: timestampSchema.optional(),
  answerSource: z.enum(["ai", "human"]).optional(),
  answerVersion: z.number().int().positive().optional(),
  reviewStatus: z
    .enum(["unreviewed", "reviewed", "edited", "retracted"])
    .optional(),
  reviewerName: z.string().trim().min(1).max(100).optional(),
  trainerId: z.string(),
  answer: z.string().optional(),
  attachments: z.array(inquiryAttachmentSchema).max(10).optional(),
  pinSalt: saltSchema,
  pinHash: hashSchema,
  failures: z.number().int().min(0).max(5),
  lockedUntil: timestampSchema.optional(),
  demo: z.literal(true),
});
export const legacyAccountsSchema = z.array(
  z.object({
    id: z.string().uuid(),
    nickname: nicknameSchema,
    gender: genderSchema,
    salt: saltSchema,
    passwordHash: hashSchema,
  }),
);
export const stateSchema = z
  .object({
    version: z.literal(1),
    sessionUserId: z.string().uuid().nullable(),
    accounts: legacyAccountsSchema,
    users: z.record(
      z.string().uuid(),
      z.object({
        attendance: z.array(
          z.object({ date: dateSchema, checkedInAt: timestampSchema }),
        ),
        diet: z.array(dietSchema.extend({ id: z.string().uuid() })),
        workouts: z.array(workoutSchema.extend({ id: z.string().uuid() })),
        inquiries: z.array(inquiryStoredSchema),
        growth: z.array(
          z.object({
            key: z.string(),
            date: dateSchema,
            points: z.number().int().min(0).max(30),
          }),
        ),
      }),
    ),
    nextInquiry: z.number().int().positive(),
  })
  .refine(
    (state) =>
      state.accounts.every((account) => Boolean(state.users[account.id])) &&
      (state.sessionUserId === null ||
        state.accounts.some((account) => account.id === state.sessionUserId)),
  );
export type StoreState = z.infer<typeof stateSchema>;
export type StoredAccount = StoreState["accounts"][number];
export type UserData = StoreState["users"][string];
export type StoredInquiry = UserData["inquiries"][number];
export function emptyState(): StoreState {
  return {
    version: 1,
    sessionUserId: null,
    accounts: [],
    users: {},
    nextInquiry: 1,
  };
}
export function emptyUser(): UserData {
  return {
    attendance: [],
    diet: [],
    workouts: [],
    inquiries: [],
    growth: [],
  };
}

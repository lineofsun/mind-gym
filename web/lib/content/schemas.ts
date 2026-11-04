import { z } from "zod";
import { beginnerRoutineSafetyIssues } from "./routine-safety.ts";

export type {
  LevelValue,
  PrescriptionLevel,
  RoutineLevel,
  UserLevel,
} from "./level-values.ts";

// Every object is loose: research additions remain available at every depth.
export const contentIdSchema = z.string().regex(/^[a-z][a-z0-9_-]*$/);
const localId = z.string().regex(/^[A-Za-z][A-Za-z0-9_-]*$/);
const text = z
  .string()
  .refine((value) => value.trim().length > 0, "빈 문자열은 허용하지 않습니다.");
const texts = z.array(text);
const ids = z.array(contentIdSchema);
const reviewStatus = z.enum(["draft", "claude_reviewed", "trainer_approved"]);
const restRange = z
  .tuple([z.number().nonnegative(), z.number().nonnegative()])
  .refine(
    ([min, max]) => min <= max,
    "휴식 범위의 최소값이 최대값보다 큽니다.",
  );

export function levelValueSchema<T extends z.ZodType>(scalar: T) {
  return z.union([
    scalar,
    z
      .looseObject({
        beginner: scalar.optional(),
        intermediate: scalar.optional(),
        advanced: scalar.optional(),
      })
      .refine(
        (value) =>
          ["beginner", "intermediate", "advanced"].some(
            (level) => value[level] !== undefined,
          ),
        "수준별 값은 beginner/intermediate/advanced 중 하나 이상을 포함해야 합니다.",
      ),
  ]);
}

const userLevelSchema = z.enum([
  "novice",
  "beginner",
  "intermediate",
  "advanced",
]);
export const routineExerciseSchema = z.looseObject({
  exerciseId: contentIdSchema,
  sets: levelValueSchema(text),
  reps: levelValueSchema(text),
  restSec: levelValueSchema(restRange),
  rir: levelValueSchema(z.number().min(0).max(10)),
  tempo: levelValueSchema(text).optional(),
});

export const sourceSchema = z.looseObject({
  title: text,
  publisher: text,
  url: z.url({ protocol: /^https?$/ }),
  accessed: z.iso.date(),
  tier: z.enum(["Tier 1", "Tier 2", "Tier 3"]),
});
export const sourceRegistrySchema = z.record(contentIdSchema, sourceSchema);

export const exerciseSchema = z
  .looseObject({
    id: contentIdSchema,
    nameKo: text,
    nameEn: text,
    zone: z.enum([
      "lower",
      "upper",
      "free",
      "cardio",
      "yoga",
      "info",
      "posing",
    ]),
    category: z.enum([
      "machine",
      "free_weight",
      "cardio",
      "functional",
      "yoga",
      "big3",
    ]),
    equipmentType: text,
    difficulty: z.enum(["novice", "beginner", "intermediate", "advanced"]),
    primaryMuscles: texts.min(1),
    secondaryMuscles: texts,
    setup: texts.min(1),
    execution: z
      .array(
        z.looseObject({
          phase: text,
          cueKo: text,
          tempoSec: z.number().nonnegative(),
          breath: z.enum(["in", "out", "hold", "regular"]),
        }),
      )
      .min(1),
    commonMistakes: z.array(
      z.looseObject({
        id: localId,
        mistakeKo: text,
        fixKo: text,
      }),
    ),
    safety: texts.min(1),
    beginnerPrescription: z.looseObject({
      sets: text,
      reps: text,
      restSec: restRange,
      rir: z.number().min(0).max(10),
      loadGuideKo: text,
    }),
    alternatives: ids,
    sources: ids.min(1),
    consensusNotes: text,
    reviewStatus,
    stance: text.optional(),
    grip: text.optional(),
    levels: z
      .looseObject({
        beginner: texts.min(1),
        intermediate: texts.min(1),
        advanced: texts.min(1),
      })
      .optional(),
    checkpoints: z
      .array(
        z.looseObject({
          id: localId,
          nameKo: text,
          criteriaKo: text,
        }),
      )
      .optional(),
    biomechanics: z.record(z.string(), z.unknown()).optional(),
  })
  .superRefine((exercise, context) => {
    if (exercise.category !== "big3") return;
    for (const field of ["stance", "grip", "levels", "checkpoints"] as const) {
      if (exercise[field] === undefined) {
        context.addIssue({
          code: "custom",
          path: [field],
          message: "3대 운동 필수 필드입니다.",
        });
      }
    }
  });

export const routineSchema = z
  .looseObject({
    id: contentIdSchema,
    nameKo: text,
    nameEn: text,
    level: z.union([
      userLevelSchema,
      z
        .array(userLevelSchema)
        .min(1)
        .refine(
          (levels) => new Set(levels).size === levels.length,
          "루틴 수준 라벨은 중복될 수 없습니다.",
        ),
    ]),
    goal: z.enum(["fat_loss", "hypertrophy", "strength", "health"]),
    daysPerWeek: z.number().int().min(1).max(7),
    sessionMinutes: z.number().positive(),
    weeks: z
      .array(
        z.looseObject({
          week: z.number().int().positive(),
          focusKo: text,
          sessions: z
            .array(
              z.looseObject({
                day: text,
                exercises: z.array(routineExerciseSchema).min(1),
              }),
            )
            .min(1),
        }),
      )
      .min(1),
    progression: text,
    deload: text,
    warmup: texts.min(1),
    cooldown: texts.min(1),
    notesKo: text,
    sources: ids.min(1),
    consensusNotes: text,
    reviewStatus,
  })
  .superRefine((routine, context) => {
    const weeks = new Set<number>();
    routine.weeks.forEach((week, index) => {
      if (weeks.has(week.week))
        context.addIssue({
          code: "custom",
          path: ["weeks", index, "week"],
          message: "주차가 중복되었습니다.",
        });
      weeks.add(week.week);
      if (week.sessions.length !== routine.daysPerWeek)
        context.addIssue({
          code: "custom",
          path: ["weeks", index, "sessions"],
          message: "주간 세션 수와 daysPerWeek가 다릅니다.",
        });
    });
    for (const issue of beginnerRoutineSafetyIssues(routine)) {
      context.addIssue({ code: "custom", ...issue });
    }
  });

export const poseSchema = z.looseObject({
  id: contentIdSchema,
  nameKo: text,
  nameEn: text,
  divisions: texts.min(1),
  descriptionKo: texts.min(1),
  keyTipsKo: texts.min(1),
  commonMistakesKo: texts,
  holdSec: z.number().positive(),
  demoBy: z.enum(["trainer_lower", "trainer_upper", "trainer_free"]),
  animationClip: contentIdSchema,
  sources: ids.min(1),
  set: z.enum(["basic", "extended"]),
  order: z.number().int().positive(),
  facing: text,
  sourceLocators: z.record(contentIdSchema, text).optional(),
  reviewStatus,
});

export const poseRoutinesSchema = z.looseObject({
  version: z.number().int().positive(),
  schedule: z.looseObject({
    timezone: text,
    minutes: z.array(z.number().int().min(0).max(59)).min(1),
    durationSec: z.number().positive(),
    rotationSuggestion: texts.min(1),
  }),
  timingRules: z.looseObject({}),
  routines: z
    .array(
      z.looseObject({
        id: contentIdSchema,
        trainerId: text,
        titleKo: text,
        sources: ids.min(1),
        totalSec: z.number().positive(),
        steps: z
          .array(
            z.looseObject({
              order: z.number().int().positive(),
              kind: text,
              poseId: contentIdSchema.nullable(),
              animationClip: contentIdSchema,
              startSec: z.number().nonnegative(),
              endSec: z.number().positive(),
              transitionSec: z.number().nonnegative(),
              holdSec: z.number().nonnegative(),
            }),
          )
          .min(1),
      }),
    )
    .min(1),
});

export type Exercise = z.infer<typeof exerciseSchema>;
export type Routine = z.infer<typeof routineSchema>;
export type RoutineExercise = z.infer<typeof routineExerciseSchema>;
export type Pose = z.infer<typeof poseSchema>;
export type SourceRegistry = z.infer<typeof sourceRegistrySchema>;
export type ContentSource = z.infer<typeof sourceSchema> & { id: string };

/**
 * 마스터 §7.4 시뮬레이션 스키마(`web/content/sim/<id>.json`)의 zod 정의.
 *
 * §7.4 예시의 필드는 모두 그대로 두고, 엔진·레슨이 쓰는 필드는 optional로 덧붙였다
 * (`phases[].role`, `phases[].cycleSec`, `movement`, `lesson`, `research` 등).
 */
import { z } from "zod";

export const SIM_BREATHS = ["in", "out", "hold"] as const;

/** 반복 운동의 위상 역할. 이름만으로 추론할 수도 있다(`resolvePhaseRole`). */
export const SIM_PHASE_ROLES = [
  "setup",
  "concentric",
  "eccentric",
  "pause",
  "stage",
] as const;
export type SimPhaseRole = (typeof SIM_PHASE_ROLES)[number];

export const movingPartSchema = z
  .object({
    node: z.string().min(1),
    /** translate: 미터, rotate: 도(deg), scroll: UV 스크롤, scale: 비율 */
    type: z.enum(["translate", "rotate", "scroll", "scale"]),
    axis: z.tuple([z.number(), z.number(), z.number()]),
    range: z.tuple([z.number(), z.number()]),
    /** 브레인스토밍 메모 원문(파싱 실패 시 수동 보정용) */
    noteKo: z.string().optional(),
  })
  .strict();

export const avatarAnchorKeys = [
  "pelvis",
  "spineLower",
  "spineUpper",
  "head",
  "upperTraps",
  "leftHand",
  "rightHand",
  "leftElbow",
  "rightElbow",
  "leftFoot",
  "rightFoot",
  "leftToe",
  "rightToe",
  "leftKnee",
  "rightKnee",
] as const;
export type AvatarAnchorKey = (typeof avatarAnchorKeys)[number];

export const ikChainSchema = z.enum([
  "leftArm",
  "rightArm",
  "leftLeg",
  "rightLeg",
  "spine",
  "head",
]);

export const keyAngleSchema = z
  .object({
    /** knee | hip | trunkLean | elbow | shoulderAbduction | ankle | spineLumbar ... */
    joint: z.string().min(1),
    /** t=0 에서의 각도(deg) */
    from: z.number(),
    /** t=1 에서의 각도(deg) */
    to: z.number(),
    /** 좌·우 구분이 필요할 때 */
    side: z.enum(["left", "right", "both"]).optional(),
  })
  .strict();

export const avatarSchema = z
  .object({
    /**
     * 기구별 키 포즈 식별자. 현재 쓰는 값:
     * standing | standing_bar_on_back | standing_hinge | supine_bench | seated_upright |
     * seated_recline_45 | seated_lean_back | seated_forward_lean | walking | cycling_upright |
     * cycling_recumbent | stepping | rowing_seated | standing_split
     */
    basePose: z.string().min(1),
    anchors: z.partialRecord(z.enum(avatarAnchorKeys), z.string().min(1)),
    ik: z.array(ikChainSchema),
    /** 핵심 관절 각도(브레인스토밍 메모 → 수치). 리타깃·IK 폴벡터 참고용 */
    keyAngles: z.array(keyAngleSchema).optional(),
    /** 메모 원문 */
    keyAnglesKo: z.string().optional(),
  })
  .strict();

export const simPhaseSchema = z
  .object({
    name: z.string().min(1),
    captionKo: z.string().min(1),
    t: z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)]),
    durationSec: z.number().positive().optional(),
    breath: z.enum(SIM_BREATHS).optional(),
    /** 없으면 이름으로 추론 */
    role: z.enum(SIM_PHASE_ROLES).optional(),
    /** cyclic(유산소) 스테이지에서 한 주기(보행 1보 등)의 초 */
    cycleSec: z.number().positive().optional(),
    /** 리서치 execution 큐 원문(자막은 짧게 줄였을 때 보존) */
    cueKo: z.string().optional(),
  })
  .strict();

export const muscleHighlightSchema = z
  .object({
    primary: z.array(z.string().min(1)).min(1),
    secondary: z.array(z.string().min(1)),
  })
  .strict();

export const mistakeSchema = z
  .object({
    id: z.string().min(1),
    labelKo: z.string().min(1),
    /** 고스트 포즈 델타. 키 예: kneeIn, lumbarFlexionDeg, barForwardM, pelvisLiftM ... */
    poseDelta: z.record(z.string(), z.number()),
    /** 리서치 원문(❌ 설명 / ✅ 교정) */
    mistakeKo: z.string().optional(),
    fixKo: z.string().optional(),
    /** 이 실수가 가장 잘 보이는 위상 이름(고스트 비교 시 데모가 이 위상에 멈춤) */
    phase: z.string().optional(),
  })
  .strict();

export const cameraPresetSchema = z
  .object({
    pos: z.tuple([z.number(), z.number(), z.number()]),
    target: z.string().min(1),
    fov: z.number().positive().max(120),
    /** 특정 위상 전용 프리셋이면 위상 이름 */
    phase: z.string().optional(),
  })
  .strict();

export const cameraSchema = z
  .object({
    demo: z.array(cameraPresetSchema).min(1),
    experience: z.string().min(1),
  })
  .strict();

export const tempoSchema = z
  .object({
    concentric: z.number().positive(),
    pause: z.number().min(0),
    eccentric: z.number().positive(),
  })
  .strict();

export const experienceSchema = z
  .object({
    inputs: z.array(z.enum(["hold", "drag"])).min(1),
    tempo: tempoSchema,
    defaultSets: z.number().int().positive(),
    defaultReps: z.number().int().positive(),
    loadOptionsKg: z.array(z.number().min(0)).min(1),
    beginnerLoadKg: z.number().min(0),
    /** 세트 사이 휴식(초). 기본 60 */
    restSec: z.number().min(0).optional(),
    /** 무게 선택 UI 종류 */
    loadKind: z
      .enum([
        "barbell",
        "dumbbell",
        "pin_stack",
        "plate_sled",
        "bodyweight",
        "cardio_level",
      ])
      .optional(),
    /** kg 외 단위(유산소: km/h·level) */
    loadUnit: z.enum(["kg", "km/h", "level"]).optional(),
    /** 초보 추천 무게 설명(예: "빈 봉 20kg") */
    loadGuideKo: z.string().optional(),
    /** cyclic 운동의 목표 케이던스(분당 주기 수) */
    cadencePerMin: z.number().positive().optional(),
  })
  .strict();

export const lessonStepKinds = [
  "setup",
  "bracing",
  "checkpoints",
  "experience",
  "mistakes",
  "summary",
] as const;

export const lessonItemSchema = z
  .object({
    id: z.string().min(1),
    labelKo: z.string().min(1),
    detailKo: z.string().optional(),
    /** 체크포인트가 속한 위상(데모 스크럽용) */
    phase: z.string().optional(),
  })
  .strict();

export const lessonStepSchema = z
  .object({
    step: z.number().int().min(1).max(6),
    kind: z.enum(lessonStepKinds),
    titleKo: z.string().min(1),
    instructionKo: z.string().min(1),
    /** setup·checkpoints·mistakes 단계의 확인 항목 */
    items: z.array(lessonItemSchema).optional(),
    /** bracing 단계: 홀드=들숨·브레이싱, 뗌=날숨 */
    breathDrill: z
      .object({
        inSec: z.number().positive(),
        outSec: z.number().positive(),
        cycles: z.number().int().positive(),
      })
      .strict()
      .optional(),
    /** experience 단계의 세트·반복·기본 무게 */
    sets: z.number().int().positive().optional(),
    reps: z.number().int().positive().optional(),
    loadKg: z.number().min(0).optional(),
  })
  .strict();

export const lessonSchema = z
  .object({
    /** 진행 NPC(마스터 §6.9: 프리웨이트 트레이너) */
    trainerId: z.string().min(1),
    steps: z.array(lessonStepSchema).length(6),
    /** 세이프티·스포터 강조 문구(출처 기반) */
    safetyKo: z.array(z.string().min(1)).min(1),
  })
  .strict();

/** 리서치 JSON(§7.2)에서 손실 없이 옮긴 참고 블록 */
export const researchRefSchema = z
  .object({
    stance: z.string().optional(),
    grip: z.string().optional(),
    levels: z.record(z.string(), z.array(z.string())).optional(),
    checkpoints: z
      .array(
        z
          .object({
            id: z.string().min(1),
            nameKo: z.string().min(1),
            criteriaKo: z.string().min(1),
          })
          .strict(),
      )
      .optional(),
    biomechanics: z.record(z.string(), z.string()).optional(),
    setup: z.array(z.string()).optional(),
    safety: z.array(z.string()).optional(),
    beginnerPrescription: z
      .object({
        sets: z.string(),
        reps: z.string(),
        restSec: z.tuple([z.number(), z.number()]),
        rir: z.number(),
        loadGuideKo: z.string(),
      })
      .strict()
      .optional(),
    consensusNotes: z.string().optional(),
  })
  .strict();

/** t로 움직이지 않지만 리그에 있어야 하는 조절 노드(세이프티 핀·시트 높이·안전 클립 등) */
export const adjustablePartSchema = z
  .object({
    node: z.string().min(1),
    noteKo: z.string().optional(),
  })
  .strict();

/**
 * 카메라 target이 리그 노드가 아닐 때 쓰는 가상 노드 이름.
 * Codex는 이 값을 아바타 골반 본 위치로 해석한다.
 */
export const VIRTUAL_CAMERA_TARGET_PELVIS = "AvatarPelvis";

export const simSpecSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9_]+$/),
    machineModel: z.string().startsWith("/models/equipment/"),
    rig: z
      .object({
        movingParts: z.array(movingPartSchema).min(1),
        adjustable: z.array(adjustablePartSchema).optional(),
      })
      .strict(),
    avatar: avatarSchema,
    phases: z.array(simPhaseSchema).min(2),
    muscleHighlight: muscleHighlightSchema,
    mistakes: z.array(mistakeSchema).min(1),
    camera: cameraSchema,
    experience: experienceSchema,

    // ---- 확장 필드(optional) ----
    nameKo: z.string().optional(),
    nameEn: z.string().optional(),
    zone: z.string().optional(),
    category: z.string().optional(),
    equipmentType: z.string().optional(),
    difficulty: z.enum(["beginner", "intermediate", "advanced"]).optional(),
    /** rep: 반복 운동(기본) · cyclic: 유산소 연속 동작 */
    movement: z.enum(["rep", "cyclic"]).optional(),
    /** 시연 NPC·레슨 진행 트레이너 id */
    trainerId: z.string().optional(),
    lesson: lessonSchema.optional(),
    research: researchRefSchema.optional(),
    sources: z.array(z.string()).optional(),
    reviewStatus: z
      .enum(["draft", "claude_reviewed", "trainer_approved"])
      .optional(),
    /** 생성 도구·시각(빌드 스크립트가 기록) */
    generatedBy: z.string().optional(),
  })
  .strict()
  .superRefine((spec, ctx) => {
    const names = new Set<string>();
    spec.phases.forEach((phase, index) => {
      if (names.has(phase.name)) {
        ctx.addIssue({
          code: "custom",
          path: ["phases", index, "name"],
          message: `중복 위상 이름: ${phase.name}`,
        });
      }
      names.add(phase.name);
      const role = resolvePhaseRole(phase);
      if (role !== "setup" && phase.durationSec === undefined) {
        ctx.addIssue({
          code: "custom",
          path: ["phases", index, "durationSec"],
          message: `setup이 아닌 위상(${phase.name})은 durationSec이 필요합니다`,
        });
      }
      if (role === "stage" && phase.cycleSec === undefined) {
        ctx.addIssue({
          code: "custom",
          path: ["phases", index, "cycleSec"],
          message: `stage 위상(${phase.name})은 cycleSec이 필요합니다`,
        });
      }
    });
    if (spec.phases[0] && resolvePhaseRole(spec.phases[0]) !== "setup") {
      ctx.addIssue({
        code: "custom",
        path: ["phases", 0, "name"],
        message: "첫 위상은 setup이어야 합니다",
      });
    }
    const movement = spec.movement ?? "rep";
    if (movement === "rep") {
      const roles = spec.phases.map(resolvePhaseRole);
      if (!roles.includes("concentric") || !roles.includes("eccentric")) {
        ctx.addIssue({
          code: "custom",
          path: ["phases"],
          message: "rep 운동은 concentric·eccentric 위상이 모두 필요합니다",
        });
      }
    } else if (!spec.phases.slice(1).every((p) => resolvePhaseRole(p) === "stage")) {
      ctx.addIssue({
        code: "custom",
        path: ["phases"],
        message: "cyclic 운동의 setup 이후 위상은 모두 stage여야 합니다",
      });
    }
    const mistakeIds = new Set<string>();
    spec.mistakes.forEach((mistake, index) => {
      if (mistakeIds.has(mistake.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["mistakes", index, "id"],
          message: `중복 실수 id: ${mistake.id}`,
        });
      }
      mistakeIds.add(mistake.id);
    });
    if (!spec.experience.loadOptionsKg.includes(spec.experience.beginnerLoadKg)) {
      ctx.addIssue({
        code: "custom",
        path: ["experience", "beginnerLoadKg"],
        message: "beginnerLoadKg는 loadOptionsKg에 포함되어야 합니다",
      });
    }
    for (const preset of spec.camera.demo) {
      if (preset.phase && !names.has(preset.phase)) {
        ctx.addIssue({
          code: "custom",
          path: ["camera", "demo"],
          message: `카메라 프리셋의 위상(${preset.phase})이 phases에 없습니다`,
        });
      }
    }
    if (spec.lesson) {
      spec.lesson.steps.forEach((step, index) => {
        if (step.step !== index + 1 || step.kind !== lessonStepKinds[index]) {
          ctx.addIssue({
            code: "custom",
            path: ["lesson", "steps", index],
            message: `레슨 ${index + 1}단계는 kind=${lessonStepKinds[index]}이어야 합니다`,
          });
        }
      });
      const mistakesStep = spec.lesson.steps[4];
      for (const item of mistakesStep?.items ?? []) {
        if (!mistakeIds.has(item.id)) {
          ctx.addIssue({
            code: "custom",
            path: ["lesson", "steps", 4, "items"],
            message: `레슨 실수 항목(${item.id})이 mistakes에 없습니다`,
          });
        }
      }
    }
  });

export type SimSpec = z.infer<typeof simSpecSchema>;
export type SimSpecInput = z.input<typeof simSpecSchema>;
export type SimPhase = SimSpec["phases"][number];
export type SimMistake = SimSpec["mistakes"][number];
export type SimLesson = NonNullable<SimSpec["lesson"]>;
export type SimLessonStep = SimLesson["steps"][number];
export type SimExperience = SimSpec["experience"];
export type SimMovingPart = SimSpec["rig"]["movingParts"][number];

const PAUSE_NAMES = new Set(["bottom", "peak", "top", "pause", "hold"]);

/** 위상 역할을 `role` → 이름 → t 변화로 순서대로 추론한다. */
export function resolvePhaseRole(phase: {
  name: string;
  role?: SimPhaseRole;
  t: readonly [number, number];
  cycleSec?: number;
}): SimPhaseRole {
  if (phase.role) return phase.role;
  if (phase.name === "setup") return "setup";
  if (phase.name === "concentric") return "concentric";
  if (phase.name === "eccentric") return "eccentric";
  if (PAUSE_NAMES.has(phase.name)) return "pause";
  if (phase.cycleSec !== undefined) return "stage";
  return phase.t[0] === phase.t[1] ? "pause" : "concentric";
}

/** JSON(unknown)을 검증해 SimSpec으로 돌려준다. 실패하면 메시지에 경로를 담아 throw. */
export function parseSimSpec(input: unknown, label = "sim spec"): SimSpec {
  const result = simSpecSchema.safeParse(input);
  if (result.success) return result.data;
  const lines = result.error.issues.map(
    (issue) => `  - ${issue.path.join(".") || "(root)"}: ${issue.message}`,
  );
  throw new Error(`${label} 검증 실패:\n${lines.join("\n")}`);
}

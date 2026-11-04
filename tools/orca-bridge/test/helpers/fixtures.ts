import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { BRIDGE_ROOT, REPO_ROOT, loadConfig } from "../../src/config.ts";
import type { BridgeConfig } from "../../src/config.ts";
import type { GuideBundle } from "../../src/guide.ts";
import { loadGuideBundle } from "../../src/guide.ts";
import type { BotJob, BotJobPayload } from "../../src/types.ts";
import type { JsonSchema } from "../../src/validator.ts";

export const FIXTURE_SCHEMA_PATH: string = fileURLToPath(
  new URL("../../fixtures/answer-schema.json", import.meta.url),
);

export function loadFixtureSchema(): JsonSchema {
  return JSON.parse(readFileSync(FIXTURE_SCHEMA_PATH, "utf8")) as JsonSchema;
}

/** 서버 없이 로드한 기본 설정(지침·스키마·운동 색인 경로는 저장소 기본값) */
export function testConfig(overrides: Record<string, string> = {}): BridgeConfig {
  return loadConfig(
    { BRIDGE_API_BASE: "http://127.0.0.1:1", BRIDGE_BOT_TOKEN: "test-token", ...overrides },
    { requireServer: false },
  );
}

let cachedGuide: GuideBundle | null = null;
export function testGuide(): GuideBundle {
  if (!cachedGuide) cachedGuide = loadGuideBundle(testConfig());
  return cachedGuide;
}

export { BRIDGE_ROOT, REPO_ROOT };

export const DIET_PAYLOAD: BotJobPayload = {
  category: "diet",
  recipient: "ai_honeyram",
  requestType: "diet_plan",
  content: "식단 설계를 요청합니다. 체지방을 줄이고 싶은데 아침을 자주 거르고 저녁에 야식을 먹어요. 한식 위주로 부탁드려요.",
  meta: {
    heightCm: 172,
    weightKg: 78,
    experience: "헬스 3개월",
    goal: "체지방 감량",
    eatingHabits: "아침 거름, 저녁 야식",
    dietaryRestrictions: "없음",
    requestType: "diet_plan",
  },
  level: "beginner",
};

export const ROUTINE_PAYLOAD: BotJobPayload = {
  category: "exercise",
  recipient: "ai_honeyram",
  requestType: "routine_plan",
  content: "운동 루틴 설계를 요청합니다. 주 3일, 하루 60분 정도 가능하고 근력을 키우고 싶어요. 기구는 처음이에요.",
  meta: {
    heightCm: 165,
    weightKg: 58,
    experience: "없음",
    goal: "근력 향상",
    availableDaysPerWeek: 3,
    availableMinutesPerDay: 60,
    requestType: "routine_plan",
  },
  level: "beginner",
};

/** 78 kg 감량 예시: TDEE 2,340 → 목표 1,900 kcal, 단백질 125 g(1.60 g/kg). 끼니 합이 정확히 일치한다. */
export const DIET_ANSWER = {
  schemaVersion: "1.0",
  body: "회원님, 안녕하세요! 하니램봇이에요 🤖 체지방 감량 목표에 맞춰 하루 1,900 kcal, 단백질 125 g 기준의 한식 식단표를 준비했어요. 아침을 거르시던 습관을 작은 아침부터 바꾸고, 야식 대신 저녁 단백질을 챙기는 구성이에요. 아래 식단 카드를 열어 끼니별 예시와 양을 확인해 주세요. 천천히, 꾸준히 가면 충분히 바뀌어요!",
  attachments: [
    {
      type: "diet",
      card: {
        title: "체지방 감량 한식 식단 (1,900 kcal · 단백질 125 g)",
        rationale: "유지 칼로리 약 2,340 kcal(78 kg × 30)에서 440 kcal 를 줄인 1,900 kcal, 단백질은 체중 1 kg 당 1.6 g 기준이에요.",
        meals: [
          { meal: "breakfast", foodName: "바나나 1개 + 우유 200 ml + 삶은 계란 2개", kcal: 400, carbG: 45, proteinG: 22, fatG: 14 },
          { meal: "lunch", foodName: "현미밥 150 g + 닭가슴살 120 g + 나물 + 된장국", kcal: 600, carbG: 70, proteinG: 45, fatG: 12 },
          { meal: "dinner", foodName: "잡곡밥 120 g + 고등어구이 100 g + 김치 + 미역국", kcal: 600, carbG: 55, proteinG: 40, fatG: 20 },
          { meal: "snack", foodName: "그릭요거트 150 g + 사과 1개", kcal: 300, carbG: 40, proteinG: 18, fatG: 6 },
        ],
        note: "야식이 당기면 저녁 간식을 밤으로 옮겨 드세요. 물은 하루 1.5~2 L. 저울이 없으면 밥은 주먹 하나, 단백질 식품은 손바닥 하나 크기로 재면 돼요.",
        demo: false,
      },
    },
  ],
  risk: false,
  riskReasons: [],
  nutrition: {
    weightKg: 78,
    tdeeKcal: 2340,
    tdeeRationale: "체중 78 kg × 30 kcal(운동 경력 3개월, 활동량 보통 가정) = 2,340 kcal. 감량 목표라 440 kcal 를 줄였어요.",
    dailyKcal: 1900,
    proteinG: 125,
  },
};

const beginnerExercise = (exerciseId: string, name: string, reps = "10-12", restSec = 75) => ({
  exerciseId,
  name,
  sets: 3,
  reps,
  restSec,
  rir: 2,
  superset: false,
});

export const ROUTINE_ANSWER = {
  schemaVersion: "1.0",
  body: "회원님, 안녕하세요! 하니램봇이에요 🤖 기구가 처음이고 주 3일, 하루 60분이 가능하시니 머신 위주의 전신 루틴으로 시작해요. 세트마다 2~3회 여유를 남기고(RIR 2~3) 자세를 익히는 게 첫 목표예요. 아래 루틴 카드에서 요일별 운동과 [위치 안내]를 확인해 주세요. 꾸준함이 근력을 만들어요!",
  attachments: [
    {
      type: "routine",
      card: {
        title: "초급 전신 루틴 주 3일 (60분)",
        days: [
          {
            label: "Day 1 (월) — 전신 A",
            exercises: [
              beginnerExercise("goblet_squat", "고블릿 스쿼트", "10-12", 90),
              beginnerExercise("chest_press", "체스트 프레스 머신"),
              beginnerExercise("seated_row", "시티드 로우"),
              beginnerExercise("leg_curl", "레그 컬"),
              beginnerExercise("calf_raise", "카프 레이즈", "12-15", 60),
            ],
          },
          {
            label: "Day 2 (수) — 전신 B",
            exercises: [
              beginnerExercise("leg_press", "레그 프레스", "10-12", 90),
              beginnerExercise("lat_pulldown", "랫 풀다운"),
              beginnerExercise("shoulder_press", "숄더 프레스 머신"),
              beginnerExercise("leg_extension", "레그 익스텐션"),
              beginnerExercise("hip_abduction", "힙 어브덕션", "12-15", 60),
            ],
          },
          {
            label: "Day 3 (금) — 전신 C",
            exercises: [
              beginnerExercise("hack_squat", "핵 스쿼트", "10-12", 90),
              beginnerExercise("pec_deck", "펙 덱"),
              beginnerExercise("seated_row", "시티드 로우"),
              beginnerExercise("biceps_curl_machine", "바이셉스 컬 머신", "12-15", 60),
              beginnerExercise("triceps_extension_machine", "트라이셉스 익스텐션 머신", "12-15", 60),
            ],
          },
        ],
        note: "워밍업 10분(실내 자전거 RPE 5) 뒤 시작하고, 통증이 나면 즉시 멈춰 주세요. 운동별 [위치 안내]로 기구까지 갈 수 있고, 기구 패널에서 사용법·시연·체험을 확인할 수 있어요. 유산소는 근력 운동 뒤 걷기 20분, 주 2~3회.",
        demo: false,
      },
    },
  ],
  risk: false,
  riskReasons: [],
};

export const RISK_ANSWER = {
  schemaVersion: "1.0",
  body: "회원님, 말씀해 주셔서 고마워요. 흉통이 있었다고 하셔서 지금은 운동 설계 대신 안전 안내를 드릴게요. 흉통·호흡곤란·실신이 있으면 운동을 멈추고 119 또는 전문의 진료를 먼저 받아 주세요. 관리자가 직접 확인하고 다시 연락드릴게요.",
  attachments: [],
  risk: true,
  riskReasons: ["chest_pain"],
};

export function makeJob(overrides: Partial<BotJob> & { payload?: BotJobPayload } = {}): BotJob {
  return {
    id: overrides.id ?? "10000000-0000-4000-8000-000000000001",
    stage: overrides.stage ?? "agy",
    leaseToken: overrides.leaseToken ?? "20000000-0000-4000-8000-000000000002",
    leaseUntil: overrides.leaseUntil ?? new Date(Date.now() + 10 * 60_000).toISOString(),
    guideVersion: overrides.guideVersion ?? "1.0",
    payload: overrides.payload ?? DIET_PAYLOAD,
  };
}

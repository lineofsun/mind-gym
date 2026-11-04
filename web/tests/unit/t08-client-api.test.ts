// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import {
  AI_ANSWER_DISCLAIMER,
  ClientApiError,
  createMockClientApi,
  getKstDate,
  type DietInput,
  type MockClientApi,
  type WorkoutInput,
} from "@/lib/client-api";

const credentials = { nickname: "마음운동", password: "demo-password-123" };
const meal: DietInput = {
  date: "2026-11-04",
  meal: "lunch",
  foodName: "점심 기록",
  kcal: 600,
  carbG: 75,
  proteinG: 30,
  fatG: 20,
  waterMl: 300,
};
const workout: WorkoutInput = {
  date: "2026-11-04",
  exerciseId: "barbell_back_squat",
  exerciseName: "백스쿼트",
  sets: [{ reps: 5, weightKg: 40, rpe: 6 }],
  durationMin: 15,
  source: "manual",
};

function setup() {
  const entries = new Map<string, string>();
  let writesFail = false;
  let current = new Date("2026-11-04T03:00:00.000Z");
  const storage = {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (writesFail) throw new Error("quota");
      entries.set(key, value);
    },
  };
  const now = () => current;
  return {
    api: createMockClientApi({ storage, latencyMs: 0, now }),
    entries,
    storage,
    now,
    failWrites: (value: boolean) => (writesFail = value),
    setNow: (value: string) => (current = new Date(value)),
  };
}
async function signUp(api: MockClientApi) {
  return api.auth.signup({
    ...credentials,
    gender: "female",
    ageConfirmed: true,
  });
}

describe("체험 인증과 원자적 저장", () => {
  it("만 14세 확인 거절은 가입하지 않고 기존 호출의 생략을 동의로 저장하지 않는다", async () => {
    const { api, entries } = setup();
    await expect(
      api.auth.signup({
        ...credentials,
        gender: "female",
        ageConfirmed: false,
      }),
    ).rejects.toMatchObject({ code: "VALIDATION" });
    expect(entries.size).toBe(0);
    const legacy = await api.auth.signup({ ...credentials, gender: "female" });
    expect(legacy.nickname).toBe(credentials.nickname);
    expect([...entries.values()][0]).not.toContain("ageConfirmed");
  });
  it("다른 창의 계정 전환 뒤 기존 인스턴스의 쓰기를 거절하고 명시적 세션 확인만 재연결한다", async () => {
    const { api: alice, storage, now } = setup();
    await signUp(alice);
    const bob = createMockClientApi({ storage, now, latencyMs: 0 });
    const bobVisitor = await bob.auth.signup({
      nickname: "다른창회원",
      password: "another-window-pass",
      gender: "male",
    });
    await expect(alice.diet.add(meal)).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
    });
    await expect(alice.diet.list()).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
    });
    await expect(alice.auth.logout()).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
    });
    expect(await bob.diet.list()).toEqual([]);
    expect(await bob.auth.session()).toEqual(bobVisitor);
    expect(await alice.auth.session()).toEqual(bobVisitor);
    await alice.diet.add(meal);
    expect(await bob.diet.list()).toHaveLength(1);
  });

  it("T01b 계정을 비밀번호 변경이나 원본 삭제 없이 새 저장소로 이어받는다", async () => {
    const { api, entries } = setup();
    const visitor = await signUp(api);
    const [key, raw] = [...entries.entries()][0];
    const legacy = JSON.stringify(JSON.parse(raw).accounts);
    entries.delete(key);
    entries.set("mind-gym.demo.accounts.v1", legacy);
    expect(await api.auth.session()).toBeNull();
    expect(await api.auth.login(credentials)).toEqual(visitor);
    expect(entries.get("mind-gym.demo.accounts.v1")).toBe(legacy);
    expect((await api.growth.points()).points).toBe(0);
  });

  it("가입·복구·로그아웃·재로그인하며 평문 비밀번호를 보관하지 않는다", async () => {
    const { api, storage, entries, now } = setup();
    const visitor = await signUp(api);
    expect(await api.auth.session()).toEqual(visitor);
    const restored = createMockClientApi({ storage, now, latencyMs: 0 });
    expect(await restored.auth.session()).toEqual(visitor);
    await restored.auth.logout();
    expect(await api.auth.session()).toBeNull();
    await expect(api.diet.list()).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
    });
    expect(await api.auth.login(credentials)).toEqual(visitor);
    expect([...entries.values()].join("")).not.toContain(credentials.password);
    await expect(
      api.auth.signup({ ...credentials, gender: "male" }),
    ).rejects.toMatchObject({ code: "NICKNAME_TAKEN" });
    await expect(
      api.auth.login({ ...credentials, password: "incorrect-pass" }),
    ).rejects.toMatchObject({ code: "INVALID_CREDENTIALS" });
  });

  it("가입 저장 실패는 세션이나 계정을 남기지 않는다", async () => {
    const { api, failWrites } = setup();
    failWrites(true);
    await expect(signUp(api)).rejects.toMatchObject({ code: "STORAGE_WRITE" });
    failWrites(false);
    expect(await api.auth.session()).toBeNull();
    await expect(api.auth.login(credentials)).rejects.toMatchObject({
      code: "INVALID_CREDENTIALS",
    });
    await expect(signUp(api)).resolves.toMatchObject({
      nickname: credentials.nickname,
    });
  });

  it("손상된 저장소를 빈 데이터로 덮어쓰지 않는다", async () => {
    const data = "{broken";
    const storage = { getItem: () => data, setItem: vi.fn() };
    const api = createMockClientApi({ storage, latencyMs: 0 });
    await expect(signUp(api)).rejects.toMatchObject({ code: "STORAGE_READ" });
    expect(storage.setItem).not.toHaveBeenCalled();
  });

  it("기록 저장 실패 때 데이터와 성장 포인트가 함께 롤백된다", async () => {
    const { api, failWrites, entries } = setup();
    await signUp(api);
    const before = [...entries.values()];
    failWrites(true);
    await expect(api.diet.add(meal)).rejects.toMatchObject({
      code: "STORAGE_WRITE",
    });
    expect([...entries.values()]).toEqual(before);
    failWrites(false);
    expect(await api.diet.list()).toEqual([]);
    expect((await api.growth.points()).points).toBe(0);
    await api.diet.add(meal);
    expect((await api.growth.points()).points).toBe(2);
  });

  it("같은 저장소의 동시 쓰기가 기록을 유실하지 않는다", async () => {
    const { api, storage, now } = setup();
    await signUp(api);
    const second = createMockClientApi({ storage, now, latencyMs: 0 });
    await Promise.all([
      api.diet.add(meal),
      second.diet.add({ ...meal, foodName: "간식" }),
    ]);
    expect(await api.diet.list()).toHaveLength(2);
    const stamps = await Promise.all([
      api.attendance.checkIn(),
      second.attendance.checkIn(),
    ]);
    expect(stamps.filter((entry) => entry.created)).toHaveLength(1);
    expect((await api.growth.points()).points).toBe(12);
  });

  it("다른 사용자 기록·문의에 ID를 알아도 접근할 수 없다", async () => {
    const { api } = setup();
    await signUp(api);
    const diet = await api.diet.add(meal);
    const lift = await api.workout.add(workout);
    const inquiry = await api.inquiries.create({
      category: "exercise",
      content: "기구 사용 순서를 알고 싶어요.",
      pin: "0042",
    });
    await api.auth.signup({
      nickname: "다른회원",
      password: "another-password",
      gender: "male",
    });
    expect(await api.diet.list()).toEqual([]);
    expect(await api.workout.list()).toEqual([]);
    expect(await api.inquiries.mine()).toEqual([]);
    await expect(api.diet.update(diet.id, { kcal: 100 })).rejects.toMatchObject(
      { code: "NOT_FOUND" },
    );
    await expect(api.diet.remove(diet.id)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(
      api.workout.update(lift.id, { durationMin: 10 }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(api.workout.remove(lift.id)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    await expect(
      api.inquiries.open({ code: inquiry.code, pin: "0042" }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect((await api.growth.points()).points).toBe(0);
    await api.auth.login(credentials);
    expect(await api.diet.list()).toHaveLength(1);
  });
});

describe("기록 집계와 성장", () => {
  it("KST 자정 경계를 사용하며 실제 달력에 없는 날짜를 거절한다", async () => {
    expect(getKstDate(new Date("2026-11-03T14:59:59Z"))).toBe("2026-11-03");
    expect(getKstDate(new Date("2026-11-03T15:00:00Z"))).toBe("2026-11-04");
    const { api } = setup();
    await signUp(api);
    await expect(
      api.diet.add({ ...meal, date: "2026-02-30" }),
    ).rejects.toMatchObject({ code: "VALIDATION" });
    await expect(
      api.workout.add({
        ...workout,
        sets: [{ reps: 5, weightKg: -1, rpe: 11 }],
      }),
    ).rejects.toMatchObject({ code: "VALIDATION" });
  });

  it("식단 수정·삭제에 맞춰 영양과 물 합계가 다시 계산된다", async () => {
    const { api } = setup();
    await signUp(api);
    const first = await api.diet.add(meal);
    const second = await api.diet.add({ ...meal, waterMl: 200 });
    expect(await api.diet.dailyTotals()).toMatchObject({
      kcal: 1200,
      carbG: 150,
      proteinG: 60,
      fatG: 40,
      waterMl: 500,
    });
    await api.diet.update(first.id, { kcal: 400, waterMl: 100 });
    await api.diet.remove(second.id);
    expect(await api.diet.dailyTotals()).toMatchObject({
      kcal: 400,
      waterMl: 100,
    });
    expect((await api.growth.points()).points).toBe(2);
    const returned = await api.diet.list();
    returned[0].kcal = 9999;
    expect((await api.diet.list())[0].kcal).toBe(400);
  });

  it("월 경계를 넘는 연속 출석과 배지를 계산하고 중복 출석은 보상하지 않는다", async () => {
    const { api, setNow } = setup();
    await signUp(api);
    setNow("2026-10-30T15:00:00Z");
    await api.attendance.checkIn();
    setNow("2026-10-31T15:00:00Z");
    await api.attendance.checkIn();
    setNow("2026-11-01T15:00:00Z");
    await api.attendance.checkIn();
    const duplicate = await api.attendance.checkIn();
    expect(duplicate).toMatchObject({ created: false, pointsAwarded: 0 });
    expect(await api.attendance.month("2026-11")).toMatchObject({
      streak: 3,
      badges: [3],
    });
    expect((await api.attendance.month("2026-11")).days).toHaveLength(2);
    expect((await api.growth.points()).points).toBe(30);
  });

  it("주간 볼륨·PR은 저장된 세트를 반영하고 수정·삭제로 갱신된다", async () => {
    const { api } = setup();
    await signUp(api);
    const first = await api.workout.add(workout);
    const second = await api.workout.add({
      ...workout,
      sets: [{ reps: 3, weightKg: 60, rpe: 8 }],
    });
    const week = await api.workout.weeklyVolume("2026-11-02");
    expect(week).toHaveLength(7);
    expect(week[2]).toMatchObject({
      date: "2026-11-04",
      volumeKg: 380,
      durationMin: 30,
    });
    expect((await api.workout.prs())[0]).toMatchObject({
      weightKg: 60,
      reps: 3,
    });
    await api.workout.update(first.id, {
      sets: [{ reps: 4, weightKg: 70, rpe: 7 }],
    });
    expect((await api.workout.prs())[0]).toMatchObject({
      weightKg: 70,
      reps: 4,
    });
    await api.workout.remove(first.id);
    expect((await api.workout.prs())[0].weightKg).toBe(60);
    await api.workout.remove(second.id);
    expect(await api.workout.prs()).toEqual([]);
  });

  it("성장 보상은 사건별로 한 번, 하루 30점까지이며 레벨은 10을 넘지 않는다", async () => {
    const { api, setNow } = setup();
    await signUp(api);
    const input = {
      ...workout,
      source: "simulation" as const,
      sourceEventId: "session-42",
    };
    const saved = await api.workout.add(input);
    expect((await api.workout.add(input)).id).toBe(saved.id);
    expect((await api.growth.points()).points).toBe(8);
    await api.growth.awardExperience({ id: "session-42" });
    expect((await api.growth.points()).points).toBe(8);
    await api.attendance.checkIn();
    await api.diet.add(meal);
    for (let n = 0; n < 8; n++) await api.workout.add(workout);
    expect(await api.growth.points()).toMatchObject({
      points: 30,
      todayPoints: 30,
    });
    for (let day = 5; day <= 35; day++) {
      setNow(new Date(Date.UTC(2026, 10, day, 3)).toISOString());
      for (let n = 0; n < 10; n++)
        await api.growth.awardExperience({ id: `day-${day}-${n}` });
    }
    expect(await api.growth.level()).toBe(10);
    expect((await api.growth.points()).nextLevelAt).toBeNull();
  });
});

describe("PIN 상담과 하니램봇 문의", () => {
  it("문의 목록은 내용·메타·PIN을 숨기고 올바른 PIN에만 시연 답변을 연다", async () => {
    const { api, entries } = setup();
    await signUp(api);
    const inquiry = await api.inquiries.create({
      category: "cardio",
      content: "유산소 기구를 처음 써 봅니다.",
      meta: { goal: "문의 내용 비공개", trainerId: "trainer_lower" },
      pin: "0042",
    });
    expect(inquiry).toMatchObject({
      status: "answered",
      trainerId: "trainer_free",
      demo: true,
    });
    const list = await api.inquiries.mine();
    expect(list[0]).not.toHaveProperty("content");
    expect(list[0]).not.toHaveProperty("meta");
    expect(list[0]).not.toHaveProperty("pin");
    expect([...entries.values()].join("")).not.toContain('"pin":"0042"');
    const detail = await api.inquiries.open({
      code: inquiry.code,
      pin: "0042",
    });
    expect(detail.content).toBe("유산소 기구를 처음 써 봅니다.");
    expect(detail.answer).toContain("시연");
  });

  it("PIN 5회 실패 잠금이 복구 후에도 유지되고 15분 뒤 해제된다", async () => {
    const { api, storage, now, setNow } = setup();
    await signUp(api);
    const inquiry = await api.inquiries.create({
      category: "exercise",
      content: "스쿼트 기구를 둘러보고 싶어요.",
      pin: "0042",
    });
    for (let attempt = 1; attempt <= 4; attempt++) {
      await expect(
        api.inquiries.open({ code: inquiry.code, pin: "9999" }),
      ).rejects.toMatchObject({
        code: "PIN_INVALID",
        attemptsRemaining: 5 - attempt,
      });
    }
    await expect(
      api.inquiries.open({ code: inquiry.code, pin: "9999" }),
    ).rejects.toMatchObject({
      code: "PIN_LOCKED",
      attemptsRemaining: 0,
      lockedUntil: "2026-11-04T03:15:00.000Z",
    });
    const restored = createMockClientApi({ storage, now, latencyMs: 0 });
    await expect(
      restored.inquiries.open({ code: inquiry.code, pin: "0042" }),
    ).rejects.toMatchObject({ code: "PIN_LOCKED" });
    setNow("2026-11-04T03:15:00.001Z");
    await expect(
      restored.inquiries.open({ code: inquiry.code, pin: "0042" }),
    ).resolves.toMatchObject({ code: inquiry.code });
    await expect(
      restored.inquiries.open({ code: inquiry.code, pin: "9999" }),
    ).rejects.toMatchObject({ code: "PIN_INVALID", attemptsRemaining: 4 });
  });

  it("PIN 오류 횟수 저장 실패는 성공으로 가장하거나 메모리에만 누적하지 않는다", async () => {
    const { api, failWrites } = setup();
    await signUp(api);
    const inquiry = await api.inquiries.create({
      category: "other",
      content: "헬스장 입장 방법이 궁금합니다.",
      pin: "0007",
    });
    failWrites(true);
    await expect(
      api.inquiries.open({ code: inquiry.code, pin: "9999" }),
    ).rejects.toMatchObject({ code: "STORAGE_WRITE" });
    failWrites(false);
    await expect(
      api.inquiries.open({ code: inquiry.code, pin: "9999" }),
    ).rejects.toMatchObject({ code: "PIN_INVALID", attemptsRemaining: 4 });
  });

  it("하니램봇과 홀로그램은 같은 관리자 접수 경로를 쓰며 요청 메타를 보존한다", async () => {
    const { api } = setup();
    await signUp(api);
    for (const trainerId of ["ai_honeyram", "ai_honeyram_holo"]) {
      const inquiry = await api.inquiries.create({
        category: "cardio",
        aiConsent: false,
        content: "하니램봇 담당자에게 루틴을 요청해요.",
        pin: "0042",
        meta: {
          trainerId,
          requestType: "routine_plan",
          availableDaysPerWeek: 3,
          availableMinutesPerDay: 45,
          eatingHabits: "아침을 자주 거릅니다.",
          dietaryRestrictions: "견과류 알레르기",
          goal: "규칙적인 생활",
        },
      });
      expect(inquiry.trainerId).toBe("ai_honeyram");
      const opened = await api.inquiries.open({
        code: inquiry.code,
        pin: "0042",
      });
      expect(opened.meta).toMatchObject({
        trainerId: "ai_honeyram",
        requestType: "routine_plan",
        availableDaysPerWeek: 3,
        availableMinutesPerDay: 45,
        eatingHabits: "아침을 자주 거릅니다.",
        dietaryRestrictions: "견과류 알레르기",
      });
      expect(opened.status).toBe("received");
      expect(opened.answer).toBeUndefined();
    }
    await expect(
      api.inquiries.create({
        category: "diet",
        content: "식단 설계 요청을 접수합니다.",
        pin: "1234",
        meta: { availableDaysPerWeek: 8 },
      }),
    ).rejects.toMatchObject({ code: "VALIDATION" });
  });

  it("하니램봇·홀로그램은 하루 두 요청을 공유하고 일반 문의 다섯 건과 분리된다", async () => {
    const { api } = setup();
    await signUp(api);
    const request = {
      category: "diet" as const,
      aiConsent: false,
      content: "하니램봇 담당자에게 식단 설계를 요청해요.",
      pin: "0042",
      meta: { trainerId: "ai_honeyram", requestType: "diet_plan" as const },
    };
    const attempts = await Promise.allSettled([
      api.inquiries.create(request),
      api.inquiries.create({
        ...request,
        meta: { ...request.meta, trainerId: "ai_honeyram_holo" },
      }),
      api.inquiries.create(request),
    ]);
    expect(
      attempts.filter((result) => result.status === "fulfilled"),
    ).toHaveLength(2);
    expect(attempts[2]).toMatchObject({
      status: "rejected",
      reason: { code: "RATE_LIMITED" },
    });
    for (let count = 0; count < 5; count++) {
      await api.inquiries.create({
        ...request,
        meta: { trainerId: "trainer_free" },
      });
    }
    await expect(
      api.inquiries.create({ ...request, meta: { trainerId: "trainer_free" } }),
    ).rejects.toMatchObject({ code: "RATE_LIMITED" });
    expect(await api.inquiries.mine()).toHaveLength(7);
  });

  it("하니램봇 미답변 세 건은 날짜가 바뀌어도 제한하고 답변 뒤 다시 접수한다", async () => {
    const { api, setNow, storage, entries } = setup();
    await signUp(api);
    const request = {
      category: "exercise" as const,
      aiConsent: false,
      content: "가능한 요일을 바탕으로 루틴 설계를 요청해요.",
      pin: "0042",
      meta: { trainerId: "ai_honeyram", requestType: "routine_plan" as const },
    };
    await api.inquiries.create(request);
    await api.inquiries.create(request);
    setNow("2026-11-04T15:00:00Z");
    await api.inquiries.create(request);
    await expect(api.inquiries.create(request)).rejects.toMatchObject({
      code: "RATE_LIMITED",
    });
    setNow("2026-11-05T15:00:00Z");
    await expect(api.inquiries.create(request)).rejects.toMatchObject({
      code: "RATE_LIMITED",
    });
    expect(await api.inquiries.mine()).toHaveLength(3);
    const [key, raw] = [...entries.entries()][0];
    const stored = JSON.parse(raw);
    Object.assign(stored.users[stored.sessionUserId].inquiries[0], {
      status: "answered",
      answer: "관리자 답변 상태 시연",
      answeredAt: "2026-11-05T15:00:00.000Z",
    });
    storage.setItem(key, JSON.stringify(stored));
    await expect(api.inquiries.create(request)).resolves.toMatchObject({
      status: "received",
    });
  });

  it("하니램봇 답변 시연은 명시적 옵션에서만 켜지고 통증은 프리웨이트로 접수한다", async () => {
    const { api, storage, now } = setup();
    await signUp(api);
    const request = {
      category: "diet" as const,
      aiConsent: false,
      content: "식단 설계 요청의 답변 화면을 확인해요.",
      pin: "0042",
      meta: { trainerId: "ai_honeyram" },
    };
    const demo = createMockClientApi({
      storage,
      now,
      latencyMs: 0,
      demoReplies: true,
    });
    const answered = await demo.inquiries.create(request);
    expect(answered.status).toBe("answered");
    expect(
      (await demo.inquiries.open({ code: answered.code, pin: "0042" })).answer,
    ).toContain("시연");
    const pending = createMockClientApi({
      storage,
      now,
      latencyMs: 0,
      demoReplies: false,
    });
    const pain = await pending.inquiries.create({
      ...request,
      category: "pain",
    });
    expect(pain).toMatchObject({
      trainerId: "trainer_free",
      status: "received",
    });
  });

  it("주입한 오류는 해당 요청만 실패시키고 재시도는 정상 처리한다", async () => {
    const { api } = setup();
    await signUp(api);
    api.failNext("diet.add");
    await api.attendance.checkIn();
    await expect(api.diet.add(meal)).rejects.toBeInstanceOf(ClientApiError);
    expect(await api.diet.list()).toEqual([]);
    await expect(api.diet.add(meal)).resolves.toMatchObject({
      foodName: meal.foodName,
    });
  });

  it("관리자 식단·루틴 표 첨부는 PIN 상세에만 보존된다", async () => {
    const { api, entries, storage } = setup();
    await signUp(api);
    const inquiry = await api.inquiries.create({
      category: "diet",
      aiConsent: false,
      content: "평소 식습관을 바탕으로 식단을 요청해요.",
      pin: "0042",
      meta: { trainerId: "ai_honeyram", requestType: "diet_plan" },
    });
    const [key, raw] = [...entries.entries()][0];
    const stored = JSON.parse(raw);
    const attachments = [
      {
        type: "diet",
        card: {
          title: "식단 표 시연",
          rationale: "고정 예시",
          meals: [
            {
              meal: "lunch",
              foodName: "점심 예시",
              kcal: 600,
              carbG: 75,
              proteinG: 30,
              fatG: 20,
            },
          ],
          note: "시연 자료",
          demo: true,
        },
      },
      {
        type: "routine",
        card: {
          title: "루틴 표 시연",
          days: [
            {
              label: "월요일",
              exercises: [
                {
                  exerciseId: "leg_press",
                  name: "레그 프레스",
                  sets: 2,
                  reps: "8–10",
                  restSec: 90,
                },
              ],
            },
          ],
          note: "시연 자료",
          demo: true,
        },
      },
    ];
    Object.assign(stored.users[stored.sessionUserId].inquiries[0], {
      attachments,
      status: "answered",
      answer: "관리자 답변 상태 시연",
      answeredAt: "2026-11-04T03:00:00.000Z",
    });
    storage.setItem(key, JSON.stringify(stored));
    expect((await api.inquiries.mine())[0]).not.toHaveProperty("attachments");
    expect(
      (await api.inquiries.open({ code: inquiry.code, pin: "0042" }))
        .attachments,
    ).toEqual(attachments);
  });

  it("AI 경로는 명시적 동의가 있어야 대기열에 들어가고 외부 요청을 보내지 않는다", async () => {
    const { api, entries } = setup();
    await signUp(api);
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const request = {
      category: "diet" as const,
      content: "식사 제약에 맞는 설계 답변을 요청해요.",
      meta: { trainerId: "ai_honeyram", requestType: "diet_plan" as const },
      pin: "0042",
    };
    const before = [...entries.values()];
    try {
      await expect(api.inquiries.create(request)).rejects.toMatchObject({
        code: "VALIDATION",
      });
      expect([...entries.values()]).toEqual(before);
      const ai = await api.inquiries.create({ ...request, aiConsent: true });
      const human = await api.inquiries.create({
        ...request,
        aiConsent: false,
      });
      expect(ai).toMatchObject({ status: "queued", aiConsent: true });
      expect(human).toMatchObject({ status: "received", aiConsent: false });
      expect(ai.answerSource).toBeUndefined();
      expect(
        (await api.inquiries.open({ code: ai.code, pin: "0042" })).answer,
      ).toBeUndefined();
      expect(await api.inquiries.availability()).toEqual({
        status: "offline",
        lastHeartbeatAt: null,
        queueDepth: 1,
        autoPublish: false,
        demo: true,
      });
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it("사람 트레이너의 AI 동의 접수는 거절하고 통증은 AI 동의가 있어도 사람에게 보낸다", async () => {
    const { storage, now } = setup();
    const api = createMockClientApi({
      storage,
      now,
      latencyMs: 0,
      demoReplies: false,
    });
    await signUp(api);
    const request = {
      category: "exercise" as const,
      content: "운동 중 불편함에 대해 문의합니다.",
      meta: { trainerId: "trainer_lower" },
      pin: "0042",
      aiConsent: true,
    };
    await expect(api.inquiries.create(request)).rejects.toMatchObject({
      code: "VALIDATION",
    });
    const pain = await api.inquiries.create({
      ...request,
      category: "pain",
      meta: { trainerId: "ai_honeyram" },
    });
    expect(pain).toMatchObject({
      status: "received",
      trainerId: "trainer_free",
      aiConsent: false,
    });
    expect((await api.inquiries.availability()).queueDepth).toBe(0);
  });

  it("브리지 하트비트 5분 경과 시 오프라인으로 보고하고 현재 방문자 대기열만 집계한다", async () => {
    const { storage, now, setNow } = setup();
    const api = createMockClientApi({
      storage,
      now,
      latencyMs: 0,
      bridgeStatus: "online",
    });
    await signUp(api);
    const inquiry = await api.inquiries.create({
      category: "exercise",
      content: "요일에 맞는 루틴 설계를 요청해요.",
      meta: { trainerId: "ai_honeyram" },
      pin: "0042",
      aiConsent: true,
    });
    expect(inquiry.status).toBe("writing");
    expect(await api.inquiries.availability()).toMatchObject({
      status: "online",
      queueDepth: 1,
      autoPublish: false,
    });
    setNow("2026-11-04T03:05:00.000Z");
    expect(await api.inquiries.availability()).toMatchObject({
      status: "offline",
      queueDepth: 1,
    });
    const second = createMockClientApi({
      storage,
      now,
      latencyMs: 0,
      bridgeStatus: "delayed",
    });
    await second.auth.signup({
      ...credentials,
      nickname: "새로운회원",
      gender: "male",
      ageConfirmed: true,
    });
    expect(await second.inquiries.availability()).toMatchObject({
      status: "delayed",
      queueDepth: 0,
    });
  });

  it("AI 시연 답변은 출처·검토자·버전·서버 면책을 PIN 상세에 제공한다", async () => {
    const { storage, now } = setup();
    const api = createMockClientApi({
      storage,
      now,
      latencyMs: 0,
      demoReplies: true,
    });
    await signUp(api);
    const inquiry = await api.inquiries.create({
      category: "diet",
      content: "식단 설계 답변 화면을 시연합니다.",
      meta: { trainerId: "ai_honeyram" },
      pin: "0042",
      aiConsent: true,
    });
    expect(inquiry).toMatchObject({
      status: "answered",
      answerSource: "ai",
      answerVersion: 1,
      reviewStatus: "reviewed",
      reviewerName: "시연 관리자",
      answeredAt: "2026-11-04T03:00:00.000Z",
    });
    expect(inquiry).not.toHaveProperty("answer");
    expect(inquiry).not.toHaveProperty("disclaimer");
    const detail = await api.inquiries.open({
      code: inquiry.code,
      pin: "0042",
    });
    expect(detail.answer).toContain("시연");
    expect(detail.disclaimer).toBe(AI_ANSWER_DISCLAIMER);
    expect(detail.disclaimer).toContain("AI(하니램봇)");
  });

  it("철회·보류는 답변과 첨부를 숨기고 관리자 수정 v2만 다시 공개한다", async () => {
    const { storage, now, entries } = setup();
    const api = createMockClientApi({
      storage,
      now,
      latencyMs: 0,
      demoReplies: true,
    });
    await signUp(api);
    const inquiry = await api.inquiries.create({
      category: "diet",
      content: "식단 답변 검토 흐름을 시연합니다.",
      meta: { trainerId: "ai_honeyram" },
      pin: "0042",
      aiConsent: true,
    });
    const [key, raw] = [...entries.entries()][0];
    const stored = JSON.parse(raw);
    const row = stored.users[stored.sessionUserId].inquiries[0];
    Object.assign(row, {
      answer: "철회된 답변 원문",
      attachments: [
        {
          type: "routine",
          card: {
            title: "철회된 표",
            days: [],
            note: "시연",
            demo: true,
          },
        },
      ],
    });
    for (const state of [
      { status: "revoked", reviewStatus: "retracted" },
      { status: "answered", reviewStatus: "retracted" },
      { status: "reviewing", reviewStatus: "unreviewed" },
    ]) {
      Object.assign(row, state);
      storage.setItem(key, JSON.stringify(stored));
      const detail = await api.inquiries.open({
        code: inquiry.code,
        pin: "0042",
      });
      expect(detail.answer).toBeUndefined();
      expect(detail.attachments).toBeUndefined();
      expect(detail.disclaimer).toBeUndefined();
    }
    Object.assign(row, {
      status: "updated",
      reviewStatus: "edited",
      answerVersion: 2,
      answer: "관리자가 수정한 시연 답변",
      reviewerName: "시연 검토 담당자",
    });
    storage.setItem(key, JSON.stringify(stored));
    expect(
      await api.inquiries.open({ code: inquiry.code, pin: "0042" }),
    ).toMatchObject({
      status: "updated",
      answerVersion: 2,
      reviewStatus: "edited",
      answer: "관리자가 수정한 시연 답변",
      disclaimer: AI_ANSWER_DISCLAIMER,
      reviewerName: "시연 검토 담당자",
    });
  });

  it("작성·검토·철회 상태도 미답변 3건 한도를 차지하며 실패한 저장은 동의를 남기지 않는다", async () => {
    const { api, storage, entries, setNow, failWrites } = setup();
    await signUp(api);
    const request = {
      category: "diet" as const,
      content: "식단 설계 요청을 접수합니다.",
      meta: { trainerId: "ai_honeyram" },
      pin: "0042",
      aiConsent: true,
    };
    const before = [...entries.values()];
    failWrites(true);
    await expect(api.inquiries.create(request)).rejects.toMatchObject({
      code: "STORAGE_WRITE",
    });
    expect([...entries.values()]).toEqual(before);
    failWrites(false);
    await api.inquiries.create(request);
    await api.inquiries.create(request);
    setNow("2026-11-04T15:00:00.000Z");
    await api.inquiries.create(request);
    const [key, raw] = [...entries.entries()][0];
    const stored = JSON.parse(raw);
    const rows = stored.users[stored.sessionUserId].inquiries;
    rows[0].status = "writing";
    rows[1].status = "reviewing";
    rows[2].status = "revoked";
    rows[2].reviewStatus = "retracted";
    storage.setItem(key, JSON.stringify(stored));
    await expect(api.inquiries.create(request)).rejects.toMatchObject({
      code: "RATE_LIMITED",
    });
  });

  it("지연 중 쓰기는 완료 전 반영되지 않고 실패한 로그아웃은 세션을 유지한다", async () => {
    const { api, storage, now, entries, failWrites } = setup();
    const visitor = await signUp(api);
    const delayed = createMockClientApi({ storage, now, latencyMs: 100 });
    const before = [...entries.values()];
    const pending = delayed.diet.add(meal);
    expect([...entries.values()]).toEqual(before);
    await pending;
    expect(await api.diet.list()).toHaveLength(1);
    failWrites(true);
    await expect(api.auth.logout()).rejects.toMatchObject({
      code: "STORAGE_WRITE",
    });
    failWrites(false);
    expect(await api.auth.session()).toEqual(visitor);
  });
});

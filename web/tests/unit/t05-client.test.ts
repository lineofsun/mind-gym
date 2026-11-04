import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createRealClientApi } from "../../lib/client-api/real/index.ts";

const visitor = { id: "visitor-id", nickname: "운동방문자", gender: "male" as const };
const signup = { nickname: visitor.nickname, gender: "male" as const, password: "test-password", ageConfirmed: true as const };
const growth = { points: 10, level: 1, todayPoints: 10, dailyCap: 30, nextLevelAt: 100 };

function database(results: Array<{ data: unknown; error: { code: string } | null }> = []) {
  const calls: Array<{ table: string; method: string; args: unknown[] }> = [];
  const from = vi.fn((table: string) => {
    const response = results.shift() ?? { data: [], error: null };
    const query: Record<string, unknown> = {};
    for (const method of ["select", "insert", "upsert", "update", "delete", "eq", "order", "range", "single", "maybeSingle"]) {
      query[method] = (...args: unknown[]) => { calls.push({ table, method, args }); return query; };
    }
    query.then = (resolve: (value: unknown) => unknown, reject: (error: unknown) => unknown) => Promise.resolve(response).then(resolve, reject);
    return query;
  });
  const client = { auth: { getUser: vi.fn().mockResolvedValue({ data: { user: visitor }, error: null }) }, from,
    rpc: vi.fn().mockResolvedValue({ data: growth, error: null }) };
  return { client: client as unknown as SupabaseClient, calls, from, rpc: client.rpc };
}

describe("T05 실제 ClientApi", () => {
  it("로그아웃은 서버 응답을 노출하지 않고 완료만 반환한다", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ loggedOut: true })));
    await expect(createRealClientApi({ fetch: fetcher }).auth.logout()).resolves.toBeUndefined();
  });
  it("브리지 가용성은 본인 대기열 계약을 그대로 반환한다", async () => {
    const availability = { status: "offline", queueDepth: 2, lastHeartbeatAt: null, autoPublish: false, demo: false };
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify(availability)));
    const api = createRealClientApi({ fetch: fetcher });
    await expect(api.inquiries.availability()).resolves.toEqual(availability);
    expect(fetcher).toHaveBeenCalledWith("/api/inquiries/availability", expect.objectContaining({ method: "GET", cache: "no-store", credentials: "same-origin" }));
  });

  it("PIN은 URL에 넣지 않고 동일 출처 POST로만 전송하며 잠금 정보를 보존한다", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({
      error: { code: "PIN_LOCKED", message: "잠시 후 다시 시도해 주세요.", attemptsRemaining: 0, lockedUntil: "2026-11-04T12:15:00Z" },
    }), { status: 423 }));
    const api = createRealClientApi({ fetch: fetcher });
    await expect(api.inquiries.open({ code: "MG-2611-A/B", pin: "4821" })).rejects.toMatchObject({
      code: "PIN_LOCKED", attemptsRemaining: 0, lockedUntil: "2026-11-04T12:15:00Z",
    });
    expect(fetcher).toHaveBeenCalledWith("/api/inquiries/MG-2611-A%2FB/open", expect.objectContaining({
      method: "POST", credentials: "same-origin", cache: "no-store", body: JSON.stringify({ pin: "4821" }),
    }));
  });

  it("복구 코드는 한 번 전달하고 방문자 객체와 저장소에는 남기지 않는다", async () => {
    const onRecoveryCode = vi.fn();
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ ...visitor, recoveryCode: "ABCD1234EFGH" })));
    const api = createRealClientApi({ fetch: fetcher, onRecoveryCode, turnstileToken: () => "test-turnstile" });
    const result = await api.auth.signup(signup);
    expect(result).toEqual(visitor);
    expect(onRecoveryCode).toHaveBeenCalledExactlyOnceWith("ABCD1234EFGH");
    expect(JSON.parse(String(fetcher.mock.calls[0][1]?.body))).toMatchObject({ turnstileToken: "test-turnstile" });
    expect(api.demo).toBe(false);
  });

  it("식단 기록은 로그인 사용자와 DB 컬럼에 매핑하고 일일 합계를 계산한다", async () => {
    const row = { id: "diet-1", date: "2026-11-04", meal: "breakfast", food_name: "현미밥", kcal: "200", carb_g: "40", protein_g: "5", fat_g: "1", water_ml: "300", note: null };
    const db = database([{ data: row, error: null }, { data: [row], error: null }]);
    const api = createRealClientApi({ supabase: db.client });
    const entry = await api.diet.add({ date: row.date, meal: "breakfast", foodName: "현미밥", kcal: 200, carbG: 40, proteinG: 5, fatG: 1, waterMl: 300 });
    expect(entry).toMatchObject({ foodName: "현미밥", waterMl: 300 });
    expect(db.calls.find((call) => call.method === "insert")?.args[0]).toMatchObject({ user_id: visitor.id, food_name: "현미밥", water_ml: 300 });
    await expect(api.diet.dailyTotals(row.date)).resolves.toEqual({ date: row.date, kcal: 200, carbG: 40, proteinG: 5, fatG: 1, waterMl: 300 });
    expect(db.calls.filter((call) => call.method === "eq")).toContainEqual({ table: "diet_logs", method: "eq", args: ["user_id", visitor.id] });
  });

  it("가입 후 세션 생성 실패 시 복구 코드를 먼저 전달하고 재로그인을 요청한다", async () => {
    const onRecoveryCode = vi.fn();
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ ...visitor, recoveryCode: "ABCD1234EFGH", authenticated: false })));
    const api = createRealClientApi({ fetch: fetcher, onRecoveryCode });
    await expect(api.auth.signup(signup))
      .rejects.toMatchObject({ code: "UNAUTHENTICATED" });
    expect(onRecoveryCode).toHaveBeenCalledExactlyOnceWith("ABCD1234EFGH");
  });

  it("만 14세 이상을 확인하지 않은 가입은 자동 동의 없이 거부한다", async () => {
    const fetcher = vi.fn<typeof fetch>();
    const api = createRealClientApi({ fetch: fetcher });
    await expect(api.auth.signup({ ...signup, ageConfirmed: false })).rejects.toMatchObject({ code: "VALIDATION" });
    await expect(api.auth.signup({ nickname: signup.nickname, gender: signup.gender, password: signup.password })).rejects.toMatchObject({ code: "VALIDATION" });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("동일 체험 이벤트 재전송은 기존 운동 기록을 반환한다", async () => {
    const row = { id: "workout-1", date: "2026-11-04", exercise_id: "squat", exercise_name: "스쿼트", sets: [{ reps: 5, weightKg: 20, rpe: 5 }], duration_min: 10, source: "simulation", source_event_id: "sim-event-1", note: null };
    const db = database([{ data: row, error: null }]);
    const api = createRealClientApi({ supabase: db.client });
    const result = await api.workout.add({ date: row.date, exerciseId: row.exercise_id, exerciseName: row.exercise_name,
      sets: row.sets, durationMin: 10, source: "simulation", sourceEventId: " sim-event-1 " });
    expect(result.id).toBe("workout-1");
    expect(db.calls).toContainEqual({ table: "workout_logs", method: "eq", args: ["source_event_id", "sim-event-1"] });
    expect(db.calls.some((call) => call.method === "insert")).toBe(false);
  });

  it("출석 재시도는 기존 출석을 수정하거나 포인트를 재지급하지 않는다", async () => {
    const db = database([{ data: [], error: null }]);
    const api = createRealClientApi({ supabase: db.client, now: () => new Date("2026-11-04T12:00:00Z") });
    await expect(api.attendance.checkIn()).resolves.toMatchObject({ date: "2026-11-04", created: false, pointsAwarded: 0 });
    expect(db.calls.find((call) => call.method === "upsert")?.args[1]).toEqual({ onConflict: "user_id,date", ignoreDuplicates: true });
    await expect(api.attendance.checkIn("2026-11-03")).rejects.toMatchObject({ code: "VALIDATION" });
  });

  it("성장 수치는 서버 RPC만 사용하고 클라이언트에서 올리지 않는다", async () => {
    const db = database();
    const api = createRealClientApi({ supabase: db.client, now: () => new Date("2026-11-04T12:00:00Z") });
    await expect(api.growth.awardExperience({ id: " experience-1 ", date: "2026-11-04" })).resolves.toEqual(growth);
    expect(db.rpc).toHaveBeenCalledWith("mg_award_experience", { p_event_id: "experience-1", p_date: "2026-11-04" });
    await expect(api.growth.awardExperience({ id: "e".repeat(200) })).resolves.toEqual(growth);
    await expect(api.growth.awardExperience({ id: "e".repeat(201) })).rejects.toMatchObject({ code: "VALIDATION" });
    await expect(api.growth.awardExperience({ id: " " })).rejects.toMatchObject({ code: "VALIDATION" });
    await expect(api.growth.awardExperience({ id: "event", date: "2026-11-03" })).rejects.toMatchObject({ code: "VALIDATION" });
    expect(db.rpc).toHaveBeenCalledTimes(2);
    expect(db.from).not.toHaveBeenCalled();
  });

  it("비로그인 기록 쓰기는 DB 작업 전에 거부한다", async () => {
    const db = database();
    vi.mocked(db.client.auth.getUser).mockResolvedValue({ data: { user: null }, error: null } as never);
    const api = createRealClientApi({ supabase: db.client });
    await expect(api.diet.remove("someone-elses-record")).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
    expect(db.from).not.toHaveBeenCalled();
  });
});

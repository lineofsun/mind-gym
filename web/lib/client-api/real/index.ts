"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ClientApiError } from "../index.ts";
import type {
  ClientApi, ClientApiErrorCode, DietInput, DietLog, GrowthStatus,
  InquiryAvailability, InquirySummary, PersonalRecord, Visitor, WorkoutInput, WorkoutLog,
} from "../index.ts";
import { dateSchema, dietSchema, monthSchema, workoutSchema } from "../schema.ts";

export interface RealClientApiOptions {
  supabase?: SupabaseClient;
  fetch?: typeof globalThis.fetch;
  /** The host must show this once and never persist it in analytics or localStorage. */
  onRecoveryCode?: (code: string) => void;
  turnstileToken?: () => string | undefined;
  now?: () => Date;
}

export interface RealClientApi extends ClientApi {
  recover(input: { nickname: string; recoveryCode: string; password: string }): Promise<void>;
  /** Safe status events only; opening the answer still requires the inquiry PIN. */
  subscribeToAnswers(callback: (summary: InquirySummary) => void): Promise<() => void>;
  /** Includes answer updates and retractions; use this for D10 status badges. */
  subscribeToInquiryUpdates(callback: (summary: InquirySummary) => void): Promise<() => void>;
}

const errorCodes = new Set<ClientApiErrorCode>([
  "VALIDATION", "UNAUTHENTICATED", "INVALID_CREDENTIALS", "NICKNAME_TAKEN",
  "NOT_FOUND", "STORAGE_READ", "STORAGE_WRITE", "PIN_INVALID", "PIN_LOCKED",
  "RATE_LIMITED", "SIMULATED_FAILURE",
]);

function failure(error: { code?: string; message?: string }, write = false): never {
  const code: ClientApiErrorCode = error.code === "42501" ? "UNAUTHENTICATED"
    : error.code?.startsWith("23") ? "VALIDATION"
    : write ? "STORAGE_WRITE" : "STORAGE_READ";
  throw new ClientApiError(code, code === "UNAUTHENTICATED"
    ? "다시 로그인해 주세요." : "기록을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.");
}

function kstDate(now: Date): string {
  return new Date(now.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function offsetDate(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

function validDate(value: string): string {
  if (!dateSchema.safeParse(value).success) throw new ClientApiError("VALIDATION", "날짜를 확인해 주세요.");
  return value;
}

function monday(date: string): string {
  return offsetDate(date, -((new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7));
}

type DietRow = { id: string; date: string; meal: DietInput["meal"]; food_name: string;
  kcal: number; carb_g: number; protein_g: number; fat_g: number; water_ml: number; note: string | null };
type WorkoutRow = { id: string; date: string; exercise_id: string; exercise_name: string;
  sets: WorkoutInput["sets"]; duration_min: number; source: WorkoutInput["source"];
  source_event_id: string | null; note: string | null };

function dietFromRow(row: DietRow): DietLog {
  return { id: row.id, date: row.date, meal: row.meal, foodName: row.food_name,
    kcal: Number(row.kcal), carbG: Number(row.carb_g), proteinG: Number(row.protein_g),
    fatG: Number(row.fat_g), waterMl: Number(row.water_ml), ...(row.note ? { note: row.note } : {}) };
}

function dietToRow(input: DietInput) {
  return { date: input.date, meal: input.meal, food_name: input.foodName, kcal: input.kcal,
    carb_g: input.carbG, protein_g: input.proteinG, fat_g: input.fatG, water_ml: input.waterMl,
    note: input.note ?? null };
}

function workoutFromRow(row: WorkoutRow): WorkoutLog {
  return { id: row.id, date: row.date, exerciseId: row.exercise_id, exerciseName: row.exercise_name,
    sets: row.sets, durationMin: Number(row.duration_min), source: row.source,
    ...(row.note ? { note: row.note } : {}), ...(row.source_event_id ? { sourceEventId: row.source_event_id } : {}) };
}

function workoutToRow(input: WorkoutInput) {
  return { date: input.date, exercise_id: input.exerciseId, exercise_name: input.exerciseName,
    sets: input.sets, duration_min: input.durationMin, source: input.source,
    source_event_id: input.sourceEventId ?? null, note: input.note ?? null };
}

export function createRealClientApi(options: RealClientApiOptions = {}): RealClientApi {
  const fetcher = options.fetch ?? globalThis.fetch;
  let browserClient = options.supabase;
  const now = options.now ?? (() => new Date());
  const today = () => kstDate(now());
  function db() {
    if (!browserClient) {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (!url || !key) throw new ClientApiError("STORAGE_READ", "기록 서비스 연결을 준비하고 있어요.");
      browserClient = createBrowserClient(url, key);
    }
    return browserClient;
  }
  async function userId() {
    const { data, error } = await db().auth.getUser();
    if (error || !data.user) throw new ClientApiError("UNAUTHENTICATED", "먼저 로그인해 주세요.");
    return data.user.id;
  }
  async function request<T>(path: string, body?: unknown, method = body === undefined ? "GET" : "POST"): Promise<T> {
    let response: Response;
    try {
      response = await fetcher(path, {
        method, credentials: "same-origin", cache: "no-store",
        headers: body === undefined ? undefined : { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new ClientApiError(method === "GET" ? "STORAGE_READ" : "STORAGE_WRITE", "연결을 확인한 뒤 다시 시도해 주세요.");
    }
    const payload = response.status === 204 ? undefined : await response.json().catch(() => undefined);
    if (!response.ok) {
      const detail = payload?.error;
      const code = errorCodes.has(detail?.code) ? detail.code as ClientApiErrorCode
        : response.status === 401 ? "UNAUTHENTICATED"
        : response.status === 429 ? "RATE_LIMITED" : "STORAGE_WRITE";
      throw new ClientApiError(code, detail?.message ?? "요청을 처리하지 못했어요.", {
        attemptsRemaining: detail?.attemptsRemaining, lockedUntil: detail?.lockedUntil,
      });
    }
    if (response.status !== 204 && payload === undefined) throw new ClientApiError("STORAGE_READ", "응답을 확인하지 못했어요. 다시 시도해 주세요.");
    return payload as T;
  }
  async function points(): Promise<GrowthStatus> {
    const { data, error } = await db().rpc("mg_growth_status");
    if (error) failure(error);
    return data as GrowthStatus;
  }
  async function pages<T>(query: (start: number, end: number) => PromiseLike<{
    data: unknown; error: { code?: string; message?: string } | null;
  }>): Promise<T[]> {
    const rows: T[] = [];
    for (let start = 0; ; start += 1000) {
      const { data, error } = await query(start, start + 999);
      if (error) failure(error);
      const batch = data as T[];
      rows.push(...batch);
      if (batch.length < 1000) return rows;
    }
  }
  async function dietList(date?: string): Promise<DietLog[]> {
    const uid = await userId();
    if (date) validDate(date);
    const rows = await pages<DietRow>((start, end) => {
      let query = db().from("diet_logs").select("id,date,meal,food_name,kcal,carb_g,protein_g,fat_g,water_ml,note").eq("user_id", uid);
      if (date) query = query.eq("date", date);
      return query.order("date", { ascending: false }).order("id").range(start, end);
    });
    return rows.map(dietFromRow);
  }
  async function workoutList(date?: string): Promise<WorkoutLog[]> {
    const uid = await userId();
    if (date) validDate(date);
    const rows = await pages<WorkoutRow>((start, end) => {
      let query = db().from("workout_logs").select("id,date,exercise_id,exercise_name,sets,duration_min,source,source_event_id,note").eq("user_id", uid);
      if (date) query = query.eq("date", date);
      return query.order("date", { ascending: false }).order("id").range(start, end);
    });
    return rows.map(workoutFromRow);
  }
  const api: RealClientApi = {
    demo: false,
    auth: {
      async signup(input) {
        if (!("ageConfirmed" in input) || input.ageConfirmed !== true) {
          throw new ClientApiError("VALIDATION", "만 14세 이상 확인이 필요합니다.");
        }
        const result = await request<Visitor & { recoveryCode?: string; authenticated?: boolean }>("/api/auth/signup", {
          ...input, turnstileToken: options.turnstileToken?.(),
        });
        if (result.recoveryCode) options.onRecoveryCode?.(result.recoveryCode);
        if (result.authenticated === false) throw new ClientApiError("UNAUTHENTICATED", "계정이 생성되었습니다. 복구 코드를 저장하고 다시 로그인해 주세요.");
        return { id: result.id, nickname: result.nickname, gender: result.gender };
      },
      login: (input) => request<Visitor>("/api/auth/login", input),
      async logout() { await request("/api/auth/logout", {}); },
      session: () => request<Visitor | null>("/api/auth/session"),
    },
    async recover(input) {
      const result = await request<{ recoveryCode: string }>("/api/auth/recover", input);
      options.onRecoveryCode?.(result.recoveryCode);
    },
    attendance: {
      async checkIn(date = today()) {
        validDate(date);
        if (date !== today()) throw new ClientApiError("VALIDATION", "출석은 오늘 날짜로 기록해 주세요.");
        const uid = await userId();
        const before = await points();
        const { data, error } = await db().from("attendance").upsert({ user_id: uid, date }, {
          onConflict: "user_id,date", ignoreDuplicates: true,
        }).select("date,checked_at");
        if (error) failure(error, true);
        const growth = await points();
        const created = Boolean(data?.length);
        return { date, created, pointsAwarded: created ? Math.min(10, Math.max(0, growth.points - before.points)) : 0, growth };
      },
      async month(month = today().slice(0, 7)) {
        if (!monthSchema.safeParse(month).success) throw new ClientApiError("VALIDATION", "월을 확인해 주세요.");
        const uid = await userId();
        const rows = await pages<{ date: string; checked_at: string }>((start, end) =>
          db().from("attendance").select("date,checked_at").eq("user_id", uid).order("date").range(start, end));
        const dates = new Set(rows.map((row) => row.date));
        let cursor = dates.has(today()) ? today() : offsetDate(today(), -1);
        let streak = 0;
        while (dates.has(cursor)) { streak += 1; cursor = offsetDate(cursor, -1); }
        let best = 0;
        let run = 0;
        let previous = "";
        for (const row of rows) {
          run = previous && offsetDate(previous, 1) === row.date ? run + 1 : 1;
          best = Math.max(best, run);
          previous = row.date;
        }
        const weekStart = monday(today());
        return { month, days: rows.filter((row) => row.date.startsWith(month)).map((row) => ({ date: row.date, checkedInAt: row.checked_at })),
          streak, badges: [3, 7, 30].filter((days) => best >= days),
          weekCount: rows.filter((row) => row.date >= weekStart && row.date <= today()).length, weekGoal: 3 };
      },
    },
    diet: {
      list: dietList,
      async add(input) {
        const parsed = dietSchema.safeParse(input);
        if (!parsed.success) throw new ClientApiError("VALIDATION", "식단 입력을 확인해 주세요.");
        const uid = await userId();
        const { data, error } = await db().from("diet_logs").insert({ user_id: uid, ...dietToRow(parsed.data) }).select().single();
        if (error) failure(error, true);
        return dietFromRow(data as DietRow);
      },
      async update(id, patch) {
        const uid = await userId();
        const current = await db().from("diet_logs").select().eq("id", id).eq("user_id", uid).maybeSingle();
        if (current.error) failure(current.error);
        if (!current.data) throw new ClientApiError("NOT_FOUND", "식단 기록을 찾을 수 없어요.");
        const parsed = dietSchema.safeParse({ ...dietFromRow(current.data as DietRow), ...patch });
        if (!parsed.success) throw new ClientApiError("VALIDATION", "식단 입력을 확인해 주세요.");
        const { data, error } = await db().from("diet_logs").update(dietToRow(parsed.data)).eq("id", id).eq("user_id", uid).select().single();
        if (error) failure(error, true);
        return dietFromRow(data as DietRow);
      },
      async remove(id) {
        const uid = await userId();
        const { error } = await db().from("diet_logs").delete().eq("id", id).eq("user_id", uid);
        if (error) failure(error, true);
      },
      async dailyTotals(date = today()) {
        const rows = await dietList(validDate(date));
        return rows.reduce((totals, row) => ({ date, kcal: totals.kcal + row.kcal, carbG: totals.carbG + row.carbG,
          proteinG: totals.proteinG + row.proteinG, fatG: totals.fatG + row.fatG, waterMl: totals.waterMl + row.waterMl }),
        { date, kcal: 0, carbG: 0, proteinG: 0, fatG: 0, waterMl: 0 });
      },
    },
    workout: {
      list: workoutList,
      async add(input) {
        const parsed = workoutSchema.safeParse(input);
        if (!parsed.success) throw new ClientApiError("VALIDATION", "운동 입력을 확인해 주세요.");
        const uid = await userId();
        if (parsed.data.sourceEventId) {
          const existing = await db().from("workout_logs").select().eq("user_id", uid).eq("source_event_id", parsed.data.sourceEventId).maybeSingle();
          if (existing.error) failure(existing.error);
          if (existing.data) return workoutFromRow(existing.data as WorkoutRow);
        }
        const { data, error } = await db().from("workout_logs").insert({ user_id: uid, ...workoutToRow(parsed.data) }).select().single();
        if (error?.code === "23505" && parsed.data.sourceEventId) {
          const duplicate = await db().from("workout_logs").select().eq("user_id", uid).eq("source_event_id", parsed.data.sourceEventId).single();
          if (duplicate.error) failure(duplicate.error);
          return workoutFromRow(duplicate.data as WorkoutRow);
        }
        if (error) failure(error, true);
        return workoutFromRow(data as WorkoutRow);
      },
      async update(id, patch) {
        const uid = await userId();
        const current = await db().from("workout_logs").select().eq("id", id).eq("user_id", uid).maybeSingle();
        if (current.error) failure(current.error);
        if (!current.data) throw new ClientApiError("NOT_FOUND", "운동 기록을 찾을 수 없어요.");
        const existing = workoutFromRow(current.data as WorkoutRow);
        if ((patch.source !== undefined && patch.source !== existing.source)
          || (patch.sourceEventId !== undefined && patch.sourceEventId !== existing.sourceEventId)) {
          throw new ClientApiError("VALIDATION", "기록 출처는 바꿀 수 없어요.");
        }
        const parsed = workoutSchema.safeParse({ ...existing, ...patch });
        if (!parsed.success) throw new ClientApiError("VALIDATION", "운동 입력을 확인해 주세요.");
        const { data, error } = await db().from("workout_logs").update(workoutToRow(parsed.data)).eq("id", id).eq("user_id", uid).select().single();
        if (error) failure(error, true);
        return workoutFromRow(data as WorkoutRow);
      },
      async remove(id) {
        const uid = await userId();
        const { error } = await db().from("workout_logs").delete().eq("id", id).eq("user_id", uid);
        if (error) failure(error, true);
      },
      async weeklyVolume(weekStart = monday(today())) {
        validDate(weekStart);
        const rows = await workoutList();
        return Array.from({ length: 7 }, (_, index) => {
          const date = offsetDate(weekStart, index);
          const logs = rows.filter((row) => row.date === date);
          return { date, volumeKg: logs.reduce((sum, row) => sum + row.sets.reduce((volume, set) => volume + set.reps * set.weightKg, 0), 0),
            durationMin: logs.reduce((sum, row) => sum + row.durationMin, 0) };
        });
      },
      async prs() {
        const rows = await workoutList();
        const records = new Map<string, PersonalRecord>();
        for (const row of rows) {
          if (!/^(barbell_)?(back_squat|squat|bench_press|deadlift|conventional_deadlift)$/.test(row.exerciseId)) continue;
          for (const set of row.sets) {
            const current = records.get(row.exerciseId);
            if (set.weightKg > 0 && (!current || set.weightKg > current.weightKg || (set.weightKg === current.weightKg && set.reps > current.reps))) {
              records.set(row.exerciseId, { exerciseId: row.exerciseId, exerciseName: row.exerciseName,
                weightKg: set.weightKg, reps: set.reps, date: row.date });
            }
          }
        }
        return [...records.values()].sort((a, b) => a.exerciseId.localeCompare(b.exerciseId));
      },
    },
    inquiries: {
      availability: () => request<InquiryAvailability>("/api/inquiries/availability"),
      create: (input) => request("/api/inquiries", input),
      mine: () => request("/api/inquiries/mine"),
      open: ({ code, pin }) => request(`/api/inquiries/${encodeURIComponent(code)}/open`, { pin }),
    },
    growth: {
      points,
      async level() { return (await points()).level; },
      async awardExperience({ id, date = today() }) {
        validDate(date);
        const eventId = id.trim();
        if (!eventId || eventId.length > 200 || date !== today()) throw new ClientApiError("VALIDATION", "체험 이벤트와 날짜를 확인해 주세요.");
        const { data, error } = await db().rpc("mg_award_experience", { p_event_id: eventId, p_date: date });
        if (error) failure(error, true);
        return data as GrowthStatus;
      },
    },
    subscribeToAnswers(callback) {
      return api.subscribeToInquiryUpdates((summary) => { if (["answered", "updated"].includes(summary.status)) callback(summary); });
    },
    async subscribeToInquiryUpdates(callback) {
      const uid = await userId();
      const channel = db().channel(`inquiry-status:${uid}:${crypto.randomUUID()}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "inquiry_notifications", filter: `user_id=eq.${uid}` },
          (payload) => {
            const code = payload.new.code;
            if (typeof code !== "string") return;
            void api.inquiries.mine().then((rows) => {
              const summary = rows.find((row) => row.code === code);
              if (summary) callback(summary);
            }).catch(() => undefined);
          })
        .subscribe();
      return () => { void db().removeChannel(channel); };
    },
  };
  return api;
}

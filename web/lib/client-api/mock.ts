import { z } from "zod";
import {
  ClientApiError,
  type Credentials,
  type GrowthStatus,
  type InquirySummary,
  type MockClientApi,
  type MockClientApiOptions,
  type PersonalRecord,
  type Visitor,
} from "./index";
import {
  dateSchema,
  dietSchema,
  emptyState,
  emptyUser,
  genderSchema,
  inquirySchema,
  legacyAccountsSchema,
  monthSchema,
  nicknameSchema,
  pinSchema,
  stateSchema,
  workoutSchema,
  type StoredAccount,
  type StoredInquiry,
  type StoreState,
  type UserData,
} from "./schema";

/** Local-only demo: browser contents are readable; this is not a security boundary. */
export const MOCK_STORAGE_KEY = "mind-gym.demo.client.v1";
export const AI_ANSWER_DISCLAIMER =
  "🤖 이 답변은 AI(하니램봇)가 작성했고 MIND GYM 관리자가 검토·수정할 수 있어요. 일반 정보이며 의료적 조언이 아니에요. 통증·어지럼·흉통이 있으면 운동을 멈추고 전문의와 상담하세요.";
type DemoStorage = Pick<Storage, "getItem" | "setItem">;
const queues = new WeakMap<DemoStorage, Promise<unknown>>();
const DAY = 86_400_000;

export function getKstDate(date = new Date()): string {
  if (!Number.isFinite(date.getTime()))
    throw new ClientApiError("VALIDATION", "날짜를 확인해 주세요.");
  return new Date(date.getTime() + 9 * 3_600_000).toISOString().slice(0, 10);
}
function addDays(date: string, count: number) {
  return new Date(new Date(`${date}T00:00:00Z`).getTime() + count * DAY)
    .toISOString()
    .slice(0, 10);
}
function monday(date: string) {
  const day = new Date(`${date}T00:00:00Z`).getUTCDay();
  return addDays(date, -(day === 0 ? 6 : day - 1));
}
function parse<T>(
  schema: z.ZodType<T>,
  input: unknown,
  message = "입력한 값과 범위를 확인해 주세요.",
): T {
  const result = schema.safeParse(input);
  if (!result.success) throw new ClientApiError("VALIDATION", message);
  return result.data;
}
export function validateCredentials(input: Credentials): void {
  parse(
    nicknameSchema,
    input.nickname,
    "닉네임은 한글·영문·숫자 2~12자로 입력해 주세요.",
  );
  if (
    ["씨발", "시발", "병신", "fuck"].some((word) =>
      input.nickname.toLowerCase().includes(word),
    )
  )
    throw new ClientApiError(
      "VALIDATION",
      "다른 사람이 편하게 부를 수 있는 닉네임을 골라 주세요.",
    );
  parse(
    z.string().min(8).max(128),
    input.password,
    "비밀번호는 8~128자로 입력해 주세요.",
  );
}
async function hash(secret: string, salt: number[]) {
  const material = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: new Uint8Array(salt),
      iterations: 120000,
      hash: "SHA-256",
    },
    material,
    256,
  );
  return Array.from(new Uint8Array(bits), (value) =>
    value.toString(16).padStart(2, "0"),
  ).join("");
}
function safeEqual(first: string, second: string) {
  let difference = first.length ^ second.length;
  for (let index = 0; index < Math.max(first.length, second.length); index++)
    difference |=
      (first.charCodeAt(index) || 0) ^ (second.charCodeAt(index) || 0);
  return difference === 0;
}
function publicVisitor(account: StoredAccount): Visitor {
  return { id: account.id, nickname: account.nickname, gender: account.gender };
}
function publicInquiry(inquiry: StoredInquiry): InquirySummary {
  return {
    code: inquiry.code,
    category: inquiry.category,
    status: inquiry.status,
    aiConsent: inquiry.aiConsent,
    createdAt: inquiry.createdAt,
    ...(inquiry.answeredAt ? { answeredAt: inquiry.answeredAt } : {}),
    ...(inquiry.answerSource ? { answerSource: inquiry.answerSource } : {}),
    ...(inquiry.answerVersion ? { answerVersion: inquiry.answerVersion } : {}),
    ...(inquiry.reviewStatus ? { reviewStatus: inquiry.reviewStatus } : {}),
    ...(inquiry.reviewerName ? { reviewerName: inquiry.reviewerName } : {}),
    trainerId: inquiry.trainerId,
    demo: true,
  };
}
function hasPublishedAnswer(inquiry: StoredInquiry): boolean {
  return (
    (inquiry.status === "answered" || inquiry.status === "updated") &&
    inquiry.reviewStatus !== "retracted" &&
    Boolean(inquiry.answer)
  );
}
function currentUser(state: StoreState): UserData {
  if (!state.sessionUserId || !state.users[state.sessionUserId])
    throw new ClientApiError("UNAUTHENTICATED", "먼저 입장해 주세요.");
  return state.users[state.sessionUserId];
}
function status(user: UserData, today: string): GrowthStatus {
  const points = user.growth.reduce((sum, event) => sum + event.points, 0);
  const level = Math.min(10, 1 + Math.floor(points / 100));
  return {
    points,
    level,
    todayPoints: user.growth
      .filter((event) => event.date === today)
      .reduce((sum, event) => sum + event.points, 0),
    dailyCap: 30,
    nextLevelAt: level === 10 ? null : level * 100,
  };
}
function award(user: UserData, key: string, points: number, today: string) {
  if (user.growth.some((event) => event.key === key)) return 0;
  const granted = Math.max(
    0,
    Math.min(points, 30 - status(user, today).todayPoints),
  );
  user.growth.push({ key, date: today, points: granted });
  return granted;
}
async function pause(milliseconds: number) {
  if (milliseconds <= 0) return;
  await new Promise<void>((resolve) => setTimeout(resolve, milliseconds));
}
function defaultStorage(): DemoStorage {
  if (typeof window !== "undefined") {
    try {
      return window.localStorage;
    } catch {
      throw new ClientApiError(
        "STORAGE_READ",
        "체험 데이터를 읽지 못했어요. 브라우저 저장소 설정을 확인해 주세요.",
      );
    }
  }
  const entries = new Map<string, string>();
  return {
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => {
      entries.set(key, value);
    },
  };
}

export function createMockClientApi(
  options: MockClientApiOptions = {},
): MockClientApi {
  const storage = options.storage ?? defaultStorage();
  const latency = Math.max(0, Math.min(10_000, options.latencyMs ?? 140));
  const now = options.now ?? (() => new Date());
  const configuredBridgeStatus = options.bridgeStatus ?? "offline";
  const lastHeartbeatAt =
    options.bridgeHeartbeatAt !== undefined
      ? options.bridgeHeartbeatAt
      : configuredBridgeStatus === "offline"
        ? null
        : now().toISOString();
  function bridgeStatus() {
    const heartbeat =
      lastHeartbeatAt === null ? NaN : Date.parse(lastHeartbeatAt);
    const elapsed = now().getTime() - heartbeat;
    // Missing, malformed, future and stale fixtures must never imply a live bridge.
    return configuredBridgeStatus === "offline" ||
      !Number.isFinite(heartbeat) ||
      elapsed < 0 ||
      elapsed >= 5 * 60_000
      ? ("offline" as const)
      : configuredBridgeStatus;
  }
  const failures: string[] = [];
  // Undefined is a fresh adapter; null is an explicitly resolved signed-out session.
  let boundSessionUserId: string | null | undefined;
  function sessionChanged() {
    return new ClientApiError(
      "UNAUTHENTICATED",
      "입장 상태가 다른 창에서 바뀌었어요. 새로고침한 뒤 다시 입장해 주세요.",
    );
  }
  function read(): StoreState {
    try {
      const raw = storage.getItem(MOCK_STORAGE_KEY);
      if (raw !== null) return stateSchema.parse(JSON.parse(raw));
      const state = emptyState();
      const legacy = storage.getItem("mind-gym.demo.accounts.v1");
      if (legacy !== null) {
        state.accounts = legacyAccountsSchema.parse(JSON.parse(legacy));
        for (const account of state.accounts)
          state.users[account.id] = emptyUser();
      }
      return state;
    } catch {
      throw new ClientApiError(
        "STORAGE_READ",
        "체험 데이터를 읽지 못했어요. 브라우저 저장소 설정을 확인해 주세요.",
      );
    }
  }
  function write(state: StoreState) {
    try {
      storage.setItem(MOCK_STORAGE_KEY, JSON.stringify(state));
    } catch {
      throw new ClientApiError(
        "STORAGE_WRITE",
        "체험 정보를 저장하지 못했어요. 이 사이트의 브라우저 저장소를 허용해 주세요.",
      );
    }
  }
  function execute<T>(
    operation: string,
    mutate: boolean,
    action: (draft: StoreState) => T | Promise<T>,
  ): Promise<T> {
    const task = async () => {
      await pause(latency);
      const failure = failures.findIndex(
        (name) => name === "*" || name === operation,
      );
      if (failure >= 0) {
        failures.splice(failure, 1);
        throw new ClientApiError(
          "SIMULATED_FAILURE",
          "체험 요청이 잠시 실패했어요. 다시 시도해 주세요.",
        );
      }
      const draft = read();
      const storedSessionUserId = draft.sessionUserId;
      const canRebind = ["auth.signup", "auth.login", "auth.session"].includes(
        operation,
      );
      if (
        !canRebind &&
        boundSessionUserId !== undefined &&
        storedSessionUserId !== boundSessionUserId
      ) {
        throw sessionChanged();
      }
      const result = await action(draft);
      // A PIN hash can yield to another tab; do not commit if its account changed meanwhile.
      if (
        !canRebind &&
        mutate &&
        read().sessionUserId !== storedSessionUserId
      ) {
        throw sessionChanged();
      }
      if (mutate) write(draft);
      if (
        canRebind ||
        operation === "auth.logout" ||
        boundSessionUserId === undefined
      ) {
        boundSessionUserId = draft.sessionUserId;
      }
      return result;
    };
    const result = (queues.get(storage) ?? Promise.resolve()).then(task);
    queues.set(
      storage,
      result.catch(() => undefined),
    );
    return result;
  }
  function recordDate(value: string) {
    const date = parse(
      dateSchema,
      value,
      "날짜를 YYYY-MM-DD 형식으로 확인해 주세요.",
    );
    if (date > getKstDate(now()))
      throw new ClientApiError(
        "VALIDATION",
        "미래 날짜에는 기록을 남길 수 없어요.",
      );
    return date;
  }
  const api: MockClientApi = {
    demo: true,
    failNext(operation = "*") {
      failures.push(operation);
    },
    auth: {
      signup(input) {
        return execute("auth.signup", true, async (state) => {
          validateCredentials(input);
          parse(
            z.literal(true).optional(),
            input.ageConfirmed,
            "만 14세 이상임을 확인해 주세요.",
          );
          const gender = parse(genderSchema, input.gender);
          if (
            state.accounts.some(
              (account) =>
                account.nickname.toLowerCase() === input.nickname.toLowerCase(),
            )
          )
            throw new ClientApiError(
              "NICKNAME_TAKEN",
              "이미 사용 중인 닉네임이에요. 다른 이름을 골라 주세요.",
            );
          const salt = Array.from(crypto.getRandomValues(new Uint8Array(16)));
          const account = {
            id: crypto.randomUUID(),
            nickname: input.nickname,
            gender,
            salt,
            passwordHash: await hash(input.password, salt),
          };
          state.accounts.push(account);
          state.users[account.id] = emptyUser();
          state.sessionUserId = account.id;
          return publicVisitor(account);
        });
      },
      login(input) {
        return execute("auth.login", true, async (state) => {
          validateCredentials(input);
          const account = state.accounts.find(
            (item) =>
              item.nickname.toLowerCase() === input.nickname.toLowerCase(),
          );
          if (
            !account ||
            !safeEqual(
              await hash(input.password, account.salt),
              account.passwordHash,
            )
          )
            throw new ClientApiError(
              "INVALID_CREDENTIALS",
              "닉네임이나 비밀번호를 다시 확인해 주세요.",
            );
          state.sessionUserId = account.id;
          return publicVisitor(account);
        });
      },
      logout: () =>
        execute("auth.logout", true, (state) => {
          state.sessionUserId = null;
        }),
      session: () =>
        execute("auth.session", false, (state) => {
          const account = state.accounts.find(
            (item) => item.id === state.sessionUserId,
          );
          return account ? publicVisitor(account) : null;
        }),
    },
    attendance: {
      checkIn(date) {
        return execute("attendance.checkIn", true, (state) => {
          const user = currentUser(state),
            today = getKstDate(now()),
            day = recordDate(date ?? today);
          if (day !== today)
            throw new ClientApiError(
              "VALIDATION",
              "출석은 오늘 날짜로만 남길 수 있어요.",
            );
          const created = !user.attendance.some((entry) => entry.date === day);
          if (created)
            user.attendance.push({
              date: day,
              checkedInAt: now().toISOString(),
            });
          const pointsAwarded = created
            ? award(user, `attendance:${day}`, 10, today)
            : 0;
          return {
            date: day,
            created,
            pointsAwarded,
            growth: status(user, today),
          };
        });
      },
      month(month) {
        return execute("attendance.month", false, (state) => {
          const user = currentUser(state),
            today = getKstDate(now()),
            target = parse(monthSchema, month ?? today.slice(0, 7));
          const attended = new Set(user.attendance.map((entry) => entry.date));
          let cursor = attended.has(today) ? today : addDays(today, -1),
            streak = 0;
          while (attended.has(cursor)) {
            streak++;
            cursor = addDays(cursor, -1);
          }
          const ordered = Array.from(attended).sort();
          let best = 0,
            run = 0;
          ordered.forEach((date, index) => {
            run =
              index > 0 && addDays(ordered[index - 1], 1) === date
                ? run + 1
                : 1;
            best = Math.max(best, run);
          });
          const start = monday(today);
          return {
            month: target,
            days: user.attendance
              .filter((entry) => entry.date.startsWith(target))
              .sort((a, b) => a.date.localeCompare(b.date)),
            streak,
            badges: [3, 7, 30].filter((badge) => best >= badge),
            weekCount: ordered.filter((date) => date >= start && date <= today)
              .length,
            weekGoal: 3,
          };
        });
      },
    },
    diet: {
      list: (date) =>
        execute("diet.list", false, (state) => {
          if (date) parse(dateSchema, date);
          return currentUser(state)
            .diet.filter((entry) => !date || entry.date === date)
            .sort((a, b) => b.date.localeCompare(a.date));
        }),
      add: (input) =>
        execute("diet.add", true, (state) => {
          const user = currentUser(state),
            validated = parse(dietSchema, input);
          recordDate(validated.date);
          const row = { ...validated, id: crypto.randomUUID() };
          user.diet.push(row);
          const today = getKstDate(now());
          award(user, `diet:${today}`, 2, today);
          return row;
        }),
      update: (id, patch) =>
        execute("diet.update", true, (state) => {
          const user = currentUser(state),
            position = user.diet.findIndex((row) => row.id === id);
          if (position < 0)
            throw new ClientApiError("NOT_FOUND", "기록을 찾지 못했어요.");
          const validated = parse(dietSchema, {
            ...user.diet[position],
            ...patch,
          });
          recordDate(validated.date);
          const row = { ...validated, id };
          user.diet[position] = row;
          return row;
        }),
      remove: (id) =>
        execute("diet.remove", true, (state) => {
          const user = currentUser(state),
            index = user.diet.findIndex((row) => row.id === id);
          if (index < 0)
            throw new ClientApiError("NOT_FOUND", "기록을 찾지 못했어요.");
          user.diet.splice(index, 1);
        }),
      dailyTotals: (date) =>
        execute("diet.dailyTotals", false, (state) => {
          const day = parse(dateSchema, date ?? getKstDate(now()));
          return currentUser(state)
            .diet.filter((row) => row.date === day)
            .reduce(
              (sum, row) => ({
                date: day,
                kcal: sum.kcal + row.kcal,
                carbG: sum.carbG + row.carbG,
                proteinG: sum.proteinG + row.proteinG,
                fatG: sum.fatG + row.fatG,
                waterMl: sum.waterMl + row.waterMl,
              }),
              {
                date: day,
                kcal: 0,
                carbG: 0,
                proteinG: 0,
                fatG: 0,
                waterMl: 0,
              },
            );
        }),
    },
    workout: {
      list: (date) =>
        execute("workout.list", false, (state) => {
          if (date) parse(dateSchema, date);
          return currentUser(state)
            .workouts.filter((entry) => !date || entry.date === date)
            .sort((a, b) => b.date.localeCompare(a.date));
        }),
      add: (input) =>
        execute("workout.add", true, (state) => {
          const user = currentUser(state),
            validated = parse(workoutSchema, input);
          recordDate(validated.date);
          if (validated.sourceEventId) {
            const prior = user.workouts.find(
              (row) => row.sourceEventId === validated.sourceEventId,
            );
            if (prior) return prior;
          }
          const row = { ...validated, id: crypto.randomUUID() };
          user.workouts.push(row);
          const today = getKstDate(now()),
            eventId = row.sourceEventId ?? row.id;
          award(user, `workout:${eventId}`, 5, today);
          if (["simulation", "yoga", "posing"].includes(row.source))
            award(user, `experience:${eventId}`, 3, today);
          return row;
        }),
      update: (id, patch) =>
        execute("workout.update", true, (state) => {
          const user = currentUser(state),
            index = user.workouts.findIndex((row) => row.id === id);
          if (index < 0)
            throw new ClientApiError("NOT_FOUND", "기록을 찾지 못했어요.");
          const existing = user.workouts[index],
            validated = parse(workoutSchema, { ...existing, ...patch });
          recordDate(validated.date);
          if (
            validated.sourceEventId !== existing.sourceEventId ||
            validated.source !== existing.source
          )
            throw new ClientApiError(
              "VALIDATION",
              "기록 출처는 바꿀 수 없어요.",
            );
          const row = { ...validated, id };
          user.workouts[index] = row;
          return row;
        }),
      remove: (id) =>
        execute("workout.remove", true, (state) => {
          const user = currentUser(state),
            index = user.workouts.findIndex((row) => row.id === id);
          if (index < 0)
            throw new ClientApiError("NOT_FOUND", "기록을 찾지 못했어요.");
          user.workouts.splice(index, 1);
        }),
      weeklyVolume: (weekStart) =>
        execute("workout.weeklyVolume", false, (state) => {
          const user = currentUser(state),
            start = parse(dateSchema, weekStart ?? monday(getKstDate(now())));
          return Array.from({ length: 7 }, (_, index) => {
            const date = addDays(start, index),
              rows = user.workouts.filter((row) => row.date === date);
            return {
              date,
              volumeKg: rows.reduce(
                (sum, row) =>
                  sum +
                  row.sets.reduce(
                    (volume, set) => volume + set.reps * set.weightKg,
                    0,
                  ),
                0,
              ),
              durationMin: rows.reduce((sum, row) => sum + row.durationMin, 0),
            };
          });
        }),
      prs: () =>
        execute("workout.prs", false, (state) => {
          const results = new Map<string, PersonalRecord>();
          for (const row of currentUser(state).workouts) {
            if (
              !/^(barbell_)?(back_squat|squat|bench_press|deadlift|conventional_deadlift)$/.test(
                row.exerciseId,
              )
            )
              continue;
            for (const set of row.sets) {
              const previous = results.get(row.exerciseId);
              if (
                set.weightKg > 0 &&
                (!previous ||
                  set.weightKg > previous.weightKg ||
                  (set.weightKg === previous.weightKg &&
                    set.reps > previous.reps))
              )
                results.set(row.exerciseId, {
                  exerciseId: row.exerciseId,
                  exerciseName: row.exerciseName,
                  weightKg: set.weightKg,
                  reps: set.reps,
                  date: row.date,
                });
            }
          }
          return Array.from(results.values()).sort((a, b) =>
            a.exerciseId.localeCompare(b.exerciseId),
          );
        }),
    },
    inquiries: {
      availability: () =>
        execute("inquiries.availability", false, (state) => ({
          status: bridgeStatus(),
          lastHeartbeatAt,
          queueDepth: currentUser(state).inquiries.filter(
            (row) =>
              row.aiConsent &&
              row.trainerId === "ai_honeyram" &&
              (row.status === "queued" || row.status === "writing"),
          ).length,
          autoPublish: false,
          demo: true,
        })),
      create: (input) =>
        execute("inquiries.create", true, async (state) => {
          const user = currentUser(state),
            validated = parse(
              inquirySchema,
              input,
              "분류·내용 10~2,000자·숫자 PIN 4~6자리를 확인해 주세요.",
            ),
            today = getKstDate(now());
          const requestedTrainer = validated.meta?.trainerId;
          const trainerId =
            validated.category === "pain"
              ? "trainer_free"
              : requestedTrainer === "ai_honeyram" ||
                  requestedTrainer === "ai_honeyram_holo"
                ? "ai_honeyram"
                : validated.category === "cardio"
                  ? "trainer_free"
                  : (requestedTrainer ?? "trainer_free");
          const isHoneyram = trainerId === "ai_honeyram";
          if (isHoneyram && validated.aiConsent === undefined) {
            throw new ClientApiError(
              "VALIDATION",
              "AI 답변 동의 또는 관리자 직접 답변 중 하나를 선택해 주세요.",
            );
          }
          if (
            !isHoneyram &&
            validated.category !== "pain" &&
            validated.aiConsent === true
          ) {
            throw new ClientApiError(
              "VALIDATION",
              "사람 트레이너 문의는 AI 답변을 사용하지 않아요.",
            );
          }
          const aiConsent = isHoneyram && validated.aiConsent === true;
          const matchingInquiries = user.inquiries.filter(
            (row) => (row.trainerId === "ai_honeyram") === isHoneyram,
          );
          if (
            isHoneyram &&
            matchingInquiries.filter((row) => !hasPublishedAnswer(row))
              .length >= 3
          ) {
            throw new ClientApiError(
              "RATE_LIMITED",
              "답변을 기다리는 하니램봇 요청이 3건이에요. 답변을 받은 뒤 다시 접수해 주세요.",
            );
          }
          const dailyLimit = isHoneyram ? 2 : 5;
          if (
            matchingInquiries.filter(
              (row) => getKstDate(new Date(row.createdAt)) === today,
            ).length >= dailyLimit
          ) {
            throw new ClientApiError(
              "RATE_LIMITED",
              isHoneyram
                ? "하니램봇 요청은 하루 2건까지 접수할 수 있어요."
                : "체험 문의는 하루 5회까지 접수할 수 있어요.",
            );
          }
          const pinSalt = Array.from(
            crypto.getRandomValues(new Uint8Array(16)),
          );
          const answer =
            (options.demoReplies ?? !isHoneyram)
              ? "시연 답변이에요. 문의가 정상적으로 접수되었어요. 실제 트레이너에게 전달되거나 의료 상담이 이루어진 것은 아니에요. 일반 정보이며 의료적 조언이 아니에요."
              : undefined;
          const inquiry: StoredInquiry = {
            code: `MG-${today.slice(2, 4)}${today.slice(5, 7)}-${String(state.nextInquiry++).padStart(4, "0")}`,
            category: validated.category,
            content: validated.content,
            meta: validated.meta ? { ...validated.meta, trainerId } : undefined,
            trainerId,
            aiConsent,
            createdAt: now().toISOString(),
            status: answer
              ? "answered"
              : aiConsent
                ? bridgeStatus() === "online"
                  ? "writing"
                  : "queued"
                : "received",
            ...(answer
              ? {
                  answer,
                  answeredAt: now().toISOString(),
                  answerSource: aiConsent
                    ? ("ai" as const)
                    : ("human" as const),
                  answerVersion: 1,
                  reviewStatus: "reviewed" as const,
                  reviewerName: "시연 관리자",
                }
              : {}),
            pinSalt,
            pinHash: await hash(validated.pin, pinSalt),
            failures: 0,
            demo: true,
          };
          user.inquiries.push(inquiry);
          return publicInquiry(inquiry);
        }),
      mine: () =>
        execute("inquiries.mine", false, (state) =>
          currentUser(state).inquiries.map(publicInquiry).reverse(),
        ),
      async open(input) {
        const outcome = await execute("inquiries.open", true, async (state) => {
          const row = currentUser(state).inquiries.find(
            (inquiry) => inquiry.code === input.code,
          );
          if (!row)
            throw new ClientApiError("NOT_FOUND", "문의를 찾지 못했어요.");
          const timestamp = now().getTime();
          if (row.lockedUntil && Date.parse(row.lockedUntil) > timestamp)
            throw new ClientApiError(
              "PIN_LOCKED",
              "PIN 입력이 잠겼어요. 15분 뒤 다시 시도해 주세요.",
              { attemptsRemaining: 0, lockedUntil: row.lockedUntil },
            );
          if (row.lockedUntil) {
            row.failures = 0;
            delete row.lockedUntil;
          }
          const validPin = pinSchema.safeParse(input.pin);
          if (
            !validPin.success ||
            !safeEqual(await hash(validPin.data, row.pinSalt), row.pinHash)
          ) {
            row.failures++;
            if (row.failures >= 5)
              row.lockedUntil = new Date(timestamp + 15 * 60_000).toISOString();
            return {
              error: new ClientApiError(
                row.lockedUntil ? "PIN_LOCKED" : "PIN_INVALID",
                row.lockedUntil
                  ? "PIN 입력이 잠겼어요. 15분 뒤 다시 시도해 주세요."
                  : "PIN을 다시 확인해 주세요.",
                {
                  attemptsRemaining: 5 - row.failures,
                  lockedUntil: row.lockedUntil,
                },
              ),
            };
          }
          row.failures = 0;
          return {
            detail: {
              ...publicInquiry(row),
              content: row.content,
              meta: row.meta,
              ...(hasPublishedAnswer(row)
                ? {
                    answer: row.answer,
                    attachments: row.attachments,
                    ...(row.answerSource === "ai"
                      ? { disclaimer: AI_ANSWER_DISCLAIMER }
                      : {}),
                  }
                : {}),
            },
          };
        });
        if (outcome.error) throw outcome.error;
        return outcome.detail!;
      },
    },
    growth: {
      points: () =>
        execute("growth.points", false, (state) =>
          status(currentUser(state), getKstDate(now())),
        ),
      level: () =>
        execute(
          "growth.level",
          false,
          (state) => status(currentUser(state), getKstDate(now())).level,
        ),
      awardExperience: (input) =>
        execute("growth.awardExperience", true, (state) => {
          const user = currentUser(state),
            today = getKstDate(now()),
            id = parse(z.string().trim().min(1).max(200), input.id);
          if (input.date && recordDate(input.date) !== today)
            throw new ClientApiError(
              "VALIDATION",
              "체험 보상은 오늘 날짜로만 받을 수 있어요.",
            );
          award(user, `experience:${id}`, 3, today);
          return status(user, today);
        }),
    },
  };
  return api;
}

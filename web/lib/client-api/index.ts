/** Local demo API contract. A server adapter can replace the mock without UI changes. */
export type IsoDate = string;
export type Gender = "male" | "female";
export interface Visitor {
  id: string;
  nickname: string;
  gender: Gender;
}
export interface Credentials {
  nickname: string;
  password: string;
}
export interface SignupInput extends Credentials {
  gender: Gender;
  /** New UI requires this confirmation. Omission remains supported by legacy mock callers only. */
  ageConfirmed?: boolean;
}
export interface GrowthStatus {
  points: number;
  level: number;
  todayPoints: number;
  dailyCap: number;
  nextLevelAt: number | null;
}
export interface AttendanceDay {
  date: IsoDate;
  checkedInAt: string;
}
export interface AttendanceMonth {
  month: string;
  days: AttendanceDay[];
  streak: number;
  badges: number[];
  weekCount: number;
  weekGoal: number;
}
export interface CheckInResult {
  date: IsoDate;
  created: boolean;
  pointsAwarded: number;
  growth: GrowthStatus;
}
export type Meal = "breakfast" | "lunch" | "dinner" | "snack";
export interface DietInput {
  date: IsoDate;
  meal: Meal;
  foodName: string;
  kcal: number;
  carbG: number;
  proteinG: number;
  fatG: number;
  waterMl: number;
  note?: string;
}
export interface DietLog extends DietInput {
  id: string;
}
export interface DietTotals {
  date: IsoDate;
  kcal: number;
  carbG: number;
  proteinG: number;
  fatG: number;
  waterMl: number;
}
export interface WorkoutSet {
  reps: number;
  weightKg: number;
  rpe: number;
}
export type WorkoutSource =
  "manual" | "simulation" | "yoga" | "posing" | "routine";
export interface WorkoutInput {
  date: IsoDate;
  exerciseId: string;
  exerciseName: string;
  sets: WorkoutSet[];
  durationMin: number;
  note?: string;
  source: WorkoutSource;
  /** Stable event identifier makes repeated simulation-save requests idempotent. */
  sourceEventId?: string;
}
export interface WorkoutLog extends WorkoutInput {
  id: string;
}
export interface VolumeDay {
  date: IsoDate;
  volumeKg: number;
  durationMin: number;
}
export interface PersonalRecord {
  exerciseId: string;
  exerciseName: string;
  weightKg: number;
  reps: number;
  date: IsoDate;
}
export type InquiryCategory = "exercise" | "diet" | "pain" | "other" | "cardio";
export interface InquiryMeta {
  heightCm?: number;
  weightKg?: number;
  experience?: string;
  goal?: string;
  trainerId?: string;
  requestType?: "diet_plan" | "routine_plan";
  availableDaysPerWeek?: number;
  availableMinutesPerDay?: number;
  eatingHabits?: string;
  dietaryRestrictions?: string;
}
export interface InquiryInput {
  category: InquiryCategory;
  content: string;
  meta?: InquiryMeta;
  pin: string;
  /** Hani requires an explicit choice: true = external AI consent, false = human reply. */
  aiConsent?: boolean;
}
export type InquiryStatus =
  | "received"
  | "queued"
  | "writing"
  | "reviewing"
  | "answered"
  | "updated"
  | "needs_human"
  | "revoked";
export type InquiryReviewStatus =
  "unreviewed" | "reviewed" | "edited" | "retracted";
export type BridgeStatus = "online" | "delayed" | "offline";
export interface InquiryAvailability {
  status: BridgeStatus;
  /** Pending AI jobs belonging to the current visitor; not the global queue size. */
  queueDepth: number;
  lastHeartbeatAt: string | null;
  autoPublish: boolean;
  demo: boolean;
}
export interface InquirySummary {
  code: string;
  category: InquiryCategory;
  status: InquiryStatus;
  aiConsent: boolean;
  createdAt: string;
  answeredAt?: string;
  answerSource?: "ai" | "human";
  answerVersion?: number;
  reviewStatus?: InquiryReviewStatus;
  reviewerName?: string;
  trainerId: string;
  demo: boolean;
}
export interface InquiryDetail extends InquirySummary {
  content: string;
  meta?: InquiryMeta;
  answer?: string;
  attachments?: InquiryAttachment[];
  /** Supplied by the adapter, never trusted to the answer author. */
  disclaimer?: string;
}
export interface DietCard {
  title: string;
  rationale: string;
  meals: Array<{
    meal: Meal;
    foodName: string;
    kcal: number;
    carbG: number;
    proteinG: number;
    fatG: number;
  }>;
  note: string;
  demo: boolean;
}
export interface RoutineCard {
  title: string;
  days: Array<{
    label: string;
    exercises: Array<{
      exerciseId: string;
      name: string;
      sets: number;
      reps: string;
      restSec: number;
    }>;
  }>;
  note: string;
  demo: boolean;
}
export type InquiryAttachment =
  { type: "diet"; card: DietCard } | { type: "routine"; card: RoutineCard };
export interface ClientApi {
  readonly demo: boolean;
  auth: {
    signup(input: SignupInput): Promise<Visitor>;
    login(input: Credentials): Promise<Visitor>;
    logout(): Promise<void>;
    session(): Promise<Visitor | null>;
  };
  attendance: {
    checkIn(date?: IsoDate): Promise<CheckInResult>;
    month(month?: string): Promise<AttendanceMonth>;
  };
  diet: {
    list(date?: IsoDate): Promise<DietLog[]>;
    add(input: DietInput): Promise<DietLog>;
    update(id: string, patch: Partial<DietInput>): Promise<DietLog>;
    remove(id: string): Promise<void>;
    dailyTotals(date?: IsoDate): Promise<DietTotals>;
  };
  workout: {
    list(date?: IsoDate): Promise<WorkoutLog[]>;
    add(input: WorkoutInput): Promise<WorkoutLog>;
    update(id: string, patch: Partial<WorkoutInput>): Promise<WorkoutLog>;
    remove(id: string): Promise<void>;
    weeklyVolume(weekStart?: IsoDate): Promise<VolumeDay[]>;
    prs(): Promise<PersonalRecord[]>;
  };
  inquiries: {
    availability(): Promise<InquiryAvailability>;
    create(input: InquiryInput): Promise<InquirySummary>;
    mine(): Promise<InquirySummary[]>;
    open(input: { code: string; pin: string }): Promise<InquiryDetail>;
  };
  growth: {
    points(): Promise<GrowthStatus>;
    level(): Promise<number>;
    awardExperience(input: {
      id: string;
      date?: IsoDate;
    }): Promise<GrowthStatus>;
  };
}
export type ClientApiErrorCode =
  | "VALIDATION"
  | "UNAUTHENTICATED"
  | "INVALID_CREDENTIALS"
  | "NICKNAME_TAKEN"
  | "NOT_FOUND"
  | "STORAGE_READ"
  | "STORAGE_WRITE"
  | "PIN_INVALID"
  | "PIN_LOCKED"
  | "RATE_LIMITED"
  | "SIMULATED_FAILURE";
export class ClientApiError extends Error {
  readonly code: ClientApiErrorCode;
  readonly attemptsRemaining?: number;
  readonly lockedUntil?: string;
  constructor(
    code: ClientApiErrorCode,
    message: string,
    details: { attemptsRemaining?: number; lockedUntil?: string } = {},
  ) {
    super(message);
    this.name = "ClientApiError";
    this.code = code;
    this.attemptsRemaining = details.attemptsRemaining;
    this.lockedUntil = details.lockedUntil;
  }
}
export interface MockClientApi extends ClientApi {
  /** Fails the next matching operation before any mutation; operation e.g. diet.add. */
  failNext(operation?: string): void;
}
export interface MockClientApiOptions {
  storage?: Pick<Storage, "getItem" | "setItem">;
  latencyMs?: number;
  now?: () => Date;
  /** Explicit true supplies a static, already-reviewed answer fixture (not an AI call).
   * Default: Hani remains pending; ordinary inquiries show static demo replies. */
  demoReplies?: boolean;
  /** Simulated bridge only; no heartbeat endpoint is contacted. Default offline. */
  bridgeStatus?: BridgeStatus;
  /** An online/delayed fixture becomes offline after five minutes without a heartbeat. */
  bridgeHeartbeatAt?: string | null;
}
export {
  AI_ANSWER_DISCLAIMER,
  createMockClientApi,
  getKstDate,
  validateCredentials,
} from "./mock";

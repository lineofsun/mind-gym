export type InquiryGender = "male" | "female";
export interface InquiryProfile { nickname: string; gender?: InquiryGender }
export type InquiryCategory = "exercise" | "diet" | "pain" | "other" | "cardio";
export type TrainerId = "trainer_lower" | "trainer_upper" | "trainer_free" | "trainer_yoga" | "ai_honeyram" | "ai_honeyram_holo";
export interface InquiryMeta {
  heightCm?: number;
  weightKg?: number;
  experience?: string;
  goal?: string;
  trainerId?: TrainerId;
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
  aiConsent?: boolean;
}
export interface InquirySummary {
  code: string;
  category: InquiryCategory;
  status: "received" | "queued" | "writing" | "reviewing" | "answered" | "updated" | "needs_human" | "revoked";
  aiConsent: boolean;
  createdAt: string;
  answeredAt?: string;
  trainerId: string;
  demo: false;
  answerSource?: "ai" | "human";
  answerVersion?: number;
  reviewStatus?: "unreviewed" | "reviewed" | "edited" | "retracted";
  reviewerName?: string;
}
export type InquiryAttachment =
  | { type: "diet"; card: { title: string; rationale: string; meals: Array<{ meal: "breakfast" | "lunch" | "dinner" | "snack"; foodName: string; kcal: number; carbG: number; proteinG: number; fatG: number }>; note: string; demo: boolean } }
  | { type: "routine"; card: { title: string; days: Array<{ label: string; exercises: Array<{ exerciseId: string; name: string; sets: number; reps: string; restSec: number }> }>; note: string; demo: boolean } };
export interface InquiryDetail extends InquirySummary {
  gender?: InquiryGender;
  content: string;
  meta?: InquiryMeta;
  answer?: string;
  attachments?: InquiryAttachment[];
  disclaimer?: string;
}
export interface ReplyInput { body: string; attachments?: InquiryAttachment[] }
export interface ReplyReviewer {
  source: "ai" | "human";
  trainer_recipients: { display_name: string } | Array<{ display_name: string }> | null;
}
export interface InquiryRow {
  id: string;
  public_code: string;
  user_id: string;
  trainer_id: string;
  category: InquiryCategory;
  request_type: string | null;
  content_enc: string;
  meta_enc: string | null;
  pin_hash: string;
  status: string;
  created_at: string;
  answered_at: string | null;
  ai_consent?: boolean;
  answer_source?: "ai" | "human" | null;
  answer_version?: number;
  review_status?: "unreviewed" | "reviewed" | "edited" | "retracted" | null;
  bot_status?: string;
  bot_jobs?: { status: string } | Array<{ status: string }> | null;
  inquiry_replies?: ReplyReviewer | ReplyReviewer[] | null;
}
export interface ReplyRow { body_enc: string; created_at: string }
export interface Recipient { id: string; trainer_id: string }
export interface OutboxPayload {
  gender?: InquiryGender;
  code: string;
  pin: string;
  nickname: string;
  category: InquiryCategory;
  trainerId: string;
  createdAt: string;
}
export interface CreateInquiryData {
  public_code: string;
  trainer_id: string;
  category: InquiryCategory;
  request_type: string | null;
  content_enc: string;
  meta_enc: string | null;
  pin_hash: string;
  ai_consent: boolean;
  bot_job_id?: string;
  bot_payload_enc?: string;
  guide_version?: string;
  answer_schema_version?: string;
}
export interface DatabaseResult {
  ok: boolean;
  code?: string;
  attempts_remaining?: number;
  locked_until?: string;
  inquiry?: InquiryRow;
  replies?: ReplyRow[];
  bot_queued?: boolean;
  bot_reason?: string;
}
export interface InquiryRepository {
  profile(userId: string): Promise<InquiryProfile>;
  recipients(trainerId: string): Promise<Recipient[]>;
  create(userId: string, data: CreateInquiryData, outbox: Array<{ recipient_id: string; payload_enc: string }>): Promise<InquiryRow>;
  mine(userId: string): Promise<InquiryRow[]>;
  authorize(code: string, actor: "user" | "trainer", actorId: string): Promise<DatabaseResult>;
  attempt(inquiryId: string, actor: "user" | "trainer", actorId: string, valid: boolean): Promise<DatabaseResult>;
  reply(inquiryId: string, recipientId: string, bodyEnc: string): Promise<DatabaseResult>;
}
export class InquiryError extends Error {
  readonly code: string;
  readonly status: number;
  readonly attemptsRemaining?: number;
  readonly lockedUntil?: string;
  constructor(code: string, message: string, status = 400, details: { attemptsRemaining?: number; lockedUntil?: string } = {}) {
    super(message);
    this.name = "InquiryError";
    this.code = code;
    this.status = status;
    this.attemptsRemaining = details.attemptsRemaining;
    this.lockedUntil = details.lockedUntil;
  }
}

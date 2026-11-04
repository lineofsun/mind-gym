import { randomBytes, randomUUID } from "node:crypto";
import type { Encryption } from "../security/crypto.ts";
import { hashPin, verifyPin } from "../security/password.ts";
import { InquiryError } from "./types.ts";
import type { DatabaseResult, InquiryDetail, InquiryInput, InquiryMeta, InquiryGender, InquiryRepository, InquiryRow, InquirySummary, OutboxPayload, ReplyInput, ReplyRow } from "./types.ts";
import { parseInquiryInput, parseReplyInput, recipientTrainer, resolveTrainer } from "./validation.ts";
import { botContext, eligibleForBot, privateBotPayload } from "../bot/privacy.ts";
import { BOT_GUIDE_VERSION, BOT_SCHEMA_VERSION } from "../bot/schema.ts";
import { AI_DISCLAIMER } from "../bot/gates.ts";

export const REPLY_DISCLAIMER = "일반 정보이며 의료적 조언이 아니에요.";
export const inquiryContext = (code: string, field: "content" | "meta" | "reply") => `inquiry:${code}:${field}`;
export const outboxContext = (code: string, recipientId: string) => `outbox:${code}:${recipientId}`;

export function requireDatabaseResult(result: DatabaseResult): InquiryRow {
  if (result.ok && result.inquiry) return result.inquiry;
  const code = result.code ?? "STORAGE_WRITE";
  const messages: Record<string, string> = {
    NOT_FOUND: "문의를 찾을 수 없습니다.", FORBIDDEN: "이 문의를 열람할 수 없습니다.",
    PIN_INVALID: "열람 비밀번호를 확인해 주세요.", PIN_LOCKED: "열람 시도가 잠겼습니다. 15분 후 다시 시도해 주세요.",
    PIN_REQUIRED: "열람 비밀번호를 다시 입력한 뒤 답변해 주세요.",
    CLAIMED: "다른 담당자가 답변을 준비하고 있습니다.", ALREADY_ANSWERED: "이미 답변이 완료된 문의입니다.",
    RATE_LIMITED: "접수 한도를 초과했습니다. 미답변 요청 또는 다음 접수 가능일을 확인해 주세요.",
    NO_RECIPIENT: "아직 등록된 담당자가 없습니다. 잠시 후 다시 접수해 주세요.",
  };
  const status = code === "NOT_FOUND" ? 404 : code === "FORBIDDEN" ? 403 : ["PIN_LOCKED", "RATE_LIMITED"].includes(code) ? 429 : ["CLAIMED", "ALREADY_ANSWERED"].includes(code) ? 409 : code === "PIN_REQUIRED" ? 403 : code === "STORAGE_WRITE" ? 503 : 400;
  throw new InquiryError(code, messages[code] ?? "문의를 처리할 수 없습니다.", status, { attemptsRemaining: result.attempts_remaining, lockedUntil: result.locked_until });
}

export function inquirySummary(row: InquiryRow): InquirySummary {
  const relatedJob = Array.isArray(row.bot_jobs) ? row.bot_jobs[0] : row.bot_jobs;
  const reviewedReply = Array.isArray(row.inquiry_replies) ? row.inquiry_replies[0] : row.inquiry_replies;
  const reviewer = Array.isArray(reviewedReply?.trainer_recipients) ? reviewedReply.trainer_recipients[0] : reviewedReply?.trainer_recipients;
  const reviewerName = row.answer_source === "ai" && ["reviewed", "edited"].includes(row.review_status ?? "") && reviewedReply?.source === "ai"
    ? reviewer?.display_name.trim() : undefined;
  const botStatus = row.bot_status ?? relatedJob?.status ?? (row.ai_consent && ["ai_honeyram", "ai_honeyram_holo"].includes(row.trainer_id) && row.category !== "pain" && row.request_type ? "needs_human" : undefined);
  const botStatuses: Record<string, InquirySummary["status"]> = { queued: "queued", claimed: "writing", held: "reviewing", needs_human: "needs_human", cancelled: "needs_human" };
  const status: InquirySummary["status"] = row.review_status === "retracted" ? "revoked" : row.status === "answered" || row.answered_at ? (row.answer_version ?? 1) > 1 ? "updated" : "answered" : botStatuses[botStatus ?? ""] ?? "received";
  return { code: row.public_code, category: row.category, status, aiConsent: row.ai_consent === true, createdAt: row.created_at, ...(row.answered_at ? { answeredAt: row.answered_at } : {}), trainerId: row.trainer_id, demo: false,
    ...(row.answer_source ? { answerSource: row.answer_source } : {}), ...(row.answer_version ? { answerVersion: row.answer_version } : {}), ...(row.review_status ? { reviewStatus: row.review_status } : {}),
    ...(reviewerName ? { reviewerName } : {}),
  };
}

interface ServiceOptions {
  crypto: Encryption;
  exerciseIds: ReadonlySet<string>;
  now?: () => Date;
}

export class InquiryService {
  private readonly repository: InquiryRepository;
  private readonly crypto: Encryption;
  private readonly exerciseIds: ReadonlySet<string>;
  private readonly now: () => Date;

  constructor(repository: InquiryRepository, options: ServiceOptions) {
    this.repository = repository;
    this.crypto = options.crypto;
    this.exerciseIds = options.exerciseIds;
    this.now = options.now ?? (() => new Date());
  }

  async create(userId: string, value: unknown): Promise<InquirySummary> {
    const input: InquiryInput = parseInquiryInput(value);
    const trainer = resolveTrainer(input);
    const [profile, recipients] = await Promise.all([this.repository.profile(userId), this.repository.recipients(recipientTrainer(trainer))]);
    if (recipients.length === 0 || (!trainer.startsWith("ai_honeyram") && recipients.length !== 1)) {
      throw new InquiryError("NO_RECIPIENT", "담당자 등록 상태를 확인한 뒤 다시 접수해 주세요.", 503);
    }
    const { nickname, gender } = profile;
    const storedMeta = { ...input.meta, ...(gender ? { gender } : {}) };
    const createdAt = this.now().toISOString();
    const kst = new Date(this.now().getTime() + 9 * 3_600_000);
    const code = `MG-${String(kst.getUTCFullYear()).slice(-2)}${String(kst.getUTCMonth() + 1).padStart(2, "0")}-${randomBytes(10).toString("hex").toUpperCase()}`;
    const jobId = eligibleForBot(input, trainer) ? randomUUID() : undefined;
    const data = {
      public_code: code, trainer_id: trainer, category: input.category, request_type: input.meta?.requestType ?? null,
      content_enc: this.crypto.encrypt(input.content, inquiryContext(code, "content")),
      meta_enc: Object.keys(storedMeta).length ? this.crypto.encrypt(storedMeta, inquiryContext(code, "meta")) : null,
      pin_hash: await hashPin(input.pin),
      ai_consent: input.aiConsent === true,
      ...(jobId ? { bot_job_id: jobId, bot_payload_enc: this.crypto.encrypt(privateBotPayload(input, nickname, gender), botContext(jobId, "payload")), guide_version: BOT_GUIDE_VERSION, answer_schema_version: BOT_SCHEMA_VERSION } : {}),
    };
    const payload: OutboxPayload = { code, pin: input.pin, nickname, ...(gender ? { gender } : {}), category: input.category, trainerId: trainer, createdAt };
    const outbox = recipients.map((recipient) => ({ recipient_id: recipient.id, payload_enc: this.crypto.encrypt(payload, outboxContext(code, recipient.id)) }));
    // Limits, recipient snapshot and encrypted outbox insertion are one database transaction.
    return inquirySummary(await this.repository.create(userId, data, outbox));
  }

  async mine(userId: string): Promise<InquirySummary[]> {
    return (await this.repository.mine(userId)).map(inquirySummary);
  }

  openVisitor(userId: string, code: string, pin: string): Promise<InquiryDetail> {
    return this.open("user", userId, code, pin);
  }

  openTrainer(recipientId: string, code: string, pin: string): Promise<InquiryDetail> {
    return this.open("trainer", recipientId, code, pin);
  }

  private async open(actor: "user" | "trainer", actorId: string, code: string, pin: string): Promise<InquiryDetail> {
    this.validateCode(code);
    if (typeof pin !== "string" || pin.length > 32) throw new InquiryError("VALIDATION", "열람 비밀번호를 확인해 주세요.");
    // Authorization and lock check run BEFORE the expensive PIN hash; RPC checks again under row lock.
    const authorized = requireDatabaseResult(await this.repository.authorize(code, actor, actorId));
    const valid = await verifyPin(pin, authorized.pin_hash);
    const attempt = await this.repository.attempt(authorized.id, actor, actorId, valid);
    const row = requireDatabaseResult(attempt);
    return this.detail(row, attempt.replies ?? [], actor === "trainer");
  }

  async reply(recipientId: string, code: string, value: unknown): Promise<InquirySummary> {
    this.validateCode(code);
    const reply = parseReplyInput(value, this.exerciseIds);
    const row = requireDatabaseResult(await this.repository.authorize(code, "trainer", recipientId));
    const body = reply.body.endsWith(REPLY_DISCLAIMER) ? reply.body : `${reply.body}\n\n${REPLY_DISCLAIMER}`;
    const attachments = reply.attachments?.map((attachment) => ({ ...attachment, card: { ...attachment.card, note: attachment.card.note.endsWith(REPLY_DISCLAIMER) ? attachment.card.note : `${attachment.card.note}\n${REPLY_DISCLAIMER}`.trim(), demo: false } }));
    const bodyEnc = this.crypto.encrypt({ body, attachments }, inquiryContext(code, "reply"));
    const result = await this.repository.reply(row.id, recipientId, bodyEnc);
    return inquirySummary(requireDatabaseResult(result));
  }

  private detail(row: InquiryRow, replies: ReplyRow[], forTrainer: boolean): InquiryDetail {
    const stored = row.meta_enc ? this.crypto.decrypt<InquiryMeta & { gender?: InquiryGender }>(row.meta_enc, inquiryContext(row.public_code, "meta")) : {};
    const { gender, ...meta } = stored;
    const reply = replies.length ? this.crypto.decrypt<ReplyInput>(replies[replies.length - 1].body_enc, inquiryContext(row.public_code, "reply")) : undefined;
    return {
      ...inquirySummary(row), content: this.crypto.decrypt<string>(row.content_enc, inquiryContext(row.public_code, "content")),
      ...(Object.keys(meta).length ? { meta } : {}),
      ...(forTrainer && (gender === "male" || gender === "female") ? { gender } : {}),
      ...(reply ? { answer: reply.body, ...(reply.attachments ? { attachments: reply.attachments } : {}) } : {}),
      ...(reply && row.answer_source === "ai" ? { disclaimer: AI_DISCLAIMER } : {}),
    };
  }

  private validateCode(code: string) {
    if (typeof code !== "string" || !/^MG-\d{4}-[A-F\d]{20}$/.test(code)) throw new InquiryError("NOT_FOUND", "문의를 찾을 수 없습니다.", 404);
  }
}

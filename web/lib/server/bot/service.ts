import type { Encryption } from "../security/crypto.ts";
import { InquiryError } from "../inquiries/types.ts";
import { inquiryContext } from "../inquiries/service.ts";
import { botContext } from "./privacy.ts";
import type { BotPayload } from "./privacy.ts";
import { gateBotAnswer, visitorBotReply } from "./gates.ts";
import type { BotValidation } from "./gates.ts";
import { botSubmissionSchema } from "./schema.ts";
import type { BotSubmission } from "./schema.ts";

export type BotEngine = "agy" | "codex" | "claude";
export interface BotJob {
  id: string; inquiry_id: string; status: string; stage: BotEngine;
  lease_token: string | null; lease_until: string | null;
  payload_enc: string | null; answer_enc: string | null;
  guide_version: string; answer_schema_version: string;
  validation: BotValidation | null; risk_flag: boolean;
  inquiry_code: string; inquiry_consent: boolean; inquiry_trainer: string; inquiry_category: string;
}
export interface BotResult { ok: boolean; code?: string; status?: string; job?: BotJob }
export interface BotRepository {
  claim(engine: BotEngine, max: number): Promise<BotJob[]>;
  get(id: string): Promise<BotJob | null>;
  answer(args: Record<string, unknown>): Promise<BotResult>;
  fail(args: Record<string, unknown>): Promise<BotResult>;
  review(args: Record<string, unknown>): Promise<BotResult>;
  canReview(recipientId: string, inquiryId: string): Promise<boolean>;
}
export interface BotReview { action: "approve" | "edit" | "retract" | "retry"; answer?: unknown; note?: string }
const models: Record<BotEngine, string> = { agy: "gemini-3.8-flash-high", codex: "gpt-6-astra", claude: "claude-sonnet-5-5" };

function checked(result: BotResult): { status: string } {
  if (result.ok) return { status: result.status ?? result.job?.status ?? "updated" };
  const code = result.code ?? "BOT_UNAVAILABLE";
  throw new InquiryError(code, code === "PIN_REQUIRED" ? "PIN으로 문의를 열람한 후 검토해 주세요." : code === "EDIT_REQUIRED" ? "안전 검증을 통과하도록 초안을 수정해 주세요." : "작업 상태가 변경되었습니다. 목록을 새로 불러와 주세요.", code === "FORBIDDEN" ? 403 : 409);
}

export class BotService {
  private readonly repository: BotRepository;
  private readonly crypto: Encryption;
  private readonly exerciseIds: ReadonlySet<string>;
  private readonly now: () => number;
  constructor(repository: BotRepository, options: { crypto: Encryption; exerciseIds: ReadonlySet<string>; now?: () => number }) {
    this.repository = repository; this.crypto = options.crypto; this.exerciseIds = options.exerciseIds; this.now = options.now ?? Date.now;
  }

  async claim(engine: BotEngine, max = 2) {
    if (!Object.hasOwn(models, engine) || !Number.isInteger(max) || max < 1 || max > 2) throw new InquiryError("VALIDATION", "클레임 요청을 확인해 주세요.");
    const jobs = await this.repository.claim(engine, max);
    return jobs.map((job) => ({
      id: job.id, engine: job.stage, stage: job.stage, leaseToken: job.lease_token, leaseUntil: job.lease_until,
      guideVersion: job.guide_version, answerSchemaVersion: job.answer_schema_version,
      payload: this.payload(job),
    }));
  }

  async answer(id: string, value: unknown) {
    const parsed = botSubmissionSchema.safeParse(value);
    if (!parsed.success) throw new InquiryError("VALIDATION", "답변 제출 형식을 확인해 주세요.");
    const input: BotSubmission = parsed.data;
    const job = await this.job(id);
    this.assertLease(job, input.leaseToken, input.engine);
    if (input.guideVersion !== job.guide_version || input.model !== models[input.engine]) throw new InquiryError("LEASE_CONFLICT", "배정된 엔진과 지침 버전을 확인해 주세요.", 409);
    const gate = gateBotAnswer(input.answer, this.payload(job), this.exerciseIds, input.risk);
    const answerEnc = this.crypto.encrypt(input.answer, botContext(job.id, "answer"));
    const bodyEnc = gate.answer ? this.crypto.encrypt(visitorBotReply(gate.answer), inquiryContext(job.inquiry_code, "reply")) : null;
    return checked(await this.repository.answer({
      p_job_id: id, p_lease_token: input.leaseToken, p_engine: input.engine, p_model: input.model, p_guide_version: input.guideVersion,
      p_answer_enc: answerEnc, p_body_enc: bodyEnc, p_validation: gate.validation, p_risk_flag: gate.risk,
    }));
  }

  async fail(id: string, input: { leaseToken: string; engine: BotEngine; reason: string; transient?: boolean }) {
    const allowed = ["timeout", "network", "network_error", "dispatch", "dispatch_failed", "engine_error", "quota", "invalid_output", "cancelled"];
    const reason = input.reason.toLowerCase();
    if (!allowed.includes(reason)) throw new InquiryError("VALIDATION", "허용된 실패 코드가 필요합니다.");
    const job = await this.job(id);
    this.assertLease(job, input.leaseToken, input.engine);
    // A worker cannot label permanent output/quota errors as transient to bypass the stage budget.
    const transient = Boolean(input.transient) && ["network", "network_error", "dispatch", "dispatch_failed"].includes(reason);
    return checked(await this.repository.fail({ p_job_id: id, p_lease_token: input.leaseToken, p_engine: input.engine, p_reason: reason === "dispatch" ? "dispatch_failed" : reason, p_transient: transient }));
  }

  async adminOpen(recipientId: string, id: string) {
    const job = await this.job(id);
    if (!(await this.repository.canReview(recipientId, job.inquiry_id))) throw new InquiryError("PIN_REQUIRED", "PIN으로 문의를 열람한 후 검토해 주세요.", 403);
    return { id: job.id, code: job.inquiry_code, status: job.status, validation: job.validation, risk: job.risk_flag,
      answer: job.answer_enc ? this.crypto.decrypt<unknown>(job.answer_enc, botContext(job.id, "answer")) : null,
      engine: job.stage, guideVersion: job.guide_version,
    };
  }

  async adminReview(recipientId: string, id: string, input: BotReview) {
    if (!["approve", "edit", "retract", "retry"].includes(input.action) || (input.note?.length ?? 0) > 1_000) throw new InquiryError("VALIDATION", "검토 요청을 확인해 주세요.");
    const job = await this.job(id);
    if (!(await this.repository.canReview(recipientId, job.inquiry_id))) throw new InquiryError("PIN_REQUIRED", "PIN으로 문의를 열람한 후 검토해 주세요.", 403);
    let answerEnc: string | null = null, bodyEnc: string | null = null, validation: BotValidation | null = null;
    if (input.action === "edit") {
      const gate = gateBotAnswer(input.answer, this.payload(job), this.exerciseIds);
      if (!gate.validation.valid || !gate.answer) throw new InquiryError("EDIT_REQUIRED", "안전 검증을 통과하도록 초안을 수정해 주세요.", 409);
      validation = gate.validation;
      answerEnc = this.crypto.encrypt(gate.answer, botContext(job.id, "answer"));
      bodyEnc = this.crypto.encrypt(visitorBotReply(gate.answer), inquiryContext(job.inquiry_code, "reply"));
    }
    return checked(await this.repository.review({ p_job_id: id, p_recipient_id: recipientId, p_action: input.action, p_body_enc: bodyEnc, p_answer_enc: answerEnc, p_validation: validation, p_note: input.note ? this.crypto.encrypt({ note: input.note }, botContext(id, "admin-note")) : null }));
  }

  private async job(id: string): Promise<BotJob> {
    if (!/^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(id)) throw new InquiryError("NOT_FOUND", "작업을 찾을 수 없습니다.", 404);
    const job = await this.repository.get(id);
    if (!job) throw new InquiryError("NOT_FOUND", "작업을 찾을 수 없습니다.", 404);
    return job;
  }

  private assertLease(job: BotJob, token: string, engine: BotEngine) {
    if (job.status !== "claimed" || job.stage !== engine || job.lease_token !== token || !job.lease_until || new Date(job.lease_until).getTime() <= this.now()) throw new InquiryError("LEASE_CONFLICT", "작업 리스가 만료되거나 변경되었습니다.", 409);
  }

  private payload(job: BotJob): BotPayload {
    if (!job.payload_enc || job.inquiry_consent !== true || !["ai_honeyram", "ai_honeyram_holo"].includes(job.inquiry_trainer) || job.inquiry_category === "pain") throw new InquiryError("BOT_INELIGIBLE", "자동 답변 대상이 아닙니다.", 403);
    return this.crypto.decrypt<BotPayload>(job.payload_enc, botContext(job.id, "payload"));
  }
}

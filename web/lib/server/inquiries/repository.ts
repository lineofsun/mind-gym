import type { SupabaseClient } from "@supabase/supabase-js";
import type { CreateInquiryData, DatabaseResult, InquiryRepository, InquiryRow, Recipient, ReplyReviewer, InquiryProfile } from "./types.ts";
import { InquiryError } from "./types.ts";
import { requireDatabaseResult } from "./service.ts";

/** Only construct with a server-side service-role client; never export it to a browser. */
export class SupabaseInquiryRepository implements InquiryRepository {
  private readonly db: SupabaseClient;
  constructor(db: SupabaseClient) { this.db = db; }

  async profile(userId: string): Promise<InquiryProfile> {
    const { data, error } = await this.db.from("profiles").select("nickname,gender").eq("id", userId).single();
    if (error || !data) throw new InquiryError("UNAUTHENTICATED", "로그인한 사용자를 확인할 수 없습니다.", 401);
    return { nickname: String(data.nickname), ...(data.gender === "male" || data.gender === "female" ? { gender: data.gender } : {}) };
  }

  async recipients(trainerId: string): Promise<Recipient[]> {
    let query = this.db.from("trainer_recipients").select("id, trainer_id").eq("trainer_id", trainerId).eq("active", true);
    if (trainerId === "ai_honeyram") query = query.eq("is_admin", true);
    const { data, error } = await query.returns<Recipient[]>();
    if (error) throw new InquiryError("STORAGE_READ", "담당자를 확인할 수 없습니다.", 503);
    return data ?? [];
  }

  async create(userId: string, data: CreateInquiryData, outbox: Array<{ recipient_id: string; payload_enc: string }>): Promise<InquiryRow> {
    const result = await this.rpc("mg_create_inquiry", { p_user_id: userId, p_data: data, p_outbox: outbox });
    const row = requireDatabaseResult(result);
    if (result.bot_queued) row.bot_status = "queued";
    else if (result.bot_reason) row.bot_status = "needs_human";
    return row;
  }

  async mine(userId: string): Promise<InquiryRow[]> {
    // This query intentionally omits all encrypted fields and hashes.
    const { data, error } = await this.db.from("inquiries").select("id, public_code, user_id, trainer_id, category, request_type, status, created_at, answered_at, ai_consent, answer_source, answer_version, review_status, bot_jobs(status), inquiry_replies(source,trainer_recipients(display_name))").eq("user_id", userId).order("created_at", { ascending: false }).limit(200).returns<InquiryRow[]>();
    if (error) throw new InquiryError("STORAGE_READ", "문의 목록을 불러올 수 없습니다.", 503);
    return data ?? [];
  }

  async authorize(code: string, actor: "user" | "trainer", actorId: string): Promise<DatabaseResult> {
    const { data, error } = await this.db.from("inquiries").select("id").eq("public_code", code).maybeSingle();
    if (error) throw new InquiryError("STORAGE_READ", "문의를 확인할 수 없습니다.", 503);
    if (!data) return { ok: false, code: "NOT_FOUND" };
    return this.rpc("mg_inquiry_authorize", { p_inquiry_id: data.id, p_actor_kind: actor, p_actor_id: actorId });
  }

  attempt(inquiryId: string, actor: "user" | "trainer", actorId: string, valid: boolean): Promise<DatabaseResult> {
    return this.rpc("mg_inquiry_pin_attempt", { p_inquiry_id: inquiryId, p_actor_kind: actor, p_actor_id: actorId, p_valid: valid });
  }

  reply(inquiryId: string, recipientId: string, bodyEnc: string): Promise<DatabaseResult> {
    return this.rpc("mg_reply_inquiry", { p_inquiry_id: inquiryId, p_recipient_id: recipientId, p_body_enc: bodyEnc });
  }

  private async rpc(name: string, args: Record<string, unknown>): Promise<DatabaseResult> {
    const { data, error } = await this.db.rpc(name, args);
    if (error || !data || typeof data !== "object") throw new InquiryError("STORAGE_WRITE", "문의를 처리할 수 없습니다.", 503);
    const result = data as DatabaseResult;
    const row = result.inquiry;
    if (row?.ai_consent && ["ai_honeyram", "ai_honeyram_holo"].includes(row.trainer_id) && row.category !== "pain" && row.request_type) {
      const bot = await this.db.from("bot_jobs").select("status").eq("inquiry_id", row.id).maybeSingle();
      if (bot.error) throw new InquiryError("STORAGE_READ", "답변 준비 상태를 확인할 수 없습니다.", 503);
      row.bot_status = bot.data?.status ?? "needs_human";
    }
    if (result.ok && row?.answer_source === "ai" && ["reviewed", "edited"].includes(row.review_status ?? "")) {
      // Historical reviewer metadata comes only from the actual reply's recipient relation.
      // Never select private recipient IDs, Telegram details, or encrypted reply contents here.
      const reviewer = await this.db.from("inquiry_replies").select("source,trainer_recipients(display_name)").eq("inquiry_id", row.id).eq("source", "ai").maybeSingle<ReplyReviewer>();
      if (reviewer.error) throw new InquiryError("STORAGE_READ", "답변 검토 정보를 확인할 수 없습니다.", 503);
      row.inquiry_replies = reviewer.data;
    }
    return result;
  }
}

import type { SupabaseClient } from "@supabase/supabase-js";
import type { BotEngine, BotJob, BotRepository, BotResult } from "./service.ts";

export class SupabaseBotRepository implements BotRepository {
  private readonly db: SupabaseClient;
  constructor(db: SupabaseClient) { this.db = db; }
  async get(id: string): Promise<BotJob | null> {
    const { data, error } = await this.db.from("bot_jobs").select("*,inquiries(public_code,ai_consent,trainer_id,category)").eq("id", id).maybeSingle();
    if (error) throw new Error("BOT_READ_FAILED");
    if (!data) return null;
    const inquiry = data.inquiries as { public_code: string; ai_consent: boolean; trainer_id: string; category: string };
    return { ...data, inquiry_code: inquiry.public_code, inquiry_consent: inquiry.ai_consent, inquiry_trainer: inquiry.trainer_id, inquiry_category: inquiry.category } as BotJob;
  }
  async claim(engine: BotEngine, max: number): Promise<BotJob[]> {
    const { data, error } = await this.db.rpc("mg_bot_claim", { p_engine: engine, p_max: max });
    if (error) throw new Error("BOT_CLAIM_FAILED");
    const claimed = data as Array<{ id: string }>;
    const jobs = await Promise.all((claimed ?? []).map((row) => this.get(row.id)));
    return jobs.filter((job): job is BotJob => job !== null);
  }
  answer(args: Record<string, unknown>) { return this.rpc("mg_bot_answer", args); }
  fail(args: Record<string, unknown>) { return this.rpc("mg_bot_fail", args); }
  review(args: Record<string, unknown>) { return this.rpc("mg_bot_review", args); }
  async canReview(recipientId: string, inquiryId: string): Promise<boolean> {
    const [recipient, grant] = await Promise.all([
      this.db.from("trainer_recipients").select("id").eq("id", recipientId).eq("active", true).eq("is_admin", true).maybeSingle(),
      this.db.from("inquiry_access_grants").select("recipient_id").eq("inquiry_id", inquiryId).eq("recipient_id", recipientId).gt("expires_at", new Date().toISOString()).maybeSingle(),
    ]);
    if (recipient.error || grant.error) throw new Error("BOT_REVIEW_AUTH_FAILED");
    return Boolean(recipient.data && grant.data);
  }
  private async rpc(name: string, args: Record<string, unknown>): Promise<BotResult> {
    const { data, error } = await this.db.rpc(name, args);
    if (error || !data) throw new Error("BOT_WRITE_FAILED");
    return data as BotResult;
  }
}

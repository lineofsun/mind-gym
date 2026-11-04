import type { SupabaseClient } from "@supabase/supabase-js";
import type { Encryption } from "../security/crypto.ts";
import { outboxContext } from "../inquiries/service.ts";
import { escapeHtml, inquiryMessage, reminderMessage } from "./messages.ts";
import type { InquiryNotification, TelegramMessage, TelegramTransport } from "./messages.ts";

export interface OutboxRow { id: string; inquiry_id: string | null; recipient_id: string; kind: string; payload_enc: string | null; expires_at: string; lease_token: string; locked_until?: string; delivery_context: string | null }
export interface OutboxStore {
  claim(): Promise<OutboxRow[]>;
  recipient(id: string): Promise<{ chatId: string | number; active: boolean } | null>;
  inquiry(id: string): Promise<{ code: string; answered: boolean } | null>;
  finish(row: OutboxRow, success: boolean, errorCode?: string): Promise<void>;
}

export async function drainOutbox(store: OutboxStore, crypto: Encryption, transport: TelegramTransport, origin: string, now = Date.now()) {
  const rows = await store.claim();
  let sent = 0, failed = 0;
  for (const row of rows) {
    try {
      if (new Date(row.expires_at).getTime() <= now) throw new Error("EXPIRED");
      const recipient = await store.recipient(row.recipient_id);
      if (!recipient?.active) throw new Error("RECIPIENT_UNAVAILABLE");
      let message: TelegramMessage;
      if (row.kind === "bot_alert") {
        const data = JSON.parse(row.delivery_context ?? "{}") as { event?: string; code?: string; count?: number };
        const labels: Record<string, string> = { held: "자동 답변 초안이 관리자 검토를 기다립니다.", needs_human: "자동 답변 실패 · 수동 답변이 필요합니다.", bridge_offline: "브리지 오프라인 · 답변 대기열을 확인해 주세요.", daily_digest: "오늘 자동 게시한 답변 현황입니다." };
        const label = labels[data.event ?? ""];
        if (!label) throw new Error("INVALID_ALERT");
        const url = new URL(data.code ? `/trainer/inquiries/${encodeURIComponent(data.code)}` : "/admin", origin);
        if (url.protocol !== "https:") throw new Error("TELEGRAM_HTTPS_REQUIRED");
        message = { chat_id: recipient.chatId, parse_mode: "HTML", protect_content: true,
          text: `[MIND GYM] ${label}${data.code ? `\n접수번호: ${escapeHtml(data.code)}` : ""}${Number.isSafeInteger(data.count) ? `\n건수: ${data.count}` : ""}`,
          reply_markup: { inline_keyboard: [[{ text: "🔐 검토하기", web_app: { url: url.href } }]] },
        };
      } else if (row.kind === "system") {
        if (!row.payload_enc || !row.delivery_context) throw new Error("INVALID_PAYLOAD");
        const data = crypto.decrypt<{ text: string }>(row.payload_enc, row.delivery_context);
        message = { chat_id: recipient.chatId, parse_mode: "HTML", protect_content: true, text: escapeHtml(data.text) };
      } else {
        const inquiry = row.inquiry_id ? await store.inquiry(row.inquiry_id) : null;
        if (!inquiry) throw new Error("INQUIRY_UNAVAILABLE");
        if (row.kind === "reminder") {
          if (inquiry.answered) { await store.finish(row, true); continue; }
          message = reminderMessage(recipient.chatId, inquiry.code, origin);
        } else {
          if (!row.payload_enc) throw new Error("INVALID_PAYLOAD");
          const data = crypto.decrypt<InquiryNotification>(row.payload_enc, outboxContext(inquiry.code, row.recipient_id));
          if (data.code !== inquiry.code) throw new Error("INVALID_PAYLOAD");
          message = inquiryMessage(recipient.chatId, data, origin);
        }
      }
      if (row.locked_until && new Date(row.locked_until).getTime() <= Date.now() + 20_000) throw new Error("LEASE_EXPIRING");
      await transport.send(message);
      await store.finish(row, true);
      sent++;
    } catch {
      // Deliberately retain neither Telegram responses nor thrown URLs (which contain bot tokens).
      await store.finish(row, false, "DELIVERY_FAILED");
      failed++;
    }
  }
  return { claimed: rows.length, sent, failed };
}

export function supabaseOutbox(db: SupabaseClient): OutboxStore {
  return {
    async claim() {
      const { data, error } = await db.rpc("mg_claim_outbox", { p_limit: 3 });
      if (error) throw new Error("OUTBOX_CLAIM_FAILED");
      return data as OutboxRow[];
    },
    async recipient(id) {
      const { data, error } = await db.from("trainer_recipients").select("active,telegram_chat_id,telegram_user_id").eq("id", id).maybeSingle();
      if (error) throw new Error("OUTBOX_RECIPIENT_FAILED");
      return data?.telegram_chat_id && String(data.telegram_chat_id) === String(data.telegram_user_id) ? { active: data.active, chatId: data.telegram_chat_id } : null;
    },
    async inquiry(id) {
      const { data, error } = await db.from("inquiries").select("public_code,status").eq("id", id).maybeSingle();
      if (error) throw new Error("OUTBOX_INQUIRY_FAILED");
      return data ? { code: data.public_code, answered: ["answered", "closed"].includes(data.status) } : null;
    },
    async finish(row, success, errorCode) {
      const { data, error } = await db.rpc("mg_finish_outbox", { p_id: row.id, p_lease_token: row.lease_token, p_success: success, p_error_code: errorCode ?? null });
      if (error || !data) throw new Error("OUTBOX_ACK_FAILED");
    },
  };
}

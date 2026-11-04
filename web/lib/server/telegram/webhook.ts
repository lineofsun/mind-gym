import { createHash } from "node:crypto";
import type { z } from "zod";
import type { updateSchema } from "./validation.ts";
import type { Encryption } from "../security/crypto.ts";

export interface WebhookStore {
  process(args: { p_update_id: number; p_user_id: number; p_chat_id: number; p_code_hash: string | null; p_payload_enc: string; p_context: string }): Promise<string>;
}
export async function processUpdate(update: z.infer<typeof updateSchema>, store: WebhookStore, crypto: Encryption) {
  const message = update.message;
  if (!message || message.from.is_bot || message.chat.type !== "private" || message.chat.id !== message.from.id) return { ok: true, status: "ignored" };
  const registration = /^\/start(?:@mindgym_alarm_bot)? reg_([A-Za-z0-9_-]{24,64})$/.exec(message.text ?? "");
  const status = /^\/status(?:@mindgym_alarm_bot)?$/.test(message.text ?? "");
  if (!registration && !status) return { ok: true, status: "ignored" };
  const context = `outbox:telegram-update:${update.update_id}`;
  const text = registration ? "MIND GYM 담당자 등록을 완료했습니다. 트레이너 콘솔에서 문의를 확인해 주세요." : "MIND GYM 담당자로 연결되어 있습니다. 트레이너 콘솔에서 답변 대기 목록을 확인해 주세요.";
  const result = await store.process({ p_update_id: update.update_id, p_user_id: message.from.id, p_chat_id: message.chat.id,
    p_code_hash: registration ? createHash("sha256").update(registration[1]).digest("hex") : null,
    p_payload_enc: crypto.encrypt({ text }, context), p_context: context });
  return { ok: true, status: result };
}

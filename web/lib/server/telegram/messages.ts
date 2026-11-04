export interface TelegramMessage {
  chat_id: number | string;
  text: string;
  parse_mode: "HTML";
  protect_content: true;
  reply_markup?: { inline_keyboard: Array<Array<{ text: string; web_app: { url: string } }>> };
}
export interface InquiryNotification { gender?: "male" | "female"; code: string; pin: string; nickname: string; category: string; trainerId: string; createdAt: string }
export function escapeHtml(text: string) { return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;"); }
export function inquiryMessage(chatId: number | string, data: InquiryNotification, origin: string): TelegramMessage {
  if (!/^\d{4,6}$/.test(data.pin)) throw new Error("INVALID_PIN_PAYLOAD");
  const url = new URL(`/trainer/inquiries/${encodeURIComponent(data.code)}`, origin);
  if (url.protocol !== "https:") throw new Error("TELEGRAM_HTTPS_REQUIRED");
  const labels: Record<string,string> = { exercise: "운동법", diet: "식단", pain: "통증/부상", other: "기타", cardio: "유산소" };
  return { chat_id: chatId, parse_mode: "HTML", protect_content: true,
    text: `🏋️ [MIND GYM] 새 고민이 접수됐어요\n담당: ${escapeHtml(data.trainerId)}\n접수번호: ${escapeHtml(data.code)}\n닉네임: ${escapeHtml(data.nickname)} · 분류: ${escapeHtml(labels[data.category] ?? data.category)}${data.gender === "male" ? "\n성별: 남성" : data.gender === "female" ? "\n성별: 여성" : ""}\n접수: ${escapeHtml(new Date(data.createdAt).toLocaleString("ko-KR", { timeZone: "Asia/Seoul" }))}\n열람 비밀번호: <tg-spoiler>${data.pin}</tg-spoiler>`,
    reply_markup: { inline_keyboard: [[{ text: "🔐 열람·답변하기", web_app: { url: url.href } }]] },
  };
}
export function reminderMessage(chatId: number | string, code: string, origin: string): TelegramMessage {
  const url = new URL(`/trainer/inquiries/${encodeURIComponent(code)}`, origin);
  if (url.protocol !== "https:") throw new Error("TELEGRAM_HTTPS_REQUIRED");
  return { chat_id: chatId, parse_mode: "HTML", protect_content: true,
    text: `[MIND GYM] 48시간 답변 대기 중인 접수가 있습니다.\n접수번호: ${escapeHtml(code)}\n열람 PIN은 최초 1:1 알림을 확인해 주세요.`,
    reply_markup: { inline_keyboard: [[{ text: "🔐 열람·답변하기", web_app: { url: url.href } }]] },
  };
}

export interface TelegramTransport { send(message: TelegramMessage): Promise<void> }
export class DisabledTelegramTransport implements TelegramTransport {
  async send(): Promise<void> { throw new Error("TELEGRAM_DELIVERY_DISABLED"); }
}
export function telegramTransport(token: string, approved: boolean, fetcher: typeof fetch = fetch): TelegramTransport {
  if (!approved) return new DisabledTelegramTransport();
  return { async send(message) {
    const response = await fetcher(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(message), signal: AbortSignal.timeout(15_000),
    });
    const result = await response.json() as { ok?: boolean };
    if (!response.ok || result.ok !== true) throw new Error("TELEGRAM_DELIVERY_FAILED");
  } };
}

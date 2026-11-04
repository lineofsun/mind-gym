import { createHmac } from "node:crypto";
import { z } from "zod";
import { ApiError, equalSecret } from "../http.ts";

const telegramUser = z.object({ id: z.number().int().positive().safe(), is_bot: z.boolean().optional() });
export function validateInitData(raw: string, token: string, now = Date.now()): { id: number } {
  if (!token || raw.length > 16_384) throw new ApiError("UNAUTHENTICATED", "텔레그램 인증을 다시 시작해 주세요.", 401);
  const params = new URLSearchParams(raw);
  const seen = new Set<string>();
  for (const key of params.keys()) {
    if (seen.has(key)) throw new ApiError("UNAUTHENTICATED", "중복된 인증 필드입니다.", 401);
    seen.add(key);
  }
  const received = params.get("hash") ?? "";
  if (!/^[a-f0-9]{64}$/i.test(received)) throw new ApiError("UNAUTHENTICATED", "텔레그램 인증이 유효하지 않습니다.", 401);
  params.delete("hash");
  const checkString = Array.from(params.entries()).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([key, value]) => `${key}=${value}`).join("\n");
  const secret = createHmac("sha256", "WebAppData").update(token).digest();
  const expected = createHmac("sha256", secret).update(checkString).digest("hex");
  if (!equalSecret(received.toLowerCase(), expected)) throw new ApiError("UNAUTHENTICATED", "텔레그램 인증이 유효하지 않습니다.", 401);
  const dateString = params.get("auth_date") ?? "";
  const seconds = Number(dateString);
  const age = Math.floor(now / 1000) - seconds;
  if (!/^\d+$/.test(dateString) || !Number.isSafeInteger(seconds) || age < 0 || age > 3600) {
    throw new ApiError("UNAUTHENTICATED", "텔레그램 인증 시간이 만료되었습니다.", 401);
  }
  try {
    const user = telegramUser.parse(JSON.parse(params.get("user") ?? "null"));
    if (user.is_bot) throw new Error("BOT_NOT_ALLOWED");
    return { id: user.id };
  } catch { throw new ApiError("UNAUTHENTICATED", "텔레그램 사용자 정보를 확인할 수 없습니다.", 401); }
}

export function validateWebhookSecret(actual: string | null, expected: string) {
  if (!expected || !actual || !equalSecret(actual, expected)) throw new ApiError("UNAUTHENTICATED", "웹훅 인증이 필요합니다.", 401);
}

export const updateSchema = z.object({
  update_id: z.number().int().nonnegative().safe(),
  message: z.object({
    from: telegramUser,
    chat: z.object({ id: z.number().int().safe(), type: z.string() }),
    text: z.string().max(4096).optional(),
  }).optional(),
});

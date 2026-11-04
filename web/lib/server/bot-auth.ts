import { createHash } from "node:crypto";
import { ApiError, equalSecret } from "./http.ts";
import { requiredEnv } from "./config.ts";
import { adminDb, rateLimit } from "./supabase.ts";

export interface BotToken { id: string; hash: string; scopes: string[] }
export function authenticateBotToken(header: string | null, tokens: BotToken[]): BotToken {
  const match = /^Bearer ([A-Za-z0-9_-]{32,256})$/.exec(header ?? "");
  if (!match) throw new ApiError("UNAUTHENTICATED", "브리지 인증이 필요합니다.", 401);
  const hash = createHash("sha256").update(match[1]).digest("hex");
  const token = tokens.find((item) => /^[a-f0-9]{64}$/.test(item.hash) && equalSecret(hash,item.hash));
  if (!token) throw new ApiError("UNAUTHENTICATED", "브리지 인증이 유효하지 않습니다.", 401);
  if (!token.scopes.includes("bot:jobs")) throw new ApiError("FORBIDDEN", "브리지 작업 권한이 없습니다.", 403);
  return token;
}

export async function withBotToken(request: Request, operation: string, work: (tokenId: string) => Promise<unknown>) {
  let tokenId: string | null = null;
  let success = false;
  try {
    const configured = JSON.parse(requiredEnv("BOT_API_TOKENS")) as unknown;
    if (!Array.isArray(configured) || !configured.length || !configured.every((item) => item && typeof item.id === "string" && typeof item.hash === "string" && Array.isArray(item.scopes))) throw new Error("BOT_TOKENS_NOT_CONFIGURED");
    const token = authenticateBotToken(request.headers.get("authorization"), configured as BotToken[]);
    tokenId = token.id;
    await rateLimit(`bot:${tokenId}`, 120, 60);
    const value = await work(tokenId);
    success = true;
    return value;
  } finally {
    const { error } = await adminDb().from("bot_api_audit").insert({ token_id: tokenId, operation, success });
    if (error) throw new Error("BOT_AUDIT_FAILED");
  }
}

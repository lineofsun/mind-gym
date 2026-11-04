import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";
import { requiredEnv } from "./config.ts";
import { ApiError, privateKey, requestIpKey } from "./http.ts";
import { adminDb, rateLimit } from "./supabase.ts";
import { hashSecret, verifySecret } from "./security/password.ts";
import { validateInitData } from "./telegram/validation.ts";

const cookieName = "mg_trainer_session";
const tokenHash = (value: string) => createHash("sha256").update(value).digest("hex");
export const trainerLoginSchema = z.union([
  z.object({ initData: z.string().min(1).max(16_384) }),
  z.object({ trainerId: z.string().min(1).max(80), password: z.string().min(8).max(128) }),
]);
export interface TrainerSession { recipientId: string; trainerId: string; displayName: string; isAdmin: boolean }
export async function getTrainerSession(): Promise<TrainerSession | null> {
  const raw = (await cookies()).get(cookieName)?.value;
  if (!raw || !/^[A-Za-z0-9_-]{43}$/.test(raw)) return null;
  const db = adminDb();
  const { data: session, error } = await db.from("mg_trainer_sessions").select("recipient_id").eq("token_hash", tokenHash(raw)).gt("expires_at", new Date().toISOString()).maybeSingle();
  if (error) throw new Error("SESSION_LOOKUP_FAILED");
  if (!session) return null;
  const { data, error: recipientError } = await db.from("trainer_recipients").select("id,trainer_id,display_name,is_admin").eq("id", session.recipient_id).eq("active", true).maybeSingle();
  if (recipientError) throw new Error("RECIPIENT_LOOKUP_FAILED");
  return data ? { recipientId: data.id, trainerId: data.trainer_id, displayName: data.display_name, isAdmin: data.is_admin } : null;
}
export async function requireTrainer(): Promise<TrainerSession> {
  const session = await getTrainerSession();
  if (!session) throw new ApiError("UNAUTHENTICATED", "트레이너 로그인이 필요합니다.", 401);
  return session;
}
export async function createTrainerSession(request: Request, input: z.infer<typeof trainerLoginSchema>) {
  await rateLimit(`trainer:${requestIpKey(request)}`, 10, 900);
  const db = adminDb();
  let recipientId: string;
  if ("initData" in input) {
    const { id } = validateInitData(input.initData, requiredEnv("TELEGRAM_BOT_TOKEN"));
    const { data, error } = await db.from("trainer_recipients").select("id").eq("telegram_user_id", id).eq("active", true).maybeSingle();
    if (error) throw new Error("RECIPIENT_LOOKUP_FAILED");
    if (!data) throw new ApiError("FORBIDDEN", "등록된 담당자만 사용할 수 있습니다.", 403);
    recipientId = data.id;
  } else {
    await rateLimit(`trainer:${privateKey("trainer", input.trainerId.toLowerCase())}`, 10, 900);
    const { data, error } = await db.from("trainer_recipients").select("id,web_password_hash").eq("web_login", input.trainerId).eq("active", true).maybeSingle();
    if (error) throw new Error("RECIPIENT_LOOKUP_FAILED");
    const valid = data?.web_password_hash ? await verifySecret(input.password, data.web_password_hash) : (await hashSecret(input.password), false);
    if (!valid || !data) throw new ApiError("INVALID_CREDENTIALS", "트레이너 ID 또는 비밀번호를 확인해 주세요.", 401);
    recipientId = data.id;
  }
  await destroyTrainerSession();
  const token = randomBytes(32).toString("base64url");
  const { error } = await db.from("mg_trainer_sessions").insert({ token_hash: tokenHash(token), recipient_id: recipientId, expires_at: new Date(Date.now() + 3600_000).toISOString() });
  if (error) throw new Error("SESSION_CREATE_FAILED");
  (await cookies()).set(cookieName, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 3600 });
  return { authenticated: true, ...(await requireTrainer()) };
}
export async function destroyTrainerSession() {
  const jar = await cookies();
  const token = jar.get(cookieName)?.value;
  if (token) {
    const { error } = await adminDb().from("mg_trainer_sessions").delete().eq("token_hash", tokenHash(token));
    if (error) throw new Error("SESSION_DELETE_FAILED");
  }
  jar.set(cookieName, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0 });
}

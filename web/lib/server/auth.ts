import { randomBytes, randomUUID } from "node:crypto";
import { z } from "zod";
import { requiredEnv } from "./config.ts";
import { ApiError, privateKey, requestIpKey } from "./http.ts";
import { adminDb, rateLimit, visitorDb } from "./supabase.ts";
import { hashSecret, verifySecret } from "./security/password.ts";

const nickname = z.string().trim().transform((value) => value.normalize("NFKC")).pipe(z.string().regex(/^[가-힣a-zA-Z0-9]{2,12}$/));
export const credentialsSchema = z.object({ nickname, password: z.string().min(8).max(128) });
export const signupSchema = credentialsSchema.extend({ gender: z.enum(["male", "female"]), age14Confirmed: z.literal(true), turnstileToken: z.string().max(4096).optional() });
export const recoverSchema = z.object({ nickname, recoveryCode: z.string().length(12), password: z.string().min(8).max(128) });

export function normalizeNickname(value: string) { return nickname.parse(value).toLowerCase(); }
export function syntheticEmail(domain: string, id: string = randomUUID()): string {
  if (!/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(domain)) throw new Error("AUTH_DOMAIN_INVALID");
  return `u_${id}@${domain.toLowerCase()}`;
}

export async function verifyTurnstile(token: string | undefined, fetcher: typeof fetch = fetch) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  if (!secret && !siteKey) return;
  if (!secret || !siteKey) throw new Error("TURNSTILE_NOT_CONFIGURED");
  if (!token) throw new ApiError("VALIDATION", "가입 확인을 완료해 주세요.");
  const result = await fetcher("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST", body: new URLSearchParams({ secret, response: token }), signal: AbortSignal.timeout(10_000),
  });
  const data = await result.json() as { success?: boolean; hostname?: string };
  if (!result.ok || data.success !== true || data.hostname !== new URL(requiredEnv("APP_URL")).hostname) {
    throw new ApiError("VALIDATION", "가입 확인을 다시 해 주세요.");
  }
}

export async function signup(request: Request, input: z.infer<typeof signupSchema>) {
  await rateLimit(`signup:${requestIpKey(request)}`, 5, 3600);
  if (/시발|씨발|병신|개새끼|fuck|shit/i.test(input.nickname)) throw new ApiError("VALIDATION", "다른 닉네임을 사용해 주세요.");
  await verifyTurnstile(input.turnstileToken);
  const admin = adminDb();
  const email = syntheticEmail(requiredEnv("AUTH_EMAIL_DOMAIN"));
  const recoveryCode = randomBytes(9).toString("base64url");
  const recoveryHash = await hashSecret(recoveryCode);
  const { data, error } = await admin.auth.admin.createUser({ email, password: input.password, email_confirm: true });
  if (error || !data.user) throw new ApiError("UNAVAILABLE", "가입을 완료하지 못했습니다.", 503);
  const { error: profileError } = await admin.rpc("mg_complete_signup", {
    p_user_id: data.user.id, p_nickname: input.nickname, p_nickname_key: normalizeNickname(input.nickname),
    p_gender: input.gender, p_email: email, p_recovery_hash: recoveryHash,
  });
  if (profileError) {
    await admin.auth.admin.deleteUser(data.user.id);
    if (profileError.code === "23505") throw new ApiError("NICKNAME_TAKEN", "이미 사용 중인 닉네임입니다.", 409);
    throw new Error("PROFILE_CREATE_FAILED");
  }
  const db = await visitorDb();
  const signed = await db.auth.signInWithPassword({ email, password: input.password });
  return { id: data.user.id, nickname: input.nickname, gender: input.gender, recoveryCode, authenticated: !signed.error };
}

async function loginLimit(request: Request, name: string, scope: string) {
  await rateLimit(`${scope}:${requestIpKey(request)}`, 10, 900);
  await rateLimit(`${scope}:${privateKey("nickname", normalizeNickname(name))}`, 10, 900);
}

export async function login(request: Request, input: z.infer<typeof credentialsSchema>) {
  await loginLimit(request, input.nickname, "login");
  const admin = adminDb();
  const { data, error } = await admin.from("mg_auth_credentials").select("email,user_id").eq("nickname_key", normalizeNickname(input.nickname)).maybeSingle();
  if (error) throw new Error("AUTH_LOOKUP_FAILED");
  const db = await visitorDb();
  // Unknown names still execute Auth's password verifier; its email remains synthetic.
  const result = await db.auth.signInWithPassword({ email: data?.email ?? syntheticEmail(requiredEnv("AUTH_EMAIL_DOMAIN")), password: input.password });
  if (result.error || !result.data.user || !data) throw new ApiError("INVALID_CREDENTIALS", "닉네임 또는 비밀번호를 확인해 주세요.", 401);
  return await visitorProfile(result.data.user.id);
}

export async function visitorProfile(userId: string) {
  const { data, error } = await adminDb().from("profiles").select("id,nickname,gender").eq("id", userId).single();
  if (error) throw new Error("PROFILE_NOT_FOUND");
  return data;
}

export async function recover(request: Request, input: z.infer<typeof recoverSchema>) {
  await loginLimit(request, input.nickname, "recover");
  const admin = adminDb();
  const { data, error } = await admin.from("mg_auth_credentials").select("user_id,recovery_code_hash").eq("nickname_key", normalizeNickname(input.nickname)).maybeSingle();
  if (error) throw new Error("AUTH_LOOKUP_FAILED");
  const valid = data ? await verifySecret(input.recoveryCode, data.recovery_code_hash) : (await hashSecret(input.recoveryCode), false);
  if (!valid || !data) throw new ApiError("INVALID_CREDENTIALS", "닉네임 또는 복구 코드를 확인해 주세요.", 401);
  const recoveryCode = randomBytes(9).toString("base64url");
  const nextHash = await hashSecret(recoveryCode);
  const changed = await admin.from("mg_auth_credentials").update({ recovery_code_hash: nextHash }).eq("user_id", data.user_id).eq("recovery_code_hash", data.recovery_code_hash).select("user_id");
  if (changed.error || !changed.data?.length) throw new ApiError("INVALID_CREDENTIALS", "이미 사용된 복구 코드입니다.", 401);
  const updated = await admin.auth.admin.updateUserById(data.user_id, { password: input.password });
  if (updated.error) {
    await admin.from("mg_auth_credentials").update({ recovery_code_hash: data.recovery_code_hash }).eq("user_id", data.user_id).eq("recovery_code_hash", nextHash);
    throw new Error("PASSWORD_UPDATE_FAILED");
  }
  return { recovered: true, recoveryCode };
}

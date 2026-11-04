import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { appOrigin, requiredEnv } from "./config.ts";

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  constructor(code: string, message: string, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export function equalSecret(actual: string, expected: string): boolean {
  const a = Buffer.from(actual), b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function requireSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== appOrigin()) throw new ApiError("FORBIDDEN", "요청 출처를 확인할 수 없습니다.", 403);
}

export async function body<T>(request: Request, schema: z.ZodType<T>, maxBytes = 32_768): Promise<T> {
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    throw new ApiError("VALIDATION", "JSON 요청이 필요합니다.");
  }
  if (Number(request.headers.get("content-length")) > maxBytes) throw new ApiError("VALIDATION", "요청이 너무 큽니다.", 413);
  const reader = request.body?.getReader();
  if (!reader) throw new ApiError("VALIDATION", "요청이 비어 있습니다.");
  let size = 0;
  const chunks: Uint8Array[] = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) { await reader.cancel(); throw new ApiError("VALIDATION", "요청이 너무 큽니다.", 413); }
    chunks.push(value);
  }
  try { return schema.parse(JSON.parse(Buffer.concat(chunks).toString("utf8"))); }
  catch { throw new ApiError("VALIDATION", "입력 값을 확인해 주세요."); }
}

export async function respond(work: () => Promise<unknown>): Promise<Response> {
  const headers = { "Cache-Control": "no-store, private", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" };
  try { return Response.json(await work(), { headers }); }
  catch (error) {
    if (error instanceof ApiError) return Response.json({ error: { code: error.code, message: error.message } }, { status: error.status, headers });
    // Only explicitly typed domain errors cross the boundary; no DB/secret exception logging.
    if (error instanceof Error && "code" in error && typeof error.code === "string") {
      const allowed = ["VALIDATION", "NOT_FOUND", "FORBIDDEN", "UNAUTHENTICATED", "PIN_INVALID", "PIN_LOCKED", "RATE_LIMITED", "CLAIMED", "CLAIM_CONFLICT", "PIN_REQUIRED", "ALREADY_ANSWERED", "NO_RECIPIENT", "LEASE_CONFLICT", "HELD", "DAILY_LIMIT", "BOT_INELIGIBLE", "EDIT_REQUIRED", "STATE_CONFLICT", "CANCELLED"];
      if (allowed.includes(error.code)) {
        const details = error as Error & { code: string; status?: number; attemptsRemaining?: number; lockedUntil?: string };
        const status = details.status && details.status >= 400 && details.status <= 503 ? details.status : error.code === "NOT_FOUND" ? 404 : error.code === "FORBIDDEN" ? 403 : ["PIN_LOCKED", "RATE_LIMITED"].includes(error.code) ? 429 : 400;
        return Response.json({ error: { code: details.code, message: details.message, attemptsRemaining: details.attemptsRemaining, lockedUntil: details.lockedUntil } }, { status, headers });
      }
    }
    return Response.json({ error: { code: "UNAVAILABLE", message: "서비스 연결을 확인한 뒤 다시 시도해 주세요." } }, { status: 503, headers });
  }
}

export function privateKey(scope: string, value: string): string {
  return createHmac("sha256", requiredEnv("RATE_LIMIT_SECRET")).update(`${scope}:${value}`).digest("hex");
}

export function requestIpKey(request: Request): string {
  // Only Vercel's overwritten header is trusted. Local callers share a conservative bucket.
  const ip = process.env.VERCEL === "1" ? request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ?? "unknown" : "local";
  return privateKey("ip", ip);
}

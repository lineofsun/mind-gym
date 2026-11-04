import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { requiredEnv } from "./config.ts";
import { ApiError } from "./http.ts";

export function adminDb() {
  return createClient(requiredEnv("NEXT_PUBLIC_SUPABASE_URL"), requiredEnv("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

export async function visitorDb() {
  const jar = await cookies();
  return createServerClient(requiredEnv("NEXT_PUBLIC_SUPABASE_URL"), requiredEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY"), {
    cookieOptions: { sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" },
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (values) => { for (const { name, value, options } of values) jar.set(name, value, options); },
    },
  });
}

export async function requireVisitor() {
  const db = await visitorDb();
  const { data, error } = await db.auth.getUser();
  if (error || !data.user) throw new ApiError("UNAUTHENTICATED", "먼저 로그인해 주세요.", 401);
  return { user: data.user, db };
}

export async function rateLimit(key: string, max: number, seconds: number) {
  const { data, error } = await adminDb().rpc("mg_take_rate_limit", { p_key: key, p_max: max, p_seconds: seconds });
  if (error) throw new Error("RATE_LIMIT_UNAVAILABLE");
  if (!data) throw new ApiError("RATE_LIMITED", "잠시 후 다시 시도해 주세요.", 429);
}

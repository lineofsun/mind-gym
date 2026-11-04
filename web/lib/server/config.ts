/** Server-only configuration. Never import this module from a client component. */
export function requiredEnv(name: string): string {
  if (typeof window !== "undefined") throw new Error("서버 전용 모듈입니다.");
  const value = process.env[name]?.trim();
  if (!value) throw new Error("BACKEND_NOT_CONFIGURED");
  return value;
}

export function appOrigin(): string {
  const url = new URL(requiredEnv("APP_URL"));
  if (url.protocol !== "https:" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") {
    throw new Error("BACKEND_NOT_CONFIGURED");
  }
  return url.origin;
}

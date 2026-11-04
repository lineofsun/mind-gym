// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { ApiError, body, requestIpKey, requireSameOrigin, respond } from "../../lib/server/http.ts";
import { normalizeNickname, syntheticEmail, verifyTurnstile } from "../../lib/server/auth.ts";

afterEach(() => vi.unstubAllEnvs());
describe("인증 입력과 HTTP 경계", () => {
  it("닉네임을 정규화하고 합성 이메일에 닉네임을 넣지 않는다", () => {
    expect(normalizeNickname(" AbC12 ")).toBe("abc12");
    expect(syntheticEmail("users.example.test","uuid")).toBe("u_uuid@users.example.test");
    expect(() => syntheticEmail("invalid@domain")).toThrow();
    expect(() => normalizeNickname("bad name")).toThrow();
  });
  it("출처가 없거나 다른 상태 변경 요청을 거절한다", () => {
    vi.stubEnv("APP_URL","https://mindgym.test");
    expect(() => requireSameOrigin(new Request("https://mindgym.test/api"))).toThrow();
    expect(() => requireSameOrigin(new Request("https://mindgym.test/api",{headers:{origin:"https://evil.test"}}))).toThrow();
    expect(() => requireSameOrigin(new Request("https://mindgym.test/api",{headers:{origin:"https://mindgym.test"}}))).not.toThrow();
  });
  it("위조 IP 헤더는 로컬 rate-limit 키를 바꾸지 않는다", () => {
    vi.stubEnv("RATE_LIMIT_SECRET","unit-test-secret"); vi.stubEnv("VERCEL","");
    expect(requestIpKey(new Request("https://mindgym.test",{headers:{"x-forwarded-for":"a"}}))).toBe(requestIpKey(new Request("https://mindgym.test",{headers:{"x-forwarded-for":"b"}})));
  });
  it("Turnstile은 키 없을 때 호출하지 않고, 불완전 설정·잘못된 hostname은 거절한다", async () => {
    vi.stubEnv("TURNSTILE_SECRET_KEY",""); vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY","");
    const fetcher = vi.fn();
    await verifyTurnstile(undefined,fetcher); expect(fetcher).not.toHaveBeenCalled();
    vi.stubEnv("TURNSTILE_SECRET_KEY","test-secret");
    await expect(verifyTurnstile("token",fetcher)).rejects.toThrow("NOT_CONFIGURED");
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY","test-site"); vi.stubEnv("APP_URL","https://mindgym.test");
    fetcher.mockResolvedValue(Response.json({success:true,hostname:"evil.test"}));
    await expect(verifyTurnstile("token",fetcher)).rejects.toThrow();
  });
  it("JSON 크기·타입 검증과 비밀 예외 마스킹", async () => {
    await expect(body(new Request("https://mindgym.test",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:"x".repeat(33000)})}),z.object({name:z.string()}))).rejects.toThrow();
    const failure = await respond(async () => { throw new Error("sensitive-bot-token"); });
    expect(failure.status).toBe(503); expect(await failure.text()).not.toContain("sensitive");
    const denied = await respond(async () => { throw new ApiError("FORBIDDEN","거절",403); });
    expect(denied.status).toBe(403); expect(denied.headers.get("Cache-Control")).toContain("no-store");
  });
});

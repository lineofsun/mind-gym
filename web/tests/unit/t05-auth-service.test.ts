// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createUser: vi.fn(), deleteUser: vi.fn(), updateUserById: vi.fn(),
  rpc: vi.fn(), from: vi.fn(), signInWithPassword: vi.fn(), rateLimit: vi.fn(),
  hashSecret: vi.fn(), verifySecret: vi.fn(),
}));
vi.mock("../../lib/server/supabase.ts", () => ({
  adminDb: () => ({ auth: { admin: { createUser: mocks.createUser, deleteUser: mocks.deleteUser, updateUserById: mocks.updateUserById } }, rpc: mocks.rpc, from: mocks.from }),
  visitorDb: async () => ({ auth: { signInWithPassword: mocks.signInWithPassword } }),
  rateLimit: mocks.rateLimit,
}));
vi.mock("../../lib/server/security/password.ts", () => ({ hashSecret: mocks.hashSecret, verifySecret: mocks.verifySecret }));
import { login, recover, signup } from "../../lib/server/auth.ts";
import { ApiError } from "../../lib/server/http.ts";

const userId = "10000000-0000-4000-8000-000000000001";
const credentials = { nickname: "Tester", password: "example-password" };
const signupInput = { ...credentials, gender: "male" as const, age14Confirmed: true as const };
const request = () => new Request("https://mindgym.test/api/auth/signup", { method: "POST", headers: { origin: "https://mindgym.test" } });
const oldCode = "ABCD1234WXYZ";
const oldHash = `test-hash:${oldCode}`;

function query(data: unknown, error: unknown = null) {
  const result = { data, error };
  return {
    select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), update: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn().mockResolvedValue(result), single: vi.fn().mockResolvedValue(result),
    then: (resolve: (value: typeof result) => unknown) => Promise.resolve(result).then(resolve),
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("AUTH_EMAIL_DOMAIN", "users.mindgym.test");
  vi.stubEnv("RATE_LIMIT_SECRET", "unit-test-rate-limit-secret");
  vi.stubEnv("APP_URL", "https://mindgym.test");
  vi.stubEnv("VERCEL", "");
  vi.stubEnv("TURNSTILE_SECRET_KEY", "");
  vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "");
  mocks.rateLimit.mockResolvedValue(undefined);
  mocks.hashSecret.mockImplementation(async (value: string) => `test-hash:${value}`);
  mocks.verifySecret.mockImplementation(async (value: string, encoded: string) => encoded === `test-hash:${value}`);
  mocks.createUser.mockResolvedValue({ data: { user: { id: userId } }, error: null });
  mocks.deleteUser.mockResolvedValue({ data: {}, error: null });
  mocks.updateUserById.mockResolvedValue({ data: { user: { id: userId } }, error: null });
  mocks.rpc.mockResolvedValue({ data: null, error: null });
  mocks.signInWithPassword.mockResolvedValue({ data: { user: { id: userId } }, error: null });
});
afterEach(() => { vi.unstubAllEnvs(); });

describe("T05 가입 서비스 — Supabase Admin 및 SSR 목", () => {
  it("합성 이메일 자동확인·복구 해시 저장·쿠키 세션 로그인으로 가입한다", async () => {
    const result = await signup(request(), signupInput);
    expect(result).toMatchObject({ id: userId, nickname: "Tester", gender: "male", authenticated: true });
    expect(result.recoveryCode).toMatch(/^[A-Za-z\d_-]{12}$/);
    const creation = mocks.createUser.mock.calls[0][0];
    expect(creation).toMatchObject({ email_confirm: true, password: credentials.password });
    expect(creation.email).toMatch(/^u_[a-f\d-]{36}@users\.mindgym\.test$/);
    expect(creation.email).not.toContain("Tester");
    expect(mocks.rpc).toHaveBeenCalledWith("mg_complete_signup", {
      p_user_id: userId, p_nickname: "Tester", p_nickname_key: "tester", p_gender: "male", p_email: creation.email, p_recovery_hash: `test-hash:${result.recoveryCode}`,
    });
    expect(mocks.signInWithPassword).toHaveBeenCalledWith({ email: creation.email, password: credentials.password });
    expect(mocks.rateLimit).toHaveBeenCalledWith(expect.stringMatching(/^signup:[a-f\d]{64}$/), 5, 3600);
    expect(mocks.deleteUser).not.toHaveBeenCalled();
  });

  it.each([
    ["23505", "NICKNAME_TAKEN"], ["XX000", undefined],
  ])("프로필 저장 실패 %s는 생성한 Auth 계정을 정리한다", async (dbCode, apiCode) => {
    mocks.rpc.mockResolvedValue({ data: null, error: { code: dbCode } });
    const work = signup(request(), signupInput);
    if (apiCode) await expect(work).rejects.toMatchObject({ code: apiCode });
    else await expect(work).rejects.toThrow("PROFILE_CREATE_FAILED");
    expect(mocks.deleteUser).toHaveBeenCalledExactlyOnceWith(userId);
    expect(mocks.signInWithPassword).not.toHaveBeenCalled();
  });

  it("가입 후 자동 로그인 실패에도 최초 복구 코드를 반환한다", async () => {
    mocks.signInWithPassword.mockResolvedValue({ data: { user: null }, error: { message: "temporary unavailable" } });
    const result = await signup(request(), signupInput);
    expect(result.authenticated).toBe(false);
    expect(result.recoveryCode).toHaveLength(12);
    expect(mocks.hashSecret).toHaveBeenCalledWith(result.recoveryCode);
    expect(mocks.deleteUser).not.toHaveBeenCalled();
  });

  it("가입 한도 초과 시 Auth 생성과 해싱 이전에 중단한다", async () => {
    mocks.rateLimit.mockRejectedValueOnce(new ApiError("RATE_LIMITED", "잠시 후 다시 시도해 주세요.", 429));
    await expect(signup(request(), signupInput)).rejects.toMatchObject({ code: "RATE_LIMITED" });
    expect(mocks.createUser).not.toHaveBeenCalled();
    expect(mocks.hashSecret).not.toHaveBeenCalled();
  });
});

describe("T05 로그인 서비스", () => {
  it("IP·정규화 닉네임 한도를 모두 적용하고 확인된 본인 프로필을 반환한다", async () => {
    const lookup = query({ user_id: userId, email: "u_known@users.mindgym.test" });
    const profile = query({ id: userId, nickname: "Tester", gender: "male" });
    mocks.from.mockReturnValueOnce(lookup).mockReturnValueOnce(profile);
    expect(await login(request(), credentials)).toEqual({ id: userId, nickname: "Tester", gender: "male" });
    expect(mocks.rateLimit).toHaveBeenCalledTimes(2);
    for (const call of mocks.rateLimit.mock.calls) expect(call).toEqual([expect.stringMatching(/^login:[a-f\d]{64}$/), 10, 900]);
    expect(mocks.rateLimit.mock.calls[0][0]).not.toBe(mocks.rateLimit.mock.calls[1][0]);
    expect(lookup.eq).toHaveBeenCalledWith("nickname_key", "tester");
    expect(profile.eq).toHaveBeenCalledWith("id", userId);
  });

  it("없는 닉네임과 비밀번호 오류를 동일한 일반 오류로 응답한다", async () => {
    mocks.from.mockReturnValueOnce(query(null)).mockReturnValueOnce(query({ user_id: userId, email: "u_known@users.mindgym.test" }));
    mocks.signInWithPassword.mockResolvedValue({ data: { user: null }, error: { message: "do not expose provider detail" } });
    const unknown = await login(request(), credentials).catch((error: unknown) => error);
    const wrongPassword = await login(request(), credentials).catch((error: unknown) => error);
    expect(unknown).toMatchObject({ code: "INVALID_CREDENTIALS", message: "닉네임 또는 비밀번호를 확인해 주세요.", status: 401 });
    expect(wrongPassword).toMatchObject({ code: "INVALID_CREDENTIALS", message: "닉네임 또는 비밀번호를 확인해 주세요.", status: 401 });
    expect(mocks.signInWithPassword).toHaveBeenCalledTimes(2);
    expect(mocks.signInWithPassword.mock.calls[0][0].email).toMatch(/^u_[a-f\d-]{36}@users\.mindgym\.test$/);
  });
});

describe("T05 복구 코드 교체", () => {
  it("기존 해시를 조건으로 한 번만 교체하고 새 복구 코드를 반환한다", async () => {
    const lookup = query({ user_id: userId, recovery_code_hash: oldHash });
    const compareAndSet = query([{ user_id: userId }]);
    mocks.from.mockReturnValueOnce(lookup).mockReturnValueOnce(compareAndSet);
    const result = await recover(request(), { ...credentials, recoveryCode: oldCode });
    expect(result.recovered).toBe(true);
    expect(result.recoveryCode).toHaveLength(12);
    expect(result.recoveryCode).not.toBe(oldCode);
    expect(compareAndSet.update).toHaveBeenCalledWith({ recovery_code_hash: `test-hash:${result.recoveryCode}` });
    expect(compareAndSet.eq).toHaveBeenCalledWith("user_id", userId);
    expect(compareAndSet.eq).toHaveBeenCalledWith("recovery_code_hash", oldHash);
    expect(mocks.updateUserById).toHaveBeenCalledExactlyOnceWith(userId, { password: credentials.password });
    mocks.from.mockReturnValueOnce(query({ user_id: userId, recovery_code_hash: `test-hash:${result.recoveryCode}` }));
    await expect(recover(request(), { ...credentials, recoveryCode: oldCode })).rejects.toMatchObject({ code: "INVALID_CREDENTIALS" });
    expect(mocks.updateUserById).toHaveBeenCalledTimes(1);
  });

  it("동시 복구 경쟁에서 CAS 갱신이 실패하면 Auth 암호를 변경하지 않는다", async () => {
    mocks.from.mockReturnValueOnce(query({ user_id: userId, recovery_code_hash: oldHash })).mockReturnValueOnce(query([]));
    await expect(recover(request(), { ...credentials, recoveryCode: oldCode })).rejects.toMatchObject({ code: "INVALID_CREDENTIALS", message: "이미 사용된 복구 코드입니다." });
    expect(mocks.updateUserById).not.toHaveBeenCalled();
  });

  it("Admin 암호 변경 실패 시 새 해시에 일치하는 행만 이전 복구 코드로 되돌린다", async () => {
    const rollback = query(null);
    mocks.from.mockReturnValueOnce(query({ user_id: userId, recovery_code_hash: oldHash })).mockReturnValueOnce(query([{ user_id: userId }])).mockReturnValueOnce(rollback);
    mocks.updateUserById.mockResolvedValue({ data: { user: null }, error: { message: "temporary unavailable" } });
    await expect(recover(request(), { ...credentials, recoveryCode: oldCode })).rejects.toThrow("PASSWORD_UPDATE_FAILED");
    expect(rollback.update).toHaveBeenCalledWith({ recovery_code_hash: oldHash });
    expect(rollback.eq).toHaveBeenCalledWith("user_id", userId);
    expect(rollback.eq).toHaveBeenCalledWith("recovery_code_hash", `test-hash:${mocks.hashSecret.mock.calls[0][0]}`);
  });
});

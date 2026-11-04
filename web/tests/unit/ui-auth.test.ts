import { beforeEach, expect, it, vi } from "vitest";
import { webcrypto } from "node:crypto";
import {
  MockAuthClient,
  validateCredentials,
} from "@/app/(marketing)/auth-client";
beforeEach(() => vi.stubGlobal("crypto", webcrypto));
function setup() {
  const entries = new Map<string, string>();
  return {
    entries,
    auth: new MockAuthClient({
      getItem: (k) => entries.get(k) ?? null,
      setItem: (k, v) => {
        entries.set(k, v);
      },
    }),
  };
}
it("닉네임 규칙과 비밀번호 길이를 검증한다", () => {
  expect(() =>
    validateCredentials({ nickname: "가", password: "12345678" }),
  ).toThrow();
  expect(() =>
    validateCredentials({ nickname: "마음운동", password: "short" }),
  ).toThrow();
  expect(() =>
    validateCredentials({ nickname: "마음운동", password: "longpass123" }),
  ).not.toThrow();
});
it("가입 후 대소문자 구분 없이 로그인하며 비밀번호 평문을 저장하지 않는다", async () => {
  const { auth, entries } = setup();
  const user = await auth.signUp({
    nickname: "MindGym",
    password: "demo-password-123",
    gender: "female",
  });
  expect(
    await auth.signIn({ nickname: "mindgym", password: "demo-password-123" }),
  ).toEqual(user);
  expect([...entries.values()].join("")).not.toContain("demo-password-123");
  expect([...entries.values()].join("")).toContain("passwordHash");
});
it("중복 닉네임과 틀린 비밀번호를 거절한다", async () => {
  const { auth } = setup();
  await auth.signUp({
    nickname: "시작해",
    password: "demo-password-123",
    gender: "male",
  });
  await expect(
    auth.signUp({
      nickname: "시작해",
      password: "different-password",
      gender: "female",
    }),
  ).rejects.toThrow("이미 사용");
  await expect(
    auth.signIn({ nickname: "시작해", password: "incorrect-pass" }),
  ).rejects.toThrow("다시 확인");
});
it("저장소 쓰기 실패를 사용자 오류로 반환한다", async () => {
  const auth = new MockAuthClient({
    getItem: () => null,
    setItem: () => {
      throw new Error("quota");
    },
  });
  await expect(
    auth.signUp({
      nickname: "처음운동",
      password: "demo-password-123",
      gender: "male",
    }),
  ).rejects.toThrow("저장하지 못했어요");
});
it.each(["{", "{}", "null", "[{}]"])(
  "손상된 저장 데이터 %s를 한국어 오류로 처리한다",
  async (data) => {
    const auth = new MockAuthClient({ getItem: () => data, setItem: () => {} });
    await expect(
      auth.signIn({ nickname: "마음운동", password: "demo-password-123" }),
    ).rejects.toThrow("체험 데이터를 읽지 못했어요");
  },
);

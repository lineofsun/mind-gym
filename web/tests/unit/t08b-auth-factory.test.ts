// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createAuthClient,
  type RecoverableApi,
  type RecoveryInput,
} from "@/app/(marketing)/auth-client";
import { createMockClientApi } from "@/lib/client-api";
import { ClientApiConfigurationError } from "@/lib/client-api/provider";

afterEach(() => vi.unstubAllGlobals());

function memoryStorage() {
  const entries = new Map<string, string>();
  return {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => {
      entries.set(key, value);
    },
  };
}
function liveFixture() {
  return {
    ...createMockClientApi({ storage: memoryStorage(), latencyMs: 0 }),
    demo: false,
  };
}

describe("비동기 인증 어댑터 생성", () => {
  it.each([undefined, "", "mock"])(
    "모드 %s는 호출 시 목업 저장소만 열고 live 코드를 불러오지 않는다",
    async (mode) => {
      const storage = vi.fn(memoryStorage);
      const loadLive = vi
        .fn<() => Promise<RecoverableApi>>()
        .mockRejectedValue(new Error("must not load"));
      expect(storage).not.toHaveBeenCalled();
      const auth = await createAuthClient({ mode, storage, loadLive });
      expect(auth.api.demo).toBe(true);
      expect(auth.recover).toBeUndefined();
      expect(storage).toHaveBeenCalledTimes(1);
      expect(loadLive).not.toHaveBeenCalled();
      expect(await auth.api.auth.session()).toBeNull();
    },
  );

  it("live 로더 완료를 기다리고 브라우저 저장소를 열지 않는다", async () => {
    const live = liveFixture();
    let finish!: (api: RecoverableApi) => void;
    const loadLive = vi.fn(
      () =>
        new Promise<RecoverableApi>((resolve) => {
          finish = resolve;
        }),
    );
    const storage = vi.fn(() => {
      throw new Error("must not access storage");
    });
    const browserStorage = vi.fn(() => {
      throw new Error("must not access localStorage");
    });
    vi.stubGlobal(
      "window",
      Object.defineProperty({}, "localStorage", { get: browserStorage }),
    );
    const pending = createAuthClient({ mode: "live", storage, loadLive });
    expect(loadLive).toHaveBeenCalledTimes(1);
    expect(storage).not.toHaveBeenCalled();
    finish(live);
    const auth = await pending;
    expect(auth.api).toBe(live);
    expect(storage).not.toHaveBeenCalled();
    expect(browserStorage).not.toHaveBeenCalled();
  });

  it("live 로더 오류를 동일 객체로 전달하고 목업 저장소로 우회하지 않는다", async () => {
    const failure = new Error("adapter failed to load");
    const loadLive = vi
      .fn<() => Promise<RecoverableApi>>()
      .mockRejectedValue(failure);
    const storage = vi.fn(memoryStorage);
    await expect(
      createAuthClient({ mode: "live", loadLive, storage }),
    ).rejects.toBe(failure);
    expect(loadLive).toHaveBeenCalledTimes(1);
    expect(storage).not.toHaveBeenCalled();
  });

  it.each(["staging", "LIVE", " "])(
    "설정 오류 %s는 live 로더와 저장소를 호출하지 않는다",
    async (mode) => {
      const loadLive = vi.fn<() => Promise<RecoverableApi>>();
      const storage = vi.fn(memoryStorage);
      await expect(
        createAuthClient({ mode, loadLive, storage }),
      ).rejects.toBeInstanceOf(ClientApiConfigurationError);
      expect(loadLive).not.toHaveBeenCalled();
      expect(storage).not.toHaveBeenCalled();
    },
  );

  it("세션 조회 실패 뒤에도 복구 메서드를 원래 API에 바인딩해 호출한다", async () => {
    const received: Array<{ owner: unknown; input: RecoveryInput }> = [];
    const live = {
      ...liveFixture(),
      recover(input: RecoveryInput) {
        received.push({ owner: this, input });
        return Promise.resolve();
      },
    };
    vi.spyOn(live.auth, "session").mockRejectedValue(
      new Error("session unavailable"),
    );
    const auth = await createAuthClient({
      mode: "live",
      loadLive: async () => live,
    });
    await expect(auth.api.auth.session()).rejects.toThrow(
      "session unavailable",
    );
    const recover = auth.recover!;
    const input = {
      nickname: "마음운동",
      recoveryCode: "TESTCode_123",
      password: "new-password-123",
    };
    await recover(input);
    expect(received).toEqual([{ owner: live, input }]);
  });

  it("선택한 API에 가입·로그인·로그아웃 입력과 결과를 그대로 전달한다", async () => {
    const live = liveFixture();
    const visitor = {
      id: "visitor-fixture",
      nickname: "마음운동",
      gender: "male" as const,
    };
    const signup = vi.spyOn(live.auth, "signup").mockResolvedValue(visitor);
    const login = vi.spyOn(live.auth, "login").mockResolvedValue(visitor);
    const logout = vi.spyOn(live.auth, "logout").mockResolvedValue(undefined);
    const auth = await createAuthClient({
      mode: "live",
      loadLive: async () => live,
    });
    const credentials = {
      nickname: visitor.nickname,
      password: "fixture-password",
    };
    const registration = {
      ...credentials,
      gender: visitor.gender,
      ageConfirmed: true,
    };
    expect(await auth.signUp(registration)).toBe(visitor);
    expect(await auth.signIn(credentials)).toBe(visitor);
    await expect(auth.signOut()).resolves.toBeUndefined();
    expect(signup).toHaveBeenCalledExactlyOnceWith(registration);
    expect(login).toHaveBeenCalledExactlyOnceWith(credentials);
    expect(logout).toHaveBeenCalledExactlyOnceWith();
  });
});

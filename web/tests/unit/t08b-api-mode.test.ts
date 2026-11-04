// @vitest-environment node
import { afterEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import { createMockClientApi, type ClientApi } from "@/lib/client-api";
import {
  ClientApiConfigurationError,
  createConfiguredClientApi,
} from "@/lib/client-api/provider";

afterEach(() => vi.unstubAllGlobals());

function memoryStorage() {
  const entries = new Map<string, string>();
  return {
    getItem: vi.fn((key: string) => entries.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => {
      entries.set(key, value);
    }),
  };
}

describe("실제 API와 로컬 목업 모드 선택", () => {
  it.each([undefined, "", "mock"])(
    "모드 %s는 저장소를 지연 생성하고 실제 어댑터를 호출하지 않는다",
    async (mode) => {
      const storage = memoryStorage();
      const getStorage = vi.fn(() => storage);
      const createLive = vi.fn<() => ClientApi>(() => {
        throw new Error("live must not start");
      });
      expect(getStorage).not.toHaveBeenCalled();
      const api = createConfiguredClientApi({
        mode,
        createLive,
        storage: getStorage,
      });
      expect(api.demo).toBe(true);
      expect(getStorage).toHaveBeenCalledTimes(1);
      expect(createLive).not.toHaveBeenCalled();
      expect(await api.auth.session()).toBeNull();
      expect(storage.getItem).toHaveBeenCalled();
      expect(storage.setItem).not.toHaveBeenCalled();
    },
  );

  it("live는 반환 객체와 확장 타입을 유지하고 브라우저 저장소에 접근하지 않는다", () => {
    const live = {
      ...createMockClientApi({ storage: memoryStorage(), latencyMs: 0 }),
      demo: false,
      recover: vi.fn<
        (input: {
          nickname: string;
          recoveryCode: string;
          password: string;
        }) => Promise<void>
      >().mockResolvedValue(undefined),
    };
    const getStorage = vi.fn(() => {
      throw new Error("storage must not open");
    });
    const browserStorage = vi.fn(() => {
      throw new Error("localStorage must not open");
    });
    vi.stubGlobal(
      "window",
      Object.defineProperty({}, "localStorage", { get: browserStorage }),
    );
    const createLive = vi.fn(() => live);
    const api = createConfiguredClientApi({
      mode: "live",
      createLive,
      storage: getStorage,
    });
    expectTypeOf(api).toEqualTypeOf<typeof live>();
    expect(api).toBe(live);
    expect(api.demo).toBe(false);
    expect(createLive).toHaveBeenCalledTimes(1);
    expect(getStorage).not.toHaveBeenCalled();
    expect(browserStorage).not.toHaveBeenCalled();
  });

  it("실제 어댑터 생성 실패를 그대로 전달하며 목업으로 전환하지 않는다", () => {
    const failure = new Error("live initialization failed");
    const createLive = vi.fn<() => ClientApi>(() => {
      throw failure;
    });
    const getStorage = vi.fn(memoryStorage);
    expect(() =>
      createConfiguredClientApi({
        mode: "live",
        createLive,
        storage: getStorage,
      }),
    ).toThrow(failure);
    expect(createLive).toHaveBeenCalledTimes(1);
    expect(getStorage).not.toHaveBeenCalled();
  });

  it.each(["LIVE", " live ", "staging", " ", "mock-extra"])(
    "알 수 없는 모드 %s는 어떤 어댑터도 생성하지 않는다",
    (mode) => {
      const createLive = vi.fn<() => ClientApi>();
      const getStorage = vi.fn(memoryStorage);
      const create = () =>
        createConfiguredClientApi({ mode, createLive, storage: getStorage });
      expect(create).toThrow(ClientApiConfigurationError);
      try {
        create();
      } catch (error) {
        expect(error).toMatchObject({ code: "INVALID_API_MODE" });
      }
      expect(createLive).not.toHaveBeenCalled();
      expect(getStorage).not.toHaveBeenCalled();
    },
  );

  it("목업 저장소 실패도 다른 어댑터로 우회하지 않는다", () => {
    const failure = new Error("storage unavailable");
    const createLive = vi.fn<() => ClientApi>();
    expect(() =>
      createConfiguredClientApi({
        mode: "mock",
        createLive,
        storage: () => {
          throw failure;
        },
      }),
    ).toThrow(failure);
    expect(createLive).not.toHaveBeenCalled();
  });
});

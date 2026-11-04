import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  createMockClientApi,
  type ClientApi,
  type InquirySummary,
} from "@/lib/client-api";
import { useInquiryUpdates } from "@/lib/client-api/use-inquiry-updates";

type Listener = (summary: InquirySummary) => void;
type Unsubscribe = () => void;
type Subscribe = (listener: Listener) => Promise<Unsubscribe>;

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((done, fail) => {
    resolve = done;
    reject = fail;
  });
  return { promise, resolve, reject };
}

function serverApi(subscribeToInquiryUpdates?: Subscribe) {
  return { ...createMockClientApi(), demo: false, subscribeToInquiryUpdates };
}

function summary(code: string, answerVersion = 1): InquirySummary {
  return {
    code,
    answerVersion,
    category: "exercise",
    status: "answered",
    aiConsent: false,
    createdAt: "2026-11-04T04:00:00Z",
    trainerId: "trainer_lower",
    demo: false,
  };
}

describe("문의 상태 구독", () => {
  it("같은 API와 콜백에는 한 번만 연결하고 종료 뒤 이벤트를 무시합니다", async () => {
    const stop = vi.fn();
    let listener!: Listener;
    const subscribe = vi.fn<Subscribe>(async (callback) => {
      listener = callback;
      return stop;
    });
    const api = serverApi(subscribe);
    const changed = vi.fn();
    const { result, rerender, unmount } = renderHook(() =>
      useInquiryUpdates(api, changed),
    );
    await act(async () => {});
    rerender();
    expect(subscribe).toHaveBeenCalledOnce();
    act(() => listener(summary("A")));
    expect(result.current).toEqual([{ revision: 1, summary: summary("A") }]);
    expect(changed).toHaveBeenCalledOnce();
    unmount();
    expect(stop).toHaveBeenCalledOnce();
    act(() => listener(summary("B")));
    expect(changed).toHaveBeenCalledOnce();
  });

  it("화면 종료 뒤 늦게 연결되면 해제 함수를 즉시 한 번 호출합니다", async () => {
    const pending = deferred<Unsubscribe>();
    const stop = vi.fn();
    let listener!: Listener;
    const api = serverApi((callback) => {
      listener = callback;
      return pending.promise;
    });
    const changed = vi.fn();
    const { unmount } = renderHook(() => useInquiryUpdates(api, changed));
    unmount();
    expect(stop).not.toHaveBeenCalled();
    await act(async () => pending.resolve(stop));
    expect(stop).toHaveBeenCalledOnce();
    act(() => listener(summary("late")));
    expect(changed).not.toHaveBeenCalled();
  });

  it("같은 React 배치의 A와 B를 보존하고 같은 코드는 최신 요약으로 교체합니다", async () => {
    let listener!: Listener;
    const api = serverApi(async (callback) => {
      listener = callback;
      return () => {};
    });
    const changed = vi.fn();
    const { result } = renderHook(() => useInquiryUpdates(api, changed));
    await act(async () => {});
    act(() => {
      listener(summary("A"));
      listener(summary("B"));
      listener(summary("A", 2));
    });
    expect(result.current).toEqual([
      { revision: 3, summary: summary("A", 2) },
      { revision: 2, summary: summary("B") },
    ]);
    expect(changed).toHaveBeenCalledTimes(3);
  });

  it("API 변경 즉시 이전 문의를 숨기고 늦은 이전 구독 이벤트를 무시합니다", async () => {
    const oldStop = vi.fn();
    let oldListener!: Listener;
    let newListener!: Listener;
    const oldApi = serverApi(async (callback) => {
      oldListener = callback;
      return oldStop;
    });
    const newApi = serverApi(async (callback) => {
      newListener = callback;
      return () => {};
    });
    const changed = vi.fn();
    const { result, rerender } = renderHook(
      ({ api }: { api: ClientApi }) => useInquiryUpdates(api, changed),
      { initialProps: { api: oldApi } },
    );
    await act(async () => {});
    act(() => oldListener(summary("old")));
    rerender({ api: newApi });
    expect(result.current).toEqual([]);
    expect(oldStop).toHaveBeenCalledOnce();
    act(() => {
      oldListener(summary("ignored"));
      newListener(summary("new"));
    });
    expect(result.current).toEqual([{ revision: 2, summary: summary("new") }]);
    expect(changed).toHaveBeenCalledTimes(2);
  });

  it("콜백이 바뀌면 이전 연결을 해제하고 새 콜백에만 알립니다", async () => {
    const listeners: Listener[] = [];
    const stop = vi.fn();
    const subscribe = vi.fn<Subscribe>(async (callback) => {
      listeners.push(callback);
      return stop;
    });
    const api = serverApi(subscribe);
    const oldChanged = vi.fn();
    const newChanged = vi.fn();
    const { rerender } = renderHook(
      ({ changed }) => useInquiryUpdates(api, changed),
      { initialProps: { changed: oldChanged } },
    );
    await act(async () => {});
    rerender({ changed: newChanged });
    expect(subscribe).toHaveBeenCalledTimes(2);
    expect(stop).toHaveBeenCalledOnce();
    act(() => {
      listeners[0](summary("old"));
      listeners[1](summary("current"));
    });
    expect(oldChanged).not.toHaveBeenCalled();
    expect(newChanged).toHaveBeenCalledOnce();
  });

  it("목업 API 또는 구독 기능 없는 API에는 연결하지 않습니다", () => {
    const subscribe = vi.fn<Subscribe>();
    const demo = {
      ...createMockClientApi(),
      subscribeToInquiryUpdates: subscribe,
    };
    const changed = vi.fn();
    const initialProps: { api: ClientApi } = { api: demo };
    const { result, rerender } = renderHook(
      ({ api }: { api: ClientApi }) => useInquiryUpdates(api, changed),
      { initialProps },
    );
    expect(result.current).toEqual([]);
    expect(subscribe).not.toHaveBeenCalled();
    rerender({ api: serverApi() });
    expect(result.current).toEqual([]);
    expect(changed).not.toHaveBeenCalled();
  });

  it("연결 Promise 거부는 처리하고 화면 종료 후에도 미처리 거부를 남기지 않습니다", async () => {
    const pending = deferred<Unsubscribe>();
    const subscribe = vi.fn<Subscribe>(() => pending.promise);
    const changed = vi.fn();
    const { result, unmount } = renderHook(() =>
      useInquiryUpdates(serverApi(subscribe), changed),
    );
    expect(subscribe).toHaveBeenCalledOnce();
    unmount();
    await act(async () => pending.reject(new Error("offline")));
    expect(result.current).toEqual([]);
    expect(changed).not.toHaveBeenCalled();
  });

  it("동기 연결 오류와 해제 오류가 다른 화면의 종료를 막지 않습니다", async () => {
    const broken = vi.fn<Subscribe>(() => {
      throw new Error("connect failed");
    });
    const changed = vi.fn();
    const { rerender, unmount } = renderHook(
      ({ api }: { api: ClientApi }) => useInquiryUpdates(api, changed),
      { initialProps: { api: serverApi(broken) } },
    );
    expect(broken).toHaveBeenCalledOnce();
    const stop = vi.fn(() => {
      throw new Error("cleanup failed");
    });
    rerender({ api: serverApi(async () => stop) });
    await act(async () => {});
    expect(() => unmount()).not.toThrow();
    expect(stop).toHaveBeenCalledOnce();
  });
});

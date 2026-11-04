import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { usePanelQuery } from "@/components/panels/panel-utils";

type DayRecord = { id: string; date: string; foodName: string };

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

describe("T08 날짜별 패널 조회", () => {
  it("날짜 로더가 바뀌면 새 응답이 오기 전부터 이전 날짜 기록을 숨깁니다", async () => {
    const previous = deferred<DayRecord[]>();
    const next = deferred<DayRecord[]>();
    const loadPrevious = vi.fn(() => previous.promise);
    const loadNext = vi.fn(() => next.promise);
    const previousRows = [
      { id: "diet-1", date: "2026-11-03", foodName: "이전 날짜 식사" },
    ];
    const nextRows = [
      { id: "diet-2", date: "2026-11-04", foodName: "새 날짜 식사" },
    ];
    const { result, rerender } = renderHook(
      ({ load }: { load: () => Promise<DayRecord[]> }) => usePanelQuery(load),
      { initialProps: { load: loadPrevious } },
    );

    await act(async () => previous.resolve(previousRows));
    await waitFor(() => expect(result.current.data).toEqual(previousRows));
    expect(result.current.loading).toBe(false);

    rerender({ load: loadNext });

    // Assert immediately: old rows must not remain editable during the request.
    expect(loadNext).toHaveBeenCalledOnce();
    expect(result.current.data).toBeUndefined();
    expect(result.current.loading).toBe(true);
    expect(result.current.error).toBe("");

    await act(async () => next.resolve(nextRows));
    await waitFor(() => expect(result.current.data).toEqual(nextRows));
    expect(result.current.loading).toBe(false);
  });

  it("이전 날짜의 늦은 응답이 현재 날짜의 완료된 결과를 덮어쓰지 않습니다", async () => {
    const previous = deferred<DayRecord[]>();
    const current = deferred<DayRecord[]>();
    const loadPrevious = vi.fn(() => previous.promise);
    const loadCurrent = vi.fn(() => current.promise);
    const currentRows = [
      { id: "diet-current", date: "2026-11-04", foodName: "현재 기록" },
    ];
    const { result, rerender } = renderHook(
      ({ load }: { load: () => Promise<DayRecord[]> }) => usePanelQuery(load),
      { initialProps: { load: loadPrevious } },
    );

    expect(loadPrevious).toHaveBeenCalledOnce();
    rerender({ load: loadCurrent });
    await act(async () => current.resolve(currentRows));
    await waitFor(() => expect(result.current.data).toEqual(currentRows));

    await act(async () => {
      previous.resolve([
        { id: "diet-old", date: "2026-11-03", foodName: "늦게 도착한 기록" },
      ]);
    });

    expect(result.current.data).toEqual(currentRows);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBe("");
  });

  it("조회 실패 후 다시 불러오면 오류를 지우고 같은 로더로 복구합니다", async () => {
    const failed = deferred<DayRecord[]>();
    const recovered = deferred<DayRecord[]>();
    const load = vi
      .fn<() => Promise<DayRecord[]>>()
      .mockReturnValueOnce(failed.promise)
      .mockReturnValueOnce(recovered.promise);
    const { result } = renderHook(() => usePanelQuery(load));

    await act(async () => failed.reject(new Error("기록을 불러오지 못했어요.")));
    await waitFor(() => {
      expect(result.current.error).toBe("기록을 불러오지 못했어요.");
      expect(result.current.loading).toBe(false);
    });
    expect(result.current.data).toBeUndefined();

    act(() => result.current.reload());
    expect(load).toHaveBeenCalledTimes(2);
    expect(result.current.error).toBe("");
    expect(result.current.loading).toBe(true);
    expect(result.current.data).toBeUndefined();

    const rows = [
      { id: "diet-recovered", date: "2026-11-04", foodName: "복구된 기록" },
    ];
    await act(async () => recovered.resolve(rows));
    await waitFor(() => expect(result.current.data).toEqual(rows));
    expect(result.current.error).toBe("");
    expect(result.current.loading).toBe(false);
  });
});

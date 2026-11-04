"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ClientApi } from "@/lib/client-api";
import { PanelFeedback, usePanelQuery } from "./panel-utils";
export function GrowthPanel({
  api,
  revision = 0,
}: {
  api: ClientApi;
  revision?: number;
}) {
  const load = useCallback(() => {
    void revision;
    return api.growth.points();
  }, [api, revision]);
  const query = usePanelQuery(load),
    previousLevel = useRef<number | null>(null),
    [celebration, setCelebration] = useState("");
  useEffect(() => {
    if (!query.data) return;
    const level = query.data.level;
    if (previousLevel.current !== null && level > previousLevel.current) {
      Promise.resolve().then(() =>
        setCelebration(`레벨 ${level}! 꾸준한 움직임이 쌓였어요.`),
      );
    }
    previousLevel.current = level;
  }, [query.data]);
  return (
    <section
      aria-label="나의 성장"
      className="grid gap-3 rounded-2xl border border-[var(--mg-lime)]/25 bg-[var(--mg-lime)]/5 p-4"
    >
      <PanelFeedback
        error={query.error}
        loading={query.loading}
        retry={query.reload}
      />
      {query.data && (
        <>
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm">나의 성장</span>
            <strong className="text-[var(--mg-lime)]">
              Lv. {query.data.level} · {query.data.points} P
            </strong>
          </div>
          <progress
            className="h-2 w-full accent-[var(--mg-lime)]"
            aria-label="다음 성장 레벨까지"
            value={query.data.nextLevelAt ? query.data.points % 100 : 100}
            max={100}
          />
          <p className="text-xs text-[var(--mg-muted)]">
            오늘 {query.data.todayPoints}/{query.data.dailyCap} P ·{" "}
            {query.data.nextLevelAt
              ? `다음 레벨 ${query.data.nextLevelAt} P`
              : "최고 레벨에 도달했어요"}
          </p>
        </>
      )}
      <p
        role="status"
        className="text-sm text-[var(--mg-lime)] motion-safe:animate-[pulse_1s_ease-in-out_2]"
      >
        {celebration}
      </p>
    </section>
  );
}

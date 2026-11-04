"use client";
import { useCallback, useState } from "react";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { Button, IconButton } from "@/components/ui/kit";
import { getKstDate, type ClientApi } from "@/lib/client-api";
import {
  PanelFeedback,
  SummaryStat,
  usePanelQuery,
  usePanelTask,
} from "./panel-utils";
export function AttendancePanel({
  api,
  onChanged,
}: {
  api: ClientApi;
  onChanged: () => void;
}) {
  const today = getKstDate(),
    [month, setMonth] = useState(today.slice(0, 7)),
    task = usePanelTask();
  const load = useCallback(() => api.attendance.month(month), [api, month]),
    query = usePanelQuery(load);
  const [year, monthNumber] = month.split("-").map(Number),
    daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate(),
    firstWeekday = new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay();
  const attended = new Set(query.data?.days.map((d) => d.date));
  function moveMonth(delta: number) {
    const date = new Date(Date.UTC(year, monthNumber - 1 + delta, 1));
    setMonth(date.toISOString().slice(0, 7));
  }
  return (
    <div className="mt-5 grid gap-5">
      <div>
        <h3 className="text-2xl font-semibold">오늘도 한 걸음.</h3>
        <p className="mt-2 text-sm text-[var(--mg-muted)]">
          입장할 때 오늘 출석이 자동으로 기록돼요.
        </p>
      </div>
      <PanelFeedback
        error={query.error || task.error}
        loading={query.loading}
        retry={query.reload}
      />
      {query.data && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <SummaryStat label="연속 출석" value={`${query.data.streak}일`} />
            <SummaryStat
              label="이번 주"
              value={`${query.data.weekCount}/${query.data.weekGoal}일`}
            />
          </div>
          <div className="flex flex-wrap gap-2" aria-label="출석 배지">
            {[3, 7, 30].map((n) => (
              <span
                key={n}
                className={`rounded-full border px-3 py-2 text-xs ${query.data?.badges.includes(n) ? "border-[var(--mg-lime)] text-[var(--mg-lime)]" : "border-white/20 text-[var(--mg-muted)]"}`}
              >
                {query.data?.badges.includes(n) ? "✓ " : "아직 "}
                {n}일 배지
              </span>
            ))}
          </div>
        </>
      )}
      <Button
        disabled={task.busy}
        onClick={() =>
          void task.run(async () => {
            await api.attendance.checkIn();
            query.reload();
            onChanged();
          })
        }
      >
        {task.busy ? "확인 중…" : "오늘 출석 확인"}
      </Button>
      <div className="flex items-center justify-between">
        <IconButton label="이전 달" onClick={() => moveMonth(-1)}>
          <ChevronLeft size={18} />
        </IconButton>
        <h3 className="font-semibold">
          {year}년 {monthNumber}월
        </h3>
        <IconButton
          label="다음 달"
          disabled={month >= today.slice(0, 7)}
          onClick={() => moveMonth(1)}
        >
          <ChevronRight size={18} />
        </IconButton>
      </div>
      <div
        className="grid grid-cols-7 gap-1"
        role="group"
        aria-label={`${year}년 ${monthNumber}월 출석 달력`}
      >
        {["일", "월", "화", "수", "목", "금", "토"].map((d) => (
          <span
            className="pb-2 text-center text-xs text-[var(--mg-muted)]"
            key={d}
          >
            {d}
          </span>
        ))}
        {Array.from({ length: firstWeekday }, (_, i) => (
          <span key={`blank-${i}`} aria-hidden />
        ))}
        {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
          const date = `${month}-${String(day).padStart(2, "0")}`,
            checked = attended.has(date);
          return (
            <span
              key={date}
              aria-label={`${monthNumber}월 ${day}일 ${checked ? "출석 완료" : "출석 기록 없음"}`}
              className={`flex min-h-9 items-center justify-center gap-px rounded-lg text-xs tabular-nums ${checked ? "bg-[var(--mg-lime)] text-[#162006]" : "bg-white/5"} ${date === today ? "ring-2 ring-inset ring-[var(--mg-violet)]" : ""}`}
            >
              {day}
              {checked && <Check size={10} aria-hidden />}
            </span>
          );
        })}
      </div>
      <p className="text-xs text-[var(--mg-muted)]">
        한국 시간(KST) 기준 · 체크 표시가 출석일이에요.
      </p>
    </div>
  );
}

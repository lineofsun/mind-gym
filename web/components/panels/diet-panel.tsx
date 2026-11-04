"use client";
import { useCallback, useState, type FormEvent } from "react";
import { Button, Input } from "@/components/ui/kit";
import {
  getKstDate,
  type ClientApi,
  type DietLog,
  type DietInput,
  type Meal,
} from "@/lib/client-api";
import {
  fieldClass,
  numberValue,
  PanelFeedback,
  sectionClass,
  SummaryStat,
  usePanelQuery,
  usePanelTask,
} from "./panel-utils";
const mealLabels: Record<Meal, string> = {
  breakfast: "아침",
  lunch: "점심",
  dinner: "저녁",
  snack: "간식",
};
export function DietPanel({
  api,
  onChanged,
}: {
  api: ClientApi;
  onChanged: () => void;
}) {
  const [date, setDate] = useState(getKstDate()),
    [editing, setEditing] = useState<DietLog | null>(null),
    [notice, setNotice] = useState("");
  const load = useCallback(
    async () => ({
      logs: await api.diet.list(date),
      totals: await api.diet.dailyTotals(date),
    }),
    [api, date],
  );
  const query = usePanelQuery(load),
    task = usePanelTask();
  function changed(message: string) {
    query.reload();
    onChanged();
    setNotice(message);
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget,
      data = new FormData(form);
    const input: DietInput = {
      date,
      meal: String(data.get("meal")) as Meal,
      foodName: String(data.get("foodName")),
      kcal: numberValue(data, "kcal"),
      carbG: numberValue(data, "carbG"),
      proteinG: numberValue(data, "proteinG"),
      fatG: numberValue(data, "fatG"),
      waterMl: numberValue(data, "waterMl"),
      note: String(data.get("note") || ""),
    };
    await task.run(async () => {
      if (editing) await api.diet.update(editing.id, input);
      else await api.diet.add(input);
      form.reset();
      setEditing(null);
      changed("식단 기록을 저장했어요.");
    });
  }
  return (
    <div className="mt-5 grid gap-5">
      <Input
        label="식단 날짜"
        disabled={task.busy}
        type="date"
        value={date}
        onChange={(e) => {
          setDate(e.target.value);
          setEditing(null);
        }}
        required
      />
      <PanelFeedback
        error={query.error || task.error}
        loading={query.loading}
        retry={query.reload}
      />
      {query.data && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <SummaryStat
              label="오늘의 기록"
              value={`${query.data.totals.kcal.toLocaleString("ko-KR")} kcal`}
            />
            <SummaryStat label="물" value={`${query.data.totals.waterMl} ml`} />
          </div>
          <p className="text-sm text-[var(--mg-muted)]">
            탄수화물 {query.data.totals.carbG}g · 단백질{" "}
            {query.data.totals.proteinG}g · 지방 {query.data.totals.fatG}g
          </p>
        </>
      )}
      <Button
        variant="secondary"
        disabled={task.busy}
        onClick={() =>
          void task.run(async () => {
            await api.diet.add({
              date,
              meal: "snack",
              foodName: "물",
              kcal: 0,
              carbG: 0,
              proteinG: 0,
              fatG: 0,
              waterMl: 250,
            });
            changed("물 250 ml를 기록했어요.");
          })
        }
      >
        물 250 ml 기록
      </Button>
      <form
        key={editing?.id ?? "new"}
        onSubmit={submit}
        className={sectionClass}
      >
        <h3 className="text-lg font-semibold">
          {editing ? "식단 수정" : "한 끼 기록"}
        </h3>
        <fieldset disabled={task.busy} className="grid min-w-0 gap-4">
          <label className="grid gap-2 text-sm">
            끼니
            <select
              name="meal"
              className={fieldClass}
              defaultValue={editing?.meal ?? "lunch"}
            >
              {Object.entries(mealLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <Input
            label="음식 이름"
            name="foodName"
            required
            maxLength={80}
            defaultValue={editing?.foodName}
            placeholder="먹은 음식을 적어 주세요"
          />
          <div className="grid grid-cols-2 gap-3">
            {(
              [
                { name: "kcal", label: "칼로리 (kcal)" },
                { name: "carbG", label: "탄수화물 (g)" },
                { name: "proteinG", label: "단백질 (g)" },
                { name: "fatG", label: "지방 (g)" },
                { name: "waterMl", label: "물 (ml)" },
              ] as const
            ).map((field) => (
              <Input
                key={field.name}
                label={field.label}
                name={field.name}
                type="number"
                min={0}
                max={field.name === "waterMl" ? 10000 : 10000}
                step="0.1"
                required
                defaultValue={editing?.[field.name] ?? 0}
              />
            ))}
          </div>
          <Input
            label="식단 메모 (선택)"
            name="note"
            maxLength={500}
            defaultValue={editing?.note}
          />
          <Button type="submit">
            {task.busy ? "저장 중…" : editing ? "식단 수정 저장" : "식단 저장"}
          </Button>
          {editing && (
            <Button variant="ghost" onClick={() => setEditing(null)}>
              수정 취소
            </Button>
          )}
        </fieldset>
      </form>
      <p role="status" className="text-sm text-[var(--mg-lime)]">
        {notice}
      </p>
      <section className="grid gap-3" aria-label="저장된 식단">
        <h3 className="text-lg font-semibold">오늘 남긴 기록</h3>
        {query.data?.logs.length === 0 && (
          <p className="text-sm text-[var(--mg-muted)]">
            아직 기록이 없어요. 기억나는 한 끼부터 시작해요.
          </p>
        )}
        {query.data?.logs.map((log) => (
          <article key={log.id} className={sectionClass}>
            <div>
              <span className="text-xs text-[var(--mg-muted)]">
                {mealLabels[log.meal]}
              </span>
              <h4 className="mt-1 font-semibold break-words">{log.foodName}</h4>
            </div>
            <p className="text-sm">
              {log.kcal} kcal · 탄 {log.carbG} / 단 {log.proteinG} / 지{" "}
              {log.fatG}g{log.waterMl > 0 && ` · 물 ${log.waterMl}ml`}
            </p>
            {log.note && <p className="text-sm break-words">{log.note}</p>}
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                aria-label={`${log.foodName} 수정`}
                onClick={() => {
                  setEditing(log);
                  setNotice("위 입력란에서 수정해 주세요.");
                }}
              >
                수정
              </Button>
              <Button
                variant="ghost"
                disabled={task.busy}
                aria-label={`${log.foodName} 삭제`}
                onClick={() =>
                  void task.run(async () => {
                    await api.diet.remove(log.id);
                    if (editing?.id === log.id) setEditing(null);
                    changed("식단 기록을 삭제했어요.");
                  })
                }
              >
                삭제
              </Button>
            </div>
          </article>
        ))}
      </section>
      <p className="text-xs text-[var(--mg-muted)]">
        입력한 값의 합계예요. 목표 칼로리나 개인별 권장량을 계산한 값은
        아니에요.
      </p>
    </div>
  );
}

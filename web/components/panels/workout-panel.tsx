"use client";
import { useCallback, useState, type FormEvent } from "react";
import { Button, Input, IconButton } from "@/components/ui/kit";
import { X } from "lucide-react";
import {
  getKstDate,
  type ClientApi,
  type WorkoutInput,
  type WorkoutLog,
  type WorkoutSet,
} from "@/lib/client-api";
import { allExercises } from "@/lib/content";
import {
  fieldClass,
  numberValue,
  PanelFeedback,
  sectionClass,
  usePanelQuery,
  usePanelTask,
} from "./panel-utils";

function createDefaultSet(): WorkoutSet {
  return { reps: 8, weightKg: 0, rpe: 6 };
}

export function WorkoutPanel({
  api,
  onChanged,
  proposal,
  onProposalHandled,
}: {
  api: ClientApi;
  onChanged: () => void;
  proposal?: WorkoutInput | null;
  onProposalHandled?: () => void;
}) {
  const [date, setDate] = useState(getKstDate()),
    [editing, setEditing] = useState<WorkoutLog | null>(null),
    [exerciseId, setExerciseId] = useState("back_squat"),
    [sets, setSets] = useState<WorkoutSet[]>([createDefaultSet()]),
    [notice, setNotice] = useState("");
  const load = useCallback(
    async () => ({
      logs: await api.workout.list(date),
      volume: await api.workout.weeklyVolume(),
      prs: await api.workout.prs(),
    }),
    [api, date],
  );
  const query = usePanelQuery(load),
    task = usePanelTask();
  const selectedExercise = allExercises.find((item) => item.id === exerciseId);
  const retainedExercise =
    editing &&
    editing.exerciseId !== "custom" &&
    !allExercises.some((item) => item.id === editing.exerciseId)
      ? editing
      : null;
  function changed(message: string) {
    query.reload();
    onChanged();
    setNotice(message);
  }
  function reset() {
    setEditing(null);
    setExerciseId("back_squat");
    setSets([createDefaultSet()]);
  }
  function edit(log: WorkoutLog) {
    setEditing(log);
    setExerciseId(log.exerciseId);
    setSets(log.sets.map((s) => ({ ...s })));
    setNotice("위 입력란에서 수정해 주세요.");
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget,
      data = new FormData(form);
    const input: WorkoutInput = {
      date,
      exerciseId,
      exerciseName:
        selectedExercise?.nameKo ?? String(data.get("exerciseName") ?? ""),
      sets,
      durationMin: numberValue(data, "durationMin"),
      note: String(data.get("note") || ""),
      source: editing?.source ?? "manual",
    };
    await task.run(async () => {
      if (editing) await api.workout.update(editing.id, input);
      else await api.workout.add(input);
      form.reset();
      reset();
      changed("운동 기록을 저장했어요.");
    });
  }
  const maxVolume = Math.max(
    1,
    ...(query.data?.volume.map((d) => d.volumeKg) ?? []),
  );
  return (
    <div className="mt-5 grid gap-5">
      <Input
        label="운동 날짜"
        disabled={task.busy}
        type="date"
        value={date}
        onChange={(e) => {
          setDate(e.target.value);
          reset();
        }}
        required
      />
      <PanelFeedback
        error={query.error || task.error}
        loading={query.loading}
        retry={query.reload}
      />
      <section className={sectionClass} aria-label="체험 기록 제안">
        <h3 className="font-semibold">체험 기록 제안</h3>
        {proposal ? (
          <>
            <p className="text-sm">
              {proposal.exerciseName} · {proposal.sets.length}세트 ·{" "}
              {proposal.durationMin}분
            </p>
            <p className="text-xs text-[var(--mg-muted)]">
              실제 운동 기록으로 남길지 확인해 주세요.
            </p>
            <Button
              disabled={task.busy}
              onClick={() =>
                void task.run(async () => {
                  await api.workout.add(proposal);
                  onProposalHandled?.();
                  changed("체험 결과를 운동 기록에 저장했어요.");
                })
              }
            >
              체험 결과 저장
            </Button>
            <Button variant="ghost" onClick={onProposalHandled}>
              이번에는 건너뛰기
            </Button>
          </>
        ) : (
          <p className="text-sm text-[var(--mg-muted)]">
            완료한 체험 결과가 도착하면 여기에서 확인한 뒤 저장할 수 있어요.
          </p>
        )}
      </section>
      <form
        key={editing?.id ?? "new"}
        className={sectionClass}
        onSubmit={submit}
      >
        <h3 className="text-lg font-semibold">
          {editing ? "운동 기록 수정" : "오늘의 움직임"}
        </h3>
        <fieldset disabled={task.busy} className="grid min-w-0 gap-4">
          <label className="grid gap-2 text-sm">
            운동 선택
            <select
              value={exerciseId}
              onChange={(e) => setExerciseId(e.target.value)}
              className={fieldClass}
            >
              {allExercises.map((exercise) => (
                <option key={exercise.id} value={exercise.id}>
                  {exercise.nameKo}
                </option>
              ))}
              {retainedExercise && (
                <option value={retainedExercise.exerciseId}>
                  {retainedExercise.exerciseName} · 저장된 운동
                </option>
              )}
              <option value="custom">직접 입력</option>
            </select>
          </label>
          {!selectedExercise && (
            <Input
              label="운동 이름"
              name="exerciseName"
              required
              maxLength={80}
              defaultValue={editing?.exerciseName}
            />
          )}
          <p className="text-xs text-[var(--mg-muted)]">
            실제로 수행한 값을 입력해 주세요. RPE는 체감 난이도(1~10)예요.
          </p>
          {sets.map((set, index) => (
            <div className="grid gap-2 rounded-xl bg-black/10 p-3" key={index}>
              <div className="flex items-center justify-between">
                <strong className="text-sm">{index + 1}세트</strong>
                {sets.length > 1 && (
                  <IconButton
                    label={`${index + 1}세트 삭제`}
                    onClick={() =>
                      setSets((s) => s.filter((_, i) => i !== index))
                    }
                  >
                    <X size={16} />
                  </IconButton>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { key: "reps", label: "반복", min: 1, max: 1000, step: 1 },
                    {
                      key: "weightKg",
                      label: "무게 kg",
                      min: 0,
                      max: 1000,
                      step: 0.5,
                    },
                    { key: "rpe", label: "RPE", min: 1, max: 10, step: 0.5 },
                  ] as const
                ).map((field) => (
                  <Input
                    key={field.key}
                    label={`${index + 1}세트 ${field.label}`}
                    type="number"
                    min={field.min}
                    max={field.max}
                    step={field.step}
                    required
                    value={set[field.key]}
                    onChange={(e) =>
                      setSets((previous) =>
                        previous.map((s, i) =>
                          i === index
                            ? { ...s, [field.key]: Number(e.target.value) }
                            : s,
                        ),
                      )
                    }
                  />
                ))}
              </div>
            </div>
          ))}
          <Button
            variant="secondary"
            disabled={sets.length >= 12}
            onClick={() =>
              setSets((s) => [
                ...s,
                { ...(s[s.length - 1] ?? createDefaultSet()) },
              ])
            }
          >
            세트 추가
          </Button>
          <Input
            label="운동 시간 (분)"
            name="durationMin"
            type="number"
            min={0}
            max={1440}
            required
            defaultValue={editing?.durationMin ?? 0}
          />
          <Input
            label="운동 메모 (선택)"
            name="note"
            maxLength={500}
            defaultValue={editing?.note}
          />
          <Button type="submit">
            {task.busy ? "저장 중…" : editing ? "운동 수정 저장" : "운동 저장"}
          </Button>
          {editing && (
            <Button variant="ghost" onClick={reset}>
              수정 취소
            </Button>
          )}
        </fieldset>
      </form>
      <p role="status" className="text-sm text-[var(--mg-lime)]">
        {notice}
      </p>
      <section aria-label="저장된 운동" className="grid gap-3">
        <h3 className="font-semibold">오늘 남긴 기록</h3>
        {query.data?.logs.length === 0 && (
          <p className="text-sm text-[var(--mg-muted)]">
            아직 운동 기록이 없어요.
          </p>
        )}
        {query.data?.logs.map((log) => (
          <article className={sectionClass} key={log.id}>
            <h4 className="font-semibold">{log.exerciseName}</h4>
            <ul className="grid gap-1 text-sm">
              {log.sets.map((set, i) => (
                <li key={i}>
                  {i + 1}세트 · {set.reps}회 × {set.weightKg}kg · RPE {set.rpe}
                </li>
              ))}
            </ul>
            <p className="text-xs text-[var(--mg-muted)]">
              {log.durationMin}분{log.note && ` · ${log.note}`}
            </p>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                aria-label={`${log.exerciseName} 수정`}
                onClick={() => edit(log)}
              >
                수정
              </Button>
              <Button
                variant="ghost"
                disabled={task.busy}
                aria-label={`${log.exerciseName} 삭제`}
                onClick={() =>
                  void task.run(async () => {
                    await api.workout.remove(log.id);
                    if (editing?.id === log.id) reset();
                    changed("운동 기록을 삭제했어요.");
                  })
                }
              >
                삭제
              </Button>
            </div>
          </article>
        ))}
      </section>
      <section className={sectionClass} aria-label="주간 볼륨">
        <h3 className="font-semibold">이번 주 운동량</h3>
        <p className="text-xs text-[var(--mg-muted)]">
          반복 수 × 무게 합계(kg) · 운동 종류에 따라 의미가 달라요.
        </p>
        <ul className="grid gap-2">
          {query.data?.volume.map((day) => (
            <li
              className="grid grid-cols-[42px_1fr_64px] items-center gap-2 text-xs"
              key={day.date}
            >
              <span>{day.date.slice(5)}</span>
              <span className="h-2 overflow-hidden rounded bg-white/10">
                <span
                  className="block h-2 rounded bg-[var(--mg-lime)]"
                  style={{ width: `${(day.volumeKg / maxVolume) * 100}%` }}
                />
              </span>
              <span className="text-right tabular-nums">{day.volumeKg} kg</span>
            </li>
          ))}
        </ul>
      </section>
      <section className={sectionClass} aria-label="3대 운동 최고 기록">
        <h3 className="font-semibold">3대 운동 PR</h3>
        <p className="text-xs text-[var(--mg-muted)]">
          기록한 세트 중 가장 큰 무게예요. 최대 1회 무게 추정치가 아니에요.
        </p>
        {query.data?.prs.length === 0 ? (
          <p className="text-sm">아직 최고 기록이 없어요.</p>
        ) : (
          query.data?.prs.map((pr) => (
            <p key={pr.exerciseId} className="text-sm">
              {pr.exerciseName} · {pr.weightKg}kg × {pr.reps}회
            </p>
          ))
        )}
      </section>
    </div>
  );
}

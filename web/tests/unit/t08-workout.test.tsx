import { webcrypto } from "node:crypto";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WorkoutPanel } from "@/components/panels/workout-panel";
import {
  createMockClientApi,
  getKstDate,
  type WorkoutInput,
} from "@/lib/client-api";

beforeEach(() => vi.stubGlobal("crypto", webcrypto));
afterEach(() => vi.unstubAllGlobals());

async function signedInApi() {
  const storage = new Map<string, string>();
  const api = createMockClientApi({
    latencyMs: 0,
    storage: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => void storage.set(key, value),
    },
  });
  await api.auth.signup({
    nickname: "체험기록",
    password: "demo-workout-password",
    gender: "female",
  });
  return api;
}

describe("T08 월드 체험 기록 수정", () => {
  it.each([
    {
      exerciseId: "front_double_biceps",
      exerciseName: "프론트 더블 바이셉스",
      source: "posing" as const,
    },
    {
      exerciseId: "breathing_class",
      exerciseName: "3분 호흡 클래스",
      source: "yoga" as const,
    },
  ])("$source 제안을 저장하고 수정해도 원래 운동 ID·이름·이벤트를 보존합니다", async (exercise) => {
    const api = await signedInApi();
    const proposal: WorkoutInput = {
      ...exercise,
      date: getKstDate(),
      sets: [],
      durationMin: 3,
      sourceEventId: `${exercise.source}-completed-1`,
    };
    const onProposalHandled = vi.fn();
    render(
      <WorkoutPanel
        api={api}
        onChanged={vi.fn()}
        proposal={proposal}
        onProposalHandled={onProposalHandled}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "체험 결과 저장" }));
    const editButton = await screen.findByRole("button", {
      name: `${exercise.exerciseName} 수정`,
    });
    expect(onProposalHandled).toHaveBeenCalledOnce();
    fireEvent.click(editButton);

    expect(screen.getByRole("combobox", { name: "운동 선택" })).toHaveValue(
      exercise.exerciseId,
    );
    expect(screen.getByLabelText(/운동 이름/)).toHaveValue(exercise.exerciseName);
    fireEvent.change(screen.getByLabelText("운동 메모 (선택)"), {
      target: { value: "체험 후 메모를 추가했어요." },
    });
    fireEvent.click(screen.getByRole("button", { name: "운동 수정 저장" }));

    await waitFor(async () => {
      const rows = await api.workout.list(proposal.date);
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({
        ...proposal,
        note: "체험 후 메모를 추가했어요.",
      });
    });
    // Keeping the event ID also preserves the API's duplicate-save protection.
    const repeated = await api.workout.add(proposal);
    expect(repeated.note).toBe("체험 후 메모를 추가했어요.");
    expect(await api.workout.list(proposal.date)).toHaveLength(1);
  });

  it("세트 없는 체험 기록에 완전한 첫 세트를 추가하고 저장할 수 있습니다", async () => {
    const api = await signedInApi();
    const log = await api.workout.add({
      date: getKstDate(),
      exerciseId: "posing_hold",
      exerciseName: "포즈 유지 체험",
      sets: [],
      durationMin: 1,
      source: "posing",
      sourceEventId: "pose-hold-completed-1",
    });
    render(<WorkoutPanel api={api} onChanged={vi.fn()} />);
    fireEvent.click(
      await screen.findByRole("button", { name: "포즈 유지 체험 수정" }),
    );
    expect(screen.queryByLabelText(/1세트 반복/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "세트 추가" }));

    expect(screen.getByLabelText(/1세트 반복/)).toHaveValue(8);
    expect(screen.getByLabelText(/1세트 무게 kg/)).toHaveValue(0);
    expect(screen.getByLabelText(/1세트 RPE/)).toHaveValue(6);
    fireEvent.change(screen.getByLabelText(/1세트 반복/), {
      target: { value: "5" },
    });
    fireEvent.click(screen.getByRole("button", { name: "운동 수정 저장" }));

    await waitFor(async () => {
      const rows = await api.workout.list(log.date);
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({
        id: log.id,
        exerciseId: "posing_hold",
        exerciseName: "포즈 유지 체험",
        source: "posing",
        sourceEventId: log.sourceEventId,
        sets: [{ reps: 5, weightKg: 0, rpe: 6 }],
      });
    });
  });
});

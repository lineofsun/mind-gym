// @vitest-environment node
import { describe, expect, it } from "vitest";
import { createMockClientApi } from "@/lib/client-api";
import { breathAt, getNpcSchedule, kstDate } from "@/lib/npc/schedule";
import { joinYoga, observeYoga, saveYogaCompletion } from "@/lib/npc/yoga";
import { checkNpcCareers } from "../../../scripts/check-npc-careers.ts";
const stamp = (time: string) => Date.parse(`2026-11-04T${time}+09:00`);
describe("KST event clock", () => {
  it("runs yoga at :00/:30 and reminds only one minute before", () => {
    expect(getNpcSchedule(stamp("12:28:59")).upcomingYoga.reminder).toBe(false);
    expect(getNpcSchedule(stamp("12:29:00")).upcomingYoga.reminder).toBe(true);
    expect(getNpcSchedule(stamp("12:30:00")).yoga.active).toBe(true);
    expect(getNpcSchedule(stamp("12:32:59")).yoga.active).toBe(true);
    expect(getNpcSchedule(stamp("12:33:00")).yoga.active).toBe(false);
    expect(getNpcSchedule(stamp("12:00:00")).yoga.active).toBe(true);
  });
  it("rotates the three bodybuilders at :15/:45 through KST midnight", () => {
    expect(
      ["00:15:00", "00:45:00", "01:15:00", "01:45:00"].map(
        (t) => getNpcSchedule(stamp(t)).posing.trainerId,
      ),
    ).toEqual([
      "trainer_lower",
      "trainer_upper",
      "trainer_free",
      "trainer_lower",
    ]);
    expect(getNpcSchedule(stamp("00:14:59")).posing.active).toBe(false);
    expect(getNpcSchedule(stamp("00:16:00")).posing.active).toBe(false);
    expect(kstDate(Date.parse("2026-11-03T15:00:00Z"))).toBe("2026-11-04");
  });
  it("counts breaths without negative or zero counts", () => {
    expect(breathAt(0)).toEqual({ phase: "들이마시기", count: 1, cycle: 1 });
    expect(breathAt(4000)).toEqual({ phase: "내쉬기", count: 1, cycle: 1 });
  });
});
describe("yoga attendance and safe ClientApi retries", () => {
  it("requires full visible participation and rejects suspended / late attendance", () => {
    const start = stamp("12:00:00"),
      p = joinYoga(start, start - 1000);
    expect(observeYoga(p, start + 180000, true)).toBe(false);
    expect(p.attendedMs).toBe(0);
    const late = joinYoga(start, start + 30000);
    expect(late.eligible).toBe(false);
    const hidden = joinYoga(start, start);
    observeYoga(hidden, start + 1000, false);
    expect(hidden.attendedMs).toBe(0);
  });
  it("records yoga once and retries growth failure without duplicate log or points", async () => {
    const start = stamp("12:00:00"),
      p = joinYoga(start, start);
    for (let ms = 250; ms <= 180000; ms += 250)
      observeYoga(p, start + ms, true);
    expect(p.attendedMs).toBe(180000);
    const api = createMockClientApi({
      latencyMs: 0,
      now: () => new Date(start + 180000),
    });
    await api.auth.signup({
      nickname: "요가검증",
      password: "testing-password-123",
      gender: "female",
      ageConfirmed: true,
    });
    api.failNext("growth.awardExperience");
    await expect(saveYogaCompletion(api, p)).rejects.toThrow();
    await saveYogaCompletion(api, p);
    const points = (await api.growth.points()).points;
    await saveYogaCompletion(api, p);
    expect(await api.workout.list()).toHaveLength(1);
    expect((await api.workout.list())[0].exerciseName).toBe("요가 3분");
    expect((await api.growth.points()).points).toBe(points);
  });
});
it("all six NPC careers exactly match the owning master", () =>
  expect(checkNpcCareers()).toEqual([]));

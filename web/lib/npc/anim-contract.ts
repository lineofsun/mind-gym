import type { NpcId, NpcState } from "./types.ts";
// T06 animation-manifest.json: names here are requested clips, never availability claims.
export const COMMON_CLIPS: Record<NpcState, string[]> = {
  Idle: ["idle", "idle_1"],
  Wander: ["walk"],
  Demonstrate: ["point"],
  Attend: ["idle", "idle_1"],
  Talk: ["talk", "talk_1", "nod"],
  Class: ["class_cue", "seated_meditation"],
  PosingTime: ["front_double_biceps"],
  Gag: ["turn_back_gag", "turn"],
  Holo: ["hover_idle", "idle"],
};
export function animationFor(
  id: NpcId,
  state: NpcState,
  available: readonly string[],
  idleFallback = true,
) {
  const demo =
    id === "trainer_lower"
      ? "squat_demo"
      : id === "trainer_upper"
        ? "lateral_raise_demo"
        : id === "trainer_free"
          ? "deadlift_coach"
          : "tea_sip";
  const candidates =
    state === "Demonstrate"
      ? [demo, ...COMMON_CLIPS[state]]
      : COMMON_CLIPS[state];
  return (
    [...candidates, ...(idleFallback ? ["idle"] : [])].find((name) =>
      available.includes(name),
    ) ?? null
  );
}
export const MANNEQUIN_BONES = [
  "Hips",
  "Spine",
  "Spine2",
  "Neck",
  "Head",
  "LeftArm",
  "LeftForeArm",
  "RightArm",
  "RightForeArm",
  "LeftUpLeg",
  "LeftLeg",
  "RightUpLeg",
  "RightLeg",
] as const;

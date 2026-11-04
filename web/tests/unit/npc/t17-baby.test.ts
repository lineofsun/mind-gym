import { describe, expect, it } from "vitest";
import { npcVisualState } from "../../../lib/npc/visual-state.ts";
import { animationFor, COMMON_CLIPS } from "../../../lib/npc/anim-contract.ts";
import {
  BABY_HEIGHT,
  BABY_TRAINER_CARD_Y,
  BABY_VISITOR_LABEL_Y,
} from "../../../lib/characters/baby-dimensions.ts";
import type { NpcId, NpcState } from "../../../lib/npc/types.ts";

const trainers: NpcId[] = [
  "trainer_lower",
  "trainer_upper",
  "trainer_free",
  "trainer_yoga",
];
describe("T17 아기 NPC 상태 유지", () => {
  it("모든 이벤트의 정지 상태는 idle, 이동 경로가 있을 때만 walk다", () => {
    for (const id of trainers)
      for (const state of Object.keys(COMMON_CLIPS) as NpcState[]) {
        const visual = npcVisualState({
          id,
          state,
          path: [],
          posingPhase: state === "PosingTime" ? "show" : null,
        });
        expect(animationFor(id, visual, ["idle", "walk"])).toBe(
          state === "Wander" ? "walk" : "idle",
        );
      }
    for (const id of trainers)
      for (const state of ["Demonstrate", "PosingTime"] as const) {
        expect(
          npcVisualState({
            id,
            state,
            path: [[1, 0, 2]],
            posingPhase: "outbound",
          }),
        ).toBe("Wander");
        expect(
          npcVisualState({ id, state, path: [[1, 0, 2]], posingPhase: "show" }),
        ).toBe("Idle");
      }
  });
  it("하니램봇과 홀로그램은 기존 상태를 그대로 유지한다", () => {
    for (const id of ["ai_honeyram", "ai_honeyram_holo"] as const)
      for (const state of Object.keys(COMMON_CLIPS) as NpcState[])
        expect(npcVisualState({ id, state, path: [], posingPhase: null })).toBe(
          state,
        );
  });
  it("클립 없는 시연·클래스·포징도 모델에서 idle로 복귀한다", () => {
    for (const id of trainers)
      for (const state of ["Demonstrate", "Class", "PosingTime"] as const)
        expect(animationFor(id, state, ["idle", "walk"])).toBe("idle");
  });
  it("새 키 비율과 이름표의 머리 위 여백을 보장한다", () => {
    expect(BABY_HEIGHT.visitor).toBeCloseTo(1.095, 2);
    expect(BABY_HEIGHT.trainer / BABY_HEIGHT.visitor).toBeCloseTo(0.9 / 0.7);
    expect(BABY_TRAINER_CARD_Y - 0.71 / 2).toBeGreaterThan(
      BABY_HEIGHT.trainer + 0.1,
    );
    expect(BABY_VISITOR_LABEL_Y - 0.11 / 2).toBeGreaterThan(
      BABY_HEIGHT.visitor + 0.1,
    );
  });
});

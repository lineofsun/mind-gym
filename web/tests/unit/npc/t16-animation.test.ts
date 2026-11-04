import { describe, expect, it } from "vitest";
import { animationFor, COMMON_CLIPS } from "../../../lib/npc/anim-contract.ts";
import type { NpcState } from "../../../lib/npc/types.ts";

describe("T16 NPC 인사 제거", () => {
  it("모든 상태에서 wave만 있는 에셋은 인사를 재생하지 않는다", () => {
    for (const state of Object.keys(COMMON_CLIPS) as NpcState[])
      expect(animationFor("trainer_lower", state, ["wave"])).toBeNull();
  });
  it("Attend는 idle로 대체하고 운동 시연 선택은 보존한다", () => {
    expect(animationFor("trainer_lower", "Attend", ["wave", "idle"])).toBe("idle");
    expect(animationFor("trainer_upper", "Demonstrate", ["idle", "lateral_raise_demo"])).toBe("lateral_raise_demo");
  });
});

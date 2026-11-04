"use client";
import { create } from "zustand";
import type { InquiryCategory } from "../client-api/index";
import type { NpcId } from "./types.ts";

export type NpcUiAction =
  | { type: "inquiry"; npcId: NpcId; category: InquiryCategory }
  | {
      type: "honeyram";
      action: "diet_plan" | "routine_plan" | "routines" | "tour" | "faq";
    }
  | { type: "talk"; npcId: NpcId }
  | { type: "classReminder"; npcId: "trainer_yoga" };
export const NPC_UI_EVENT = "mindgym:npc-action";
export const useNpcUiBridge = create<{
  action: NpcUiAction | null;
  sequence: number;
}>(() => ({ action: null, sequence: 0 }));
export function dispatchNpcAction(action: NpcUiAction) {
  useNpcUiBridge.setState((s) => ({ action, sequence: s.sequence + 1 }));
  if (typeof window !== "undefined")
    window.dispatchEvent(
      new CustomEvent<NpcUiAction>(NPC_UI_EVENT, { detail: action }),
    );
}

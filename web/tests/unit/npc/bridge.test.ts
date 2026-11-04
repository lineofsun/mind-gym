import { expect, it } from "vitest";
import {
  dispatchNpcAction,
  NPC_UI_EVENT,
  useNpcUiBridge,
  type NpcUiAction,
} from "@/lib/npc/ui-bridge";
it("publishes the same typed action to Zustand and the browser integration event", () => {
  const received: NpcUiAction[] = [];
  const listener = (event: Event) =>
    received.push((event as CustomEvent<NpcUiAction>).detail);
  window.addEventListener(NPC_UI_EVENT, listener);
  const action: NpcUiAction = {
    type: "inquiry",
    npcId: "trainer_lower",
    category: "exercise",
  };
  const before = useNpcUiBridge.getState().sequence;
  dispatchNpcAction(action);
  dispatchNpcAction(action);
  expect(useNpcUiBridge.getState().action).toEqual(action);
  expect(useNpcUiBridge.getState().sequence).toBe(before + 2);
  expect(received).toEqual([action, action]);
  window.removeEventListener(NPC_UI_EVENT, listener);
});

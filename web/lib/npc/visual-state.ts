import type { NpcActor, NpcState } from "./types.ts";

/** Outside the separate bone-driven PosingShow, babies only idle or walk. */
export function npcVisualState(
  actor: Pick<NpcActor, "id" | "state" | "path" | "posingPhase">,
): NpcState {
  if (actor.id.startsWith("ai_")) return actor.state;
  if (actor.state === "Wander") return "Wander";
  if (
    (actor.state === "PosingTime" || actor.state === "Demonstrate") &&
    actor.posingPhase !== "show" &&
    actor.path.length > 0
  )
    return "Wander";
  return "Idle";
}

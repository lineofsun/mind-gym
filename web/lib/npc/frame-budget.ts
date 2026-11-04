import type { Vec3 } from "../world/types.ts";
import type { NpcActor } from "./types.ts";
import { distance } from "./machine.ts";

/** Spread simultaneous navigation work across frames without starving a distant NPC. */
export function nextNpcBatch(
  actors: NpcActor[],
  player: Vec3,
  now: number,
  cursor = 0,
) {
  const batch: NpcActor[] = [];
  let nextCursor = cursor;
  for (
    let scanned = 0;
    scanned < actors.length && batch.length < 2;
    scanned++
  ) {
    const index = (cursor + scanned) % actors.length;
    const actor = actors[index];
    const interval =
      distance(actor.position, player) < 16 || actor.posingPhase ? 100 : 500;
    const elapsed = now - actor.lastTickAt;
    if (elapsed >= 0 && elapsed < interval) continue;
    batch.push(actor);
    nextCursor = (index + 1) % actors.length;
  }
  return { batch, cursor: nextCursor };
}

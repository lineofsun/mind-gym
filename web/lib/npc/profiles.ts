import lower from "../../content/npc/trainer_lower.json";
import upper from "../../content/npc/trainer_upper.json";
import free from "../../content/npc/trainer_free.json";
import yoga from "../../content/npc/trainer_yoga.json";
import honeyram from "../../content/npc/ai_honeyram.json";
import holo from "../../content/npc/ai_honeyram_holo.json";
import type { NpcId, NpcProfile } from "./types.ts";

export const NPC_PROFILES = [
  lower,
  upper,
  free,
  yoga,
  honeyram,
  holo,
] as NpcProfile[];
export const profileById = Object.fromEntries(
  NPC_PROFILES.map((p) => [p.id, p]),
) as Record<NpcId, NpcProfile>;

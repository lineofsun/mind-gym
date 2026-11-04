import type { Vec3 } from "../world/types.ts";

export const NPC_IDS = [
  "trainer_lower",
  "trainer_upper",
  "trainer_free",
  "trainer_yoga",
  "ai_honeyram",
  "ai_honeyram_holo",
] as const;
export type NpcId = (typeof NPC_IDS)[number];
export type NpcState =
  | "Idle"
  | "Wander"
  | "Demonstrate"
  | "Attend"
  | "Talk"
  | "Class"
  | "PosingTime"
  | "Gag"
  | "Holo";
export interface NpcProfile {
  id: NpcId;
  displayName: string;
  title: string;
  personality: string;
  introduction?: string;
  careers: string[];
  tags: string[];
  greetings: string[];
  faq: { question: string; answer: string }[];
  lines: Partial<Record<NpcState, string[]>>;
  status: "draft" | "fable_approved" | "trainer_approved";
  color: string;
}
export interface NpcActor {
  id: NpcId;
  state: NpcState;
  position: Vec3;
  home: Vec3;
  yaw: number;
  speed: number;
  until: number;
  path: Vec3[];
  lastGagAt: number;
  lastPosingId: string | null;
  posingPhase: "outbound" | "show" | "return" | null;
  showStartedAt: number | null;
  eventId: string | null;
  lastTickAt: number;
  avoidanceRetryAt: number;
  demonstrationTarget: Vec3 | null;
}
export type NpcClock = () => number;
export type NpcPathfinder = (from: Vec3, to: Vec3) => Vec3[] | null;

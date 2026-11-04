// @vitest-environment node
import { describe, expect, it } from "vitest";
import { layout } from "@/lib/world/layout";
import { allowedPosition, createNpc, distance, distanceToPolygon, GAG_COOLDOWN_MS, tickNpc, type TickContext } from "@/lib/npc/machine";
import { NPC_IDS } from "@/lib/npc/types";
import type { Vec3 } from "@/lib/world/types";

const start = Date.parse("2026-11-04T12:07:00+09:00");
const far: Vec3 = [100, 0, 100];
const context = (now = start): TickContext => ({ now, delta: .1, layout, player: far, others: [], random: () => .5, findPath: (from, to) => [from, to] });
describe("NPC zone-bound state machine", () => {
  it("uses configured homes, 0.9–1.2 m/s and 3–8 second rests", () => {
    for (const id of NPC_IDS) {
      const a = createNpc(id, layout, start, () => .5);
      expect(a.speed).toBeGreaterThanOrEqual(.9); expect(a.speed).toBeLessThanOrEqual(1.2);
      expect(a.until - start).toBeGreaterThanOrEqual(3000); expect(a.until - start).toBeLessThanOrEqual(8000);
      expect(allowedPosition(id, a.position, layout)).toBe(true);
    }
  });
  it("attends within 4 m, talks, then rests after departure", () => {
    const a = createNpc("trainer_lower", layout, start);
    tickNpc(a, { ...context(), player: [a.home[0] + 2, 0, a.home[2]] }); expect(a.state).toBe("Attend");
    tickNpc(a, { ...context(), talkingTo: a.id }); expect(a.state).toBe("Talk");
    tickNpc(a, context()); expect(a.state).toBe("Idle");
  });
  it("never wanders stationary hologram, including after talking", () => {
    const a = createNpc("ai_honeyram_holo", layout, start);
    tickNpc(a, { ...context(), talkingTo: a.id }); expect(a.state).toBe("Talk");
    tickNpc(a, context(start + 10000)); expect(a.state).toBe("Holo"); expect(a.position).toEqual(layout.npcAreas.ai_honeyram_holo.pos);
  });
  it("respects allowed and avoided zones, including 1m lower boundary clearance", () => {
    expect(allowedPosition("trainer_free", [28, 0, 8], layout)).toBe(true);
    expect(allowedPosition("trainer_yoga", [13, 0, 13], layout)).toBe(false);
    expect(allowedPosition("trainer_upper", [18.49, 0, 8], layout)).toBe(false);
    expect(allowedPosition("trainer_upper", [18.5, 0, 8], layout)).toBe(true);
  });
  it("stops at one metre, turns for the gag and enforces cooldown", () => {
    const a = createNpc("trainer_upper", layout, start);
    a.position = [18.52, 0, 9.6];
    tickNpc(a, context()); expect(a.state).toBe("Gag");
    expect(distanceToPolygon(a.position, layout.zones.find(z => z.id === "lower")!.polygon)).toBeCloseTo(1.02);
    const yaw = a.yaw;
    tickNpc(a, context(start + 5000)); expect(a.state).toBe("Idle"); expect(a.yaw).toBe(yaw);
    tickNpc(a, context(start + GAG_COOLDOWN_MS + 1)); expect(a.state).toBe("Gag");
  });
  it("does not step into another NPC or the player", () => {
    const a = createNpc("trainer_lower", layout, start), other = createNpc("trainer_free", layout, start);
    a.state = "Wander"; a.path = [[15, 0, 9.6]]; other.position = [14.5, 0, 9.6];
    const previous = [...a.position]; tickNpc(a, { ...context(), others: [other] }); expect(a.position).toEqual(previous);
    tickNpc(a, { ...context(), player: [14.5, 0, 9.6] }); expect(a.state).toBe("Attend"); expect(a.position).toEqual(previous);
  });
  it("walks to posing, holds 60 seconds after arrival, returns, and does not repeat slot", () => {
    const event = Date.parse("2026-11-04T12:15:00+09:00");
    const a = createNpc("trainer_lower", layout, event);
    let now = event;
    for (; now < event + 90000 && a.posingPhase !== "show"; now += 100) tickNpc(a, context(now));
    expect(a.posingPhase).toBe("show"); expect(distance(a.position, layout.waypoints.posing)).toBeLessThan(.15);
    const arrival = a.showStartedAt!;
    tickNpc(a, context(arrival + 59999)); expect(a.posingPhase).toBe("show");
    tickNpc(a, context(arrival + 60000)); expect(a.posingPhase).toBe("return");
    for (now = arrival + 60100; now < arrival + 150000 && a.posingPhase; now += 100) tickNpc(a, context(now));
    expect(a.posingPhase).toBeNull(); expect(distance(a.position, a.home)).toBeLessThan(.15);
    expect(a.lastPosingId).toBe(`posing:${event}`);
  });
  it("keeps yoga trainer in Class for the exact scheduled three minutes", () => {
    const event = Date.parse("2026-11-04T12:30:00+09:00"); const a = createNpc("trainer_yoga", layout, event);
    tickNpc(a, context(event)); expect(a.state).toBe("Class");
    tickNpc(a, context(event + 179999)); expect(a.state).toBe("Class");
    tickNpc(a, context(event + 180000)); expect(a.state).toBe("Idle");
  });
  it("rejects routes that detour outside the permitted polygon", () => {
    const a = createNpc("trainer_yoga", layout, start); a.until = start;
    tickNpc(a, { ...context(), findPath: (from, to) => [from, [15, 0, 13], to] }); expect(a.state).toBe("Idle");
  });
});

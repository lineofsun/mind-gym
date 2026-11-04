// @vitest-environment node
import { describe, expect, it } from "vitest";
import { layout } from "@/lib/world/layout";
import {
  allowedPosition,
  createNpc,
  distance,
  distanceToPolygon,
  GAG_COOLDOWN_MS,
  tickNpc,
  type TickContext,
} from "@/lib/npc/machine";
import { NPC_IDS } from "@/lib/npc/types";
import { animationFor } from "@/lib/npc/anim-contract";
import { nextNpcBatch } from "@/lib/npc/frame-budget";
import type { Vec3 } from "@/lib/world/types";

const start = Date.parse("2026-11-04T12:07:00+09:00");
const far: Vec3 = [100, 0, 100];
const context = (now = start): TickContext => ({
  now,
  delta: 0.1,
  layout,
  player: far,
  others: [],
  random: () => 0.5,
  findPath: (from, to) => [from, to],
});
it("spreads due NPCs over three frames without starvation or early far updates", () => {
  const actors = NPC_IDS.map((id) => createNpc(id, layout, start - 1000));
  const visited = new Set<string>();
  let cursor = 0;
  for (let frame = 0; frame < 3; frame++) {
    const next = nextNpcBatch(actors, far, start, cursor);
    expect(next.batch.length).toBeLessThanOrEqual(2);
    next.batch.forEach((a) => visited.add(a.id));
    cursor = next.cursor;
  }
  expect(visited.size).toBe(NPC_IDS.length);
  actors.forEach((a) => {
    a.lastTickAt = start;
  });
  expect(nextNpcBatch(actors, far, start + 499).batch).toHaveLength(0);
  expect(nextNpcBatch(actors, far, start - 1).batch).toHaveLength(2);
});
describe("NPC zone-bound state machine", () => {
  it("uses configured homes, 0.9–1.2 m/s and 3–8 second rests", () => {
    for (const id of NPC_IDS) {
      const a = createNpc(id, layout, start, () => 0.5);
      expect(a.speed).toBeGreaterThanOrEqual(0.9);
      expect(a.speed).toBeLessThanOrEqual(1.2);
      expect(a.until - start).toBeGreaterThanOrEqual(3000);
      expect(a.until - start).toBeLessThanOrEqual(8000);
      expect(allowedPosition(id, a.position, layout)).toBe(true);
    }
  });
  it("attends within 4 m, talks, then rests after departure", () => {
    const a = createNpc("trainer_lower", layout, start);
    tickNpc(a, { ...context(), player: [a.home[0] + 2, 0, a.home[2]] });
    expect(a.state).toBe("Attend");
    tickNpc(a, { ...context(), talkingTo: a.id });
    expect(a.state).toBe("Talk");
    tickNpc(a, context());
    expect(a.state).toBe("Idle");
  });
  it("never wanders stationary hologram, including after talking", () => {
    const a = createNpc("ai_honeyram_holo", layout, start);
    tickNpc(a, { ...context(), talkingTo: a.id });
    expect(a.state).toBe("Talk");
    tickNpc(a, context(start + 10000));
    expect(a.state).toBe("Holo");
    expect(a.position).toEqual(layout.npcAreas.ai_honeyram_holo.pos);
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
    tickNpc(a, context());
    expect(a.state).toBe("Gag");
    expect(
      distanceToPolygon(
        a.position,
        layout.zones.find((z) => z.id === "lower")!.polygon,
      ),
    ).toBeCloseTo(1.02);
    const yaw = a.yaw;
    tickNpc(a, context(start + 5000));
    expect(a.state).toBe("Idle");
    expect(a.yaw).toBe(yaw);
    tickNpc(a, context(start + GAG_COOLDOWN_MS + 1));
    expect(a.state).toBe("Gag");
  });
  it("does not step into another NPC or the player", () => {
    const a = createNpc("trainer_lower", layout, start),
      other = createNpc("trainer_free", layout, start);
    a.state = "Wander";
    a.path = [[15, 0, 9.6]];
    other.position = [14.5, 0, 9.6];
    const previous = [...a.position];
    tickNpc(a, { ...context(), others: [other] });
    expect(a.position).toEqual(previous);
    tickNpc(a, { ...context(), player: [14.5, 0, 9.6] });
    expect(a.state).toBe("Attend");
    expect(a.position).toEqual(previous);
  });
  it("walks around an idle NPC without collisions or leaving its allowed zone", () => {
    const a = createNpc("trainer_lower", layout, start, () => 0.5),
      other = createNpc("trainer_free", layout, start);
    const destination: Vec3 = [16.2, 0, 9.6];
    a.state = "Wander";
    a.path = [destination];
    other.position = [14.9, 0, 9.6];
    let minimumGap = Infinity;
    for (
      let elapsed = 0;
      elapsed < 20000 && a.state === "Wander";
      elapsed += 100
    ) {
      tickNpc(a, { ...context(start + elapsed), others: [other] });
      minimumGap = Math.min(minimumGap, distance(a.position, other.position));
      expect(allowedPosition(a.id, a.position, layout)).toBe(true);
    }
    expect(minimumGap).toBeGreaterThanOrEqual(0.75);
    expect(distance(a.position, destination)).toBeLessThan(0.1);
    expect(a.state).toBe("Idle");
  });
  it("waits safely if navigation cannot supply a detour", () => {
    const a = createNpc("trainer_lower", layout, start),
      other = createNpc("trainer_free", layout, start);
    a.state = "Wander";
    a.path = [[16.2, 0, 9.6]];
    other.position = [14.5, 0, 9.6];
    const previous = [...a.position];
    tickNpc(a, { ...context(), others: [other], findPath: () => null });
    expect(a.position).toEqual(previous);
    expect(a.avoidanceRetryAt).toBe(start + 1500);
  });
  it("rebases rest deadlines when the injected clock moves backwards", () => {
    const a = createNpc("trainer_free", layout, start + 7200000, () => 0.5);
    tickNpc(a, context(start));
    expect(a.until - start).toBe(5500);
    tickNpc(a, context(start + 5600));
    expect(a.state).toBe("Wander");
  });
  it("approaches zone equipment before demonstrating, then rests", () => {
    const a = createNpc("trainer_lower", layout, start);
    a.until = start;
    tickNpc(a, { ...context(), random: () => 0.05 });
    expect(a.state).toBe("Demonstrate");
    expect(a.demonstrationTarget).not.toBeNull();
    expect(a.path.length).toBeGreaterThan(0);
    for (let elapsed = 100; elapsed < 30000 && a.path.length; elapsed += 100) {
      tickNpc(a, context(start + elapsed));
      expect(allowedPosition(a.id, a.position, layout)).toBe(true);
    }
    expect(a.path).toHaveLength(0);
    expect(a.state).toBe("Demonstrate");
    tickNpc(a, context(a.until));
    expect(a.state).toBe("Idle");
  });
  it("distinguishes a missing dedicated clip from the idle fallback", () => {
    expect(animationFor("trainer_yoga", "Class", ["idle", "walk"])).toBe(
      "idle",
    );
    expect(
      animationFor("trainer_yoga", "Class", ["idle", "walk"], false),
    ).toBeNull();
    expect(
      animationFor(
        "trainer_yoga",
        "Class",
        ["idle", "seated_meditation"],
        false,
      ),
    ).toBe("seated_meditation");
  });
  it("walks to posing, holds 60 seconds after arrival, returns, and does not repeat slot", () => {
    const event = Date.parse("2026-11-04T12:15:00+09:00");
    const a = createNpc("trainer_lower", layout, event);
    let now = event;
    for (; now < event + 90000 && a.posingPhase !== "show"; now += 100)
      tickNpc(a, context(now));
    expect(a.posingPhase).toBe("show");
    expect(distance(a.position, layout.waypoints.posing)).toBeLessThan(0.15);
    const arrival = a.showStartedAt!;
    tickNpc(a, context(arrival + 59999));
    expect(a.posingPhase).toBe("show");
    tickNpc(a, context(arrival + 60000));
    expect(a.posingPhase).toBe("return");
    for (
      now = arrival + 60100;
      now < arrival + 150000 && a.posingPhase;
      now += 100
    )
      tickNpc(a, context(now));
    expect(a.posingPhase).toBeNull();
    expect(distance(a.position, a.home)).toBeLessThan(0.15);
    expect(a.lastPosingId).toBe(`posing:${event}`);
  });
  it("keeps yoga trainer in Class for the exact scheduled three minutes", () => {
    const event = Date.parse("2026-11-04T12:30:00+09:00");
    const a = createNpc("trainer_yoga", layout, event);
    tickNpc(a, context(event));
    expect(a.state).toBe("Class");
    tickNpc(a, context(event + 179999));
    expect(a.state).toBe("Class");
    tickNpc(a, context(event + 180000));
    expect(a.state).toBe("Idle");
  });
  it("rejects routes that detour outside the permitted polygon", () => {
    const a = createNpc("trainer_yoga", layout, start);
    a.until = start;
    tickNpc(a, {
      ...context(),
      findPath: (from, to) => [from, [15, 0, 13], to],
    });
    expect(a.state).toBe("Idle");
  });
});

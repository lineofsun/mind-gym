import { pointInPolygon } from "../world/geometry.ts";
import type { Layout, Vec2, Vec3 } from "../world/types.ts";
import { getNpcSchedule, POSING_DURATION_MS } from "./schedule.ts";
import type { NpcActor, NpcId, NpcPathfinder } from "./types.ts";

export const GAG_DISTANCE = 1;
export const GAG_COOLDOWN_MS = 90_000;
export const distance = (a: Vec3, b: Vec3) =>
  Math.hypot(a[0] - b[0], a[2] - b[2]);
export function distanceToPolygon(p: Vec3, polygon: Vec2[]) {
  if (pointInPolygon([p[0], p[2]], polygon)) return 0;
  return Math.min(
    ...polygon.map((a, i) => {
      const b = polygon[(i + 1) % polygon.length];
      const dx = b[0] - a[0],
        dz = b[1] - a[1];
      const t = Math.max(
        0,
        Math.min(
          1,
          ((p[0] - a[0]) * dx + (p[2] - a[1]) * dz) / (dx * dx + dz * dz || 1),
        ),
      );
      return Math.hypot(p[0] - a[0] - t * dx, p[2] - a[1] - t * dz);
    }),
  );
}
export function allowedPosition(id: NpcId, p: Vec3, layout: Layout) {
  const area = layout.npcAreas[id];
  const allowed = area.allowedZones ?? [area.zone];
  return (
    layout.zones.some(
      (z) => allowed.includes(z.id) && pointInPolygon([p[0], p[2]], z.polygon),
    ) &&
    !layout.zones.some(
      (z) =>
        area.avoidZones?.includes(z.id) &&
        distanceToPolygon(p, z.polygon) < GAG_DISTANCE - 1e-6,
    )
  );
}
export function createNpc(
  id: NpcId,
  layout: Layout,
  now: number,
  random = Math.random,
): NpcActor {
  const area = layout.npcAreas[id];
  const home: Vec3 = [...(area.pos ?? layout.waypoints[area.zone])];
  return {
    id,
    state: area.stationary ? "Holo" : "Idle",
    position: [...home],
    home,
    yaw: 0,
    speed: 0.9 + random() * 0.3,
    until: now + 3000 + random() * 5000,
    path: [],
    lastGagAt: -Infinity,
    lastPosingId: null,
    posingPhase: null,
    showStartedAt: null,
    eventId: null,
    lastTickAt: now,
    avoidanceRetryAt: now,
    demonstrationTarget: null,
  };
}
export interface TickContext {
  now: number;
  delta: number;
  layout: Layout;
  player: Vec3;
  others: readonly NpcActor[];
  talkingTo?: NpcId | null;
  random?: () => number;
  findPath: NpcPathfinder;
}
function facing(actor: NpcActor, target: Vec3) {
  actor.yaw = Math.atan2(
    target[0] - actor.position[0],
    target[2] - actor.position[2],
  );
}
function safeRoute(
  actor: NpcActor,
  target: Vec3,
  ctx: TickContext,
  event = false,
) {
  const route = ctx.findPath(actor.position, target);
  if (!route?.length) return false;
  if (!routeIsAllowed(actor, [actor.position, ...route], ctx, event))
    return false;
  actor.path = route.map((p) => [...p]);
  return true;
}
function routeIsAllowed(
  actor: NpcActor,
  route: Vec3[],
  ctx: TickContext,
  event: boolean,
) {
  if (event) return true;
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1],
      b = route[i],
      count = Math.ceil(distance(a, b) / 0.2);
    for (let j = 0; j <= count; j++) {
      const t = count ? j / count : 0;
      if (
        !allowedPosition(
          actor.id,
          [a[0] + (b[0] - a[0]) * t, 0, a[2] + (b[2] - a[2]) * t],
          ctx.layout,
        )
      )
        return false;
    }
  }
  return true;
}
function segmentClearance(a: Vec3, b: Vec3, point: Vec3) {
  const dx = b[0] - a[0],
    dz = b[2] - a[2];
  const t = Math.max(
    0,
    Math.min(
      1,
      ((point[0] - a[0]) * dx + (point[2] - a[2]) * dz) /
        (dx * dx + dz * dz || 1),
    ),
  );
  return distance([a[0] + t * dx, 0, a[2] + t * dz], point);
}
/** Keep Recast as the authority: route around a person, never sidestep through walls. */
function detour(
  actor: NpcActor,
  obstacle: Vec3,
  obstacles: Vec3[],
  ctx: TickContext,
  event: boolean,
) {
  if (ctx.now < actor.avoidanceRetryAt) return;
  actor.avoidanceRetryAt = ctx.now + 1500;
  const destination = actor.path.at(-1);
  if (!destination) return;
  const angle = Math.atan2(
    actor.position[2] - obstacle[2],
    actor.position[0] - obstacle[0],
  );
  for (const direction of [1, -1]) {
    const waypoints: Vec3[] = Array.from({ length: 5 }, (_, i) => {
      const theta = angle + (direction * i * Math.PI) / 4;
      return [
        obstacle[0] + Math.cos(theta) * 1.05,
        0,
        obstacle[2] + Math.sin(theta) * 1.05,
      ];
    });
    waypoints.push(destination);
    const route: Vec3[] = [actor.position];
    let valid = true;
    for (const target of waypoints) {
      const leg = ctx.findPath(route.at(-1)!, target);
      // Recast can project an unreachable candidate onto nearby floor. Do not
      // treat that projection as an exact collision-free detour waypoint.
      if (!leg?.length || distance(leg.at(-1)!, target) > 0.15) {
        valid = false;
        break;
      }
      route.push(...leg);
    }
    if (!valid || !routeIsAllowed(actor, route, ctx, event)) continue;
    if (
      obstacles.some((p) =>
        route.some(
          (b, i) =>
            i > 0 &&
            segmentClearance(route[i - 1], b, p) <
              Math.min(0.75, distance(actor.position, p)) - 1e-6,
        ),
      )
    )
      continue;
    actor.path = route.slice(1).map((p) => [...p]);
    return;
  }
}
function move(actor: NpcActor, ctx: TickContext, event = false) {
  while (actor.path.length && distance(actor.position, actor.path[0]) < 0.08)
    actor.path.shift();
  const target = actor.path[0];
  if (!target) return true;
  const d = distance(actor.position, target),
    step = Math.min(actor.speed * Math.min(ctx.delta, 0.5), d);
  const next: Vec3 = [
    actor.position[0] + ((target[0] - actor.position[0]) * step) / d,
    0,
    actor.position[2] + ((target[2] - actor.position[2]) * step) / d,
  ];
  if (!event && !allowedPosition(actor.id, next, ctx.layout)) {
    actor.path = [];
    return true;
  }
  const obstacles = [
    ctx.player,
    ...ctx.others.filter((a) => a.id !== actor.id).map((a) => a.position),
  ];
  const blocker = obstacles.find(
    (p) =>
      distance(next, p) < 0.75 &&
      distance(next, p) < distance(actor.position, p),
  );
  if (blocker) {
    detour(actor, blocker, obstacles, ctx, event);
    return false;
  }
  facing(actor, target);
  actor.position = next;
  return false;
}
function rest(actor: NpcActor, now: number, random: () => number) {
  actor.state = "Idle";
  actor.path = [];
  actor.demonstrationTarget = null;
  actor.until = now + 3000 + random() * 5000;
}
function beginDemonstration(actor: NpcActor, ctx: TickContext) {
  const area = ctx.layout.npcAreas[actor.id],
    zones = area.allowedZones ?? [area.zone];
  const equipment = ctx.layout.equipment
    .filter((e) => e.demo && zones.includes(e.zone))
    .sort(
      (a, b) =>
        distance(actor.position, a.pos) - distance(actor.position, b.pos),
    )
    .slice(0, 4);
  for (const item of equipment) {
    const size = ctx.layout.catalog[item.type].size;
    const clearance = Math.max(size[0], size[2]) / 2 + 0.8;
    for (const turn of [0, Math.PI / 2, -Math.PI / 2, Math.PI]) {
      const angle = (item.rotY * Math.PI) / 180 + turn;
      const target: Vec3 = [
        item.pos[0] + Math.sin(angle) * clearance,
        0,
        item.pos[2] + Math.cos(angle) * clearance,
      ];
      if (
        allowedPosition(actor.id, target, ctx.layout) &&
        safeRoute(actor, target, ctx)
      ) {
        actor.demonstrationTarget = [...item.pos];
        actor.state = "Demonstrate";
        return true;
      }
    }
  }
  return false;
}
/** Mutates only its actor, never layout/player. Tick at 10 Hz nearby / 2 Hz far away. */
export function tickNpc(actor: NpcActor, ctx: TickContext) {
  const { now, layout, player } = ctx,
    random = ctx.random ?? Math.random;
  // An injected clock (or an adjusted system clock) must not leave rest/gag
  // deadlines hours in the future after moving backwards.
  if (now < actor.lastTickAt) {
    const shift = now - actor.lastTickAt;
    actor.until += shift;
    actor.lastGagAt += shift;
    actor.avoidanceRetryAt += shift;
    if (actor.showStartedAt !== null) actor.showStartedAt += shift;
  }
  actor.lastTickAt = now;
  const schedule = getNpcSchedule(now);
  const stationary = layout.npcAreas[actor.id].stationary;
  if (actor.id === "trainer_yoga" && schedule.yoga.active) {
    if (actor.eventId !== schedule.yoga.id) {
      actor.eventId = schedule.yoga.id;
      actor.path = [];
    }
    actor.state = "Class";
    if (distance(actor.position, actor.home) > 0.15) {
      if (!actor.path.length) safeRoute(actor, actor.home, ctx);
      move(actor, ctx);
    }
    facing(actor, player);
    return;
  }
  if (
    schedule.posing.active &&
    actor.id === schedule.posing.trainerId &&
    actor.lastPosingId !== schedule.posing.id
  ) {
    actor.lastPosingId = schedule.posing.id;
    actor.eventId = schedule.posing.id;
    actor.posingPhase = "outbound";
    actor.showStartedAt = null;
    actor.path = [];
  }
  if (actor.posingPhase) {
    actor.state = "PosingTime";
    const target =
      actor.posingPhase === "return" ? actor.home : layout.waypoints.posing;
    if (actor.posingPhase === "show") {
      if (now - actor.showStartedAt! >= POSING_DURATION_MS) {
        actor.posingPhase = "return";
        actor.path = [];
      }
      return;
    }
    if (!actor.path.length && distance(actor.position, target) > 0.15)
      safeRoute(actor, target, ctx, true);
    move(actor, ctx, true);
    if (distance(actor.position, target) < 0.15) {
      if (actor.posingPhase === "outbound") {
        actor.posingPhase = "show";
        actor.showStartedAt = now;
        actor.path = [];
      } else {
        actor.posingPhase = null;
        actor.eventId = null;
        actor.showStartedAt = null;
        rest(actor, now, random);
      }
    }
    return;
  }
  if (ctx.talkingTo === actor.id) {
    actor.state = "Talk";
    facing(actor, player);
    return;
  }
  if (actor.state === "Gag" && now < actor.until) return;
  const lower = layout.zones.find((z) => z.id === "lower");
  if (
    actor.id === "trainer_upper" &&
    lower &&
    distanceToPolygon(actor.position, lower.polygon) <= 1.08 &&
    now - actor.lastGagAt >= GAG_COOLDOWN_MS
  ) {
    actor.state = "Gag";
    actor.lastGagAt = now;
    actor.until = now + 3500;
    actor.path = [];
    actor.yaw += Math.PI;
    return;
  }
  if (distance(actor.position, player) < 4) {
    actor.state = "Attend";
    facing(actor, player);
    return;
  }
  if (stationary) {
    actor.state = "Holo";
    actor.path = [];
    return;
  }
  if (["Attend", "Talk", "Class", "Gag"].includes(actor.state)) {
    rest(actor, now, random);
    return;
  }
  if (actor.state === "Wander") {
    if (move(actor, ctx)) rest(actor, now, random);
    return;
  }
  if (actor.state === "Demonstrate") {
    if (actor.path.length) {
      if (move(actor, ctx)) {
        actor.until = now + 5000;
        if (actor.demonstrationTarget) facing(actor, actor.demonstrationTarget);
      }
    } else if (now >= actor.until) rest(actor, now, random);
    return;
  }
  if (now < actor.until) return;
  if (
    random() < 0.15 &&
    actor.id.startsWith("trainer") &&
    beginDemonstration(actor, ctx)
  )
    return;
  // Regularly approach the safe boundary point so the upper-trainer gag is observable.
  if (
    actor.id === "trainer_upper" &&
    now - actor.lastGagAt > GAG_COOLDOWN_MS &&
    lower &&
    random() < 0.4
  ) {
    const boundaryX = Math.max(...lower.polygon.map((p) => p[0]));
    if (
      safeRoute(actor, [boundaryX + GAG_DISTANCE + 0.02, 0, actor.home[2]], ctx)
    ) {
      actor.state = "Wander";
      return;
    }
  }
  const area = layout.npcAreas[actor.id],
    allowed = area.allowedZones ?? [area.zone];
  const zones = layout.zones.filter((z) => allowed.includes(z.id));
  for (let attempt = 0; attempt < 3; attempt++) {
    const zone = zones[Math.floor(random() * zones.length)];
    const xs = zone.polygon.map((p) => p[0]),
      zs = zone.polygon.map((p) => p[1]);
    const target: Vec3 = [
      Math.min(...xs) + random() * (Math.max(...xs) - Math.min(...xs)),
      0,
      Math.min(...zs) + random() * (Math.max(...zs) - Math.min(...zs)),
    ];
    if (
      allowedPosition(actor.id, target, layout) &&
      safeRoute(actor, target, ctx)
    ) {
      actor.state = "Wander";
      return;
    }
  }
  rest(actor, now, random);
}

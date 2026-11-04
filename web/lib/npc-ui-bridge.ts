import type { InquiryCategory, InquiryMeta } from "./client-api/index.ts";

/** DOM contract emitted by T07's lib/npc/ui-bridge.ts. Subscribe to this once. */
export const NPC_UI_EVENT = "mindgym:npc-action";

export const NPC_UI_IDS = [
  "trainer_lower",
  "trainer_upper",
  "trainer_free",
  "trainer_yoga",
  "ai_honeyram",
  "ai_honeyram_holo",
] as const;

export type NpcId = (typeof NPC_UI_IDS)[number];
export type HoneyramMode = "ai_honeyram" | "ai_honeyram_holo";
export type HumanNpcId = Exclude<NpcId, HoneyramMode>;
export type HoneyramView = "profile" | "routines" | "tour" | "faq";
export type HoneyramAction =
  "diet_plan" | "routine_plan" | Exclude<HoneyramView, "profile">;

export type NpcUiAction =
  | { type: "inquiry"; npcId: NpcId; category: InquiryCategory }
  | {
      type: "honeyram";
      action: HoneyramAction;
      /** Optional extension; the current T07 producer omits the origin. */
      npcId?: HoneyramMode;
    }
  | { type: "talk"; npcId: NpcId }
  | { type: "classReminder"; npcId: "trainer_yoga" };

/** Structurally compatible with the panel's TrainerRequest; no API call or consent. */
export interface NpcInquiryDraft {
  category: InquiryCategory;
  content: string;
  trainerId: HumanNpcId | "ai_honeyram";
  meta?: InquiryMeta;
}

export type NpcUiRoute =
  | { type: "inquiry"; draft: NpcInquiryDraft }
  | { type: "honeyram"; mode: HoneyramMode; view: HoneyramView }
  | { type: "talk"; npcId: HumanNpcId }
  | { type: "classReminder"; npcId: "trainer_yoga" };

const inquiryCategories: readonly InquiryCategory[] = [
  "exercise",
  "diet",
  "pain",
  "other",
  "cardio",
];
const honeyramActions: readonly HoneyramAction[] = [
  "diet_plan",
  "routine_plan",
  "routines",
  "tour",
  "faq",
];

function memberOf<T extends string>(
  values: readonly T[],
  value: unknown,
): value is T {
  return (
    typeof value === "string" && values.some((candidate) => candidate === value)
  );
}

function isHoneyram(value: NpcId): value is HoneyramMode {
  return value === "ai_honeyram" || value === "ai_honeyram_holo";
}

/** Unknown fields are discarded so an event cannot prefill PIN, consent or answers. */
export function parseNpcUiAction(detail: unknown): NpcUiAction | null {
  if (typeof detail !== "object" || detail === null || Array.isArray(detail))
    return null;
  try {
    const value = detail as Record<string, unknown>;
    if (!Object.hasOwn(value, "type")) return null;
    switch (value.type) {
      case "inquiry": {
        const npcId = value.npcId;
        const category = value.category;
        if (
          !Object.hasOwn(value, "npcId") ||
          !Object.hasOwn(value, "category") ||
          !memberOf(NPC_UI_IDS, npcId) ||
          !memberOf(inquiryCategories, category)
        )
          return null;
        return { type: "inquiry", npcId, category };
      }
      case "honeyram": {
        const action = value.action;
        if (
          !Object.hasOwn(value, "action") ||
          !memberOf(honeyramActions, action)
        )
          return null;
        const npcId = Object.hasOwn(value, "npcId") ? value.npcId : undefined;
        if (
          npcId !== undefined &&
          npcId !== "ai_honeyram" &&
          npcId !== "ai_honeyram_holo"
        )
          return null;
        return { type: "honeyram", action, ...(npcId ? { npcId } : {}) };
      }
      case "talk": {
        const npcId = value.npcId;
        if (!Object.hasOwn(value, "npcId") || !memberOf(NPC_UI_IDS, npcId))
          return null;
        return { type: "talk", npcId };
      }
      case "classReminder":
        // The abbreviated task contract omits npcId; T07 explicitly sends trainer_yoga.
        if (Object.hasOwn(value, "npcId") && value.npcId !== "trainer_yoga")
          return null;
        return { type: "classReminder", npcId: "trainer_yoga" };
      default:
        return null;
    }
  } catch {
    // Malformed property getters/proxies from a third-party event are ignored.
    return null;
  }
}

/** Pure routing only. The HUD opens a draft; users still confirm their PIN and consent. */
export function resolveNpcUiAction(detail: unknown): NpcUiRoute | null {
  const action = parseNpcUiAction(detail);
  if (!action) return null;
  switch (action.type) {
    case "inquiry": {
      const trainerId =
        action.category === "pain" || action.category === "cardio"
          ? "trainer_free"
          : isHoneyram(action.npcId)
            ? "ai_honeyram"
            : action.npcId;
      return {
        type: "inquiry",
        draft: { category: action.category, content: "", trainerId },
      };
    }
    case "honeyram":
      if (action.action === "diet_plan" || action.action === "routine_plan") {
        const diet = action.action === "diet_plan";
        return {
          type: "inquiry",
          draft: {
            category: diet ? "diet" : "exercise",
            content: diet
              ? "식단 설계를 요청합니다. 목표와 평소 식습관을 함께 참고해 주세요."
              : "운동 루틴 설계를 요청합니다. 목표와 운동 가능한 일수를 함께 참고해 주세요.",
            trainerId: "ai_honeyram",
            meta: { trainerId: "ai_honeyram", requestType: action.action },
          },
        };
      }
      return {
        type: "honeyram",
        mode: action.npcId ?? "ai_honeyram",
        view: action.action,
      };
    case "talk":
      return isHoneyram(action.npcId)
        ? { type: "honeyram", mode: action.npcId, view: "profile" }
        : { type: "talk", npcId: action.npcId };
    case "classReminder":
      return action;
  }
}

/**
 * React: useEffect(() => subscribeNpcUiActions(handleRoute), [handleRoute]).
 * Only DOM events are consumed: subscribing to T07's zustand action as well would
 * open each request twice. No replay on mount, server access, or API mutation.
 * Pass a target for tests; omitted target uses window, and null disables listening.
 */
export function subscribeNpcUiActions(
  onRoute: (route: NpcUiRoute) => void,
  target?: EventTarget | null,
): () => void {
  const source =
    target === undefined
      ? typeof window === "undefined"
        ? null
        : window
      : target;
  if (!source) return () => {};
  let subscribed = true;
  function onAction(event: Event) {
    if (!subscribed || !("detail" in event)) return;
    let detail: unknown;
    try {
      detail = (event as CustomEvent<unknown>).detail;
    } catch {
      return;
    }
    const route = resolveNpcUiAction(detail);
    if (route) onRoute(route);
  }
  source.addEventListener(NPC_UI_EVENT, onAction);
  return () => {
    if (!subscribed) return;
    subscribed = false;
    source.removeEventListener(NPC_UI_EVENT, onAction);
  };
}

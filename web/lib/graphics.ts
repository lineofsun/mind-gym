export type GraphicsTier = "low" | "medium" | "high";
export type GraphicsQuality = "auto" | GraphicsTier;
export type GraphicsView = "auto" | "3d" | "simple";
export type GraphicsCapabilities = {
  webgl: boolean;
  phone: boolean;
  lowMemory: boolean;
};
export type GraphicsPreferences = {
  quality: GraphicsQuality;
  view: GraphicsView;
};
export const DEFAULT_GRAPHICS: GraphicsPreferences = {
  quality: "auto",
  view: "auto",
};
export const GRAPHICS_STORAGE_KEY = "mind-gym.graphics.v1";

export function deviceCapabilities(input: {
  webgl: boolean;
  userAgent?: string;
  narrowTouchScreen?: boolean;
  deviceMemory?: number;
  hardwareConcurrency?: number;
}): GraphicsCapabilities {
  return {
    webgl: input.webgl,
    phone:
      /iPhone|iPod|Android.*Mobile|Windows Phone/i.test(
        input.userAgent ?? "",
      ) || Boolean(input.narrowTouchScreen),
    lowMemory:
      (typeof input.deviceMemory === "number" &&
        input.deviceMemory > 0 &&
        input.deviceMemory <= 2) ||
      (typeof input.hardwareConcurrency === "number" &&
        input.hardwareConcurrency > 0 &&
        input.hardwareConcurrency <= 2),
  };
}

export function graphicsPolicy(
  capabilities: GraphicsCapabilities,
  preferences: GraphicsPreferences = DEFAULT_GRAPHICS,
) {
  const tier: GraphicsTier =
    preferences.quality === "auto"
      ? capabilities.phone || capabilities.lowMemory
        ? "low"
        : "medium"
      : preferences.quality;
  const reason = !capabilities.webgl
    ? "unsupported"
    : preferences.view === "simple"
      ? "selected"
      : capabilities.lowMemory && preferences.view !== "3d"
        ? "limited"
        : null;
  return {
    tier,
    simple: reason !== null,
    reason,
    dpr: tier === "low" ? 0.75 : tier === "medium" ? 1 : 1.5,
    shadows: false,
    bloom: false,
    postprocessing: false,
  } as const;
}

export function parseGraphicsPreferences(value: unknown): GraphicsPreferences {
  const stored =
    value && typeof value === "object"
      ? (value as Record<string, unknown>)
      : {};
  return {
    quality: ["auto", "low", "medium", "high"].includes(String(stored.quality))
      ? (stored.quality as GraphicsQuality)
      : "auto",
    view: ["auto", "3d", "simple"].includes(String(stored.view))
      ? (stored.view as GraphicsView)
      : "auto",
  };
}

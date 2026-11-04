"use client";
import { create } from "zustand";
import {
  DEFAULT_GRAPHICS,
  GRAPHICS_STORAGE_KEY,
  deviceCapabilities,
  parseGraphicsPreferences,
  type GraphicsCapabilities,
  type GraphicsPreferences,
} from "./graphics";

type GraphicsState = {
  capabilities: GraphicsCapabilities | null;
  preferences: GraphicsPreferences;
  failure: string | null;
  initialize: () => void;
  update: (preferences: Partial<GraphicsPreferences>) => void;
  fail: (reason: string) => void;
  retry: () => void;
};

function detectCapabilities(): GraphicsCapabilities {
  let webgl = false;
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2");
    webgl = Boolean(context);
    context?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    webgl = false;
  }
  return deviceCapabilities({
    webgl,
    userAgent: navigator.userAgent,
    narrowTouchScreen: window.matchMedia(
      "(max-width: 767px) and (pointer: coarse)",
    ).matches,
    deviceMemory: (navigator as Navigator & { deviceMemory?: number })
      .deviceMemory,
    hardwareConcurrency: navigator.hardwareConcurrency,
  });
}

export const useGraphicsStore = create<GraphicsState>((set, get) => ({
  capabilities: null,
  preferences: DEFAULT_GRAPHICS,
  failure: null,
  initialize() {
    if (get().capabilities) return;
    let preferences = DEFAULT_GRAPHICS;
    try {
      preferences = parseGraphicsPreferences(
        JSON.parse(localStorage.getItem(GRAPHICS_STORAGE_KEY) ?? "null"),
      );
    } catch {
      /* Storage restrictions must not block entry. */
    }
    set({ capabilities: detectCapabilities(), preferences });
  },
  update(patch) {
    const preferences = parseGraphicsPreferences({
      ...get().preferences,
      ...patch,
    });
    set({ preferences, failure: null });
    try {
      localStorage.setItem(GRAPHICS_STORAGE_KEY, JSON.stringify(preferences));
    } catch {
      /* Keep this session usable. */
    }
  },
  fail(reason) {
    set({ failure: reason });
  },
  retry() {
    set({ failure: null, capabilities: detectCapabilities() });
  },
}));

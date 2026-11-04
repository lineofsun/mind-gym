import { describe, expect, it } from "vitest";
import {
  deviceCapabilities,
  graphicsPolicy,
  parseGraphicsPreferences,
} from "@/lib/graphics";

describe("beta graphics defaults", () => {
  it("defaults a desktop to Medium and a phone to Low with effects off", () => {
    const desktop = deviceCapabilities({
      webgl: true,
      userAgent: "Windows NT",
      deviceMemory: 8,
      hardwareConcurrency: 8,
    });
    const phone = deviceCapabilities({
      webgl: true,
      userAgent: "Mozilla Android Mobile",
      deviceMemory: 4,
      hardwareConcurrency: 8,
    });
    expect(graphicsPolicy(desktop)).toMatchObject({
      tier: "medium",
      simple: false,
      shadows: false,
      bloom: false,
      postprocessing: false,
    });
    expect(graphicsPolicy(phone)).toMatchObject({
      tier: "low",
      dpr: 0.75,
      simple: false,
    });
  });
  it("keeps unsupported and constrained devices usable without 3D", () => {
    const unsupported = deviceCapabilities({ webgl: false });
    expect(
      graphicsPolicy(unsupported, { quality: "high", view: "3d" }),
    ).toMatchObject({ simple: true, reason: "unsupported" });
    const constrained = deviceCapabilities({ webgl: true, deviceMemory: 2 });
    expect(graphicsPolicy(constrained)).toMatchObject({
      tier: "low",
      simple: true,
      reason: "limited",
    });
    expect(
      graphicsPolicy(constrained, { quality: "auto", view: "3d" }).simple,
    ).toBe(false);
  });
  it("honors simple view and sanitizes invalid stored preferences", () => {
    expect(
      graphicsPolicy(
        { webgl: true, phone: false, lowMemory: false },
        { quality: "medium", view: "simple" },
      ).reason,
    ).toBe("selected");
    expect(
      parseGraphicsPreferences({ quality: "ultra", view: "broken" }),
    ).toEqual({ quality: "auto", view: "auto" });
    expect(parseGraphicsPreferences(null)).toEqual({
      quality: "auto",
      view: "auto",
    });
    expect(
      parseGraphicsPreferences({ quality: "low", view: "simple" }),
    ).toEqual({ quality: "low", view: "simple" });
  });
});

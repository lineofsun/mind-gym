import type { QualityTier } from "./types";

export const QUALITY_PRESETS = {
  high: {
    label: "높음",
    dpr: 1.5,
    shadows: true,
    mirrorResolution: 512,
    drawCallBudget: 300,
  },
  medium: {
    label: "보통",
    dpr: 1,
    shadows: false,
    // ADR-007(베타): 실시간 거울 반사는 High에서만. 기본 티어(Medium/Low)는 정적 반사.
    mirrorResolution: 0,
    drawCallBudget: 150,
  },
  low: {
    label: "낮음",
    dpr: 0.75,
    shadows: false,
    mirrorResolution: 0,
    drawCallBudget: 100,
  },
} as const;
export function sampledTier(
  current: QualityTier,
  frameMs: number,
  mobile: boolean,
): QualityTier {
  const budget = mobile ? 33.4 : 17.6;
  if (frameMs > budget * 1.2) return current === "high" ? "medium" : "low";
  return current;
}
export function percentile(values: number[], p: number) {
  const sorted = [...values].sort((a, b) => a - b);
  return (
    sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] ?? 0
  );
}

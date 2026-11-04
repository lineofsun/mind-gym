"use client";

import dynamic from "next/dynamic";
import { LandingScene } from "./world-canvas";
import {
  Component,
  type ReactNode,
  useState,
  useSyncExternalStore,
} from "react";
import { useReducedMotion } from "@/lib/world/use-reduced-motion";

const SmokeScene = dynamic(() => import("./smoke-scene"), {
  ssr: false,
  loading: () => (
    <p role="status" className="p-6 text-muted">
      가상 공간 미리보기를 준비하고 있어요.
    </p>
  ),
});

class PreviewBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return (
        <p role="status" className="p-6 text-muted">
          3D 미리보기를 불러오지 못했어요. 최신 브라우저에서 다시 열어 주세요.
        </p>
      );
    }

    return this.props.children;
  }
}

function LegacySmokeCanvas() {
  const [paused, setPaused] = useState(false);
  const reducedMotion = useReducedMotion();
  const animate = !paused && !reducedMotion;

  return (
    <section aria-label="가상 공간 미리보기" className="space-y-4">
      <PreviewBoundary>
        <div
          role="img"
          aria-label="어두운 배경에 노란색 상자가 떠 있는 3D 미리보기"
          className="aspect-[4/3] overflow-hidden rounded-2xl bg-surface sm:aspect-video"
        >
          <SmokeScene animate={animate} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-muted">가상 공간 미리보기</p>
          <button
            type="button"
            disabled={Boolean(reducedMotion)}
            onClick={() => setPaused((value) => !value)}
            className="min-h-11 cursor-pointer rounded-lg border border-muted/50 px-4 py-2 text-sm hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent disabled:cursor-default disabled:text-muted"
          >
            {reducedMotion
              ? "화면 움직임 줄이기 사용 중"
              : paused
                ? "회전 재생"
                : "회전 멈추기"}
          </button>
        </div>
      </PreviewBoundary>
    </section>
  );
}
const subscribePreview = () => () => {};
const getPreview = () =>
  new URLSearchParams(window.location.search).get("world-preview") === "1";
/** 기존 T01a 검사를 유지하며, 명시적인 URL에서만 T02 전체 화면을 엽니다. */
export function SmokeCanvas() {
  const preview = useSyncExternalStore(
    subscribePreview,
    getPreview,
    () => false,
  );
  if (!preview) return <LegacySmokeCanvas />;
  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 1 }}>
      <LandingScene initialView="dollhouse" />
    </div>
  );
}

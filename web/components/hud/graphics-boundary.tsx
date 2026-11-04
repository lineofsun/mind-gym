"use client";
import { Component, useEffect, type ReactNode } from "react";
import { Button } from "@/components/ui/kit";
import { graphicsPolicy } from "@/lib/graphics";
import { useGraphicsStore } from "@/lib/graphics-store";

export function WorldLoading({ progress }: { progress?: number }) {
  const percent =
    typeof progress === "number" && Number.isFinite(progress)
      ? Math.max(0, Math.min(100, Math.round(progress)))
      : undefined;
  return (
    <div
      className="absolute inset-0 grid place-items-center p-6"
      role="status"
      data-testid="world-loading"
    >
      <div className="grid w-full max-w-xs gap-4 rounded-2xl bg-[var(--mg-bg)]/95 p-5 text-center">
        <p className="font-semibold">둘러볼 공간을 준비하고 있어요.</p>
        <progress
          className="h-2 w-full accent-[var(--mg-lime)]"
          aria-label="공간 불러오기"
          value={percent}
          max={100}
        />
        <p className="text-sm text-[var(--mg-muted)]">
          {percent === undefined ? "불러오는 중" : `${percent}%`} · 기록과
          문의는 먼저 사용할 수 있어요.
        </p>
        <Button
          variant="secondary"
          onClick={() => useGraphicsStore.getState().update({ view: "simple" })}
        >
          간편 보기로 계속
        </Button>
      </div>
    </div>
  );
}

class SceneBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    useGraphicsStore.getState().fail("3D 공간을 불러오지 못했어요.");
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function GraphicsBoundary({
  children,
  className = "",
  onOpenGuide,
}: {
  children: ReactNode;
  className?: string;
  onOpenGuide?: () => void;
}) {
  const { capabilities, preferences, failure, initialize, retry } =
    useGraphicsStore();
  useEffect(() => {
    initialize();
  }, [initialize]);
  const policy = capabilities
    ? graphicsPolicy(capabilities, preferences)
    : null;
  const simple = Boolean(policy?.simple || failure);
  return (
    <div
      className={`relative h-full w-full ${className}`}
      data-testid="graphics-surface"
      data-graphics-tier={policy?.tier ?? "checking"}
      data-view-mode={simple ? "simple" : "3d"}
    >
      {!policy ? (
        <WorldLoading />
      ) : simple ? (
        <section
          className="absolute inset-0 grid place-items-center bg-[var(--mg-bg)] p-6"
          aria-label="간편 보기"
        >
          <div className="grid w-full max-w-sm gap-4 rounded-2xl border border-[var(--mg-border)] bg-white/5 p-6">
            <p className="text-sm text-[var(--mg-muted)]">
              내 속도로, MIND GYM
            </p>
            <h2 className="text-2xl font-semibold">간편 보기</h2>
            <p className="text-sm leading-relaxed text-[var(--mg-muted)]">
              {failure ||
                (policy.reason === "unsupported"
                  ? "이 기기에서는 3D 화면을 사용할 수 없어요."
                  : policy.reason === "limited"
                    ? "기기 부담을 줄여 가볍게 시작해요."
                    : "가볍게 필요한 기능부터 사용해요.")}{" "}
              3D 없이도 출석·식단·운동 기록과 문의를 사용할 수 있어요.
            </p>
            {onOpenGuide && (
              <Button onClick={onOpenGuide}>기록과 안내 메뉴 열기</Button>
            )}
            {failure && (
              <Button variant="secondary" onClick={retry}>
                3D 다시 불러오기
              </Button>
            )}
            <p className="text-xs leading-5 text-[var(--mg-muted)]">
              화면 방식은 환경 설정에서 바꿀 수 있어요.
            </p>
          </div>
        </section>
      ) : (
        <SceneBoundary>{children}</SceneBoundary>
      )}
    </div>
  );
}

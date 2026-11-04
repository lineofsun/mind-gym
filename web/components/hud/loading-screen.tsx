"use client";

import { ArrowRight, Pause, Play } from "lucide-react";
import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";

const tips = [
  "원판은 사용 후 제자리에. 다음 사람을 위한 배려예요.",
  "운동 후에는 기구를 가볍게 닦아 주세요.",
  "쉬는 동안 기구를 같이 써도 되는지 먼저 물어보세요.",
];

export function LoadingScreen({ progress }: { progress?: number }) {
  const [tipIndex, setTipIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const percent =
    progress === undefined
      ? undefined
      : Number.isFinite(progress)
        ? Math.max(0, Math.min(100, Math.round(progress)))
        : 0;

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(
      () => setTipIndex((index) => (index + 1) % tips.length),
      6000,
    );
    return () => window.clearInterval(timer);
  }, [paused]);

  return (
    <Dialog.Root open>
      <Dialog.Portal>
        <Dialog.Content
          className="mg-loading"
          onEscapeKeyDown={(event) => event.preventDefault()}
          onInteractOutside={(event) => event.preventDefault()}
        >
          <p className="mg-wordmark">MIND GYM</p>
          <Dialog.Title>내 속도로 시작하는 운동.</Dialog.Title>
          <Dialog.Description>
            잠시만요. 둘러볼 공간을 준비하고 있어요.
          </Dialog.Description>
          <div className="mg-loading-progress">
            <progress aria-label="입장 준비 진행률" value={percent} max={100} />
            <span>
              {percent === undefined ? "입장 준비 중" : `${percent}%`}
            </span>
          </div>
          <div className="mg-loading-tip">
            <p>함께 쓰는 공간의 작은 약속</p>
            <p>{tips[tipIndex]}</p>
            <div className="mg-loading-tip-controls">
              <button
                className="mg-icon-button"
                type="button"
                aria-label={
                  paused ? "매너 팁 자동 전환 재생" : "매너 팁 자동 전환 멈추기"
                }
                aria-pressed={paused}
                onClick={() => setPaused((value) => !value)}
              >
                {paused ? (
                  <Play size={18} aria-hidden="true" />
                ) : (
                  <Pause size={18} aria-hidden="true" />
                )}
              </button>
              <button
                className="mg-button mg-button-secondary"
                type="button"
                onClick={() =>
                  setTipIndex((index) => (index + 1) % tips.length)
                }
              >
                다음 약속 <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

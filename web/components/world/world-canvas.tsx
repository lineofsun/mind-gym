"use client";
import dynamic from "next/dynamic";
import { Component, type ReactNode } from "react";
import type { WorldCanvasProps } from "@/lib/world/types";
import styles from "./world-styles";
const Scene = dynamic(() => import("./world-scene"), {
  ssr: false,
  loading: () => (
    <div className={styles.fallback} role="status">
      <p>
        헬스장을 준비하고 있어요.
        <br />
        처음에는 바닥을 눌러 천천히 걸어 보세요.
      </p>
    </div>
  ),
});
class WorldBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className={styles.fallback} role="alert">
        <p>
          3D 화면을 불러오지 못했어요. 다시 불러오거나 브라우저의 그래픽 가속
          설정을 확인해 주세요.
        </p>
        <button onClick={() => this.setState({ failed: false })}>
          다시 시도
        </button>
      </div>
    ) : (
      this.props.children
    );
  }
}
export function WorldCanvas(props: WorldCanvasProps) {
  return (
    <WorldBoundary>
      <Scene {...props} />
    </WorldBoundary>
  );
}
export function LandingScene(props: WorldCanvasProps) {
  return (
    <WorldCanvas {...props} initialView={props.initialView ?? "dollhouse"} />
  );
}

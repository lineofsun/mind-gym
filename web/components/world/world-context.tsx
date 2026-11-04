"use client";
import { createContext, useContext } from "react";
import { createStore, type StoreApi } from "zustand/vanilla";
import { useStore } from "zustand";
import { Vector3 } from "three";
import { layout } from "@/lib/world/layout";
import { entryCamera, FIRST_PERSON_CAMERA } from "@/lib/world/entry-camera";
import type { CapsuleCollision } from "@/lib/world/physics";
import type { WorldNavigation } from "@/lib/world/navigation";
import type { QualityTier, Vec3, ViewMode } from "@/lib/world/types";

export interface WorldState {
  view: ViewMode;
  quality: QualityTier;
  qualityMode: "auto" | QualityTier;
  mobile: boolean;
  ready: boolean;
  locked: boolean;
  flying: boolean;
  moving: boolean;
  reducedMotion: boolean;
  status: string;
  selected: string | null;
  zone: string;
  position: Vec3;
  yaw: number;
  fps: number;
  frameP95: number;
  calls: number;
  triangles: number;
  renderer: string;
  fov: number;
  vignette: boolean;
  contextLost: boolean;
  clickToMove: boolean;
}
export function makeWorldStore(initialView: ViewMode) {
  return createStore<WorldState>(() => ({
    view: initialView,
    quality: "medium",
    qualityMode: "auto",
    mobile: false,
    ready: false,
    locked: false,
    flying: false,
    moving: false,
    reducedMotion: false,
    status: "걸을 수 있는 바닥을 준비하고 있어요.",
    selected: null,
    zone: "entrance",
    position: [...layout.spawn.pos],
    yaw: entryCamera(layout).yaw,
    fps: 0,
    frameP95: 0,
    calls: 0,
    triangles: 0,
    renderer: "",
    fov: FIRST_PERSON_CAMERA.fov,
    vignette: true,
    contextLost: false,
    clickToMove: false,
  }));
}
export class WorldRuntime {
  position = new Vector3(...layout.spawn.pos);
  yaw = entryCamera(layout).yaw;
  avatarYaw = this.yaw + Math.PI;
  pitch = 0;
  zoom = 3;
  keys = new Set<string>();
  stick = { x: 0, y: 0 };
  path: Vector3[] = [];
  target: Vec3 | null = null;
  physics: CapsuleCollision | null = null;
  navigation: WorldNavigation | null = null;
  flyProgress = 1;
  flyStart = new Vector3();
  flyRequested = false;
  /** V-final: 전체 지도에서 다시 입장할 때 돌아갈 시점(기본 근접 시점 유지). */
  lastView: "first" | "third" | null = null;
  onEntered?: () => void;
  frames: number[] = [];
  tourIndex = -1;
  requestMove(point: Vec3, store: StoreApi<WorldState>) {
    if (store.getState().flying) return false;
    const path = this.navigation?.path(this.position, point);
    if (!path?.length) {
      store.setState({
        status: "그 위치에는 갈 수 없어요. 통로 쪽 바닥을 눌러 주세요.",
      });
      return false;
    }
    this.path = path.slice(1);
    this.target = point;
    store.setState({ status: "선택한 바닥으로 이동해요.", moving: true });
    return true;
  }
  stop() {
    this.path = [];
    this.tourIndex = -1;
    this.target = null;
    this.stick = { x: 0, y: 0 };
    this.keys.clear();
  }
}
export const WorldContext = createContext<{
  store: StoreApi<WorldState>;
  runtime: WorldRuntime;
} | null>(null);
export function useWorld() {
  const value = useContext(WorldContext);
  if (!value) throw new Error("WorldContext가 없습니다.");
  return value;
}
export function useWorldValue<T>(selector: (state: WorldState) => T) {
  const { store } = useWorld();
  return useStore(store, selector);
}

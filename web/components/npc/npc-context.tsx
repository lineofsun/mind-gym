"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { createStore, type StoreApi } from "zustand/vanilla";
import { useStore } from "zustand";
import {
  createMockClientApi,
  type ClientApi,
  type InquiryAvailability,
} from "@/lib/client-api";
import { layout } from "@/lib/world/layout";
import { createNpc } from "@/lib/npc/machine";
import {
  NPC_IDS,
  type NpcActor,
  type NpcClock,
  type NpcId,
} from "@/lib/npc/types";
import type { YogaParticipation } from "@/lib/npc/yoga";
import { useWorld } from "../world/world-context";
import type { Vec3 } from "@/lib/world/types";
import { Vector3 } from "three";

const realClock: NpcClock = () => Date.now();
interface NpcServices {
  api: ClientApi;
  clock: NpcClock;
}
const ServicesContext = createContext<Partial<NpcServices>>({});
/** Wrap WorldCanvas with this provider to inject the signed-in T08 API / test clock. */
export function NpcServicesProvider({
  api,
  clock = realClock,
  children,
}: Partial<NpcServices> & { children: ReactNode }) {
  return (
    <ServicesContext.Provider value={{ api, clock }}>
      {children}
    </ServicesContext.Provider>
  );
}
export interface NpcViewState {
  now: number;
  selectedId: NpcId | null;
  focusedId: NpcId | null;
  actors: NpcActor[];
  availability: InquiryAvailability | null;
  reminder: boolean;
  yoga: YogaParticipation | null;
  yogaStatus: "idle" | "joined" | "saving" | "saved" | "incomplete" | "error";
  yogaMessage: string;
  logicMs: number;
}
interface NpcContextValue extends NpcServices {
  actors: NpcActor[];
  store: StoreApi<NpcViewState>;
}
const NpcContext = createContext<NpcContextValue | null>(null);
export function NpcProvider({ children }: { children: ReactNode }) {
  const world = useWorld();
  const inherited = useContext(ServicesContext);
  const [fallbackApi] = useState(() => createMockClientApi());
  const api = inherited.api ?? fallbackApi,
    clock = inherited.clock ?? realClock;
  const [actors] = useState(() =>
    NPC_IDS.map((id) => createNpc(id, layout, clock())),
  );
  const [store] = useState(() =>
    createStore<NpcViewState>(() => ({
      now: clock(),
      selectedId: null,
      focusedId: null,
      actors: actors.map((a) => ({ ...a })),
      availability: null,
      reminder: false,
      yoga: null,
      yogaStatus: "idle",
      yogaMessage: "",
      logicMs: 0,
    })),
  );
  useEffect(() => {
    let live = true;
    const refresh = () =>
      api.inquiries
        .availability()
        .then((availability) => {
          if (live) store.setState({ availability });
        })
        .catch(() => {
          if (live) store.setState({ availability: null });
        });
    void refresh();
    const poll = setInterval(refresh, 30_000);
    const timer = setInterval(() => store.setState({ now: clock() }), 250);
    return () => {
      live = false;
      clearInterval(timer);
      clearInterval(poll);
    };
  }, [api, clock, store]);
  useEffect(() => {
    if (process.env.NODE_ENV !== "development") return;
    const host = window as unknown as Record<string, unknown>;
    host.__MIND_GYM_NPC__ = {
      snapshot: () => store.getState(),
      select: (id: NpcId | null) => {
        world.runtime.stop();
        store.setState({ selectedId: id });
      },
      movePlayer: (position: Vec3) => {
        world.runtime.stop();
        world.runtime.position.set(...position);
        world.store.setState({ position, view: "third" });
      },
      setActor: (id: NpcId, patch: Partial<NpcActor>) =>
        Object.assign(
          actors.find((a) => a.id === id)!,
          patch,
        ),
      quality: (quality: "low" | "medium") =>
        world.store.setState({ quality, qualityMode: quality }),
      path: (from: Vec3, to: Vec3) =>
        world.runtime.navigation
          ?.path(new Vector3(...from), to)
          ?.map((p) => p.toArray()) ?? null,
    };
    return () => {
      delete host.__MIND_GYM_NPC__;
    };
  }, [actors, store, world]);
  return (
    <NpcContext.Provider value={{ api, clock, actors, store }}>
      {children}
    </NpcContext.Provider>
  );
}
export function useNpc() {
  const value = useContext(NpcContext);
  if (!value) throw new Error("NpcProvider가 필요합니다.");
  return value;
}
export function useNpcValue<T>(selector: (s: NpcViewState) => T) {
  return useStore(useNpc().store, selector);
}

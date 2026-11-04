"use client";
import { create } from "zustand";
import type { PosingNpcId } from "./types.ts";

interface PosingState {
  open: boolean;
  poseId: string | null;
  practiceStartedAt: number;
  remaining: number;
  gender: "male" | "female";
  show: { npcId: PosingNpcId; caption: string; remaining: number } | null;
  openPractice: () => void;
  closePractice: () => void;
  selectPose: (id: string, duration: number) => void;
}
export const usePosingStore = create<PosingState>((set, get) => ({
  open: false,
  poseId: null,
  practiceStartedAt: 0,
  remaining: 0,
  gender: "male",
  show: null,
  openPractice: () => {
    if (!get().show) set({ open: true, poseId: null, remaining: 0 });
  },
  closePractice: () => set({ open: false, poseId: null, remaining: 0 }),
  selectPose: (id, duration) =>
    set({
      poseId: id,
      practiceStartedAt: performance.now(),
      remaining: duration,
    }),
}));

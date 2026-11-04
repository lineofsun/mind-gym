"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { getBabyPosingRoutine } from "../../lib/posing/npc-routine.ts";
import { sampleRoutine } from "../../lib/posing/timeline.ts";
import { POSING_OUTFIT_COLORS, POSING_STAGE } from "../../lib/posing/types.ts";
import type { PosingShowProps, PosingStep } from "../../lib/posing/types.ts";
import { usePosingStore } from "../../lib/posing/store.ts";
import { PosingAvatar } from "./posing-avatar.tsx";

export function PosingShow({ npcId, routineId, onDone }: PosingShowProps) {
  const routine = useMemo(
    () => getBabyPosingRoutine(routineId, npcId),
    [routineId, npcId],
  );
  const timer = useRef({
    start: -1,
    done: false,
    lastCaption: "",
    lastRemaining: -1,
  });
  const [step, setStep] = useState<PosingStep | null>(null);
  useEffect(() => {
    usePosingStore.getState().closePractice();
    return () => {
      usePosingStore.setState({ show: null });
    };
  }, []);
  useFrame(() => {
    const time = timer.current;
    if (time.done) return;
    if (time.start < 0) time.start = performance.now();
    const sample = routine
      ? sampleRoutine(routine, performance.now() - time.start)
      : null;
    if (!sample || sample.done) {
      time.done = true;
      usePosingStore.setState({ show: null });
      onDone();
      return;
    }
    if (sample.step !== step) setStep(sample.step);
    if (
      time.lastCaption !== sample.step?.captionKo ||
      time.lastRemaining !== sample.remainingSec
    ) {
      time.lastCaption = sample.step?.captionKo ?? "";
      time.lastRemaining = sample.remainingSec;
      usePosingStore.setState({
        show: {
          npcId,
          caption: time.lastCaption,
          remaining: sample.remainingSec,
        },
      });
    }
  }, -0.8);
  if (!routine) return null;
  return (
    <group
      name={`posing-show-${npcId}`}
      position={POSING_STAGE.position}
      rotation={[0, POSING_STAGE.rotationY, 0]}
      userData={{ posingMirrorActor: true }}
    >
      <PosingAvatar
        npcId={npcId}
        poseId={step?.poseId ?? step?.animationClip}
        facing={step?.facing}
        mirror={step?.mirror}
        color={POSING_OUTFIT_COLORS[npcId]}
      />
    </group>
  );
}

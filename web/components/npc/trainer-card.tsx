"use client";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CanvasTexture, SRGBColorSpace, Vector3, type Sprite } from "three";
import type { NpcProfile, NpcState } from "@/lib/npc/types";
import { useNpcValue } from "./npc-context";
import { BABY_TRAINER_CARD_Y } from "@/lib/characters/baby-dimensions";

export function TrainerCard({
  profile,
  state,
}: {
  profile: NpcProfile;
  state: NpcState;
}) {
  const sprite = useRef<Sprite>(null);
  const worldPosition = useRef(new Vector3());
  const availability = useNpcValue((s) => s.availability);
  const robot = profile.id.startsWith("ai_");
  const online =
    robot && availability?.status === "online" && availability.queueDepth < 3;
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#111e2e";
    ctx.beginPath();
    ctx.roundRect(3, 3, 506, 186, 22);
    ctx.fill();
    ctx.fillStyle = profile.color;
    ctx.fillRect(20, 24, 7, 143);
    ctx.font = "bold 23px sans-serif";
    ctx.fillStyle = "#d5e4f1";
    const badge = profile.id.endsWith("holo")
      ? " · HOLO"
      : state === "Class"
        ? " · CLASS"
        : "";
    ctx.fillText(`${robot ? "AI GUIDE" : "TRAINER"}${badge}`, 45, 48);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 38px sans-serif";
    ctx.fillText(profile.displayName, 44, 105, 430);
    ctx.fillStyle = online ? "#81f6b1" : "#ffd185";
    ctx.beginPath();
    ctx.arc(52, 147, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = "22px sans-serif";
    ctx.fillText(
      online
        ? "AI 안내 온라인 · 시연"
        : robot
          ? "AI 안내 대기 · 시연"
          : "응답 상태 미확인",
      70,
      154,
    );
    const t = new CanvasTexture(canvas);
    t.colorSpace = SRGBColorSpace;
    return t;
  }, [online, profile, robot, state]);
  useEffect(() => () => texture.dispose(), [texture]);
  useFrame(({ camera }) => {
    if (!sprite.current) return;
    const distance = camera.position.distanceTo(
      sprite.current.getWorldPosition(worldPosition.current),
    );
    sprite.current.visible = distance <= 12;
    const factor = Math.max(0.12, Math.min(1, distance / 7));
    sprite.current.scale.set(1.9 * factor, 0.71 * factor, 1);
  });
  // A faint depth-independent backing remains visible when walls occlude the primary card.
  return (
    <group position={[0, robot ? 2.65 : BABY_TRAINER_CARD_Y, 0]}>
      <sprite ref={sprite} scale={[1.9, 0.71, 1]}>
        <spriteMaterial
          map={texture}
          transparent
          depthWrite={false}
          depthTest
          opacity={1}
        />
        <sprite scale={[1, 1, 1]} renderOrder={-1}>
          <spriteMaterial
            map={texture}
            transparent
            opacity={0.16}
            depthWrite={false}
            depthTest={false}
          />
        </sprite>
      </sprite>
    </group>
  );
}

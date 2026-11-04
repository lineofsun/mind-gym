import { basicPoses, getPosingRoutine } from "./catalog.ts";
import type { PosingNpcId, PosingRoutine } from "./types.ts";

/** 아기 리그로 회원 체험과 같은 6포즈를 각각 10초씩 시연합니다. */
export function getBabyPosingRoutine(
  id: string,
  npcId: PosingNpcId,
): PosingRoutine | undefined {
  const source = getPosingRoutine(id, npcId);
  if (!source) return undefined;
  return {
    ...source,
    totalSec: 60,
    steps: basicPoses.map((pose, index) => ({
      order: index + 1,
      kind: "pose",
      poseId: pose.id,
      labelKo: pose.nameKo,
      captionKo: `${pose.nameKo} · 아기 트레이너의 간단 포징`,
      animationClip: pose.animationClip,
      facing: pose.facing,
      mirror: false,
      startSec: index * 10,
      endSec: (index + 1) * 10,
      transitionSec: 2,
      holdSec: 8,
    })),
  };
}

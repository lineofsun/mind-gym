import { allPoses, getPoseSource } from "../content/poses.ts";
import routineData from "../../content/poses/_routines.json" with { type: "json" };
import { BASIC_POSE_IDS } from "./types.ts";
import type { PoseDefinition, PosingNpcId, PosingRoutine } from "./types.ts";

// 콘텐츠 빌드가 research/out/poses를 검증·복사한 데이터만 사용합니다.
export const posingPoses: readonly PoseDefinition[] = allPoses;
export const basicPoses = BASIC_POSE_IDS.map((id) => {
  const pose = posingPoses.find((item) => item.id === id);
  if (!pose) throw new Error(`기본 포즈가 없습니다: ${id}`);
  return pose;
});
export const posingRoutines = routineData.routines as PosingRoutine[];
export const getPosingPose = (id: string | null) =>
  posingPoses.find((pose) => pose.id === id);
export function getPosingRoutine(id: string, npcId?: PosingNpcId) {
  const routine = posingRoutines.find((item) => item.id === id);
  return routine && (!npcId || routine.trainerId === npcId)
    ? routine
    : undefined;
}
export { getPoseSource };

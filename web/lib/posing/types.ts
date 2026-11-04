/** T07a/T07b 공유 계약. 좌표는 layout.json의 미터 단위 월드 좌표입니다. */
export type PosingNpcId = "trainer_lower" | "trainer_upper" | "trainer_free";
export type PosingVector3 = [number, number, number];
export type PoseFacing = "front" | "back" | "left_side" | "right_side";
export interface PoseDefinition {
  id: string;
  nameKo: string;
  descriptionKo: string[];
  keyTipsKo: string[];
  holdSec: number;
  facing: string;
  sources: string[];
  animationClip: string;
  set: "basic" | "extended";
}
export interface PosingStep {
  order: number;
  kind: string;
  poseId: string | null;
  labelKo: string;
  captionKo: string;
  animationClip: string;
  facing: string;
  mirror: boolean;
  startSec: number;
  endSec: number;
  transitionSec: number;
  holdSec: number;
}
export interface PosingRoutine {
  id: string;
  trainerId: PosingNpcId;
  titleKo: string;
  totalSec: number;
  steps: PosingStep[];
}
/** R3F Canvas 내부에 마운트. 마운트 시 시작하며 60초 후 onDone을 한 번 호출합니다.
 * 반복 공연은 eventId를 React key로 사용하세요. 스케줄·이동·복귀는 T07a 담당입니다. */
export interface PosingShowProps {
  npcId: PosingNpcId;
  routineId: string;
  onDone: () => void;
}
export const POSING_STAGE = {
  position: [29.4, 0.3, 18.65] as PosingVector3,
  approach: [29.4, 0, 19.45] as PosingVector3,
  /** 모델은 로컬 +Z가 정면, 거울(-Z)을 향하도록 PI 회전합니다. */
  rotationY: Math.PI,
  cameraPosition: [30.6, 1.9, 19.85] as PosingVector3,
  cameraTarget: [29.4, 1.15, 16.6] as PosingVector3,
  interactionRadius: 2.2,
} as const;
export const POSING_OUTFIT_COLORS: Record<PosingNpcId, string> = {
  trainer_lower: "#8e959d",
  trainer_upper: "#f4f5f7",
  trainer_free: "#191d24",
};
export const BASIC_POSE_IDS = [
  "front_double_biceps",
  "front_lat_spread",
  "side_chest",
  "back_double_biceps",
  "abs_and_thighs",
  "physique_front",
] as const;

// 개발 서버 전용 T02 월드 진단 객체(window.__MIND_GYM__)의 E2E 타입. 원본: components/world/player-controller.tsx
interface MindGymWorldSnapshot {
  ready: boolean;
  view: "first" | "third" | "dollhouse";
  flying: boolean;
  locked: boolean;
  contextLost: boolean;
  position: [number, number, number];
  pathLength: number;
  quality: "high" | "medium" | "low";
  qualityMode: "auto" | "high" | "medium" | "low";
  fps: number;
  selected: string | null;
  zone: string;
  yaw: number;
  zoom: number;
  clickToMove: boolean;
  camera: {
    position: [number, number, number];
    direction: [number, number, number];
    fov: number;
    near: number;
    far: number;
  };
}
interface Window {
  __MIND_GYM__?: {
    snapshot: () => MindGymWorldSnapshot;
    navigateTo: (id: string) => boolean;
    selectEquipment: (id: string) => boolean;
    project: (point: [number, number, number]) => { x: number; y: number };
  };
}

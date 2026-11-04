export type Vec2 = [number, number];
export type Vec3 = [number, number, number];
export type ViewMode = "first" | "third" | "dollhouse";
export type QualityTier = "high" | "medium" | "low";
export type EquipmentKind =
  | "treadmill"
  | "cardio"
  | "bike"
  | "bench"
  | "machine"
  | "rack"
  | "storage"
  | "accessory"
  | "bar"
  | "platform"
  | "box"
  | "strap"
  | "roll"
  | "mat"
  | "bowl"
  | "stage"
  | "projector";
export interface EquipmentType {
  nameKo: string;
  kind: EquipmentKind;
  size: Vec3;
  collidable: boolean;
}
export interface Equipment {
  id: string;
  type: string;
  zone: string;
  pos: Vec3;
  rotY: number;
  interactive: boolean;
  demo: boolean;
  experience: boolean;
  mountedOn?: string;
}
export interface Zone {
  id: string;
  nameKo: string;
  nameEn: string;
  color: string;
  npc: string | null;
  targetArea: number;
  polygon: Vec2[];
  bgm: string;
  surface: string;
}
export interface Wall {
  id: string;
  from: Vec2;
  to: Vec2;
  height: number;
  thickness: number;
  material: "glass" | "solid";
}
export interface Aisle {
  id: string;
  width: number;
  from: Vec2;
  to: Vec2;
}
export interface Mirror {
  id: string;
  zone: string;
  from: Vec2;
  to: Vec2;
  height: number;
  bottom: number;
  facing: "east" | "west" | "south";
}
export interface Layout {
  version: number;
  units: string;
  basis: Record<string, string | number>;
  building: {
    width: number;
    depth: number;
    ceiling: number;
    glassWalls: string[];
  };
  zones: Zone[];
  catalog: Record<string, EquipmentType>;
  inventory: { type: string; zone: string; count: number }[];
  equipment: Equipment[];
  aisles: Aisle[];
  walls: Wall[];
  mirrors: Mirror[];
  npcAreas: Record<
    string,
    {
      zone: string;
      avoidZones?: string[];
      allowedZones?: string[];
      stationary?: boolean;
      pos?: Vec3;
      displayName?: string;
    }
  >;
  spawn: { pos: Vec3; rotY: number };
  tour: string[];
  waypoints: Record<string, Vec3>;
}
export interface WorldCanvasProps {
  nickname?: string;
  gender?: "male" | "female";
  initialView?: ViewMode;
  entered?: boolean;
  onEntered?: () => void;
  onEquipmentSelect?: (equipment: Equipment) => void;
  className?: string;
  showControls?: boolean;
  /** 부모 HUD가 덮는 영역에서는 별도의 입력을 받지 않습니다. */
  interactive?: boolean;
}

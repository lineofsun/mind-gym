import { poses, sourceRegistry } from "./poses.generated.ts";
import type { ContentSource, Pose } from "./schemas.ts";

export const allPoses: Pose[] = poses;
const catalog = new Map(allPoses.map((pose) => [pose.id, pose]));
export const getPose = (id: string): Pose | undefined => catalog.get(id);
export const loadPose = getPose;
export function getPoseSource(id: string): ContentSource | undefined {
  return Object.hasOwn(sourceRegistry, id)
    ? { ...sourceRegistry[id], id }
    : undefined;
}

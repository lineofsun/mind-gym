import { init, NavMeshQuery, type NavMesh } from "@recast-navigation/core";
import { threeToSoloNavMesh } from "@recast-navigation/three";
import { Mesh, PlaneGeometry, Vector3 } from "three";
import { makeCollisionGeometry, PLAYER_RADIUS, PLAYER_HEIGHT } from "./physics";
import type { Layout, Vec3 } from "./types";

export interface WorldNavigation {
  path: (from: Vector3, to: Vec3) => Vector3[] | null;
  dispose: () => void;
  navMesh: NavMesh;
}
let initialization: Promise<void> | undefined;
export async function createNavigation(data: Layout): Promise<WorldNavigation> {
  initialization ??= init();
  await initialization;
  const floor = new PlaneGeometry(data.building.width, data.building.depth);
  floor.rotateX(-Math.PI / 2);
  floor.translate(data.building.width / 2, 0, data.building.depth / 2);
  const obstacles = makeCollisionGeometry(data);
  const meshes = [new Mesh(floor), new Mesh(obstacles)];
  const result = threeToSoloNavMesh(meshes, {
    cs: 0.1,
    ch: 0.05,
    walkableSlopeAngle: 40,
    walkableHeight: Math.ceil(PLAYER_HEIGHT / 0.05),
    walkableClimb: 1,
    walkableRadius: Math.ceil((PLAYER_RADIUS + 0.04) / 0.1),
    maxEdgeLen: 120,
    maxSimplificationError: 0.5,
    minRegionArea: 4,
    mergeRegionArea: 20,
    maxVertsPerPoly: 6,
    detailSampleDist: 6,
    detailSampleMaxError: 1,
  });
  floor.dispose();
  obstacles.dispose();
  meshes.forEach((m) => {
    if (!Array.isArray(m.material)) m.material.dispose();
  });
  if (!result.success || !result.navMesh)
    throw new Error("바닥 길찾기를 준비하지 못했어요. 다시 불러와 주세요.");
  const navMesh = result.navMesh;
  const query = new NavMeshQuery(navMesh, { maxNodes: 4096 });
  query.defaultQueryHalfExtents = { x: 0.6, y: 2, z: 0.6 };
  return {
    navMesh,
    path(from, to) {
      const target = { x: to[0], y: 0, z: to[2] };
      const near = query.findNearestPoly(target);
      if (
        !near.success ||
        Math.hypot(
          near.nearestPoint.x - target.x,
          near.nearestPoint.z - target.z,
        ) > 0.65
      )
        return null;
      const found = query.computePath({ x: from.x, y: 0, z: from.z }, target, {
        maxPathPolys: 2048,
        maxStraightPathPoints: 1024,
      });
      const end = found.path.at(-1);
      // Recast의 부분 경로를 도착으로 오인하지 않는다.
      if (
        !found.success ||
        !end ||
        Math.hypot(end.x - target.x, end.z - target.z) > 0.7
      )
        return null;
      return found.path.map((p) => new Vector3(p.x, 0, p.z));
    },
    dispose() {
      query.destroy();
      navMesh.destroy();
    },
  };
}

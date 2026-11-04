import {
  Box3,
  BoxGeometry,
  BufferGeometry,
  Line3,
  Matrix4,
  Vector3,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { MeshBVH, SAH } from "three-mesh-bvh";
import { colliderBoxes } from "./geometry";
import type { Layout } from "./types";

export const PLAYER_RADIUS = 0.29;
export const PLAYER_HEIGHT = 1.74;
export function makeCollisionGeometry(data: Layout): BufferGeometry {
  const geometries = colliderBoxes(data).map((box) => {
    const geometry = new BoxGeometry(...box.size);
    geometry.applyMatrix4(new Matrix4().makeRotationY(box.rotation));
    geometry.translate(...box.position);
    return geometry;
  });
  const merged = mergeGeometries(geometries);
  geometries.forEach((g) => g.dispose());
  if (!merged) throw new Error("충돌 지오메트리를 만들 수 없습니다.");
  return merged;
}

/** 고정 눈높이 캡슐. 작은 서브스텝으로 얇은 유리벽 관통을 방지합니다. */
export class CapsuleCollision {
  readonly geometry: BufferGeometry;
  readonly bvh: MeshBVH;
  private segment = new Line3();
  private bounds = new Box3();
  private trianglePoint = new Vector3();
  private capsulePoint = new Vector3();
  private direction = new Vector3();
  private candidate = new Vector3();
  constructor(private data: Layout) {
    this.geometry = makeCollisionGeometry(data);
    this.bvh = new MeshBVH(this.geometry, { strategy: SAH, targetLeafSize: 8 });
  }
  resolve(position: Vector3) {
    for (let iteration = 0; iteration < 5; iteration++) {
      this.segment.start.set(position.x, PLAYER_RADIUS, position.z);
      this.segment.end.set(
        position.x,
        PLAYER_HEIGHT - PLAYER_RADIUS,
        position.z,
      );
      this.bounds
        .makeEmpty()
        .expandByPoint(this.segment.start)
        .expandByPoint(this.segment.end)
        .expandByScalar(PLAYER_RADIUS);
      let penetration = false;
      this.bvh.shapecast({
        intersectsBounds: (box) => box.intersectsBox(this.bounds),
        intersectsTriangle: (triangle) => {
          const distance = triangle.closestPointToSegment(
            this.segment,
            this.trianglePoint,
            this.capsulePoint,
          );
          if (distance >= PLAYER_RADIUS - 1e-5) return false;
          this.direction.subVectors(this.capsulePoint, this.trianglePoint);
          this.direction.y = 0;
          if (this.direction.lengthSq() < 1e-10) {
            triangle.getNormal(this.direction);
            this.direction.y = 0;
          }
          if (this.direction.lengthSq() < 1e-10) return false;
          this.direction
            .normalize()
            .multiplyScalar(PLAYER_RADIUS - distance + 0.001);
          position.add(this.direction);
          this.segment.start.add(this.direction);
          this.segment.end.add(this.direction);
          penetration = true;
          return false;
        },
      });
      if (!penetration) break;
    }
    position.x = Math.max(
      PLAYER_RADIUS + 0.08,
      Math.min(this.data.building.width - PLAYER_RADIUS - 0.08, position.x),
    );
    position.z = Math.max(
      PLAYER_RADIUS + 0.08,
      Math.min(this.data.building.depth - PLAYER_RADIUS - 0.08, position.z),
    );
    position.y = this.floorHeight(position.x, position.z);
    return position;
  }
  move(position: Vector3, dx: number, dz: number) {
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.1));
    for (let i = 0; i < steps; i++) {
      this.candidate.copy(position);
      this.candidate.x += dx / steps;
      this.candidate.z += dz / steps;
      this.resolve(this.candidate);
      position.copy(this.candidate);
    }
  }
  floorHeight(x: number, z: number) {
    let height = 0;
    for (const e of this.data.equipment) {
      const c = this.data.catalog[e.type];
      if (!["stage", "platform"].includes(c.kind) || c.collidable) continue;
      const r = (-e.rotY * Math.PI) / 180,
        dx = x - e.pos[0],
        dz = z - e.pos[2];
      const px = dx * Math.cos(r) + dz * Math.sin(r),
        pz = -dx * Math.sin(r) + dz * Math.cos(r);
      const inside =
        c.kind === "stage"
          ? Math.hypot(px, pz) < c.size[0] / 2
          : Math.abs(px) < c.size[0] / 2 && Math.abs(pz) < c.size[2] / 2;
      if (inside) height = Math.max(height, e.pos[1] + c.size[1]);
    }
    return height;
  }
  dispose() {
    this.geometry.dispose();
  }
}

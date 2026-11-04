"use client";
import { useMemo, useEffect, useLayoutEffect, useRef } from "react";
import {
  Color,
  CylinderGeometry,
  InstancedMesh,
  Object3D,
  SphereGeometry,
} from "three";
import { layout } from "@/lib/world/layout";
import type { Vec3 } from "@/lib/world/types";
import { StaticBoxes, type StaticBox } from "../static-boxes";
import { WorldMaterial } from "../world-material";
import { useWorldValue } from "../world-context";
import { artworkFrames, artworkLights } from "./artworks";

const box = (
  position: Vec3,
  size: Vec3,
  color: string,
  rotation = 0,
): StaticBox => ({ position, size, color, rotation });
const neutral = "#59666d",
  pale = "#d4d9d8",
  dark = "#222b31";
const ceilingFrames: StaticBox[] = [];
const ceilingLamps: StaticBox[] = [];
for (const x of [3, 8, 13, 18, 23, 28])
  for (const z of [3, 7, 12, 17]) {
    ceilingFrames.push(box([x, 3.94, z], [1.7, 0.1, 0.44], neutral));
    ceilingLamps.push(
      box(
        [x, 3.87, z],
        [1.52, 0.025, 0.3],
        z === 12 && x < 10
          ? "#ffdfa9"
          : x < 10 && z < 10
            ? "#dcefff"
            : "#eef6ff",
      ),
    );
  }
for (const x of [2, 7.5, 13, 18.5, 24, 29.5])
  ceilingFrames.push(box([x, 4.06, 10], [0.09, 0.22, 20], dark));
for (const z of [4, 9, 14, 19])
  ceilingFrames.push(box([16, 4.12, z], [32, 0.1, 0.08], neutral));
for (const z of [8.3, 15.8]) {
  ceilingFrames.push(box([16, 3.92, z], [31, 0.13, 0.12], dark));
  ceilingLamps.push(box([16, 3.84, z], [30, 0.035, 0.055], "#eef6ff"));
}
for (const x of [9.4, 24.8]) {
  ceilingFrames.push(box([x, 3.92, 8.1], [0.48, 0.28, 15.4], "#7e898d"));
  for (let z = 1; z < 15; z += 1.7)
    ceilingFrames.push(box([x, 3.92, z], [0.5, 0.3, 0.035], "#a4adb1"));
}
// 케이블 트레이와 흡음 배플은 기존 병합 메시 안에서만 증가합니다.
for (const z of [5.8, 14.4]) {
  ceilingFrames.push(box([16, 4.02, z], [30, 0.055, 0.38], "#3b4850"));
  for (const side of [-1, 1])
    ceilingFrames.push(
      box([16, 4.09, z + side * 0.2], [30, 0.14, 0.025], "#65737b"),
    );
  for (let x = 1.5; x < 31; x += 0.7)
    ceilingFrames.push(box([x, 4.06, z], [0.035, 0.07, 0.42], "#65737b"));
}
for (let i = 0; i < 7; i++)
  ceilingFrames.push(
    box([11.8 + i * 1.8, 4.0, 12.7], [1.32, 0.085, 3.65], "#354149"),
  );
for (let i = 0; i < 6; i++)
  ceilingFrames.push(
    box([1.6 + i * 1.25, 4.0, 13.0], [0.55, 0.07, 3.6], "#887454"),
  );
// 천장에 매단 포징 조명 프레임. 바닥·출입구의 충돌 외곽선은 바꾸지 않습니다.
ceilingFrames.push(box([29.25, 3.45, 18.6], [5.2, 0.14, 0.14], dark));
for (const x of [27.2, 29.2, 31.2]) {
  ceilingFrames.push(
    box([x, 3.68, 18.6], [0.045, 0.48, 0.045], neutral),
    box([x, 3.32, 18.6], [0.26, 0.24, 0.3], dark),
  );
  ceilingLamps.push(box([x, 3.19, 18.6], [0.2, 0.018, 0.22], "#ffe1a4"));
}

const trim: StaticBox[] = layout.walls.flatMap((w) => {
  const x = (w.from[0] + w.to[0]) / 2,
    z = (w.from[1] + w.to[1]) / 2;
  const length = Math.hypot(w.to[0] - w.from[0], w.to[1] - w.from[1]);
  const rotation = -Math.atan2(w.to[1] - w.from[1], w.to[0] - w.from[0]);
  return [
    box([x, 0.12, z], [length, 0.22, w.thickness + 0.025], "#59686e", rotation),
  ];
});
const mirrorFrames: StaticBox[] = layout.mirrors.flatMap((m) => {
  const x = (m.from[0] + m.to[0]) / 2,
    z = (m.from[1] + m.to[1]) / 2;
  const length = Math.hypot(m.to[0] - m.from[0], m.to[1] - m.from[1]);
  const rotation = -Math.atan2(m.to[1] - m.from[1], m.to[0] - m.from[0]);
  const color = m.zone === "posing" ? "#a49063" : "#687980";
  return [
    box([x, m.bottom, z], [length + 0.09, 0.055, 0.085], color, rotation),
    box(
      [x, m.bottom + m.height, z],
      [length + 0.09, 0.055, 0.085],
      color,
      rotation,
    ),
    ...[
      [m.from[0], m.from[1]],
      [m.to[0], m.to[1]],
    ].map(([a, b]) =>
      box(
        [a, m.bottom + m.height / 2, b],
        [0.055, m.height, 0.085],
        color,
        rotation,
      ),
    ),
  ];
});

const furniture: StaticBox[] = [];
const glowing: StaticBox[] = [];
// 기존 카운터·수납장 외형에 디테일을 더하고 통로로 돌출하지 않습니다.
for (let i = 0; i < 22; i++)
  furniture.push(
    box([16.08 + i * 0.135, 0.52, 18.165], [0.045, 0.92, 0.035], "#a28b69"),
  );
furniture.push(
  box([17.3, 1.2, 18.65], [0.06, 0.22, 0.08], neutral),
  box([17.3, 1.44, 18.64], [0.6, 0.37, 0.065], dark),
  box([17.3, 1.09, 18.65], [0.3, 0.025, 0.2], dark),
);
glowing.push(
  box([17.3, 1.44, 18.6], [0.54, 0.3, 0.012], "#a4d7de"),
  box([17.5, 0.12, 18.16], [2.88, 0.035, 0.025], "#a89aef"),
);
// 정수기·수건은 카운터 상판 안에 놓아 기존 충돌체를 그대로 사용한다.
furniture.push(
  box([18.5, 1.3, 18.65], [0.34, 0.4, 0.3], pale),
  box([18.5, 1.3, 18.485], [0.2, 0.18, 0.025], dark),
  box([18.5, 1.18, 18.46], [0.25, 0.025, 0.12], neutral),
);
glowing.push(box([18.5, 1.41, 18.465], [0.04, 0.015, 0.01], "#7edce2"));
for (let i = 0; i < 3; i++)
  furniture.push(
    box(
      [16.45, 1.13 + i * 0.06, 18.58],
      [0.4, 0.045, 0.24],
      i % 2 ? "#d1d4cc" : "#eee9dc",
    ),
  );
for (const x of [16.19, 16.71])
  furniture.push(box([x, 1.31, 18.6], [0.025, 0.46, 0.025], "#a7b2b8"));
furniture.push(box([16.45, 1.55, 18.6], [0.55, 0.025, 0.025], "#a7b2b8"));
for (const x of [16.3, 16.45, 16.6])
  furniture.push(box([x, 1.45, 18.62], [0.115, 0.18, 0.035], "#e4e3d6"));
for (const e of layout.equipment.filter((e) => e.type === "locker_bank"))
  for (let i = 0; i < 8; i++) {
    const x = e.pos[0] - 1.4 + i * 0.4;
    for (const y of [0.55, 1.58]) {
      furniture.push(
        box([x, y, 19.061], [0.38, 0.97, 0.025], i % 2 ? "#b0babd" : "#87989f"),
        box([x + 0.115, y, 19.04], [0.025, 0.14, 0.035], dark),
      );
      for (let vent = 0; vent < 3; vent++)
        furniture.push(
          box(
            [x, y + 0.29 + vent * 0.04, 19.042],
            [0.2, 0.009, 0.012],
            neutral,
          ),
        );
    }
  }
// 펑셔널 트랙 레인, 통로 경계는 기존 바닥 높이 안에서만 표시합니다.
for (const z of [4.35, 6.1, 7.85])
  furniture.push(box([28.95, 0.024, z], [5.22, 0.008, 0.045], "#d9dfca"));
for (let x = 27.2; x < 31.5; x += 1)
  for (const z of [4.35, 6.1, 7.85])
    furniture.push(box([x, 0.024, z], [0.04, 0.008, 0.24], "#d9dfca"));
for (const e of layout.equipment.filter((e) => e.type === "yoga_mat")) {
  const [x, , z] = e.pos;
  furniture.push(
    box([x, 0.03, z], [0.012, 0.008, 1.48], "#c9dccb"),
    box([x, 0.1, z - 0.53], [0.25, 0.16, 0.15], "#c5ad84"),
  );
}

type Round = { position: Vec3; size: Vec3; color: string; rotation?: Vec3 };
const cylinders: Round[] = [],
  leaves: Round[] = [];
for (const [x, z] of [
  [16.3, 18.75],
  [18.0, 18.75],
  [0.7, 10.55],
]) {
  const base = x === 0.7 ? 0.5 : 1.1;
  cylinders.push({
    position: [x, base + 0.12, z],
    size: [0.23, 0.24, 0.23],
    color: "#b8a38b",
  });
  for (let i = 0; i < 5; i++)
    leaves.push({
      position: [
        x + Math.sin(i * 2.4) * 0.13,
        base + 0.44 + (i % 2) * 0.08,
        z + Math.cos(i * 2.4) * 0.12,
      ],
      size: [0.16, 0.4, 0.12],
      rotation: [0, i, 0.3 * (i % 2 ? 1 : -1)],
      color: i % 2 ? "#607c58" : "#7d976c",
    });
}
for (const e of layout.equipment.filter((e) => e.type === "yoga_mat"))
  cylinders.push({
    position: [e.pos[0], 0.07, e.pos[2] + 0.54],
    size: [0.34, 0.1, 0.34],
    color: "#bdc7ad",
  });
const permanent = [...trim, ...furniture, ...mirrorFrames, ...artworkFrames];
const luminous = [...glowing, ...artworkLights];

function RoundInstances({
  items,
  leaf = false,
}: {
  items: Round[];
  leaf?: boolean;
}) {
  const ref = useRef<InstancedMesh>(null);
  const geometry = useMemo(
    () =>
      leaf
        ? new SphereGeometry(0.5, 7, 5)
        : new CylinderGeometry(0.5, 0.46, 1, 10),
    [leaf],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  useLayoutEffect(() => {
    const dummy = new Object3D();
    items.forEach((p, i) => {
      dummy.position.set(...p.position);
      dummy.scale.set(...p.size);
      dummy.rotation.set(...(p.rotation ?? [0, 0, 0]));
      dummy.updateMatrix();
      ref.current!.setMatrixAt(i, dummy.matrix);
      ref.current!.setColorAt(i, new Color(p.color));
    });
    ref.current!.instanceMatrix.needsUpdate = true;
    if (ref.current!.instanceColor)
      ref.current!.instanceColor.needsUpdate = true;
    ref.current!.computeBoundingSphere();
  }, [items]);
  return (
    <instancedMesh ref={ref} args={[geometry, undefined, items.length]}>
      <WorldMaterial roughness={0.9} />
    </instancedMesh>
  );
}

export function InteriorFixtures({ overview }: { overview: boolean }) {
  const quality = useWorldValue((s) => s.quality);
  return (
    <group name="interior-fixtures" userData={{ decorative: true }}>
      <StaticBoxes boxes={permanent} />
      <StaticBoxes boxes={luminous} unlit />
      <RoundInstances items={cylinders} />
      <RoundInstances items={leaves} leaf />
      {!overview && (
        <group
          name="interior-ceiling-lighting"
          position={[0, layout.building.ceiling - 4.2, 0]}
        >
          <StaticBoxes boxes={ceilingFrames} />
          <StaticBoxes boxes={ceilingLamps} unlit />
          <hemisphereLight args={["#f8f5e9", "#8a9296", 0.35]} />
          {quality !== "low" && (
            <pointLight
              position={[16, 3.6, 10]}
              color="#f2f7ff"
              intensity={22}
              distance={22}
              decay={2}
              castShadow={false}
            />
          )}
        </group>
      )}
    </group>
  );
}

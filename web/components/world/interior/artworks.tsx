"use client";
import { useEffect, useMemo } from "react";
import {
  CanvasTexture,
  Euler,
  Matrix4,
  PlaneGeometry,
  SRGBColorSpace,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { layout } from "@/lib/world/layout";
import type { Vec3 } from "@/lib/world/types";
import type { StaticBox } from "../static-boxes";

interface ArtPanel {
  tile: number;
  position: Vec3;
  width: number;
  height: number;
  rotation?: Vec3;
}
const panels: ArtPanel[] = [
  {
    tile: 0,
    position: [17.5, 2.83, 19.847],
    width: 5.6,
    height: 1.75,
    rotation: [0, Math.PI, 0],
  },
  { tile: 1, position: [5, 3.17, 0.147], width: 5.2, height: 1.62 },
  { tile: 2, position: [13.8, 3.3, 0.147], width: 4.7, height: 1.46 },
  { tile: 3, position: [21, 3.38, 0.147], width: 4.6, height: 1.12 },
  {
    tile: 4,
    position: [0.147, 2.85, 13.5],
    width: 4.3,
    height: 1.34,
    rotation: [0, Math.PI / 2, 0],
  },
  {
    tile: 5,
    position: [31.847, 3.4, 5.0],
    width: 5.2,
    height: 1.62,
    rotation: [0, -Math.PI / 2, 0],
  },
  { tile: 6, position: [19.825, 2.67, 10.315], width: 6.5, height: 0.7 },
  {
    tile: 7,
    position: [22.6, 2.54, 19.847],
    width: 2.4,
    height: 1.5,
    rotation: [0, Math.PI, 0],
  },
  {
    tile: 10,
    position: [26.7, 0.024, 5.2],
    width: 0.75,
    height: 0.5,
    rotation: [-Math.PI / 2, 0, -Math.PI / 2],
  },
  {
    tile: 11,
    position: [26.7, 0.024, 7.0],
    width: 0.75,
    height: 0.5,
    rotation: [-Math.PI / 2, 0, -Math.PI / 2],
  },
];
const b = (
  position: Vec3,
  size: Vec3,
  color: string,
  rotation = 0,
): StaticBox => ({ position, size, color, rotation });
export const artworkFrames: StaticBox[] = [
  b([17.5, 2.83, 19.89], [5.82, 1.9, 0.07], "#29373e"),
  b([5, 3.17, 0.1], [5.4, 1.8, 0.07], "#32424a"),
  b([13.8, 3.3, 0.1], [4.9, 1.65, 0.07], "#3d3e42"),
  b([21, 3.38, 0.1], [4.8, 1.3, 0.07], "#303e4b"),
  b([0.1, 2.85, 13.5], [4.5, 1.52, 0.07], "#3e4d46", Math.PI / 2),
  b([31.89, 3.4, 5], [5.4, 1.8, 0.07], "#3b413d", -Math.PI / 2),
  b([19.825, 2.67, 10.28], [6.55, 0.76, 0.055], "#303b40"),
  b([22.6, 2.54, 19.89], [2.53, 1.64, 0.07], "#253139"),
];
export const artworkLights: StaticBox[] = [
  b([17.5, 1.91, 19.84], [5.5, 0.035, 0.035], "#b0a6e9"),
  b([17.5, 3.75, 19.84], [5.5, 0.035, 0.035], "#eff3ed"),
  b([0.16, 2.07, 13.5], [4.3, 0.035, 0.04], "#efcc99", Math.PI / 2),
  b([5, 2.25, 0.16], [5.2, 0.035, 0.04], "#9fe1ea"),
];

// 새 벽을 세우지 않고 기존 파워랙 외곽 안쪽에 정적 거울면을 붙입니다.
for (const e of layout.equipment.filter(
  (e) => e.type === "power_rack" && e.pos[2] < 12,
)) {
  const [x, , z] = e.pos,
    back = z - 0.705;
  panels.push({
    tile: 9,
    position: [x, 1.28, back + 0.012],
    width: 2.04,
    height: 1.78,
  });
  artworkFrames.push(
    b([x, 0.37, back], [2.12, 0.045, 0.055], "#a1b2ba"),
    b([x, 2.19, back], [2.12, 0.045, 0.055], "#a1b2ba"),
  );
  for (const side of [-1, 1])
    artworkFrames.push(
      b([x + side * 1.045, 1.28, back], [0.045, 1.86, 0.055], "#a1b2ba"),
    );
}
for (const e of layout.equipment.filter((e) => e.type === "treadmill")) {
  const r = (e.rotY * Math.PI) / 180,
    [w, h, d] = layout.catalog[e.type].size;
  panels.push({
    tile: 8,
    position: [
      e.pos[0] - d * 0.211 * Math.sin(r),
      h + 0.015,
      e.pos[2] - d * 0.211 * Math.cos(r),
    ],
    width: w * 0.51,
    height: 0.09,
    rotation: [0, r, 0],
  });
}

/** 원본 사진 없이 그린 실내 그래픽·정지 화면·정적 거울 표면을 1K 한 장으로 묶습니다. */
export function InteriorArtworks() {
  const data = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1024;
    const ctx = canvas.getContext("2d")!;
    const titles = [
      "MIND GYM",
      "유산소",
      "하체",
      "상체",
      "요가·명상",
      "컨디셔닝",
      "프리웨이트",
    ];
    const subtitles = [
      "지금, 나를 움직이는 시간",
      "내 페이스로, 한 걸음씩",
      "기초부터 차근차근",
      "균형 있게, 나답게",
      "천천히, 나의 호흡으로",
      "나의 리듬으로 움직여요",
      "어제보다 한 걸음",
    ];
    const colors = [
      "#d8d0ff",
      "#22d3ee",
      "#ff6b5b",
      "#3d8bff",
      "#8fbf9f",
      "#ffb627",
      "#ffb627",
    ];
    for (let tile = 0; tile < 12; tile++) {
      const x = (tile % 2) * 512,
        y = Math.floor(tile / 2) * 160;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, 512, 160);
      ctx.clip();
      if (tile < 7) {
        ctx.save();
        ctx.translate(x + 455, y + 72);
        ctx.strokeStyle = colors[tile];
        ctx.lineWidth = 5;
        if (tile === 1) {
          ctx.beginPath();
          ctx.moveTo(-45, 8);
          ctx.lineTo(-25, 8);
          ctx.lineTo(-8, -22);
          ctx.lineTo(7, 26);
          ctx.lineTo(24, -8);
          ctx.lineTo(47, -8);
          ctx.stroke();
        } else if (tile === 4) {
          for (const angle of [-0.75, 0, 0.75]) {
            ctx.save();
            ctx.rotate(angle);
            ctx.beginPath();
            ctx.ellipse(0, -9, 13, 29, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        } else if (tile === 5) {
          for (const lane of [-27, 0, 27]) {
            ctx.beginPath();
            ctx.moveTo(lane, -35);
            ctx.lineTo(lane, 35);
            ctx.stroke();
          }
          for (const yy of [-22, 0, 22]) {
            ctx.beginPath();
            ctx.moveTo(-31, yy);
            ctx.lineTo(31, yy);
            ctx.stroke();
          }
        } else {
          ctx.rotate(-0.18);
          ctx.beginPath();
          ctx.moveTo(-43, 0);
          ctx.lineTo(43, 0);
          ctx.stroke();
          ctx.strokeRect(-34, -24, 12, 48);
          ctx.strokeRect(22, -24, 12, 48);
        }
        ctx.restore();
        ctx.fillStyle = "#eff4f2";
        ctx.font = `700 ${tile === 0 ? 65 : 62}px Pretendard, sans-serif`;
        ctx.fillText(titles[tile], x + 22, y + 82, 405);
        ctx.fillStyle = colors[tile];
        ctx.fillRect(x + 24, y + 107, 35, 4);
        ctx.fillStyle = "#d5dfdf";
        ctx.font = "23px Pretendard, sans-serif";
        ctx.fillText(subtitles[tile], x + 73, y + 123, 370);
      } else if (tile === 7) {
        ctx.fillStyle = "#c2e5d1";
        ctx.font = "600 30px Pretendard, sans-serif";
        ctx.fillText("오늘의 작은 습관", x + 25, y + 42);
        ctx.fillStyle = "#f0f5f2";
        ctx.font = "24px Pretendard, sans-serif";
        ctx.fillText("기구는 사용 후 정리해요", x + 25, y + 87);
        ctx.fillText("나의 속도로 천천히 둘러봐요", x + 25, y + 127);
      } else if (tile === 8) {
        ctx.fillStyle = "#122e36";
        ctx.fillRect(x, y, 512, 160);
        ctx.fillStyle = "#b9f2e4";
        ctx.font = "700 52px Pretendard, sans-serif";
        ctx.fillText("나의 페이스", x + 18, y + 67);
        for (let i = 0; i < 8; i++) {
          ctx.fillStyle = i < 5 ? "#60c9c1" : "#3c6971";
          ctx.fillRect(x + 22 + i * 56, y + 102, 40, 20);
        }
      } else if (tile === 9) {
        const gradient = ctx.createLinearGradient(x, y, x + 430, y + 160);
        gradient.addColorStop(0, "#a9bdc2");
        gradient.addColorStop(0.43, "#708a93");
        gradient.addColorStop(0.5, "#bac9cc");
        gradient.addColorStop(1, "#58727e");
        ctx.fillStyle = gradient;
        ctx.fillRect(x, y, 512, 160);
        const glint = ctx.createLinearGradient(x, y, x + 512, y);
        glint.addColorStop(0, "#bdcbd000");
        glint.addColorStop(0.24, "#dbe4e65c");
        glint.addColorStop(0.32, "#dbe4e600");
        glint.addColorStop(0.71, "#dbe4e600");
        glint.addColorStop(0.77, "#e5eded50");
        glint.addColorStop(1, "#bdcbd000");
        ctx.fillStyle = glint;
        ctx.fillRect(x, y, 512, 160);
        ctx.fillStyle = "#425b672b";
        ctx.fillRect(x, y, 512, 17);
        ctx.fillStyle = "#c9d4d52b";
        ctx.fillRect(x, y + 106, 512, 54);
      } else {
        ctx.fillStyle = "#e7e9dc";
        ctx.font = "700 125px Pretendard, sans-serif";
        ctx.fillText(tile === 10 ? "01" : "02", x + 150, y + 128);
      }
      ctx.restore();
    }
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    const pieces = panels.map((panel) => {
      const geometry = new PlaneGeometry(panel.width, panel.height),
        uv = geometry.attributes.uv;
      const x = (panel.tile % 2) * 512,
        y = Math.floor(panel.tile / 2) * 160;
      for (let i = 0; i < uv.count; i++)
        uv.setXY(
          i,
          (x + 1 + uv.getX(i) * 510) / 1024,
          1 - (y + 1 + (1 - uv.getY(i)) * 158) / 1024,
        );
      geometry.applyMatrix4(
        new Matrix4().makeRotationFromEuler(
          new Euler(...(panel.rotation ?? [0, 0, 0])),
        ),
      );
      geometry.translate(...panel.position);
      return geometry;
    });
    const geometry = mergeGeometries(pieces)!;
    pieces.forEach((p) => p.dispose());
    return { geometry, texture };
  }, []);
  useEffect(
    () => () => {
      data.geometry.dispose();
      data.texture.dispose();
    },
    [data],
  );
  return (
    <mesh name="interior-original-wall-art" geometry={data.geometry}>
      <meshBasicMaterial
        map={data.texture}
        alphaTest={0.1}
        toneMapped={false}
      />
    </mesh>
  );
}

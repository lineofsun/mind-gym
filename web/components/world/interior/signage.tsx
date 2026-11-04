"use client";
import { useEffect, useMemo } from "react";
import { CanvasTexture, PlaneGeometry, SRGBColorSpace } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { layout } from "@/lib/world/layout";
import type { Vec3 } from "@/lib/world/types";
import { StaticBoxes, type StaticBox } from "../static-boxes";

/** 한 장의 1K 아틀라스에 한글 구역명·직접 그린 기하 아이콘을 담습니다. */
export function InteriorSigns({ overview }: { overview: boolean }) {
  const data = useMemo(() => {
    const zones = layout.zones.filter((z) => z.id !== "office");
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1024;
    const ctx = canvas.getContext("2d")!;
    const pieces: PlaneGeometry[] = [];
    const hangers: StaticBox[] = [];
    zones.forEach((zone, i) => {
      const sx = (i % 2) * 512,
        sy = Math.floor(i / 2) * 200;
      ctx.fillStyle = "#25323b";
      ctx.fillRect(sx, sy, 512, 192);
      ctx.fillStyle = zone.color;
      ctx.fillRect(sx, sy, 9, 192);
      // 오리지널 도형: 원 안의 두 기둥과 가로선으로 운동·균형을 표현합니다.
      ctx.strokeStyle = zone.color;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(sx + 47, sy + 53, 23, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(sx + 34, sy + 53);
      ctx.lineTo(sx + 60, sy + 53);
      ctx.moveTo(sx + 37, sy + 44);
      ctx.lineTo(sx + 37, sy + 62);
      ctx.moveTo(sx + 57, sy + 44);
      ctx.lineTo(sx + 57, sy + 62);
      ctx.stroke();
      ctx.fillStyle = "#f0f3f1";
      ctx.font = "600 34px Pretendard, sans-serif";
      const title =
        zone.id === "posing" ? "포징 룸" : zone.nameKo.replace(" Zone", "");
      ctx.fillText(title, sx + 84, sy + 65, 408);
      ctx.fillStyle = "#bac5c9";
      ctx.font = "22px Pretendard, sans-serif";
      ctx.fillText(zone.nameEn, sx + 28, sy + 111, 458);
      ctx.fillStyle = zone.color;
      ctx.fillRect(sx + 28, sy + 149, 66, 4);
      ctx.fillStyle = "#d0d7da";
      ctx.font = "19px Pretendard, sans-serif";
      ctx.fillText(
        zone.id === "yoga"
          ? "천천히, 나의 호흡으로"
          : zone.id === "reception"
            ? "처음이어도 괜찮아요"
            : "어제보다 한 걸음",
        sx + 110,
        sy + 159,
        370,
      );
      const p = zone.polygon,
        w = p[2][0] - p[0][0],
        d = p[2][1] - p[0][1];
      const position: Vec3 = [
        p[0][0] + w / 2,
        overview ? 2.1 : layout.building.ceiling - 1.08,
        p[0][1] + (p[0][1] === 0 ? 7.8 : d / 2),
      ];
      let rotation = 0;
      if (zone.id === "free") {
        position[0] = 22.9;
        position[2] = 13.1;
        rotation = Math.PI / 2;
      }
      if (zone.id === "reception") {
        position[0] = 17.5;
        position[2] = 18.3;
        rotation = Math.PI;
      }
      if (zone.id === "posing") {
        position[0] = 29.3;
        position[2] = 19.82;
        rotation = Math.PI;
      }
      if (zone.id === "locker") {
        position[2] = 19.76;
        rotation = Math.PI;
      }
      const width = zone.id === "posing" ? 2.2 : 2.35,
        height = (width * 192) / 512;
      const geometry = new PlaneGeometry(width, height);
      const uv = geometry.attributes.uv;
      for (let v = 0; v < uv.count; v++)
        uv.setXY(
          v,
          (sx + uv.getX(v) * 512) / 1024,
          1 - (sy + (1 - uv.getY(v)) * 192) / 1024,
        );
      const back = geometry.clone();
      back.rotateY(rotation + Math.PI);
      back.translate(...position);
      geometry.rotateY(rotation);
      geometry.translate(...position);
      pieces.push(geometry, back);
      if (!overview && !["posing", "locker"].includes(zone.id))
        for (const side of [-0.95, 0.95])
          hangers.push({
            position: [
              position[0] + Math.cos(rotation) * side,
              layout.building.ceiling - 0.42,
              position[2] - Math.sin(rotation) * side,
            ],
            size: [0.025, 0.76, 0.025],
            color: "#66757e",
          });
    });
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    const geometry = mergeGeometries(pieces)!;
    pieces.forEach((g) => g.dispose());
    // 동일 규격 표지판 하나의 메시로 모든 구역을 렌더합니다.
    return { geometry, texture, hangers };
  }, [overview]);
  useEffect(
    () => () => {
      data.geometry.dispose();
      data.texture.dispose();
    },
    [data],
  );
  return (
    <group name="interior-korean-signage">
      <mesh geometry={data.geometry}>
        <meshBasicMaterial map={data.texture} toneMapped={false} />
      </mesh>
      {data.hangers.length > 0 && <StaticBoxes boxes={data.hangers} />}
    </group>
  );
}

"use client";
import { useEffect, useMemo } from "react";
import { CanvasTexture, PlaneGeometry, SRGBColorSpace } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** 원본 사진을 쓰지 않는 단순한 주간 도시 원경. 실시간 환경맵·그림자 패스가 없습니다. */
export function InteriorDaylight() {
  const data = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1024;
    const ctx = canvas.getContext("2d")!;
    const sky = ctx.createLinearGradient(0, 0, 0, 1024);
    sky.addColorStop(0, "#8db8d0");
    sky.addColorStop(0.65, "#d3e4eb");
    sky.addColorStop(1, "#cbd8dc");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1024, 1024);
    for (let layer = 0; layer < 2; layer++)
      for (let i = 0; i < 19; i++) {
        const x = i * 60 - 28 + (layer ? 17 : 0),
          width = 26 + ((i * 13) % 37),
          height = 70 + ((i * 47) % 170),
          bottom = layer ? 940 : 870;
        ctx.fillStyle = layer
          ? ["#98adb5", "#9db4bc", "#a5b9bf"][i % 3]
          : "#b5c8d0";
        ctx.fillRect(x, bottom - height, width, height);
        ctx.strokeStyle = layer ? "#b9ccd2" : "#d1dce0";
        ctx.lineWidth = 2;
        for (let yy = bottom - height + 12; yy < bottom; yy += 16) {
          ctx.beginPath();
          ctx.moveTo(x + 4, yy);
          ctx.lineTo(x + width - 4, yy);
          ctx.stroke();
        }
      }
    ctx.fillStyle = "#b6c6ca";
    ctx.fillRect(0, 940, 1024, 84);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    const north = new PlaneGeometry(140, 60);
    north.translate(16, 17, -38);
    const west = new PlaneGeometry(140, 60);
    west.rotateY(Math.PI / 2);
    west.translate(-38, 17, 10);
    const geometry = mergeGeometries([north, west])!;
    north.dispose();
    west.dispose();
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
    <mesh name="interior-daylight-city" geometry={data.geometry}>
      <meshBasicMaterial map={data.texture} toneMapped={false} />
    </mesh>
  );
}

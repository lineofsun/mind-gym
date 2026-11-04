import type { ProxyPart } from "@/lib/world/proxies";
import type { Layout, Vec3 } from "@/lib/world/types";

export interface InteriorPart extends ProxyPart {
  rotX?: number;
  rotZ?: number;
  finish?: "metal" | "soft" | "wood";
}
/** 좌표·충돌 외곽선은 layout에서 유지하고 그 안의 장비 표면만 세분화합니다. */
export function interiorEquipmentParts(layout: Layout): InteriorPart[] {
  const parts: InteriorPart[] = [];
  for (const e of layout.equipment) {
    let owner = e.id;
    const mounted = layout.equipment.find(
      (item) =>
        item.mountedOn === e.id &&
        ["dumbbell_set", "plate_set"].includes(item.type),
    );
    const [w, h, d] = layout.catalog[e.type].size,
      angle = (e.rotY * Math.PI) / 180;
    const add = (
      shape: InteriorPart["shape"],
      pos: Vec3,
      size: Vec3,
      color: string,
      finish: InteriorPart["finish"] = "metal",
      rotZ = 0,
      rotX = 0,
    ) =>
      parts.push({
        shape,
        color,
        size,
        pos: [
          e.pos[0] + pos[0] * Math.cos(angle) + pos[2] * Math.sin(angle),
          e.pos[1] + pos[1],
          e.pos[2] - pos[0] * Math.sin(angle) + pos[2] * Math.cos(angle),
        ],
        rotY: angle,
        rotZ,
        rotX,
        equipmentId: owner,
        finish,
      });
    if (e.type === "reception_desk")
      add("box", [0, h + 0.025, 0], [w, 0.05, d], "#e6d8bb", "wood");
    if (e.type === "lounge_seat") {
      for (const x of [-0.48, 0, 0.48])
        add("box", [x, 0.66, -0.02], [0.46, 0.12, 0.55], "#83988a", "soft");
      add("box", [0, 0.91, 0.24], [1.5, 0.42, 0.15], "#657f70", "soft");
      for (const x of [-0.7, 0.7])
        add("box", [x, 0.76, 0], [0.1, 0.23, 0.61], "#7a8f80", "soft");
    }
    if (e.type === "dumbbell_rack") {
      for (const x of [-w * 0.43, w * 0.43])
        add("box", [x, h * 0.45, 0], [0.1, h * 0.9, 0.5], "#697780");
      for (const y of [0.35, 0.73]) {
        owner = e.id;
        add("box", [0, y, 0], [w, 0.055, 0.48], "#38444c");
        owner = mounted?.id ?? e.id;
        for (let i = 0; i < 6; i++) {
          const x = -w * 0.4 + i * w * 0.16;
          add(
            "cylinder",
            [x, y + 0.11, 0],
            [0.035, 0.26, 0.035],
            "#a8b3b8",
            "metal",
            Math.PI / 2,
          );
          for (const side of [-1, 1])
            add(
              "cylinder",
              [x + side * 0.105, y + 0.11, 0],
              [0.17, 0.075, 0.17],
              "#222d34",
              "soft",
              Math.PI / 2,
            );
        }
      }
    }
    if (e.type === "plate_rack") {
      add("box", [0, 0.045, 0], [w, 0.09, d], "#303d45");
      add("box", [0, h * 0.5, 0], [0.065, h, 0.065], "#76878f");
      for (let i = 0; i < 3; i++) {
        const y = 0.28 + i * 0.3;
        add(
          "cylinder",
          [0, y, 0],
          [0.035, 0.55, 0.035],
          "#a5afb3",
          "metal",
          Math.PI / 2,
        );
        owner = mounted?.id ?? e.id;
        for (const side of [-1, 1])
          add(
            "cylinder",
            [side * 0.19, y, 0],
            [0.34 - i * 0.055, 0.07, 0.34 - i * 0.055],
            ["#ac5146", "#526e9b", "#b69a56"][i],
            "soft",
            Math.PI / 2,
          );
      }
    }
    if (e.type === "deadlift_platform") {
      add(
        "box",
        [0, h + 0.007, 0],
        [w * 0.52, 0.012, d - 0.025],
        "#d5b681",
        "wood",
      );
      for (const side of [-1, 1])
        add(
          "box",
          [side * w * 0.38, h + 0.008, 0],
          [w * 0.24, 0.014, d - 0.02],
          "#303b41",
          "soft",
        );
    }
    if (e.type === "kettlebell_set") {
      add("box", [0, 0.035, 0], [w, 0.07, d], "#29363d");
      for (let i = 0; i < 5; i++) {
        const x = -w * 0.38 + i * w * 0.19,
          radius = 0.13 + i * 0.008;
        add(
          "sphere",
          [x, 0.16, 0],
          [radius, 0.22, radius],
          i % 2 ? "#485d66" : "#354952",
          "soft",
        );
        for (const side of [-1, 1])
          add(
            "cylinder",
            [x + side * 0.045, 0.29, 0],
            [0.018, 0.1, 0.018],
            "#8f9da3",
          );
        add(
          "cylinder",
          [x, 0.34, 0],
          [0.02, 0.108, 0.02],
          "#8f9da3",
          "metal",
          Math.PI / 2,
        );
      }
    }
    if (layout.catalog[e.type].kind === "machine") {
      const pulleyX = -w * 0.34,
        pulleyZ = -d * 0.17;
      for (const y of [0.27, h - 0.19]) {
        add(
          "cylinder",
          [pulleyX, y, pulleyZ],
          [0.19, 0.045, 0.19],
          "#36444d",
          "metal",
          0,
          Math.PI / 2,
        );
        add(
          "cylinder",
          [pulleyX, y, pulleyZ + 0.026],
          [0.065, 0.018, 0.065],
          "#a5b3b9",
          "metal",
          0,
          Math.PI / 2,
        );
      }
      // 웨이트 스택의 홈·케이블·패드 봉제선, 원래 기구 치수 안에 배치.
      for (let i = 0; i < 9; i++)
        add(
          "box",
          [-w * 0.34, 0.32 + i * 0.085, -d * 0.185],
          [w * 0.2, 0.011, 0.018],
          "#38464f",
        );
      add(
        "box",
        [-w * 0.34, h * 0.57, -d * 0.171],
        [0.012, h * 0.69, 0.012],
        "#b8c1c5",
      );
      add(
        "box",
        [w * 0.12, 0.634, d * 0.2],
        [w * 0.44, 0.006, d * 0.38],
        "#46565e",
        "soft",
      );
    }
    if (layout.catalog[e.type].kind === "rack")
      for (const x of [-w / 2 + 0.06, w / 2 - 0.06])
        for (let i = 0; i < 9; i++)
          add(
            "box",
            [x, 0.55 + i * 0.16, d / 2 + 0.002],
            [0.029, 0.025, 0.006],
            "#24323a",
          );
    if (e.type === "treadmill") {
      for (const x of [-w * 0.36, w * 0.36])
        add("box", [x, 0.28, 0.12], [0.014, 0.008, d * 0.73], "#a1adb2");
      add(
        "box",
        [0, h + 0.015, -d * 0.213],
        [w * 0.38, 0.055, 0.007],
        "#b1dedc",
        "soft",
      );
    }
  }
  return parts;
}

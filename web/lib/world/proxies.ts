import type { Equipment, Layout, Vec3 } from "./types";
export interface ProxyPart {
  shape: "box" | "cylinder" | "sphere";
  color: string;
  pos: Vec3;
  size: Vec3;
  rotY: number;
  equipmentId: string;
}
const steel = "#73818c",
  dark = "#202932",
  pad = "#11171d";
export function equipmentParts(data: Layout): ProxyPart[] {
  const parts: ProxyPart[] = [];
  for (const e of data.equipment) {
    const c = data.catalog[e.type],
      [w, h, d] = c.size,
      accent = data.zones.find((z) => z.id === e.zone)!.color;
    const add = (
      shape: ProxyPart["shape"],
      color: string,
      pos: Vec3,
      size: Vec3,
    ) => {
      const r = (e.rotY * Math.PI) / 180;
      parts.push({
        shape,
        color,
        pos: [
          e.pos[0] + pos[0] * Math.cos(r) + pos[2] * Math.sin(r),
          e.pos[1] + pos[1],
          e.pos[2] - pos[0] * Math.sin(r) + pos[2] * Math.cos(r),
        ],
        size,
        rotY: r,
        equipmentId: e.id,
      });
    };
    const box = (color: string, pos: Vec3, size: Vec3) =>
      add("box", color, pos, size);
    if (c.kind === "rack") {
      for (const x of [-w / 2 + 0.06, w / 2 - 0.06])
        for (const z of [-d / 2 + 0.06, d / 2 - 0.06])
          box(steel, [x, h / 2, z], [0.12, h, 0.12]);
      for (const z of [-d / 2 + 0.06, d / 2 - 0.06])
        box(dark, [0, h - 0.07, z], [w, 0.14, 0.14]);
      box(accent, [0, h - 0.25, -d / 2 + 0.06], [w * 0.72, 0.05, 0.08]);
    } else if (c.kind === "treadmill") {
      box(dark, [0, 0.13, 0], [w, 0.26, d]);
      box(pad, [0, 0.275, 0.12], [w * 0.77, 0.025, d * 0.76]);
      for (const x of [-w * 0.42, w * 0.42])
        box(steel, [x, h / 2, -d * 0.35], [0.06, h, 0.07]);
      box(dark, [0, h, -d * 0.36], [w, 0.2, 0.22]);
      box(accent, [0, h + 0.015, -d * 0.23], [w * 0.55, 0.1, 0.025]);
    } else if (c.kind === "machine") {
      box(dark, [0, 0.1, 0], [w, 0.2, d]);
      box(steel, [-w * 0.34, h / 2, -d * 0.32], [w * 0.25, h, d * 0.24]);
      box(pad, [w * 0.12, 0.55, d * 0.2], [w * 0.55, 0.16, d * 0.47]);
      box(pad, [w * 0.12, 0.9, -d * 0.05], [w * 0.5, 0.65, 0.12]);
      box(steel, [0, 1.15, d * 0.2], [w * 0.85, 0.07, 0.07]);
      box(accent, [-w * 0.34, h - 0.13, -d * 0.18], [w * 0.18, 0.1, 0.035]);
    } else if (c.kind === "bench") {
      for (const z of [-d * 0.32, d * 0.32])
        box(steel, [0, h * 0.35, z], [w * 0.8, h * 0.7, 0.12]);
      box(pad, [0, h - 0.08, 0], [w, 0.16, d]);
    } else if (c.kind === "bike" || c.kind === "cardio") {
      box(dark, [0, 0.08, 0], [w, 0.16, d]);
      box(steel, [0, h * 0.34, 0], [0.1, h * 0.65, d * 0.5]);
      box(pad, [0, h * 0.63, d * 0.23], [w * 0.55, 0.12, 0.35]);
      box(steel, [0, h * 0.6, -d * 0.31], [0.07, h * 0.8, 0.07]);
      box(accent, [0, h, -d * 0.31], [w * 0.75, 0.07, 0.13]);
    } else if (c.kind === "storage") {
      box(dark, [0, h / 2, 0], [w, h, d]);
      box(steel, [0, h * 0.55, d / 2 + 0.01], [w * 0.9, 0.05, 0.025]);
      box(accent, [0, h * 0.85, d / 2 + 0.015], [w * 0.65, 0.035, 0.025]);
    } else if (
      c.kind === "stage" ||
      c.kind === "projector" ||
      c.kind === "bowl"
    ) {
      add(
        "cylinder",
        c.kind === "stage" ? "#977b47" : dark,
        [0, h / 2, 0],
        [w, h, d],
      );
      add("cylinder", accent, [0, h + 0.015, 0], [w * 0.9, 0.025, d * 0.9]);
    } else if (c.kind === "roll")
      add("cylinder", accent, [0, h / 2, 0], [w, h, d]);
    else if (c.kind === "bar") {
      box(steel, [0, h / 2, 0], [w, h, d]);
      for (const x of [-w * 0.37, w * 0.37])
        box(dark, [x, h / 2, 0], [0.12, 0.28, 0.28]);
    } else
      box(
        c.kind === "mat" ? accent : c.kind === "platform" ? "#9b7b50" : dark,
        [0, h / 2, 0],
        [w, h, d],
      );
  }
  return parts;
}
export function equipmentLabel(item: Equipment, data: Layout) {
  return `${data.catalog[item.type].nameKo} · ${item.id.split("_").at(-1)}`;
}

import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { FALLBACK_SIM_SPEC } from "@/lib/sim/fallback-spec";
import { parseSimSpec, resolvePhaseRole, simSpecSchema } from "@/lib/sim/schema";
import { getSimSpec, hasSimSpec, listSimSpecIds } from "@/lib/sim/spec-registry";

const CONTENT_DIR = path.resolve(__dirname, "../../../content/sim");
const PRIORITY_IDS = [
  "back_squat",
  "bench_press",
  "conventional_deadlift",
  "goblet_squat",
  "dumbbell_bench_press",
  "romanian_deadlift",
  "leg_press",
  "leg_extension",
  "leg_curl",
  "lat_pulldown",
  "seated_row",
  "chest_press",
  "shoulder_press",
  "pec_deck",
  "treadmill",
  "smith_squat",
];
const BIG3 = ["back_squat", "bench_press", "conventional_deadlift"];

function readSpecFile(file: string): unknown {
  return JSON.parse(fs.readFileSync(path.join(CONTENT_DIR, file), "utf8"));
}

describe("sim 스키마(§7.4)", () => {
  const files = fs
    .readdirSync(CONTENT_DIR)
    .filter((f) => f.endsWith(".json"))
    .sort();

  it("web/content/sim/*.json 전 파일이 zod 검증을 통과한다", () => {
    expect(files.length).toBeGreaterThanOrEqual(31);
    for (const file of files) {
      const spec = parseSimSpec(readSpecFile(file), file);
      expect(`${spec.id}.json`).toBe(file);
    }
  });

  it("우선순위 16종(3대 운동·초보 대안 3·P0 10)이 모두 있고 레지스트리에 등록되어 있다", () => {
    for (const id of PRIORITY_IDS) {
      expect(files).toContain(`${id}.json`);
      expect(hasSimSpec(id)).toBe(true);
      expect(getSimSpec(id).id).toBe(id);
    }
    expect(listSimSpecIds().length).toBe(files.length);
  });

  it("3대 운동 스펙은 레슨 6단계·체크포인트 4개·실수 4개·biomechanics를 손실 없이 담는다", () => {
    for (const id of BIG3) {
      const spec = getSimSpec(id);
      expect(spec.lesson?.steps.map((s) => s.kind)).toEqual([
        "setup",
        "bracing",
        "checkpoints",
        "experience",
        "mistakes",
        "summary",
      ]);
      expect(spec.lesson?.trainerId).toBe("trainer_free");
      expect(spec.lesson?.steps[3].loadKg).toBe(20);
      expect(spec.research?.checkpoints).toHaveLength(4);
      expect(spec.lesson?.steps[2].items).toHaveLength(4);
      expect(spec.mistakes).toHaveLength(4);
      expect(spec.lesson?.steps[4].items?.map((i) => i.id)).toEqual(spec.mistakes.map((m) => m.id));
      expect(Object.keys(spec.research?.biomechanics ?? {}).length).toBeGreaterThanOrEqual(2);
      expect(spec.experience.beginnerLoadKg).toBe(20);
      expect(spec.lesson?.safetyKo.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("스텁용 FALLBACK_SIM_SPEC도 같은 스키마를 통과한다(앵커는 부분 레코드)", () => {
    expect(FALLBACK_SIM_SPEC.id).toBe("back_squat");
    expect(Object.keys(FALLBACK_SIM_SPEC.avatar.anchors)).not.toContain("spineLower");
    expect(simSpecSchema.safeParse(FALLBACK_SIM_SPEC).success).toBe(true);
  });

  it("위상 역할은 role → 이름 → t 변화 순으로 추론한다", () => {
    expect(resolvePhaseRole({ name: "setup", t: [0, 0] })).toBe("setup");
    expect(resolvePhaseRole({ name: "bottom", t: [1, 1] })).toBe("pause");
    expect(resolvePhaseRole({ name: "main_pace", t: [0, 1], cycleSec: 1.1 })).toBe("stage");
    expect(resolvePhaseRole({ name: "drive", t: [0, 1] })).toBe("concentric");
    expect(resolvePhaseRole({ name: "drive", t: [0, 1], role: "eccentric" })).toBe("eccentric");
  });

  it("잘못된 스펙은 경로가 담긴 메시지로 거부한다", () => {
    const broken = structuredClone(readSpecFile("leg_press.json")) as Record<string, unknown>;
    (broken.experience as Record<string, unknown>).beginnerLoadKg = 999;
    expect(() => parseSimSpec(broken, "leg_press.json")).toThrow(/beginnerLoadKg/);

    const noSetup = structuredClone(readSpecFile("leg_press.json")) as { phases: unknown[] };
    noSetup.phases = noSetup.phases.slice(1);
    expect(() => parseSimSpec(noSetup, "leg_press.json")).toThrow(/setup/);

    expect(() => getSimSpec("not_a_machine")).toThrow(/알 수 없는 시뮬레이션 id/);
  });
});

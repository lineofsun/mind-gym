/**
 * T02 월드 기구(layout.json catalog type) → T08 기구 패널·T09 시뮬의 운동 id 매핑 (V1 배선).
 * 카탈로그 키와 운동 id가 같은 28종은 그대로 쓰고, 랙·벤치·바·플랫폼처럼 "기구 ≠ 운동"인
 * 항목은 대표 운동으로 보낸다. 운동이 아닌 가구(데스크·락커·라운지 등)는 null.
 */
import { getExercise } from "@/lib/content";
import type { Equipment } from "./types";

const REPRESENTATIVE: Record<string, string> = {
  power_rack: "back_squat",
  smith_machine: "smith_squat",
  olympic_bar: "conventional_deadlift",
  deadlift_platform: "conventional_deadlift",
  plate_rack: "conventional_deadlift",
  plate_set: "conventional_deadlift",
  flat_bench: "bench_press",
  adjustable_bench: "dumbbell_bench_press",
  dumbbell_rack: "dumbbell_bench_press",
  dumbbell_set: "dumbbell_bench_press",
  kettlebell_set: "goblet_squat",
  incline_press: "incline_chest_press",
  biceps_curl: "biceps_curl_machine",
  triceps_extension: "triceps_extension_machine",
};

/** 기구에 연결할 운동 id. 연결할 운동이 없으면 null(패널을 열지 않는다). */
export function exerciseIdForEquipment(
  equipment: Pick<Equipment, "type">,
): string | null {
  const candidate = REPRESENTATIVE[equipment.type] ?? equipment.type;
  return getExercise(candidate) ? candidate : null;
}

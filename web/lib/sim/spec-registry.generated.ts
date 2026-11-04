// 자동 생성 파일 — 수정 금지. 생성: node scripts/build-sim-specs.ts
import back_squat from "@/content/sim/back_squat.json";
import bench_press from "@/content/sim/bench_press.json";
import conventional_deadlift from "@/content/sim/conventional_deadlift.json";
import goblet_squat from "@/content/sim/goblet_squat.json";
import dumbbell_bench_press from "@/content/sim/dumbbell_bench_press.json";
import romanian_deadlift from "@/content/sim/romanian_deadlift.json";
import leg_press from "@/content/sim/leg_press.json";
import leg_extension from "@/content/sim/leg_extension.json";
import leg_curl from "@/content/sim/leg_curl.json";
import lat_pulldown from "@/content/sim/lat_pulldown.json";
import seated_row from "@/content/sim/seated_row.json";
import chest_press from "@/content/sim/chest_press.json";
import shoulder_press from "@/content/sim/shoulder_press.json";
import pec_deck from "@/content/sim/pec_deck.json";
import treadmill from "@/content/sim/treadmill.json";
import smith_squat from "@/content/sim/smith_squat.json";
import incline_chest_press from "@/content/sim/incline_chest_press.json";
import biceps_curl_machine from "@/content/sim/biceps_curl_machine.json";
import triceps_extension_machine from "@/content/sim/triceps_extension_machine.json";
import cable_crossover from "@/content/sim/cable_crossover.json";
import hip_abduction from "@/content/sim/hip_abduction.json";
import hip_adduction from "@/content/sim/hip_adduction.json";
import glute_machine from "@/content/sim/glute_machine.json";
import calf_raise from "@/content/sim/calf_raise.json";
import hack_squat from "@/content/sim/hack_squat.json";
import elliptical from "@/content/sim/elliptical.json";
import upright_bike from "@/content/sim/upright_bike.json";
import recumbent_bike from "@/content/sim/recumbent_bike.json";
import stair_climber from "@/content/sim/stair_climber.json";
import rowing_machine from "@/content/sim/rowing_machine.json";
import spin_bike from "@/content/sim/spin_bike.json";

export const SIM_SPEC_JSON: Record<string, unknown> = {
  back_squat,
  bench_press,
  conventional_deadlift,
  goblet_squat,
  dumbbell_bench_press,
  romanian_deadlift,
  leg_press,
  leg_extension,
  leg_curl,
  lat_pulldown,
  seated_row,
  chest_press,
  shoulder_press,
  pec_deck,
  treadmill,
  smith_squat,
  incline_chest_press,
  biceps_curl_machine,
  triceps_extension_machine,
  cable_crossover,
  hip_abduction,
  hip_adduction,
  glute_machine,
  calf_raise,
  hack_squat,
  elliptical,
  upright_bike,
  recumbent_bike,
  stair_climber,
  rowing_machine,
  spin_bike,
};

export const SIM_SPEC_IDS = ["back_squat", "bench_press", "conventional_deadlift", "goblet_squat", "dumbbell_bench_press", "romanian_deadlift", "leg_press", "leg_extension", "leg_curl", "lat_pulldown", "seated_row", "chest_press", "shoulder_press", "pec_deck", "treadmill", "smith_squat", "incline_chest_press", "biceps_curl_machine", "triceps_extension_machine", "cable_crossover", "hip_abduction", "hip_adduction", "glute_machine", "calf_raise", "hack_squat", "elliptical", "upright_bike", "recumbent_bike", "stair_climber", "rowing_machine", "spin_bike"] as const;

export const SIM_EXERCISES = [
  {
    id: "back_squat",
    nameKo: "바벨 백스쿼트",
    group: "3대 운동",
    equipment: "파워랙 · 바벨",
  },
  {
    id: "bench_press",
    nameKo: "바벨 벤치프레스",
    group: "3대 운동",
    equipment: "플랫 벤치 · 바벨",
  },
  {
    id: "conventional_deadlift",
    nameKo: "컨벤셔널 데드리프트",
    group: "3대 운동",
    equipment: "데드리프트 플랫폼",
  },
  {
    id: "goblet_squat",
    nameKo: "고블릿 스쿼트",
    group: "기초 패턴",
    equipment: "덤벨",
  },
  {
    id: "dumbbell_bench_press",
    nameKo: "덤벨 벤치프레스",
    group: "기초 패턴",
    equipment: "플랫 벤치 · 덤벨",
  },
  {
    id: "romanian_deadlift",
    nameKo: "루마니안 데드리프트",
    group: "기초 패턴",
    equipment: "바벨",
  },
  {
    id: "leg_press",
    nameKo: "레그 프레스",
    group: "P0 머신",
    equipment: "45도 슬레드",
  },
  {
    id: "leg_extension",
    nameKo: "레그 익스텐션",
    group: "P0 머신",
    equipment: "하체 · 웨이트 스택",
  },
  {
    id: "leg_curl",
    nameKo: "시티드 레그 컬",
    group: "P0 머신",
    equipment: "하체 · 웨이트 스택",
  },
  {
    id: "lat_pulldown",
    nameKo: "랫 풀다운",
    group: "P0 머신",
    equipment: "상체 · 케이블",
  },
  {
    id: "seated_row",
    nameKo: "시티드 로우",
    group: "P0 머신",
    equipment: "상체 · 케이블",
  },
  {
    id: "chest_press",
    nameKo: "체스트 프레스",
    group: "P0 머신",
    equipment: "상체 · 프레스",
  },
  {
    id: "shoulder_press",
    nameKo: "숄더 프레스",
    group: "P0 머신",
    equipment: "상체 · 프레스",
  },
  {
    id: "pec_deck",
    nameKo: "펙덱 플라이",
    group: "P0 머신",
    equipment: "상체 · 플라이",
  },
  {
    id: "treadmill",
    nameKo: "트레드밀 걷기",
    group: "P0 머신",
    equipment: "유산소 · 걷기",
  },
  {
    id: "smith_squat",
    nameKo: "스미스 스쿼트",
    group: "P0 머신",
    equipment: "가이드 레일 · 바벨",
  },
  {
    id: "glute_machine",
    nameKo: "글루트 머신",
    group: "P1 머신",
    equipment: "하체 · 킥백",
  },
  {
    id: "hip_abduction",
    nameKo: "힙 어브덕션",
    group: "P1 머신",
    equipment: "하체 · 바깥쪽",
  },
  {
    id: "hip_adduction",
    nameKo: "힙 어덕션",
    group: "P1 머신",
    equipment: "하체 · 안쪽",
  },
  {
    id: "calf_raise",
    nameKo: "카프 레이즈",
    group: "P1 머신",
    equipment: "하체 · 종아리",
  },
  {
    id: "hack_squat",
    nameKo: "핵 스쿼트",
    group: "P1 머신",
    equipment: "하체 · 슬레드",
  },
  {
    id: "incline_chest_press",
    nameKo: "인클라인 프레스",
    group: "P1 머신",
    equipment: "상체 · 경사 프레스",
  },
  {
    id: "biceps_curl_machine",
    nameKo: "바이셉스 컬",
    group: "P1 머신",
    equipment: "상체 · 이두근",
  },
  {
    id: "triceps_extension_machine",
    nameKo: "트라이셉스 익스텐션",
    group: "P1 머신",
    equipment: "상체 · 삼두근",
  },
  {
    id: "cable_crossover",
    nameKo: "케이블 크로스오버",
    group: "P1 머신",
    equipment: "상체 · 케이블",
  },
  {
    id: "elliptical",
    nameKo: "일립티컬",
    group: "P1 머신",
    equipment: "유산소 · 타원 궤도",
  },
  {
    id: "upright_bike",
    nameKo: "업라이트 바이크",
    group: "P1 머신",
    equipment: "유산소 · 사이클",
  },
  {
    id: "recumbent_bike",
    nameKo: "리컴번트 바이크",
    group: "P1 머신",
    equipment: "유산소 · 등받이 사이클",
  },
  {
    id: "stair_climber",
    nameKo: "스테어 클라이머",
    group: "P1 머신",
    equipment: "유산소 · 계단",
  },
  {
    id: "rowing_machine",
    nameKo: "로잉 머신",
    group: "P1 머신",
    equipment: "유산소 · 로잉",
  },
  {
    id: "spin_bike",
    nameKo: "스핀 바이크",
    group: "P1 머신",
    equipment: "유산소 · 사이클",
  },
] as const;

export const BIG_THREE = new Set([
  "back_squat",
  "bench_press",
  "conventional_deadlift",
]);
export const CARDIO = new Set([
  "treadmill",
  "elliptical",
  "upright_bike",
  "recumbent_bike",
  "stair_climber",
  "rowing_machine",
  "spin_bike",
]);

const MUSCLE_NAMES: Record<string, string> = {
  quadriceps: "대퇴사두근",
  gluteus_maximus: "대둔근",
  gluteus_medius: "중둔근",
  hamstrings: "햄스트링",
  adductors: "내전근",
  gastrocnemius: "비복근",
  soleus: "가자미근",
  pectoralis_major: "대흉근",
  pectoralis_major_clavicular: "대흉근 상부",
  pectoralis_major_sternal: "대흉근",
  latissimus_dorsi: "광배근",
  rhomboids: "능형근",
  trapezius: "승모근",
  middle_trapezius: "중부 승모근",
  deltoid_anterior: "전면 삼각근",
  anterior_deltoid: "전면 삼각근",
  deltoid_lateral: "측면 삼각근",
  lateral_deltoid: "측면 삼각근",
  posterior_deltoid: "후면 삼각근",
  deltoid_posterior: "후면 삼각근",
  biceps_brachii: "상완이두근",
  brachialis: "상완근",
  brachioradialis: "상완요골근",
  triceps_brachii: "상완삼두근",
  erector_spinae: "척추기립근",
  rectus_abdominis: "복직근",
  transversus_abdominis: "복횡근",
  core: "코어",
  hip_flexors: "고관절 굴곡근",
  cardiovascular: "심폐 지구력",
  adductor_magnus: "대내전근",
  ankoneus: "주근",
  core_stabilizers: "코어 안정근",
  deltoids: "삼각근",
  external_obliques: "외복사근",
  internal_obliques: "내복사근",
  forearm_flexors: "전완 굴곡근",
  forearms: "전완근",
  gluteus_minimus: "소둔근",
  gracilis: "박근",
  iliopsoas: "장요근",
  pectineus: "치골근",
  peroneals: "비골근",
  rotator_cuff: "회전근개",
  sartorius: "봉공근",
  serratus_anterior: "전거근",
  supraspinatus: "극상근",
  tensor_fasciae_latae: "대퇴근막장근",
  teres_major: "대원근",
  thoracic_erector_spinae: "등 기립근",
  tibialis_anterior: "전경골근",
  tibialis_posterior: "후경골근",
  upper_back: "등 상부",
  upper_trapezius: "상부 승모근",
};
export function muscleName(id: string) {
  return MUSCLE_NAMES[id] ?? id.replaceAll("_", " ");
}

/** Only rendering fields; the authoritative schema and engine belong to T09L. */
export interface RenderSpec {
  id: string;
  rig: {
    movingParts: {
      node: string;
      type: string;
      axis: number[];
      range: number[];
    }[];
  };
  avatar: {
    basePose: string;
    anchors: Record<string, string | undefined>;
    ik: string[];
  };
  muscleHighlight: { primary: string[]; secondary: string[] };
  mistakes: {
    id: string;
    labelKo: string;
    poseDelta: Record<string, number>;
  }[];
  camera: {
    demo: { pos: number[]; target: string; fov: number; phase?: string }[];
    experience: string;
  };
}

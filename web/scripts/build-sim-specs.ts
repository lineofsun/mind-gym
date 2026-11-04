/**
 * research/out/exercises/<id>.json + docs/research/sim-brainstorm/<id>.md
 *   → web/content/sim/<id>.json (마스터 §7.4 스키마, zod 검증)
 *   → web/lib/sim/spec-registry.generated.ts (정적 import 레지스트리)
 *
 * 실행(web/ 에서):  node scripts/build-sim-specs.ts [--only id1,id2] [--check]
 *   --only   지정한 id만 생성
 *   --check  파일을 쓰지 않고 기존 web/content/sim/*.json을 검증만 한다
 *
 * 브레인스토밍 메모(움직이는 부품·아바타 앵커·관절 각도·흔한 실수)는 정규식으로
 * 파싱하고, 파싱이 애매한 항목은 아래 OVERRIDES 표로 보정한다(메모 원문은 noteKo·keyAnglesKo에 보존).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type * as SchemaModule from "../lib/sim/schema";

// Node 24는 .ts를 그대로 실행하지만 tsconfig(noEmit 없이)는 '.ts' 확장자 import를 막으므로
// 스키마 모듈은 런타임 URL로 불러오고 타입만 정적으로 쓴다.
const schemaModule = (await import(
  new URL("../lib/sim/schema.ts", import.meta.url).href
)) as typeof SchemaModule;
const { parseSimSpec } = schemaModule;
type SimSpecInput = SchemaModule.SimSpecInput;
type SimSpec = SchemaModule.SimSpec;

// ---------------------------------------------------------------------------
// 경로
// ---------------------------------------------------------------------------
const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const webDir = path.resolve(scriptDir, "..");
const repoRoot = path.resolve(webDir, "..");
const RESEARCH_DIR = path.join(repoRoot, "research", "out", "exercises");
const BRAINSTORM_DIR = path.join(repoRoot, "docs", "research", "sim-brainstorm");
const OUT_DIR = path.join(webDir, "content", "sim");
const REGISTRY_FILE = path.join(webDir, "lib", "sim", "spec-registry.generated.ts");

// ---------------------------------------------------------------------------
// 대상 목록(우선순위 순)
// ---------------------------------------------------------------------------
export const BIG3_IDS = ["back_squat", "bench_press", "conventional_deadlift"] as const;
export const BEGINNER_ALT_IDS = ["goblet_squat", "dumbbell_bench_press", "romanian_deadlift"] as const;
export const P0_IDS = [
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
] as const;
export const P1_IDS = [
  "incline_chest_press",
  "biceps_curl_machine",
  "triceps_extension_machine",
  "cable_crossover",
  "hip_abduction",
  "hip_adduction",
  "glute_machine",
  "calf_raise",
  "hack_squat",
  "elliptical",
  "upright_bike",
  "recumbent_bike",
  "stair_climber",
  "rowing_machine",
  "spin_bike",
] as const;
export const PRIORITY_IDS = [...BIG3_IDS, ...BEGINNER_ALT_IDS, ...P0_IDS] as const;
export const ALL_IDS = [...PRIORITY_IDS, ...P1_IDS] as const;

// ---------------------------------------------------------------------------
// 리서치 JSON(§7.2) 타입
// ---------------------------------------------------------------------------
interface ResearchPhase {
  phase: string;
  cueKo: string;
  tempoSec: number;
  breath: string;
}
interface ResearchMistake {
  id: string;
  mistakeKo: string;
  fixKo: string;
}
interface ResearchExercise {
  id: string;
  nameKo: string;
  nameEn: string;
  zone: string;
  category: string;
  equipmentType: string;
  difficulty: "beginner" | "intermediate" | "advanced";
  primaryMuscles: string[];
  secondaryMuscles: string[];
  stance?: string;
  grip?: string;
  levels?: Record<string, string[]>;
  checkpoints?: { id: string; nameKo: string; criteriaKo: string }[];
  biomechanics?: Record<string, string>;
  setup: string[];
  execution: ResearchPhase[];
  commonMistakes: ResearchMistake[];
  safety: string[];
  beginnerPrescription: {
    sets: string;
    reps: string;
    restSec: [number, number];
    rir: number;
    loadGuideKo: string;
  };
  alternatives: string[];
  sources: string[];
  consensusNotes: string;
  reviewStatus: string;
}

function readResearch(id: string): ResearchExercise {
  const file = path.join(RESEARCH_DIR, `${id}.json`);
  return JSON.parse(fs.readFileSync(file, "utf8")) as ResearchExercise;
}

// ---------------------------------------------------------------------------
// 브레인스토밍 메모 파서
// ---------------------------------------------------------------------------
interface BrainstormMemo {
  movingPartsKo: string;
  anchorsKo: string;
  keyAnglesKo: string;
  mistakesKo: string;
}

function readBrainstorm(id: string): BrainstormMemo {
  const text = fs.readFileSync(path.join(BRAINSTORM_DIR, `${id}.md`), "utf8");
  const pick = (label: string) => {
    const match = text.match(new RegExp(`^- \\*\\*${label}\\*\\*:\\s*(.+)$`, "m"));
    return match ? match[1].trim() : "";
  };
  return {
    movingPartsKo: pick("움직이는 부품"),
    anchorsKo: pick("아바타 앵커"),
    keyAnglesKo: pick("핵심 관절 각도"),
    mistakesKo: pick("흔한 실수 2개"),
  };
}

/** 괄호 깊이 0에서만 구분자(,)로 자른다. */
function splitTopLevel(text: string, separator = ","): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (const ch of text) {
    if (ch === "(" || ch === "[") depth += 1;
    if (ch === ")" || ch === "]") depth = Math.max(0, depth - 1);
    if (ch === separator && depth === 0) {
      parts.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  if (current.trim()) parts.push(current.trim());
  return parts.filter(Boolean);
}

/** "`Node` (details), `A_L`, `A_R` (details)" → [{ nodes, details }] */
function scanNodeItems(text: string): { nodes: string[]; details: string }[] {
  const items: { nodes: string[]; details: string }[] = [];
  let pending: string[] = [];
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (ch === "`") {
      const end = text.indexOf("`", i + 1);
      if (end < 0) break;
      const token = text.slice(i + 1, end);
      if (/^[A-Za-z][A-Za-z0-9_/]*$/.test(token)) pending.push(...expandLR(token));
      i = end + 1;
      continue;
    }
    if (ch === "(") {
      let depth = 1;
      let j = i + 1;
      while (j < text.length && depth > 0) {
        if (text[j] === "(") depth += 1;
        if (text[j] === ")") depth -= 1;
        j += 1;
      }
      const details = text.slice(i + 1, j - 1);
      if (pending.length) {
        items.push({ nodes: pending, details });
        pending = [];
      }
      i = j;
      continue;
    }
    i += 1;
  }
  if (pending.length) items.push({ nodes: pending, details: "" });
  return items;
}

/** `Handle_L/R` → [Handle_L, Handle_R] */
function expandLR(token: string): string[] {
  const match = token.match(/^(.*)_L\/R$/);
  if (match) return [`${match[1]}_L`, `${match[1]}_R`];
  return [token];
}

const NUMBER_RE = /[+-]?\d+(?:\.\d+)?/g;

function numbersWithUnit(text: string, unit: "m" | "°"): number[] {
  const re = unit === "m" ? /([+-]?\d+(?:\.\d+)?)\s*m\b/g : /([+-]?\d+(?:\.\d+)?)\s*°/g;
  const out: number[] = [];
  for (const match of text.matchAll(re)) out.push(Number(match[1]));
  return out;
}

type Vec3 = [number, number, number];

function parseAxis(details: string, fallback: Vec3): Vec3 {
  const explicit = details.match(/axis\s*`?\[\s*([^\]]+)\]`?/);
  if (explicit) {
    const nums = explicit[1].match(NUMBER_RE)?.map(Number) ?? [];
    if (nums.length === 3) return [nums[0], nums[1], nums[2]];
  }
  if (/사선/.test(details)) return [0, 0.7071, 0.7071];
  if (/\bX\s*축|\bX\b/.test(details)) return [1, 0, 0];
  if (/\bY\s*축|\bY\b/.test(details)) return [0, 1, 0];
  if (/\bZ\s*축|\bZ\b/.test(details)) return [0, 0, 1];
  return fallback;
}

function parseRange(details: string, type: string): [number, number] | null {
  const explicit = details.match(/range\s*`?\[\s*([^\]]+)\]`?/);
  if (explicit) {
    const nums = explicit[1].match(NUMBER_RE)?.map(Number) ?? [];
    if (nums.length === 2) return [nums[0], nums[1]];
  }
  const plusMinus = details.match(/±\s*(\d+(?:\.\d+)?)\s*°?/);
  if (plusMinus) return [-Number(plusMinus[1]), Number(plusMinus[1])];
  const unit = type === "rotate" ? "°" : "m";
  const nums = numbersWithUnit(details, unit);
  if (nums.length >= 2) return [nums[0], nums[nums.length - 1]];
  if (nums.length === 1) return [0, nums[0]];
  if (type === "rotate" && /연속/.test(details)) return [0, 360];
  return null;
}

function parseMovingParts(memo: string, warn: (msg: string) => void): SimSpecInput["rig"]["movingParts"] {
  const parts: SimSpecInput["rig"]["movingParts"] = [];
  for (const item of scanNodeItems(memo)) {
    const details = item.details;
    let type: "translate" | "rotate" | "scroll" | "scale" = "translate";
    if (/rotate/.test(details)) type = "rotate";
    else if (/스크롤|UV/.test(details)) type = "scroll";
    else if (/스케일|길이/.test(details)) type = "scale";
    else if (/translate/.test(details)) type = "translate";
    else if (numbersWithUnit(details, "°").length) type = "rotate";
    const axis = parseAxis(details, type === "rotate" ? [1, 0, 0] : [0, 1, 0]);
    let range = parseRange(details, type);
    if (!range) {
      range = type === "rotate" ? [0, 360] : type === "scroll" ? [0, 1] : type === "scale" ? [1, 1.2] : [0, 0.3];
      if (details) warn(`movingPart ${item.nodes.join("/")}: range 추정 실패 → 기본값 ${JSON.stringify(range)}`);
    }
    for (const node of item.nodes) {
      parts.push({ node, type, axis, range, noteKo: details || undefined });
    }
  }
  return parts;
}

const BODY_PART_ALIASES: Record<string, SchemaModule.AvatarAnchorKey> = {
  pelvis: "pelvis",
  spineLower: "spineLower",
  spineUpper: "spineUpper",
  head: "head",
  UpperTraps: "upperTraps",
  BarRest: "upperTraps",
  leftHand: "leftHand",
  rightHand: "rightHand",
  leftElbow: "leftElbow",
  rightElbow: "rightElbow",
  leftFoot: "leftFoot",
  rightFoot: "rightFoot",
  leftToe: "leftToe",
  rightToe: "rightToe",
  leftKnee: "leftKnee",
  rightKnee: "rightKnee",
};

function parseAnchors(
  memo: string,
  warn: (msg: string) => void,
): Partial<Record<SchemaModule.AvatarAnchorKey, string>> {
  const anchors: Partial<Record<SchemaModule.AvatarAnchorKey, string>> = {};
  // "(실수 모드에서만 ...)" 같은 조건부 앵커는 제외
  const cleaned = memo.replace(/\([^)]*실수[^)]*\)/g, "");
  for (const item of splitTopLevel(cleaned)) {
    const [lhs, rhs] = item.split("→").map((s) => s?.trim() ?? "");
    if (!lhs || !rhs) continue;
    const partTokens = [...lhs.matchAll(/`([^`]+)`/g)].flatMap((m) => m[1].split("/"));
    const nodeTokens = [...rhs.matchAll(/`([^`]+)`/g)].map((m) => m[1]).filter((t) => /^[A-Za-z]/.test(t));
    if (!nodeTokens.length) continue; // 예: "`pelvis` → 2구간 키포즈 궤적"
    const nodes = nodeTokens.flatMap(expandLR);
    partTokens.forEach((part, index) => {
      const key = BODY_PART_ALIASES[part];
      if (!key) {
        warn(`anchor 부위 미인식: ${part}`);
        return;
      }
      let node = nodes[Math.min(index, nodes.length - 1)];
      if (nodes.length === 1 && partTokens.length > 1) node = nodes[0];
      anchors[key] = node;
    });
  }
  return anchors;
}

function deriveIk(anchors: Partial<Record<SchemaModule.AvatarAnchorKey, string>>) {
  const ik: SimSpecInput["avatar"]["ik"] = [];
  if (anchors.leftFoot || anchors.leftToe) ik.push("leftLeg");
  if (anchors.rightFoot || anchors.rightToe) ik.push("rightLeg");
  if (anchors.leftHand || anchors.leftElbow) ik.push("leftArm");
  if (anchors.rightHand || anchors.rightElbow) ik.push("rightArm");
  if (anchors.spineUpper || anchors.spineLower || anchors.upperTraps) ik.push("spine");
  if (anchors.head) ik.push("head");
  return ik;
}

const JOINT_KEYS: [RegExp, string][] = [
  [/상완\s*외전|외전각/, "shoulderAbduction"],
  [/무릎\s*굴곡|디딤발 무릎/, "knee"],
  [/고관절\s*(굴곡\/?신전|굴곡)/, "hip"],
  [/고관절\s*외전\/내전|고관절\s*외전|고관절\s*내전/, "hipAbduction"],
  [/우측 고관절/, "hipRight"],
  [/우측 무릎/, "kneeRight"],
  [/몸통\s*(전경사|경사|직립)|상체\s*전경사/, "trunkLean"],
  [/몸통\s*후경사|상체\s*후경사/, "trunkLeanBack"],
  [/팔꿈치\s*굴곡/, "elbow"],
  [/어깨\s*수평\s*외전/, "shoulderHorizontalAbduction"],
  [/어깨\s*수평\s*내전/, "shoulderHorizontalAdduction"],
  [/어깨\s*외전/, "shoulderAbduction"],
  [/어깨\s*신전/, "shoulderExtension"],
  [/어깨\s*굴곡/, "shoulderFlexion"],
  [/발목\s*배측굴곡/, "ankleDorsiflexion"],
  [/손목/, "wrist"],
  [/요추|척추/, "lumbar"],
  [/견갑/, "scapula"],
];

function parseKeyAngles(memo: string): SimSpecInput["avatar"]["keyAngles"] {
  const angles: NonNullable<SimSpecInput["avatar"]["keyAngles"]> = [];
  for (const item of splitTopLevel(memo)) {
    const label = item.replace(/`[^`]*`/g, "").replace(/\(.*?\)/g, "").trim();
    const nums = numbersWithUnit(item, "°");
    if (!nums.length) continue;
    const joint = JOINT_KEYS.find(([re]) => re.test(item))?.[1] ?? label;
    // "95°~105°"처럼 범위 표기는 중간값, "A → B → C"는 처음·끝을 쓴다.
    const arrowParts = item.split(/→|↔/);
    const mid = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
    const first = numbersWithUnit(arrowParts[0], "°");
    const last = numbersWithUnit(arrowParts[arrowParts.length - 1], "°");
    const from = first.length ? mid(first) : nums[0];
    const to = arrowParts.length > 1 && last.length ? mid(last) : from;
    angles.push({ joint, from: round(from), to: round(to), side: /우측/.test(item) ? "right" : undefined });
  }
  return angles;
}

function round(value: number, digits = 3): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

/**
 * 실수 설명(한국어)에서 고스트 포즈 델타 키를 추정한다.
 * [정규식, 키, 단위, generic] — generic 규칙은 같은 세그먼트에 더 구체적인 규칙이 없을 때만 쓴다.
 */
type DeltaUnit = "deg" | "m" | "ratio";
const DELTA_KEYS: [RegExp, string, DeltaUnit, boolean?][] = [
  [/무릎\s*`?0°|무릎.*(완전\s*(신전|펴)|과신전|잠그|lockout)|lockout/i, "kneeLockout", "ratio"],
  [/무릎\s*조기\s*굴곡|무릎부터|무릎을?\s*먼저/, "kneeFirstDeg", "deg"],
  [/무릎\s*내측|내반|안쪽으로\s*(모|무너)|kneeIn/, "kneeIn", "ratio"],
  [/무릎\s*외측|무릎.*(벌어|flaring)/i, "kneeOut", "ratio"],
  [/과굴곡|무릎\s*굴곡|무릎을?\s*깊게/, "kneeFlexionDeg", "deg"],
  [/요추\s*과신전|허리를?\s*(뒤로\s*)?(과도하게\s*)?(꺾|젖)|요추.*젖/, "lumbarExtensionDeg", "deg"],
  [/요추\s*굴곡|요추\s*말림|허리.*(말리|둥글)|등\s*말림|요추\s*후만/, "lumbarFlexionDeg", "deg"],
  [/골반\s*후방\s*경사|골반이?\s*말/, "pelvisPosteriorTiltDeg", "deg"],
  [/하단.*과신전|팔을?\s*(툭\s*)?떨어뜨/, "elbowLockout", "ratio"],
  [/흉추\s*굴곡|흉추\s*후만|상체.*(숙|기대)|과숙임|전방\s*숙임|등을?\s*둥글/, "thoracicFlexionDeg", "deg"],
  [/바벨\s*전방|덤벨\s*전방|전방\s*이탈|전방\s*이동|앞으로\s*(떨어|돌아|멀어)|가슴에서\s*멀어/, "loadForwardM", "m"],
  [/골반\s*상하|바운싱/, "pelvisBounceM", "m"],
  [/골반\s*(들림|조기\s*상승|등받이\s*이탈)|엉덩이.*(들|띄)|대퇴부\s*상방\s*들림|골반.*이탈|허리가?\s*뜨/, "pelvisLiftM", "m"],
  [/팔꿈치\s*(상방\s*)?이탈|팔꿈치.*(들리|떨어)/, "elbowLiftM", "m"],
  [/어깨\s*거상|으쓱|shrug/i, "shoulderElevationM", "m"],
  [/팔꿈치\s*외전|외전\s*`?9?0|팔꿈치.*벌어|90도|팔꿈치\s*외측/, "elbowFlareDeg", "deg"],
  [/어깨\s*외전/, "shoulderAbductionDeg", "deg"],
  [/뒤꿈치\s*들림|뒤꿈치가?\s*들|까치발|발끝으로|앞발끝/, "heelLiftM", "m"],
  [/후경사|뒤로\s*젖|후방\s*젖힘|반동\s*스윙/, "torsoLeanBackDeg", "deg"],
  [/전경사|상체\s*쏠림|상체가?\s*앞으로/, "torsoLeanDeg", "deg"],
  [/팔꿈치\s*굴곡|팔꿈치를?\s*(구부|접|굽)/, "elbowFlexionDeg", "deg"],
  [/손목\s*굴곡|손목.*꺾/, "wristFlexionDeg", "deg"],
  [/골반\s*외회전|골반\s*회전|골반이?\s*옆으로/, "pelvisRotationDeg", "deg"],
  [/시트(가|를|\s*`|\s*후방|\s*전방)|안장(이|을|\s*`)|오프셋|회전축/, "seatOffsetM", "m"],
  [/발\s*Z|발.*배치|발을?\s*(너무|발판\s*너무)/, "footForwardM", "m"],
  [/과도한\s*깊이|과하강|지나치게\s*깊게|하단\s*Y/, "overReachM", "m"],
  [/과신장|과신전/, "overStretchDeg", "deg", true],
  [/족저굴곡/, "anklePlantarflexionDeg", "deg"],
  [/발목\s*(외반|내반)|발목이?\s*(안|바깥)/, "ankleRollDeg", "deg"],
  [/갑자기\s*(멈|정지)|급정지|역충격|정지\s*시도/, "suddenStop", "ratio"],
  [/튕|반동|탄성/, "bounce", "ratio"],
  [/급가속|과속|급격한|빠르게|탁\s*풀/, "speedFactor", "ratio"],
  [/경추|목뼈|고개|시선을?\s*(천장|위)|발밑/, "cervicalExtensionDeg", "deg"],
  [/견갑\s*전인|날개뼈가?\s*풀|어깨가?\s*(벤치|등받이|시트)에서/, "shoulderProtractionM", "m"],
  [/썸리스|엄지/, "thumblessGrip", "ratio"],
  [/손잡이(에|나|를)\s*(매달|기대|체중|잡고)|레일에\s*(몸|매달|기대)|콘솔.*(기대|얹|매달)|매달/, "handrailLeanDeg", "deg"],
  [/보폭|착지/, "overstrideM", "m"],
  [/핸들이?\s*(무릎\s*위|솟)|핸들\s*상방/, "handleRiseM", "m"],
];

const DEFAULT_DELTA_VALUE: Record<DeltaUnit, number> = { deg: 15, m: 0.06, ratio: 1 };

/** 규칙이 매칭된 위치 이후에 처음 나오는 숫자(단위 일치)를 값으로 쓴다. */
function numberAfter(segment: string, index: number, unit: DeltaUnit): number | null {
  if (unit === "ratio") return null;
  const re = unit === "deg" ? /([+-]?\d+(?:\.\d+)?)\s*°/g : /([+-]?\d+(?:\.\d+)?)\s*m\b/g;
  re.lastIndex = index;
  const match = re.exec(segment);
  return match ? Number(match[1]) : null;
}

function guessPoseDelta(text: string): Record<string, number> {
  const delta: Record<string, number> = {};
  // 명시적 `key: value`
  for (const match of text.matchAll(/`([A-Za-z]+)\s*:\s*([+-]?\d+(?:\.\d+)?)`/g)) {
    delta[match[1]] = Number(match[2]);
  }
  for (const rawSegment of text.split(/,|\s및\s|\s\+\s|\s또는\s|거나\s/)) {
    const segment = rawSegment.trim();
    if (!segment || /`[A-Za-z]+\s*:/.test(segment)) continue;
    const specific: [string, DeltaUnit, number][] = [];
    const generic: [string, DeltaUnit, number][] = [];
    for (const [re, key, unit, isGeneric] of DELTA_KEYS) {
      const match = re.exec(segment);
      if (!match) continue;
      (isGeneric ? generic : specific).push([key, unit, match.index]);
    }
    const hits = specific.length ? specific : generic;
    for (const [key, unit, index] of hits) {
      if (key in delta) continue;
      const found = numberAfter(segment, index, unit);
      let value = found ?? DEFAULT_DELTA_VALUE[unit];
      if (unit === "deg" || unit === "ratio") value = Math.abs(value);
      delta[key] = round(value);
    }
  }
  if (!Object.keys(delta).length) delta.intensity = 1;
  return delta;
}

interface MemoMistake {
  id: string;
  details: string;
}

function parseMemoMistakes(memo: string): MemoMistake[] {
  return scanNodeItems(memo)
    .filter((item) => /^[a-z]/i.test(item.nodes[0] ?? ""))
    .map((item) => ({ id: item.nodes[0].toLowerCase(), details: item.details }));
}

function tokenOverlap(a: string, b: string): number {
  const ta = new Set(a.split("_").filter((t) => t.length > 2));
  const tb = new Set(b.split("_").filter((t) => t.length > 2));
  let common = 0;
  for (const token of ta) if (tb.has(token)) common += 1;
  return common / Math.max(1, Math.min(ta.size, tb.size));
}

// ---------------------------------------------------------------------------
// 수동 표: 자막·레이블·포즈·카메라·무게·레슨
// ---------------------------------------------------------------------------
/** 위상별 짧은 자막(데모 자막·HUD). 키는 리서치 execution.phase 이름, `setup`은 준비 자막 */
const CAPTIONS: Record<string, Record<string, string>> = {
  back_squat: {
    setup: "세이프티 바를 확인하고 바를 등 상부에 얹어요",
    eccentric: "숨을 마시고 무릎을 발끝 방향으로 열며 3초간 내려가요",
    bottom: "허벅지가 바닥과 평행, 복압을 유지하며 0.5초",
    concentric: "발바닥 전체로 바닥을 밀며 1.5초에 일어나요 (내쉬기)",
  },
  bench_press: {
    setup: "눈이 바 아래, 5점 지지와 견갑 고정을 만들어요",
    eccentric: "팔꿈치 45~70도로 아랫가슴까지 3초간 내려요 (들이마시기)",
    bottom: "가슴에 닿으면 튕기지 않고 0.5초 정지",
    concentric: "레그 드라이브와 함께 어깨 위로 1.5초 밀어요 (내쉬기)",
  },
  conventional_deadlift: {
    setup: "바는 미드풋 위, 정강이를 붙이고 슬랙을 빼요",
    concentric: "바닥을 밀어 무릎까지, 그다음 골반을 밀어 넣어 1.5초에 일어나요",
    top: "무릎·고관절을 완전히 펴고 둔근을 조여 0.5초 정지",
    eccentric: "엉덩이를 먼저 뒤로 빼며 2.5초간 내려놓아요 (들이마시기)",
  },
  goblet_squat: {
    setup: "덤벨을 가슴에 밀착하고 발끝은 15~30도 바깥",
    eccentric: "팔꿈치가 무릎 안쪽으로 가도록 3초간 내려가요 (들이마시기)",
    bottom: "하단에서 가슴을 세운 채 0.5초",
    concentric: "발바닥 전체로 밀며 1.5초에 일어나요 (내쉬기)",
  },
  dumbbell_bench_press: {
    setup: "덤벨을 허벅지에 얹고 누워 가슴 위로 올려요",
    concentric: "덤벨을 가슴 위로 모으며 1.5초 밀어요 (내쉬기)",
    eccentric: "팔꿈치 45~60도로 3초간 가슴 옆까지 내려요 (들이마시기)",
  },
  romanian_deadlift: {
    setup: "바를 허벅지 앞에 두고 무릎을 15~20도 살짝 굽혀요",
    eccentric: "엉덩이를 뒤로 빼며 바를 다리에 붙여 3초간 내려요 (들이마시기)",
    bottom: "햄스트링이 당기는 지점에서 0.5초, 허리는 중립",
    concentric: "둔근을 조여 골반을 앞으로 밀며 1.5초에 일어나요 (내쉬기)",
  },
  leg_press: {
    setup: "등을 등받이에 붙이고 발은 어깨너비로",
    eccentric: "무릎 약 90도까지 3초간 천천히 내려요 (들이마시기)",
    bottom: "엉덩이가 들리지 않는 깊이에서 0.5초",
    concentric: "발 전체로 밀어 올려요, 무릎은 잠그지 않기 (내쉬기)",
  },
  leg_extension: {
    setup: "무릎 축을 기구 축에 맞추고 발목을 패드 아래에",
    concentric: "1.5초 동안 다리를 펴요 (내쉬기)",
    top: "최상단에서 0.5초 수축 유지",
    eccentric: "3초간 천천히 내려요 (들이마시기)",
  },
  leg_curl: {
    setup: "허벅지 패드를 고정하고 발목을 패드 위에",
    concentric: "1.5초 동안 발뒤꿈치를 당겨요 (내쉬기)",
    bottom: "최대 수축에서 0.5초 유지",
    eccentric: "3초간 천천히 펴요 (들이마시기)",
  },
  lat_pulldown: {
    setup: "무릎 패드를 고정하고 어깨너비보다 넓게 잡아요",
    concentric: "팔꿈치를 아래로 당겨 윗가슴까지 1.5초 (내쉬기)",
    bottom: "윗가슴 앞에서 0.5초, 어깨는 내린 상태",
    eccentric: "3초간 천천히 팔을 펴 올려요 (들이마시기)",
  },
  seated_row: {
    setup: "무릎을 살짝 굽히고 가슴을 세워요",
    concentric: "팔꿈치를 뒤로 당겨 1.5초 (내쉬기)",
    peak: "견갑을 모은 채 0.5초 유지",
    eccentric: "3초간 천천히 팔을 펴요 (들이마시기)",
  },
  chest_press: {
    setup: "핸들이 가슴 중앙 높이, 등 상부를 패드에",
    concentric: "핸들을 앞으로 1.5초 밀어요 (내쉬기)",
    eccentric: "3초간 천천히 돌아와요 (들이마시기)",
  },
  shoulder_press: {
    setup: "핸들이 어깨 높이, 허리는 등받이에",
    concentric: "머리 위로 1.5초 밀어요, 팔꿈치는 살짝 남기기 (내쉬기)",
    eccentric: "3초간 천천히 어깨 높이까지 (들이마시기)",
  },
  pec_deck: {
    setup: "팔꿈치를 살짝 굽혀 핸들을 어깨 높이에",
    concentric: "큰 원호로 가슴 앞에서 1.5초 모아요 (내쉬기)",
    peak: "가슴 수축 0.5초 유지",
    eccentric: "3초간 천천히 열어요, 몸통 선까지만 (들이마시기)",
  },
  treadmill: {
    setup: "안전 클립을 옷에 끼우고 레일 위에 서요",
    warmup_walk: "가볍게 걸으며 몸을 데워요, 시선은 정면",
    main_pace: "가슴을 펴고 발뒤꿈치~중앙으로 부드럽게 착지",
    cooldown_walk: "속도를 낮춰 심박을 천천히 안정시켜요",
  },
  smith_squat: {
    setup: "발을 바보다 살짝 앞에 두고 바를 등 상부에",
    eccentric: "3초간 천천히 내려가요 (들이마시기)",
    bottom: "허벅지 평행에서 0.5초",
    concentric: "1.5초에 밀어 올려요 (내쉬기)",
  },
  incline_chest_press: {
    setup: "핸들이 쇄골 아래 높이, 등은 패드에",
    concentric: "사선 위로 1.5초 밀어요 (내쉬기)",
    eccentric: "3초간 천천히 돌아와요 (들이마시기)",
  },
  biceps_curl_machine: {
    setup: "팔꿈치를 패드 축에 맞추고 손목은 중립",
    concentric: "1.5초 동안 팔을 접어요 (내쉬기)",
    peak: "최대 수축 0.5초",
    eccentric: "3초간 천천히 펴요, 팔꿈치는 패드에 (들이마시기)",
  },
  triceps_extension_machine: {
    setup: "팔꿈치를 패드에 고정하고 어깨는 내려요",
    concentric: "전완만 움직여 1.5초에 펴요 (내쉬기)",
    peak: "완전히 편 상태 0.5초",
    eccentric: "3초간 천천히 접어요 (들이마시기)",
  },
  cable_crossover: {
    setup: "한 발 앞, 팔꿈치를 살짝 굽혀 어깨 높이에",
    concentric: "큰 원호로 명치 앞에서 1.5초 모아요 (내쉬기)",
    peak: "가슴 수축 0.5초",
    eccentric: "3초간 몸통 선까지 열어요 (들이마시기)",
  },
  hip_abduction: {
    setup: "무릎 바깥을 패드에 대고 상체를 세워요",
    concentric: "1.5초 동안 다리를 벌려요 (내쉬기)",
    peak: "최대 지점 0.5초",
    eccentric: "3초간 천천히 모아요 (들이마시기)",
  },
  hip_adduction: {
    setup: "무릎 안쪽을 패드에, 편한 시작 각도로",
    concentric: "1.5초 동안 다리를 모아요 (내쉬기)",
    peak: "패드가 닿기 직전 0.5초",
    eccentric: "3초간 천천히 벌려요 (들이마시기)",
  },
  glute_machine: {
    setup: "가슴을 패드에 대고 한 발을 발판에",
    concentric: "발판을 뒤로 1.5초 밀어요, 허리는 중립 (내쉬기)",
    peak: "둔근 수축 0.5초",
    eccentric: "3초간 천천히 돌아와요 (들이마시기)",
  },
  calf_raise: {
    setup: "앞발을 발판 모서리에, 어깨 패드 아래에",
    eccentric: "2.5초간 뒤꿈치를 내려 스트레칭 (들이마시기)",
    concentric: "1.5초 동안 뒤꿈치를 올려요 (내쉬기)",
    peak: "최상단에서 1초 유지",
  },
  hack_squat: {
    setup: "등과 엉덩이를 패드에, 발은 발판 중앙",
    eccentric: "3초간 천천히 내려가요 (들이마시기)",
    bottom: "무릎 약 90~95도에서 0.5초",
    concentric: "발 전체로 1.5초 밀어요 (내쉬기)",
  },
  elliptical: {
    setup: "페달에 발 전체를 올리고 손잡이를 가볍게",
    continuous_stride: "발뒤꿈치를 붙인 채 부드럽게 스트라이드",
  },
  upright_bike: {
    setup: "안장 높이: 6시 방향에서 무릎이 살짝 굽혀지게",
    continuous_pedal: "60~75 RPM으로 부드럽게 페달링",
  },
  recumbent_bike: {
    setup: "등을 등받이에 붙이고 시트 거리를 맞춰요",
    continuous_pedal: "무릎을 다 펴지 않고 일정하게 페달링",
  },
  stair_climber: {
    setup: "손잡이는 가볍게, 발 전체를 계단에",
    continuous_step: "발바닥 전체로 디디며 상체를 세워요",
  },
  rowing_machine: {
    setup: "발을 고정하고 정강이 수직, 팔은 곧게",
    concentric: "다리→몸통→팔 순서로 1초 드라이브 (내쉬기)",
    eccentric: "팔→몸통→다리 순서로 2초 리커버리 (들이마시기)",
  },
  spin_bike: {
    setup: "안장·핸들을 맞추고 케이지에 발을 고정",
    continuous_spin: "저항을 걸고 70~85 RPM, 엉덩이는 안정",
  },
};

const MISTAKE_LABELS: Record<string, Record<string, string>> = {
  back_squat: {
    knee_valgus: "무릎이 안으로 모임",
    butt_wink_lumbar_flexion: "하단에서 골반이 말림(벗 윙크)",
    good_morning_squat_hips_rising_fast: "엉덩이만 먼저 올라감(굿모닝)",
    cervical_hyperextension_or_c7_bar_placement: "바가 목뼈 위 · 고개 젖힘",
  },
  bench_press: {
    elbow_flare_90_guillotine_path: "팔꿈치 90도 벌림 · 목 쪽 하강",
    scapular_protraction_at_top: "상단에서 어깨가 벤치에서 뜸",
    thumbless_grip_wrist_hyperextension: "썸리스 그립 · 손목 꺾임",
    bouncing_off_chest_and_hip_lift: "가슴에서 튕김 · 엉덩이 들림",
  },
  conventional_deadlift: {
    lumbar_rounding_and_bar_drift: "허리 말림 · 바가 앞으로 떨어짐",
    hips_shoot_up_stripper_pull: "엉덩이만 먼저 치솟음",
    bending_knees_first_on_descent: "내려올 때 무릎부터 굽힘",
    hyperextension_at_lockout_and_elbow_flexion: "상단에서 허리 젖힘 · 팔꿈치 굽힘",
  },
};

interface MistakeOverride {
  poseDelta?: Record<string, number>;
  phase?: string;
}
const MISTAKE_OVERRIDES: Record<string, Record<string, MistakeOverride>> = {
  back_squat: {
    knee_valgus: { poseDelta: { kneeIn: 0.6 }, phase: "concentric" },
    butt_wink_lumbar_flexion: { poseDelta: { lumbarFlexionDeg: 18, loadForwardM: 0.08 }, phase: "bottom" },
    good_morning_squat_hips_rising_fast: { poseDelta: { pelvisLeadM: 0.12, torsoLeanDeg: 20 }, phase: "concentric" },
    cervical_hyperextension_or_c7_bar_placement: { poseDelta: { cervicalExtensionDeg: 20, barUpM: 0.03 }, phase: "eccentric" },
  },
  bench_press: {
    elbow_flare_90_guillotine_path: { poseDelta: { elbowFlareDeg: 90, barToNeckM: 0.08 }, phase: "bottom" },
    scapular_protraction_at_top: { poseDelta: { shoulderProtractionM: 0.06 }, phase: "concentric" },
    thumbless_grip_wrist_hyperextension: { poseDelta: { thumblessGrip: 1, wristExtensionDeg: 45 }, phase: "eccentric" },
    bouncing_off_chest_and_hip_lift: { poseDelta: { bounce: 1, pelvisLiftM: 0.08 }, phase: "concentric" },
  },
  conventional_deadlift: {
    lumbar_rounding_and_bar_drift: { poseDelta: { lumbarFlexionDeg: 25, loadForwardM: 0.07 }, phase: "concentric" },
    hips_shoot_up_stripper_pull: { poseDelta: { pelvisLeadM: 0.15 }, phase: "concentric" },
    bending_knees_first_on_descent: { poseDelta: { kneeFirstDeg: 40, loadForwardM: 0.1 }, phase: "eccentric" },
    hyperextension_at_lockout_and_elbow_flexion: { poseDelta: { lumbarExtensionDeg: 15, elbowFlexionDeg: 20 }, phase: "top" },
  },
};

const BASE_POSES: Record<string, string> = {
  back_squat: "standing_bar_on_back",
  smith_squat: "standing_bar_on_back",
  goblet_squat: "standing_goblet",
  conventional_deadlift: "standing_hinge",
  romanian_deadlift: "standing_hinge",
  bench_press: "supine_bench",
  dumbbell_bench_press: "supine_bench",
  leg_press: "seated_recline_45",
  hack_squat: "standing_hack_sled",
  leg_extension: "seated_upright",
  leg_curl: "seated_upright",
  lat_pulldown: "seated_lean_back",
  seated_row: "seated_upright",
  chest_press: "seated_upright",
  shoulder_press: "seated_upright",
  pec_deck: "seated_upright",
  incline_chest_press: "seated_incline",
  biceps_curl_machine: "seated_forward_lean",
  triceps_extension_machine: "seated_upright",
  cable_crossover: "standing_split",
  hip_abduction: "seated_upright",
  hip_adduction: "seated_upright",
  glute_machine: "standing_torso_pad",
  calf_raise: "standing_shoulder_pad",
  treadmill: "walking",
  elliptical: "standing_stride",
  upright_bike: "cycling_upright",
  spin_bike: "cycling_upright",
  recumbent_bike: "cycling_recumbent",
  stair_climber: "stepping",
  rowing_machine: "rowing_seated",
};

interface LoadPreset {
  loadKind: NonNullable<SimSpecInput["experience"]["loadKind"]>;
  loadOptionsKg: number[];
  beginnerLoadKg: number;
  loadUnit?: "kg" | "km/h" | "level";
}
const LOAD_PRESETS: Record<string, LoadPreset> = {
  barbell: { loadKind: "barbell", loadOptionsKg: [20, 30, 40, 50, 60], beginnerLoadKg: 20 },
  dumbbell_goblet: { loadKind: "dumbbell", loadOptionsKg: [6, 8, 10, 12, 16], beginnerLoadKg: 8 },
  dumbbell_pair: { loadKind: "dumbbell", loadOptionsKg: [4, 6, 8, 10, 12], beginnerLoadKg: 6 },
  pin_stack: { loadKind: "pin_stack", loadOptionsKg: [10, 15, 20, 25, 30, 40], beginnerLoadKg: 20 },
  pin_stack_light: { loadKind: "pin_stack", loadOptionsKg: [5, 10, 15, 20, 25, 30], beginnerLoadKg: 10 },
  plate_sled: { loadKind: "plate_sled", loadOptionsKg: [20, 40, 60, 80, 100], beginnerLoadKg: 40 },
  speed_kmh: { loadKind: "cardio_level", loadOptionsKg: [3, 4, 5, 6, 7], beginnerLoadKg: 5, loadUnit: "km/h" },
  level: { loadKind: "cardio_level", loadOptionsKg: [2, 3, 4, 5, 6, 7], beginnerLoadKg: 4, loadUnit: "level" },
};
const LOAD_BY_ID: Record<string, keyof typeof LOAD_PRESETS> = {
  back_squat: "barbell",
  bench_press: "barbell",
  conventional_deadlift: "barbell",
  romanian_deadlift: "barbell",
  smith_squat: "barbell",
  goblet_squat: "dumbbell_goblet",
  dumbbell_bench_press: "dumbbell_pair",
  leg_press: "plate_sled",
  hack_squat: "plate_sled",
  shoulder_press: "pin_stack_light",
  pec_deck: "pin_stack_light",
  biceps_curl_machine: "pin_stack_light",
  triceps_extension_machine: "pin_stack_light",
  cable_crossover: "pin_stack_light",
  hip_abduction: "pin_stack",
  hip_adduction: "pin_stack",
  glute_machine: "pin_stack",
  calf_raise: "pin_stack",
  treadmill: "speed_kmh",
  elliptical: "level",
  upright_bike: "level",
  recumbent_bike: "level",
  stair_climber: "level",
  rowing_machine: "level",
  spin_bike: "level",
};

/** cyclic(유산소) 스테이지 설정: 시연용으로 압축한 길이(초)와 한 주기(초) */
const CYCLIC: Record<string, { cycleSec: number; cadencePerMin: number; stageSec: number[] }> = {
  treadmill: { cycleSec: 1.1, cadencePerMin: 55, stageSec: [20, 40, 20] },
  elliptical: { cycleSec: 1.1, cadencePerMin: 55, stageSec: [60] },
  upright_bike: { cycleSec: 0.85, cadencePerMin: 70, stageSec: [60] },
  recumbent_bike: { cycleSec: 0.9, cadencePerMin: 65, stageSec: [60] },
  stair_climber: { cycleSec: 1.2, cadencePerMin: 50, stageSec: [60] },
  spin_bike: { cycleSec: 0.8, cadencePerMin: 75, stageSec: [60] },
};

const TRAINER_BY_ZONE: Record<string, string> = {
  lower: "trainer_lower",
  upper: "trainer_upper",
  free: "trainer_free",
};

/** 메모 파싱으로는 표현이 안 되는 리그 보정(노드 이름 기준 병합). */
type MovingPartInput = SimSpecInput["rig"]["movingParts"][number];
const unit = (v: Vec3): Vec3 => {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [round(v[0] / len), round(v[1] / len), round(v[2] / len)];
};
const MOVING_PART_OVERRIDES: Record<string, MovingPartInput[]> = {
  // t=0 직립(바 최고점) → t=1 최저점
  back_squat: [{ node: "OlympicBarbell", type: "translate", axis: [0, 1, 0], range: [0, -0.65] }],
  // 어깨 수직 위(t=0)에서 아랫가슴(t=1)으로 사선 하강(J-커브 근사)
  bench_press: [
    {
      node: "OlympicBarbell",
      type: "translate",
      axis: unit([0, -0.37, 0.08]),
      range: [0, round(Math.hypot(0.37, 0.08))],
    },
  ],
  dumbbell_bench_press: [
    { node: "Dumbbell_L", type: "translate", axis: unit([-0.4, -1, 0]), range: [0, 0.34], noteKo: "상단(t=0) 모임 → 하단(t=1) 가슴 옆, 손목 내회전 20°" },
    { node: "Dumbbell_R", type: "translate", axis: unit([0.4, -1, 0]), range: [0, 0.34], noteKo: "상단(t=0) 모임 → 하단(t=1) 가슴 옆, 손목 내회전 20°" },
  ],
  smith_squat: [{ node: "SmithBar", type: "translate", axis: [0, 1, 0], range: [0, -0.62], noteKo: "레일 구속 수직 이동" }],
  lat_pulldown: [{ node: "CableSegment", type: "scale", axis: [0, 1, 0], range: [1, 1.6], noteKo: "케이블 길이 스케일" }],
  seated_row: [{ node: "CableSegment", type: "scale", axis: [0, 0, 1], range: [1, 1.5], noteKo: "케이블 길이 스케일" }],
  cable_crossover: [
    { node: "Handle_L", type: "translate", axis: unit([0.6, -0.4, 0.7]), range: [0, 0.6], noteKo: "3D 수렴 아크 근사(좌측 → 명치 앞)" },
    { node: "Handle_R", type: "translate", axis: unit([-0.6, -0.4, 0.7]), range: [0, 0.6], noteKo: "3D 수렴 아크 근사(우측 → 명치 앞)" },
    { node: "PulleySwivel_L", type: "rotate", axis: [0, 1, 0], range: [0, 35], noteKo: "LookAt 핸들 근사" },
    { node: "PulleySwivel_R", type: "rotate", axis: [0, 1, 0], range: [0, -35], noteKo: "LookAt 핸들 근사" },
  ],
  elliptical: [
    { node: "Pedal_L", type: "rotate", axis: [1, 0, 0], range: [0, 360], noteKo: "타원 궤적을 크랭크 회전으로 근사" },
    { node: "Pedal_R", type: "rotate", axis: [1, 0, 0], range: [180, 540], noteKo: "180° 위상차" },
  ],
  upright_bike: [
    { node: "Pedal_L", type: "rotate", axis: [1, 0, 0], range: [0, 360], noteKo: "크랭크 회전(페달 수평 유지)" },
    { node: "Pedal_R", type: "rotate", axis: [1, 0, 0], range: [180, 540], noteKo: "180° 위상차" },
  ],
  recumbent_bike: [
    { node: "Pedal_L", type: "rotate", axis: [1, 0, 0], range: [0, 360], noteKo: "크랭크 회전" },
    { node: "Pedal_R", type: "rotate", axis: [1, 0, 0], range: [180, 540], noteKo: "180° 위상차" },
  ],
  spin_bike: [{ node: "Flywheel", type: "rotate", axis: [1, 0, 0], range: [0, 1080], noteKo: "크랭크 3배속" }],
  stair_climber: [{ node: "StepCarousel", type: "scroll", axis: [0, -0.7071, 0.7071], range: [0, 1], noteKo: "사선 하방 순환 루프(한 주기 = 한 계단)" }],
  rowing_machine: [{ node: "ChainLine", type: "scale", axis: [0, 0, 1], range: [1, 2.7], noteKo: "체인 길이 스케일" }],
  treadmill: [{ node: "RunningBelt", type: "scroll", axis: [0, 0, 1], range: [0, 1], noteKo: "UV 스크롤, 속도(km/h) 연동" }],
};

/** t와 무관한 조절 노드로 옮길 부품 */
const ADJUSTABLE_NODES: Record<string, string[]> = {
  back_squat: ["SafetyPin_L", "SafetyPin_R"],
  bench_press: ["SafetyArm_L", "SafetyArm_R"],
  smith_squat: ["SafetyStop_L", "SafetyStop_R", "SmithBarHooks"],
  leg_curl: ["ThighPad"],
  upright_bike: ["SeatPost"],
  recumbent_bike: ["SeatSlide"],
  spin_bike: ["BrakeKnob"],
  stair_climber: ["SideRail_L", "SideRail_R"],
  treadmill: ["SafetyClipCord", "InclineDeck"],
};
const ADJUSTABLE_NOTES: Record<string, string> = {
  SafetyPin_L: "세이프티 바: 최저점 바벨 높이보다 3~5cm 아래",
  SafetyPin_R: "세이프티 바: 최저점 바벨 높이보다 3~5cm 아래",
  SafetyArm_L: "세이프티 암: 아치 가슴 높이보다 2~3cm 아래, 목·얼굴보다 위",
  SafetyArm_R: "세이프티 암: 아치 가슴 높이보다 2~3cm 아래, 목·얼굴보다 위",
  SmithBarHooks: "셋업 시 손목 회전(±30°)으로 안전 고리 해제",
  InclineDeck: "경사 0~8° 프리셋",
};

const CAMERA_TARGET_OVERRIDES: Record<string, string> = {
  conventional_deadlift: "AvatarPelvis",
  romanian_deadlift: "AvatarPelvis",
  goblet_squat: "AvatarPelvis",
  elliptical: "AvatarPelvis",
  stair_climber: "AvatarPelvis",
};

function applyRigOverrides(id: string, parsed: MovingPartInput[]) {
  const overrides = MOVING_PART_OVERRIDES[id] ?? [];
  const adjustableNames = new Set(ADJUSTABLE_NODES[id] ?? []);
  const merged: MovingPartInput[] = [];
  const seen = new Set<string>();
  const adjustable: { node: string; noteKo?: string }[] = [];
  for (const part of parsed) {
    if (adjustableNames.has(part.node)) {
      adjustable.push({ node: part.node, noteKo: ADJUSTABLE_NOTES[part.node] ?? part.noteKo });
      continue;
    }
    const override = overrides.find((o) => o.node === part.node);
    merged.push(override ? { ...override, noteKo: override.noteKo ?? part.noteKo } : part);
    seen.add(part.node);
  }
  for (const override of overrides) if (!seen.has(override.node)) merged.push(override);
  for (const node of adjustableNames) {
    if (!adjustable.some((a) => a.node === node)) adjustable.push({ node, noteKo: ADJUSTABLE_NOTES[node] });
  }
  return { movingParts: merged, adjustable: adjustable.length ? adjustable : undefined };
}

const CAMERA_BY_POSE: Record<string, { pos: Vec3; fov: number; bottom?: Vec3 }> = {
  standing: { pos: [2.4, 1.5, 2.0], fov: 45, bottom: [2.2, 1.0, 1.8] },
  supine: { pos: [2.0, 1.6, 1.4], fov: 45 },
  seated: { pos: [2.2, 1.4, 1.6], fov: 45 },
  cardio: { pos: [2.6, 1.6, 2.2], fov: 45 },
};

function cameraFor(id: string, basePose: string, targetNode: string, phases: SimSpecInput["phases"]) {
  const kind = /supine/.test(basePose)
    ? "supine"
    : /seated|rowing|cycling_recumbent/.test(basePose)
      ? "seated"
      : /walking|stride|cycling|stepping/.test(basePose)
        ? "cardio"
        : "standing";
  const preset = CAMERA_BY_POSE[kind];
  const demo: SimSpecInput["camera"]["demo"] = [{ pos: preset.pos, target: targetNode, fov: preset.fov }];
  const bottom = phases.find((p) => p.name === "bottom");
  if (preset.bottom && bottom) demo.push({ pos: preset.bottom, target: targetNode, fov: preset.fov, phase: bottom.name });
  const experience = kind === "cardio" ? "third_person_rear_quarter" : id === "bench_press" || id === "dumbbell_bench_press" ? "third_person_side_low" : "third_person_side";
  return { demo, experience };
}

// ---------------------------------------------------------------------------
// 3대 운동 레슨(마스터 §6.9 + 리서치 setup/levels/checkpoints/safety 기반)
// ---------------------------------------------------------------------------
type LessonInput = NonNullable<SimSpecInput["lesson"]>;

function big3Lesson(id: string, research: ResearchExercise): LessonInput | undefined {
  const checkpointItems = (research.checkpoints ?? []).map((cp) => ({
    id: cp.id,
    labelKo: cp.nameKo,
    detailKo: cp.criteriaKo,
    phase: CHECKPOINT_PHASES[id]?.[cp.id],
  }));
  const mistakeItems = research.commonMistakes.map((m) => ({
    id: m.id,
    labelKo: MISTAKE_LABELS[id]?.[m.id] ?? shortenLabel(m.mistakeKo),
    detailKo: m.fixKo,
  }));
  const content = LESSON_CONTENT[id];
  if (!content) return undefined;
  return {
    trainerId: "trainer_free",
    steps: [
      { step: 1, kind: "setup", titleKo: "세팅 검증", instructionKo: content.setupInstruction, items: content.setupItems },
      {
        step: 2,
        kind: "bracing",
        titleKo: "브레이싱·호흡",
        instructionKo: content.bracingInstruction,
        breathDrill: { inSec: 3, outSec: 2, cycles: 2 },
      },
      {
        step: 3,
        kind: "checkpoints",
        titleKo: "동작 체크포인트",
        instructionKo: "체크포인트마다 데모가 해당 구간에 멈춰요. 하나씩 확인하고 체크해요.",
        items: checkpointItems,
      },
      {
        step: 4,
        kind: "experience",
        titleKo: "템포 체험 (빈 봉 20kg)",
        instructionKo: content.experienceInstruction,
        sets: 1,
        reps: 5,
        loadKg: 20,
      },
      {
        step: 5,
        kind: "mistakes",
        titleKo: "흔한 실수 고스트 비교",
        instructionKo: "실수 하나씩 고스트를 켜서 정석 자세와 비교해요. 네 가지를 모두 보면 다음으로 넘어가요.",
        items: mistakeItems,
      },
      {
        step: 6,
        kind: "summary",
        titleKo: "결과 요약",
        instructionKo: content.summaryInstruction,
      },
    ],
    safetyKo: research.safety,
  };
}

const CHECKPOINT_PHASES: Record<string, Record<string, string>> = {
  back_squat: {
    depth_parallel_and_pelvic_neutral: "bottom",
    bar_path_midfoot_vertical: "eccentric",
    frontal_knee_tracking: "concentric",
    trunk_tibia_parallelism: "bottom",
  },
  bench_press: {
    five_point_scapular_fixation: "concentric",
    grip_width_and_elbow_tuck: "eccentric",
    bar_path_j_curve_touchpoint: "bottom",
    closed_grip_stacked_wrist: "setup",
  },
  conventional_deadlift: {
    midfoot_bar_proximity_and_scapula_over_bar: "setup",
    lumbar_neutral_anti_shear: "concentric",
    two_phase_knee_hip_sequencing: "concentric",
    neutral_glute_lockout: "top",
  },
};

interface LessonContent {
  setupInstruction: string;
  setupItems: { id: string; labelKo: string; detailKo?: string }[];
  bracingInstruction: string;
  experienceInstruction: string;
  summaryInstruction: string;
}

const LESSON_CONTENT: Record<string, LessonContent> = {
  back_squat: {
    setupInstruction:
      "파워랙 안에서 하나씩 확인해요. 초보는 빈 올림픽 바벨(20kg)로 시작하고, 세이프티 바와 스포터가 가장 중요해요.",
    setupItems: [
      {
        id: "safety_bar_height",
        labelKo: "세이프티 바를 내 최저점 바벨 높이보다 3~5cm 아래에 수평으로 맞췄어요",
        detailKo: "실패하면 허리를 숙이지 말고 그대로 앉아 세이프티 바 위에 바벨을 내려놓아요(베일아웃).",
      },
      {
        id: "jcup_height",
        labelKo: "J-컵 높이를 흉골 상단(겨드랑이 높이)에 맞춰 까치발 없이 언랙할 수 있어요",
      },
      {
        id: "bar_position_c7",
        labelKo: "바를 C7(튀어나온 목뼈) 바로 아래 상부 승모근 위에 얹고 견갑을 모아 선반을 만들었어요",
        detailKo: "하이바는 C7 아래 상부 승모근, 로우바는 견갑극 위 후면 삼각근에 거치해요. 목뼈 위에 바로 얹지 않아요.",
      },
      {
        id: "collars_and_grip",
        labelKo: "양쪽 원판을 대칭으로 끼우고 칼라를 체결, 중앙 널링 기준으로 양손 간격이 대칭이에요",
      },
      {
        id: "stance",
        labelKo: "발 너비는 어깨너비의 100~120%, 발끝은 15~30도 바깥, 발바닥 3점 지지",
      },
      {
        id: "walkout",
        labelKo: "언랙 후 2~3걸음만 물러나고 시선은 전방 3~4m 바닥에 고정했어요",
      },
    ],
    bracingInstruction:
      "코로 깊게 들이마셔 배·옆구리·허리를 360도로 단단히 부풀려요(복강 내압). 버튼을 누르는 동안 들이마시고 버티고, 떼면서 내쉬어요. 고혈압·심혈관 질환이 있거나 초보라면 숨을 길게 참지 말고 하강 들숨·상승 날숨의 연속 호흡을 유지해요.",
    experienceInstruction:
      "빈 봉 20kg으로 5회. 3초 내려가고 하단에서 0.5초 멈춘 뒤 1.5초에 일어나요. 템포 링에 맞춰 버튼을 누르고 떼요.",
    summaryInstruction:
      "요약 카드를 확인하고 운동기록에 저장해요. 다음에는 고블릿 스쿼트 12회가 편해졌을 때 빈 봉으로 올라오고, 세트 내내 상체 쏠림과 무릎 모임이 0회인 무게만 써요.",
  },
  bench_press: {
    setupInstruction:
      "파워랙 안 플랫 벤치에서 하나씩 확인해요. 썸리스 그립 금지, 세이프티 암 또는 스포터가 필수예요. 초보는 빈 봉 20kg, 무거우면 덤벨 벤치프레스로 시작해요.",
    setupItems: [
      {
        id: "eye_under_bar",
        labelKo: "누웠을 때 눈(또는 코)이 랙에 걸린 바벨 바로 아래에 있어요",
      },
      {
        id: "safety_arm_height",
        labelKo: "세이프티 암을 아치 상태의 가슴 높이보다 2~3cm 낮고, 목·얼굴보다는 확실히 높게 맞췄어요",
        detailKo: "힘을 빼고 등을 평평하게 눕히면 바가 목·얼굴 위를 안전하게 지나가는 높이예요.",
      },
      {
        id: "five_point_contact",
        labelKo: "후두부·견갑(등 상부)·둔부·양발 5점 지지, 견갑골을 모아 아래로 끌어내려 고정했어요",
      },
      {
        id: "grip_width_full",
        labelKo: "그립은 견봉 너비의 1.25~1.5배, 엄지를 감싼 풀그립, 바는 손바닥 아랫부분에 얹어 손목 중립",
        detailKo: "썸리스(수어사이드) 그립은 바벨 낙하 사고 위험이 있어 절대 쓰지 않아요.",
      },
      {
        id: "spotter_or_safety",
        labelKo: "혼자 할 때는 세이프티 암을 설치했고, 세이프티가 없다면 실패 전(RIR 2 이상)에 끝내기로 했어요",
      },
      {
        id: "collars",
        labelKo: "양쪽 원판을 대칭으로 끼우고 칼라를 체결했어요",
      },
    ],
    bracingInstruction:
      "숨을 들이마셔 흉곽을 높게 유지하고 복압을 채워요. 언랙은 팔로 밀지 말고 광배근으로 바를 J-컵에서 뽑아 어깨 수직 위에서 1초 정지해요. 버튼을 누르는 동안 들이마시고 버티고, 떼면서 내쉬어요.",
    experienceInstruction:
      "빈 봉 20kg으로 5회. 팔꿈치 45~70도로 3초간 아랫가슴까지 내리고 0.5초 멈춘 뒤 1.5초에 밀어 올려요. 상단에서도 견갑은 벤치에 붙여 둬요.",
    summaryInstruction:
      "요약 카드를 확인하고 운동기록에 저장해요. 어깨 앞쪽이 찌르듯 아프면 즉시 중단하고 그립을 좁히거나 뉴트럴 그립 덤벨·체스트프레스 머신으로 바꿔요.",
  },
  conventional_deadlift: {
    setupInstruction:
      "데드리프트 플랫폼 위에서 하나씩 확인해요. 빈 봉 20kg은 범퍼 플레이트 높이(바 중심 지상 22.5cm)를 맞추거나 파워랙 세이프티 핀 위에서 시작해요.",
    setupItems: [
      {
        id: "midfoot_bar",
        labelKo: "바벨이 신발끈 매듭 중앙(미드풋) 위, 정강이에서 2~3cm 앞에 있어요",
      },
      {
        id: "stance",
        labelKo: "골반 너비 스탠스(뒤꿈치 간격 20~30cm), 발끝은 5~15도 바깥",
      },
      {
        id: "bar_height_225",
        labelKo: "바 중심 높이가 지상 22.5cm예요(범퍼 플레이트 또는 세이프티 핀 위에서 시작)",
        detailKo: "작은 원판만 끼워 바가 낮아지면 요추가 강제로 말려요. 20kg 미만 중량은 범퍼 플레이트나 랙 풀 높이를 써요.",
      },
      {
        id: "grip_double_overhand",
        labelKo: "양다리 바로 바깥에서 더블 오버핸드 풀그립, 칼라를 체결했어요",
        detailKo: "초·중급은 얼터네이트(혼합) 그립 대신 더블 오버핸드+스트랩 또는 훅 그립을 우선해요.",
      },
      {
        id: "shin_contact_chest_up",
        labelKo: "무릎을 살짝 앞으로 기울여 정강이를 바에 대고, 가슴을 들어 등을 평평하게 만들었어요",
        detailKo: "엉덩이는 무릎보다 높고 어깨보다 낮은 삼각형 구도를 유지해요.",
      },
      {
        id: "platform_dead_stop",
        labelKo: "충격 흡수 플랫폼 위에서, 매 반복 바닥에 완전히 내려놓는 데드스톱으로 하기로 했어요",
      },
    ],
    bracingInstruction:
      "겨드랑이에 공을 끼우듯 광배근을 조여 바를 정강이에 붙이고, 10% 힘으로 당겨 원판 유격(슬랙)을 먼저 빼요. 시선은 전방 바닥 3~4m, 코로 깊게 들이마셔 복부와 옆구리를 360도로 부풀려요. 버튼을 누르는 동안 들이마시고 버티고, 떼면서 내쉬어요.",
    experienceInstruction:
      "빈 봉 20kg(범퍼 높이)으로 5회. 바닥을 밀어 1.5초에 일어나 0.5초 락아웃, 엉덩이를 먼저 빼며 2.5초간 내려놓고 바닥에서 1초 재정비해요.",
    summaryInstruction:
      "요약 카드를 확인하고 운동기록에 저장해요. 둔부에서 다리 뒤로 뻗치는 통증이나 허리 중앙의 날카로운 통증이 있으면 즉시 중단하고 트레이너·전문의에게 점검받아요.",
  },
};

// ---------------------------------------------------------------------------
// 생성
// ---------------------------------------------------------------------------
function shortenLabel(text: string, max = 32): string {
  let label = text.replace(/\s*\([^)]*\)/g, "").trim();
  if (label.length <= max) return label;
  const cut = Math.max(label.lastIndexOf(" ", max), label.lastIndexOf(",", max));
  label = (cut > 12 ? label.slice(0, cut) : label.slice(0, max)).replace(/[,\s]+$/, "");
  return `${label}…`;
}

function parseIntRange(text: string): [number, number] {
  const nums = text.match(/\d+/g)?.map(Number) ?? [];
  if (!nums.length) return [1, 1];
  return [nums[0], nums[nums.length - 1]];
}

function roleOf(phaseName: string): SchemaModule.SimPhaseRole {
  if (phaseName === "concentric" || phaseName === "eccentric") return phaseName;
  if (["bottom", "peak", "top", "pause", "hold"].includes(phaseName)) return "pause";
  return "stage";
}

function buildPhases(id: string, research: ResearchExercise, cyclic: boolean): SimSpecInput["phases"] {
  const captions = CAPTIONS[id] ?? {};
  const setupCaption = captions.setup ?? shortenLabel(research.setup[0]?.replace(/^\[[^\]]*\]\s*/, "") ?? "자세를 잡아요", 40);
  const phases: SimSpecInput["phases"] = [
    { name: "setup", captionKo: setupCaption, t: [0, 0], role: "setup", cueKo: research.setup.join(" / ") },
  ];
  if (cyclic) {
    const config = CYCLIC[id];
    research.execution.forEach((phase, index) => {
      phases.push({
        name: phase.phase,
        captionKo: captions[phase.phase] ?? shortenLabel(phase.cueKo, 40),
        t: [0, 1],
        durationSec: config.stageSec[Math.min(index, config.stageSec.length - 1)],
        role: "stage",
        cycleSec: config.cycleSec,
        cueKo: phase.cueKo,
      });
    });
    return phases;
  }
  let cursor = 0;
  let firstMotion = true;
  for (const phase of research.execution) {
    const role = roleOf(phase.phase);
    let t: [number, number];
    if (role === "pause") {
      t = [cursor, cursor];
    } else {
      const target = firstMotion ? 1 : cursor === 1 ? 0 : 1;
      firstMotion = false;
      t = [cursor, target];
      cursor = target;
    }
    phases.push({
      name: phase.phase,
      captionKo: captions[phase.phase] ?? shortenLabel(phase.cueKo, 40),
      t,
      durationSec: phase.tempoSec,
      breath: phase.breath === "in" || phase.breath === "out" || phase.breath === "hold" ? phase.breath : undefined,
      role: role === "stage" ? "concentric" : role,
      cueKo: phase.cueKo,
    });
  }
  return phases;
}

function pickMistakePhase(text: string, phases: SimSpecInput["phases"]): string | undefined {
  const names = phases.map((p) => p.name);
  const stages = phases.filter((p) => p.role === "stage");
  if (stages.length) {
    // 유산소: 가장 긴 스테이지에서 고스트를 보여준다
    return stages.reduce((a, b) => ((b.durationSec ?? 0) > (a.durationSec ?? 0) ? b : a)).name;
  }
  const after = (role: "concentric" | "eccentric") => {
    const index = phases.findIndex((p) => p.role === role);
    if (index < 0) return undefined;
    const next = phases[index + 1];
    return next && next.role === "pause" ? next.name : phases[index].name;
  };
  if (/시트(가|를|\s*`)|안장(이|을|\s*`)|셋업|시작\s*(각도|위치)|`t=0`에서|발.*배치|그립|너무\s*(앞|뒤|아래)에\s*두/.test(text)) {
    return names.includes("setup") ? "setup" : undefined;
  }
  if (/하단|내려|내리|하강|이완|돌아올\s*때|리커버리|recovery/i.test(text)) return after("eccentric") ?? names[1];
  if (/상단|수축|밀어\s*올|당기|당길|락아웃|올릴\s*때|모을\s*때|밀\s*때|밀어낼\s*때/.test(text)) return after("concentric") ?? names[1];
  return phases.find((p) => p.role === "concentric")?.name ?? names[1];
}

function buildMistakes(
  id: string,
  research: ResearchExercise,
  memo: BrainstormMemo,
  phases: SimSpecInput["phases"],
  warn: (msg: string) => void,
): SimSpecInput["mistakes"] {
  const memoMistakes = parseMemoMistakes(memo.mistakesKo);
  const used = new Set<number>();
  return research.commonMistakes.map((mistake, index) => {
    const override = MISTAKE_OVERRIDES[id]?.[mistake.id];
    let best = -1;
    let bestScore = 0;
    memoMistakes.forEach((memoMistake, memoIndex) => {
      if (used.has(memoIndex)) return;
      const score = memoMistake.id === mistake.id ? 2 : tokenOverlap(memoMistake.id, mistake.id);
      if (score > bestScore) {
        bestScore = score;
        best = memoIndex;
      }
    });
    if (best < 0 && !used.has(index) && memoMistakes[index] && research.commonMistakes.length === memoMistakes.length) {
      best = index;
    }
    let poseDelta: Record<string, number>;
    if (override?.poseDelta) {
      poseDelta = override.poseDelta;
    } else if (best >= 0) {
      used.add(best);
      poseDelta = guessPoseDelta(`${memoMistakes[best].details} , ${mistake.mistakeKo}`);
    } else {
      poseDelta = guessPoseDelta(mistake.mistakeKo);
      warn(`mistake ${mistake.id}: 메모 매칭 없음 → 설명 키워드로 델타 추정`);
    }
    return {
      id: mistake.id,
      labelKo: MISTAKE_LABELS[id]?.[mistake.id] ?? shortenLabel(mistake.mistakeKo),
      poseDelta,
      mistakeKo: mistake.mistakeKo,
      fixKo: mistake.fixKo,
      phase: override?.phase ?? pickMistakePhase(`${memoMistakes[best]?.details ?? ""} ${mistake.mistakeKo}`, phases),
    };
  });
}

function buildSpec(id: string, warnings: string[]): SimSpecInput {
  const warn = (msg: string) => warnings.push(`[${id}] ${msg}`);
  const research = readResearch(id);
  const memo = readBrainstorm(id);
  const cyclic = id in CYCLIC;

  const rig = applyRigOverrides(id, parseMovingParts(memo.movingPartsKo, warn));
  const movingParts = rig.movingParts;
  const anchors = parseAnchors(memo.anchorsKo, warn);
  const phases = buildPhases(id, research, cyclic);
  const keyAngles = parseKeyAngles(memo.keyAnglesKo);
  const basePose = BASE_POSES[id] ?? "standing";
  const targetNode =
    CAMERA_TARGET_OVERRIDES[id] ??
    anchors.pelvis ??
    anchors.spineUpper ??
    anchors.upperTraps ??
    Object.values(anchors)[0] ??
    movingParts[0]?.node ??
    "AvatarPelvis";

  const load = LOAD_PRESETS[LOAD_BY_ID[id] ?? "pin_stack"];
  const [setsMin] = parseIntRange(research.beginnerPrescription.sets);
  const [repsMin] = parseIntRange(research.beginnerPrescription.reps);
  const concentricSec = research.execution.find((p) => p.phase === "concentric")?.tempoSec ?? 1.5;
  const eccentricSec = research.execution.find((p) => p.phase === "eccentric")?.tempoSec ?? 3;
  const pauseSec = research.execution.find((p) => roleOf(p.phase) === "pause")?.tempoSec ?? 0;
  const config = CYCLIC[id];

  const spec: SimSpecInput = {
    id,
    nameKo: research.nameKo,
    nameEn: research.nameEn,
    zone: research.zone,
    category: research.category,
    equipmentType: research.equipmentType,
    difficulty: research.difficulty,
    movement: cyclic ? "cyclic" : "rep",
    trainerId: BIG3_IDS.includes(id as (typeof BIG3_IDS)[number]) ? "trainer_free" : TRAINER_BY_ZONE[research.zone],
    machineModel: `/models/equipment/${id}.glb`,
    rig: { movingParts, adjustable: rig.adjustable },
    avatar: {
      basePose,
      anchors,
      ik: deriveIk(anchors),
      keyAngles: keyAngles?.length ? keyAngles : undefined,
      keyAnglesKo: memo.keyAnglesKo || undefined,
    },
    phases,
    muscleHighlight: { primary: research.primaryMuscles, secondary: research.secondaryMuscles },
    mistakes: buildMistakes(id, research, memo, phases, warn),
    camera: cameraFor(id, basePose, targetNode, phases),
    experience: {
      inputs: cyclic ? ["hold"] : ["hold", "drag"],
      tempo: cyclic
        ? { concentric: round(config.cycleSec / 2), pause: 0, eccentric: round(config.cycleSec / 2) }
        : { concentric: concentricSec, pause: pauseSec, eccentric: eccentricSec },
      defaultSets: cyclic ? 1 : Math.min(Math.max(setsMin, 1), 2),
      defaultReps: cyclic
        ? Math.round(config.stageSec.reduce((a, b) => a + b, 0) / config.cycleSec)
        : Math.min(Math.max(repsMin, 5), 12),
      loadOptionsKg: load.loadOptionsKg,
      beginnerLoadKg: load.beginnerLoadKg,
      restSec: research.beginnerPrescription.restSec[0],
      loadKind: load.loadKind,
      loadUnit: load.loadUnit ?? "kg",
      loadGuideKo: research.beginnerPrescription.loadGuideKo,
      cadencePerMin: config?.cadencePerMin,
    },
    lesson: big3Lesson(id, research),
    research: {
      stance: research.stance,
      grip: research.grip,
      levels: research.levels,
      checkpoints: research.checkpoints,
      biomechanics: research.biomechanics,
      setup: research.setup,
      safety: research.safety,
      beginnerPrescription: research.beginnerPrescription,
      consensusNotes: research.consensusNotes,
    },
    sources: research.sources,
    reviewStatus: research.reviewStatus === "claude_reviewed" || research.reviewStatus === "trainer_approved" ? research.reviewStatus : "draft",
    generatedBy: "web/scripts/build-sim-specs.ts",
  };
  return spec;
}

/** undefined 값을 제거해 JSON을 깔끔하게 만든다. */
function compact<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function writeRegistry(ids: readonly string[]) {
  const lines = [
    "// 자동 생성 파일 — 수정 금지. 생성: node scripts/build-sim-specs.ts",
    ...ids.map((id) => `import ${id} from "@/content/sim/${id}.json";`),
    "",
    "export const SIM_SPEC_JSON: Record<string, unknown> = {",
    ...ids.map((id) => `  ${id},`),
    "};",
    "",
    `export const SIM_SPEC_IDS = [${ids.map((id) => `"${id}"`).join(", ")}] as const;`,
    "",
  ];
  fs.writeFileSync(REGISTRY_FILE, lines.join("\n"), "utf8");
}

function main() {
  const args = process.argv.slice(2);
  const check = args.includes("--check");
  const onlyIndex = args.indexOf("--only");
  const only = onlyIndex >= 0 ? args[onlyIndex + 1]?.split(",").map((s) => s.trim()).filter(Boolean) : null;
  const ids = only ?? [...ALL_IDS];

  if (check) {
    const files = fs.readdirSync(OUT_DIR).filter((f) => f.endsWith(".json")).sort();
    let failed = 0;
    for (const file of files) {
      try {
        parseSimSpec(JSON.parse(fs.readFileSync(path.join(OUT_DIR, file), "utf8")), file);
      } catch (error) {
        failed += 1;
        console.error(error instanceof Error ? error.message : String(error));
      }
    }
    console.info(JSON.stringify({ stage: "check", files: files.length, failed }, null, 2));
    process.exitCode = failed ? 1 : 0;
    return;
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const warnings: string[] = [];
  const written: string[] = [];
  const failures: string[] = [];
  for (const id of ids) {
    try {
      const spec = compact(buildSpec(id, warnings));
      const validated: SimSpec = parseSimSpec(spec, `${id}.json`);
      fs.writeFileSync(path.join(OUT_DIR, `${id}.json`), `${JSON.stringify(validated, null, 2)}\n`, "utf8");
      written.push(id);
    } catch (error) {
      failures.push(`${id}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  const registryIds = fs
    .readdirSync(OUT_DIR)
    .filter((f) => f.endsWith(".json"))
    .map((f) => f.replace(/\.json$/, ""))
    .sort((a, b) => ALL_IDS.indexOf(a as (typeof ALL_IDS)[number]) - ALL_IDS.indexOf(b as (typeof ALL_IDS)[number]));
  writeRegistry(registryIds);
  for (const warning of warnings) console.warn(`warn: ${warning}`);
  for (const failure of failures) console.error(`error: ${failure}`);
  console.info(JSON.stringify({ stage: "build", written: written.length, registry: registryIds.length, warnings: warnings.length, failures: failures.length }, null, 2));
  process.exitCode = failures.length ? 1 : 0;
}

main();

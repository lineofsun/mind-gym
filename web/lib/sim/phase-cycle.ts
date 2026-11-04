/**
 * `spec.phases`를 엔진이 쓰는 반복 사이클로 정리한다.
 *
 * - rep 운동: setup 이후 위상들이 한 반복(1회)을 이룬다. 각 위상은 `drive`가 있어
 *   홀드 입력(누름=수축)과 대응한다: concentric·그 뒤 pause → `hold`, eccentric·그 뒤 pause → `release`.
 * - cyclic 운동(유산소): setup 이후 위상은 모두 stage이며 `cycleSec` 주기로 t가 0→1을 반복한다.
 */
import { resolvePhaseRole, type SimPhase, type SimPhaseRole, type SimSpec } from "./schema";

export type CycleDrive = "hold" | "release";

export interface CyclePhase {
  /** spec.phases 안의 인덱스(state.phaseIndex로 그대로 노출) */
  specIndex: number;
  name: string;
  role: SimPhaseRole;
  captionKo: string;
  breath: "in" | "out" | "hold" | null;
  tFrom: number;
  tTo: number;
  durationSec: number;
  cycleSec: number | null;
  drive: CycleDrive;
  isMotion: boolean;
}

export interface PhaseCycle {
  movement: "rep" | "cyclic";
  setup: CyclePhase;
  phases: CyclePhase[];
  /** 수축(concentric) 중 t가 움직이는 방향(+1 또는 -1). cyclic은 +1 */
  contractDir: 1 | -1;
  /** 사이클 시작 t(= 첫 위상 tFrom) */
  startT: number;
  /** 첫 운동 위상이 도달하는 반대편 t(가동 범위 끝) */
  farT: number;
  /** 목표 템포 요약(초) */
  tempo: { concentric: number; pause: number; eccentric: number };
}

function toCyclePhase(phase: SimPhase, specIndex: number, drive: CycleDrive): CyclePhase {
  const role = resolvePhaseRole(phase);
  return {
    specIndex,
    name: phase.name,
    role,
    captionKo: phase.captionKo,
    breath: phase.breath ?? null,
    tFrom: phase.t[0],
    tTo: phase.t[1],
    durationSec: phase.durationSec ?? 0,
    cycleSec: phase.cycleSec ?? null,
    drive,
    isMotion: role === "concentric" || role === "eccentric",
  };
}

export function buildPhaseCycle(spec: SimSpec): PhaseCycle {
  const movement = spec.movement ?? "rep";
  const setupPhase = spec.phases[0];
  const setup = toCyclePhase(setupPhase, 0, "release");
  const phases: CyclePhase[] = [];
  let lastDrive: CycleDrive = "release";
  spec.phases.forEach((phase, index) => {
    if (index === 0) return;
    const role = resolvePhaseRole(phase);
    let drive: CycleDrive;
    if (role === "concentric") drive = "hold";
    else if (role === "eccentric") drive = "release";
    else if (role === "stage") drive = "hold";
    else drive = lastDrive; // pause는 직전 운동 위상의 입력을 유지
    lastDrive = drive;
    phases.push(toCyclePhase(phase, index, drive));
  });

  const concentric = phases.find((p) => p.role === "concentric");
  const contractDir: 1 | -1 = concentric ? (concentric.tTo >= concentric.tFrom ? 1 : -1) : 1;
  const firstMotion = phases.find((p) => p.isMotion) ?? phases[0];
  return {
    movement,
    setup,
    phases,
    contractDir,
    startT: phases[0]?.tFrom ?? 0,
    farT: firstMotion ? firstMotion.tTo : 1,
    tempo: spec.experience.tempo,
  };
}

/** 데모 보간용 이징(모션 위상). 홀드·드래그 판정에는 쓰지 않는다. */
export function smoothstep(x: number): number {
  const c = Math.min(1, Math.max(0, x));
  return c * c * (3 - 2 * c);
}

export function clamp01(x: number): number {
  return Math.min(1, Math.max(0, x));
}

/** 위상 안 진행률(0..1)에 해당하는 t */
export function interpolateT(phase: CyclePhase, progress: number, eased = false): number {
  const p = eased && phase.isMotion ? smoothstep(progress) : clamp01(progress);
  return phase.tFrom + (phase.tTo - phase.tFrom) * p;
}

/** 위상 이름으로 사이클 위상 찾기(setup 포함) */
export function findCyclePhase(cycle: PhaseCycle, name: string): CyclePhase | null {
  if (name === cycle.setup.name) return cycle.setup;
  return cycle.phases.find((p) => p.name === name) ?? null;
}

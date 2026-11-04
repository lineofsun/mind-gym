/**
 * `web/content/sim/*.json` 레지스트리. 정적 import 목록은 빌드 스크립트가
 * `spec-registry.generated.ts`에 만들고, 여기서는 zod 검증 + 캐시를 담당한다.
 */
import { parseSimSpec, type SimSpec } from "./schema";
import { SIM_SPEC_IDS, SIM_SPEC_JSON } from "./spec-registry.generated";

export type SimSpecId = (typeof SIM_SPEC_IDS)[number];

const cache = new Map<string, SimSpec>();

export function listSimSpecIds(): readonly SimSpecId[] {
  return SIM_SPEC_IDS;
}

export function hasSimSpec(id: string): id is SimSpecId {
  return Object.prototype.hasOwnProperty.call(SIM_SPEC_JSON, id);
}

/** 검증된 스펙을 돌려준다(최초 1회 zod 검증 후 캐시). 모르는 id는 throw. */
export function getSimSpec(id: string): SimSpec {
  const cached = cache.get(id);
  if (cached) return cached;
  if (!hasSimSpec(id)) {
    throw new Error(`알 수 없는 시뮬레이션 id: ${id} (등록: ${SIM_SPEC_IDS.join(", ")})`);
  }
  const spec = parseSimSpec(SIM_SPEC_JSON[id], `${id}.json`);
  cache.set(id, spec);
  return spec;
}

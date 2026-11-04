import type { EngineSpec } from "../config.ts";
import type { AnswerEngine } from "./types.ts";
import { ApiAnswerEngine } from "./api-engine.ts";
import type { OrcaEngineDeps } from "./orca-engine.ts";
import { OrcaAnswerEngine } from "./orca-engine.ts";

export type { AnswerEngine, EngineResult } from "./types.ts";
export { EngineError, extractRisk } from "./types.ts";
export { OrcaAnswerEngine } from "./orca-engine.ts";
export { ApiAnswerEngine } from "./api-engine.ts";

/** BRIDGE_ENGINES 사양 → 엔진 인스턴스. agent 가 "api" 이면 정식 API 슬롯(미구현)을 꽂는다. */
export function buildEngines(specs: EngineSpec[], deps: OrcaEngineDeps): AnswerEngine[] {
  return specs.map((spec) =>
    spec.agent === "api"
      ? new ApiAnswerEngine(spec.name, spec.model)
      : new OrcaAnswerEngine(
          {
            name: spec.name,
            agent: spec.agent,
            model: spec.model,
            effort: spec.effort,
            maxConcurrency: spec.maxConcurrency,
          },
          deps,
        ),
  );
}

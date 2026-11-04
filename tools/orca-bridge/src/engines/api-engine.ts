import type { AnswerEngine, EngineResult } from "./types.ts";
import { EngineError } from "./types.ts";

/**
 * 정식 API 엔진 슬롯(미구현). 사용자 지시(2026-11-04)로 하니램봇은 별도 LLM API 없이 구독형 도구로만
 * 답하므로 여기에는 API 호출 코드를 두지 않는다. 추후 교체 시 이 클래스만 구현하고
 * BRIDGE_ENGINES 에 `<name>:api:<model>::<concurrency>` 로 등록한다.
 */
export class ApiAnswerEngine implements AnswerEngine {
  readonly name: string;
  readonly model: string;
  readonly maxConcurrency: number;

  constructor(name = "api", model = "unconfigured") {
    this.name = name;
    this.model = model;
    // 0 이면 스케줄러가 절대 선택하지 않는다.
    this.maxConcurrency = 0;
  }

  async run(): Promise<EngineResult> {
    throw new EngineError(
      "permanent",
      "정식 API 엔진은 아직 구현되지 않았습니다(슬롯만 존재). 사용자 승인 후 교체 구현합니다.",
    );
  }
}

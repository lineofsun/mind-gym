import { readFileSync } from "node:fs";
import { validateLayout } from "../lib/world/validate-layout.ts";
import type { Layout } from "../lib/world/types.ts";

// Node 24 직접 실행 계약: 상대 경로 + .ts, import type만 사용합니다.
// 이 진입점과 검증 모듈에는 @/ 별칭, enum, namespace, 생성자 파라미터 프로퍼티를 사용하지 않습니다.

// T08에서 운동 콘텐츠 검증을 이어 붙일 수 있는 독립적인 layout 검증입니다.
const layout = JSON.parse(
  readFileSync(new URL("../content/layout.json", import.meta.url), "utf8"),
) as Layout;
const result = validateLayout(layout);
console.info(
  JSON.stringify({ stage: "layout", validatedFiles: 1, ...result }, null, 2),
);
if (!result.valid) process.exitCode = 1;

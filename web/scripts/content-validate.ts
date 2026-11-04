/**
 * 단일 콘텐츠 검증 진입점 — `pnpm -C web content:validate` (V1에서 통합)
 *
 *  1) content  : research/out → web/content/{exercises,routines,poses} zod·참조 검증
 *                (T08 `content-sync.ts --check`와 같은 검증, 파일 쓰기 없음)
 *                + 사본·생성 카탈로그가 원본과 같은지(드리프트) 확인
 *  2) layout   : web/content/layout.json 월드 레이아웃 검증 (T02 validate-layout)
 *  3) sim      : web/content/sim/*.json 시뮬레이션 스펙 zod 검증 (T09L parseSimSpec)
 *                + spec-registry.generated.ts 와 id 집합 일치
 *
 * Node 24 직접 실행 계약(AGENTS 11-1): 상대 경로 + .ts 확장자, 타입은 import type만,
 * enum·namespace·생성자 파라미터 프로퍼티 금지. 이 진입점이 끌어오는 모듈도 같다.
 */
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { syncContent } from "../lib/content/sync.ts";
import { ContentValidationError } from "../lib/content/validation.ts";
import { validateLayout } from "../lib/world/validate-layout.ts";
import type { Layout } from "../lib/world/types.ts";
import { parseSimSpec } from "../lib/sim/schema.ts";

type StageResult = {
  stage: "content" | "layout" | "sim";
  valid: boolean;
  errors: string[];
  summary: Record<string, unknown>;
};

const webRoot = new URL("../", import.meta.url);
const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : String(error);

async function checkContent(): Promise<StageResult> {
  try {
    const result = await syncContent({
      sourceRoot: fileURLToPath(new URL("../research/out/", webRoot)),
      contentRoot: fileURLToPath(new URL("content/", webRoot)),
      catalogRoot: fileURLToPath(new URL("lib/content/", webRoot)),
      checkOnly: true,
    });
    const errors = result.stale.map(
      (path) =>
        `${path}: 원본(research/out)과 다릅니다. \`pnpm -C web content:sync\` 실행 후 커밋하세요.`,
    );
    return {
      stage: "content",
      valid: errors.length === 0,
      errors,
      summary: {
        counts: result.counts,
        metadataFiles: result.metadataFiles,
        sourceCount: result.sourceCount,
        poseSourceCount: result.poseSourceCount,
        stale: result.stale.length,
      },
    };
  } catch (error) {
    return {
      stage: "content",
      valid: false,
      errors:
        error instanceof ContentValidationError
          ? error.issues
          : [errorMessage(error)],
      summary: {},
    };
  }
}

function checkLayout(): StageResult {
  try {
    const layout = JSON.parse(
      readFileSync(new URL("content/layout.json", webRoot), "utf8"),
    ) as Layout;
    const result = validateLayout(layout);
    return {
      stage: "layout",
      valid: result.valid,
      errors: result.errors,
      summary: {
        zones: result.zones.length,
        equipment: result.equipment,
        checkedPairs: result.checkedPairs,
        minAisleWidth: result.minAisleWidth,
      },
    };
  } catch (error) {
    return {
      stage: "layout",
      valid: false,
      errors: [`content/layout.json: ${errorMessage(error)}`],
      summary: {},
    };
  }
}

function checkSimSpecs(): StageResult {
  const errors: string[] = [];
  const dir = new URL("content/sim/", webRoot);
  let files: string[] = [];
  try {
    files = readdirSync(dir)
      .filter((name) => name.endsWith(".json"))
      .sort();
  } catch (error) {
    errors.push(`content/sim: ${errorMessage(error)}`);
  }
  const ids: string[] = [];
  for (const file of files) {
    const id = file.slice(0, -".json".length);
    try {
      const spec = parseSimSpec(
        JSON.parse(readFileSync(new URL(file, dir), "utf8")),
        `content/sim/${file}`,
      );
      if (spec.id !== id)
        errors.push(`content/sim/${file}: 파일명과 id(${spec.id})가 다릅니다.`);
      ids.push(id);
    } catch (error) {
      errors.push(errorMessage(error));
    }
  }
  let registryIds: string[] = [];
  try {
    const registry = readFileSync(
      new URL("lib/sim/spec-registry.generated.ts", webRoot),
      "utf8",
    );
    const match = /export const SIM_SPEC_IDS = (\[[^\]]*\])/.exec(registry);
    if (!match)
      errors.push("lib/sim/spec-registry.generated.ts: SIM_SPEC_IDS를 찾을 수 없습니다.");
    else registryIds = JSON.parse(match[1]) as string[];
  } catch (error) {
    errors.push(`lib/sim/spec-registry.generated.ts: ${errorMessage(error)}`);
  }
  for (const id of ids)
    if (!registryIds.includes(id))
      errors.push(
        `content/sim/${id}.json: 레지스트리에 없습니다. \`node scripts/build-sim-specs.ts\` 실행 후 커밋하세요.`,
      );
  for (const id of registryIds)
    if (!ids.includes(id))
      errors.push(`lib/sim/spec-registry.generated.ts: ${id}에 해당하는 JSON이 없습니다.`);
  return {
    stage: "sim",
    valid: errors.length === 0,
    errors,
    summary: { files: files.length, registry: registryIds.length },
  };
}

const results: StageResult[] = [
  await checkContent(),
  checkLayout(),
  checkSimSpecs(),
];
const valid = results.every((result) => result.valid);
console.info(
  JSON.stringify(
    {
      status: valid ? "validated" : "failed",
      stages: results.map((result) => ({
        stage: result.stage,
        valid: result.valid,
        errorCount: result.errors.length,
        ...result.summary,
      })),
    },
    null,
    2,
  ),
);
for (const result of results)
  for (const error of result.errors) console.error(`[${result.stage}] ${error}`);
if (!valid) process.exitCode = 1;

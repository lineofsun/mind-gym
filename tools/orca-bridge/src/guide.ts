import { existsSync, readFileSync } from "node:fs";
import type { JsonSchema } from "./validator.ts";
import type { ExerciseIndexEntry } from "./exercise-index.ts";
import { loadExerciseIndex, renderExerciseIndex } from "./exercise-index.ts";

/** 작업자 프롬프트 고정부를 이루는 묶음: 지침(버전) + 출력 스키마 + exerciseId 색인 */
export interface GuideBundle {
  guidePath: string;
  guideVersion: string;
  guideFixedPart: string;
  schemaPath: string;
  /** true 면 T05 원본(web/content/bot/answer-schema.json) 대신 fixtures 사본을 읽은 것 */
  schemaIsFixture: boolean;
  schema: JsonSchema;
  schemaText: string;
  exerciseSourceDir: string;
  exerciseEntries: ExerciseIndexEntry[];
  exerciseIds: Set<string>;
  exerciseIndexText: string;
}

export interface ParsedGuide {
  version: string;
  fixedPart: string;
}

const VERSION_MARKER = /<!--\s*hanibot-answer-guide\s+version\s*=\s*"?([^"\s>]+)"?\s*-->/;
export const FIXED_START_MARKER = "<!-- bridge:fixed-start -->";
export const FIXED_END_MARKER = "<!-- bridge:fixed-end -->";

/** 지침 마크다운에서 버전과 고정부(bridge:fixed-start ~ fixed-end)를 꺼낸다. 마커가 없으면 전체가 고정부. */
export function parseGuide(markdown: string): ParsedGuide {
  const versionMatch = VERSION_MARKER.exec(markdown);
  if (!versionMatch || !versionMatch[1]) {
    throw new Error(
      '지침 파일에 버전 마커가 없습니다: <!-- hanibot-answer-guide version="1.0" -->',
    );
  }
  const start = markdown.indexOf(FIXED_START_MARKER);
  const end = markdown.indexOf(FIXED_END_MARKER);
  const fixedPart =
    start !== -1 && end !== -1 && end > start
      ? markdown.slice(start + FIXED_START_MARKER.length, end)
      : markdown;
  return { version: versionMatch[1], fixedPart: fixedPart.trim() };
}

export interface GuideBundleOptions {
  guidePath: string;
  schemaPath: string;
  schemaFallbackPath: string;
  exercisesDir: string;
  exercisesFallbackDir: string;
}

export function loadGuideBundle(options: GuideBundleOptions): GuideBundle {
  if (!existsSync(options.guidePath)) {
    throw new Error(`답변 지침 파일이 없습니다: ${options.guidePath}`);
  }
  const parsed = parseGuide(readFileSync(options.guidePath, "utf8"));

  const schemaIsFixture = !existsSync(options.schemaPath);
  const schemaPath = schemaIsFixture ? options.schemaFallbackPath : options.schemaPath;
  if (!existsSync(schemaPath)) {
    throw new Error(`출력 스키마 파일이 없습니다: ${schemaPath}`);
  }
  const schemaText = readFileSync(schemaPath, "utf8");
  const schema = JSON.parse(schemaText) as JsonSchema;
  if (typeof schema !== "object" || schema === null) {
    throw new Error(`출력 스키마가 객체가 아닙니다: ${schemaPath}`);
  }

  const index = loadExerciseIndex([options.exercisesDir, options.exercisesFallbackDir]);

  return {
    guidePath: options.guidePath,
    guideVersion: parsed.version,
    guideFixedPart: parsed.fixedPart,
    schemaPath,
    schemaIsFixture,
    schema,
    schemaText: JSON.stringify(schema, null, 2),
    exerciseSourceDir: index.sourceDir,
    exerciseEntries: index.entries,
    exerciseIds: index.ids,
    exerciseIndexText: renderExerciseIndex(index.entries),
  };
}

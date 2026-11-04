import type { ZodType } from "zod";
import {
  exerciseSchema,
  poseRoutinesSchema,
  poseSchema,
  routineSchema,
  sourceRegistrySchema,
} from "./schemas.ts";
import type { Exercise, Pose, Routine, SourceRegistry } from "./schemas.ts";

export const contentGroups = ["exercises", "routines", "poses"] as const;
export type ContentGroup = (typeof contentGroups)[number];
export const expectedContentCounts = {
  exercises: 46,
  routines: 44,
  poses: 12,
} as const;
export type ContentCounts = Record<ContentGroup, number>;
export type ContentDocument = {
  group: ContentGroup;
  fileName: string;
  data: unknown;
};
export type ValidatedContent = {
  exercises: Exercise[];
  routines: Routine[];
  poses: Pose[];
  sources: SourceRegistry;
  poseSources: SourceRegistry;
};

export class ContentValidationError extends Error {
  readonly issues: string[];
  constructor(issues: string[]) {
    super(
      `콘텐츠 검증 실패 (${issues.length}건):\n${issues.map((issue) => `- ${issue}`).join("\n")}`,
    );
    this.name = "ContentValidationError";
    this.issues = issues;
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export function validateContent(
  documents: ContentDocument[],
  sourceRegistry: unknown,
  options: { expectedCounts?: ContentCounts; initialIssues?: string[] } = {},
): ValidatedContent {
  const issues = [...(options.initialIssues ?? [])];
  const counts = options.expectedCounts ?? expectedContentCounts;
  const parsed: ValidatedContent = {
    exercises: [],
    routines: [],
    poses: [],
    sources: {},
    poseSources: {},
  };
  const check = <T>(
    schema: ZodType<T>,
    value: unknown,
    file: string,
  ): T | undefined => {
    const result = schema.safeParse(value);
    if (result.success) return result.data;
    issues.push(
      ...result.error.issues.map(
        (issue) =>
          `${file}${issue.path.length ? `:${issue.path.join(".")}` : ""}: ${issue.message}`,
      ),
    );
  };
  parsed.sources =
    check(sourceRegistrySchema, sourceRegistry, "sources.json") ?? {};
  if (
    !documents.some(
      (document) =>
        document.group === "poses" && document.fileName === "_sources.json",
    )
  )
    issues.push("poses/_sources.json: 포즈 출처 레지스트리가 필요합니다.");
  const seenFiles = new Set<string>();
  const allIds = {
    exercises: new Set<string>(),
    routines: new Set<string>(),
    poses: new Set<string>(),
  };

  for (const group of contentGroups) {
    const count = documents.filter(
      (document) =>
        document.group === group && !document.fileName.startsWith("_"),
    ).length;
    if (count !== counts[group])
      issues.push(`${group}: ${counts[group]}개 필요, ${count}개 발견`);
  }

  for (const document of documents) {
    const { group, fileName, data } = document;
    const file = `${group}/${fileName}`;
    if (!/^_?[a-z][a-z0-9_-]*\.json$/.test(fileName))
      issues.push(`${file}: 안전하지 않은 파일명`);
    if (seenFiles.has(file)) issues.push(`${file}: 중복 파일`);
    seenFiles.add(file);
    if (fileName.startsWith("_")) {
      if (!isRecord(data) && !Array.isArray(data))
        issues.push(`${file}: 메타데이터는 객체 또는 배열이어야 합니다.`);
      if (group === "exercises" && fileName === "_sources.json")
        issues.push(`${file}: 루트 sources.json의 동기화 경로와 충돌합니다.`);
      if (fileName === "_sources.json") {
        const registry = check(sourceRegistrySchema, data, file);
        if (group === "poses" && registry) parsed.poseSources = registry;
      }
      if (group === "poses" && fileName === "_routines.json")
        check(poseRoutinesSchema, data, file);
      continue;
    }
    if (isRecord(data) && typeof data.id === "string") {
      if (data.id !== fileName.slice(0, -5))
        issues.push(`${file}: 파일명과 id(${data.id})가 다릅니다.`);
      if (allIds[group].has(data.id))
        issues.push(`${file}: 중복 id ${data.id}`);
      allIds[group].add(data.id);
    }
    if (group === "exercises") {
      const value = check(exerciseSchema, data, file);
      if (value) parsed.exercises.push(value);
    } else if (group === "routines") {
      const value = check(routineSchema, data, file);
      if (value) parsed.routines.push(value);
    } else {
      const value = check(poseSchema, data, file);
      if (value) parsed.poses.push(value);
    }
  }

  const sources = new Set([
    ...Object.keys(parsed.sources),
    ...Object.keys(parsed.poseSources),
  ]);
  for (const id of Object.keys(parsed.poseSources)) {
    if (
      Object.hasOwn(parsed.sources, id) &&
      JSON.stringify(parsed.sources[id]) !==
        JSON.stringify(parsed.poseSources[id])
    )
      issues.push(`sources: 서로 다른 출처가 동일한 id(${id})를 사용합니다.`);
  }
  const reference = (
    value: unknown,
    validIds: Set<string>,
    path: string,
    nullable = false,
  ) => {
    if (nullable && value === null) return;
    if (typeof value !== "string" || !validIds.has(value))
      issues.push(`${path}: 존재하지 않는 참조 ${String(value)}`);
  };
  const inspectReferences = (value: unknown, path: string) => {
    if (Array.isArray(value)) {
      value.forEach((item, index) =>
        inspectReferences(item, `${path}[${index}]`),
      );
      return;
    }
    if (!isRecord(value)) return;
    for (const [key, child] of Object.entries(value)) {
      const childPath = `${path}.${key}`;
      if (key === "exerciseId") reference(child, allIds.exercises, childPath);
      else if (key === "poseId")
        reference(child, allIds.poses, childPath, true);
      else if (key === "sourceId") reference(child, sources, childPath);
      else if (
        [
          "sources",
          "sourceIds",
          "alternatives",
          "exerciseIds",
          "poseIds",
        ].includes(key)
      ) {
        if (!Array.isArray(child))
          issues.push(`${childPath}: 참조 목록은 배열이어야 합니다.`);
        else
          child.forEach((id, index) =>
            reference(
              id,
              key === "poseIds"
                ? allIds.poses
                : key === "alternatives" || key === "exerciseIds"
                  ? allIds.exercises
                  : sources,
              `${childPath}[${index}]`,
            ),
          );
      } else if (key === "sourceLocators" && isRecord(child)) {
        Object.keys(child).forEach((id) =>
          reference(id, sources, `${childPath}.${id}`),
        );
      }
      inspectReferences(child, childPath);
    }
  };
  for (const document of documents) {
    if (document.fileName !== "_sources.json")
      inspectReferences(
        document.data,
        `${document.group}/${document.fileName}`,
      );
  }
  if (issues.length) throw new ContentValidationError(issues);
  return parsed;
}

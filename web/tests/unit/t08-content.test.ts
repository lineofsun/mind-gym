// @vitest-environment node
import {
  mkdtemp,
  mkdir,
  readFile,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import {
  allExercises,
  getExercise,
  getExerciseSources,
  getSource,
} from "../../lib/content/index.ts";
import { allRoutines, getRoutine } from "../../lib/content/routines.ts";
import { allPoses, getPose, getPoseSource } from "../../lib/content/poses.ts";
import { exerciseSchema } from "../../lib/content/schemas.ts";
import { syncContent } from "../../lib/content/sync.ts";
import {
  ContentValidationError,
  validateContent,
} from "../../lib/content/validation.ts";
import type { ContentDocument } from "../../lib/content/validation.ts";

const tempPaths: string[] = [];
afterEach(async () => {
  for (const path of tempPaths.splice(0))
    await rm(path, { recursive: true, force: true });
});

const source = {
  title: "테스트 출처",
  publisher: "테스트 기관",
  url: "https://example.org/reference",
  accessed: "2026-11-04",
  tier: "Tier 1",
};
function fixtureDocuments(): ContentDocument[] {
  const exercise = structuredClone(getExercise("back_squat")!);
  exercise.alternatives = [];
  exercise.sources = ["src_fixture"];
  exercise.biomechanics = {
    futureModel: { scale: 0.75, axes: [1, 2, 3], enabled: true, note: null },
  };
  exercise.execution[0].futurePhase = { nested: [{ keep: "보존" }] };
  exercise.beginnerPrescription.futureProgression = { week: 5 };
  const routine = structuredClone(allRoutines[0]);
  routine.sources = ["src_fixture"];
  for (const week of routine.weeks)
    for (const session of week.sessions)
      for (const item of session.exercises) {
        item.exerciseId = exercise.id;
        item.futureTempo = { count: [3, 1, 2] };
      }
  const pose = structuredClone(allPoses[0]);
  pose.sources = ["src_pose_fixture"];
  pose.sourceLocators = { src_pose_fixture: "테스트 위치" };
  return [
    { group: "exercises", fileName: `${exercise.id}.json`, data: exercise },
    { group: "routines", fileName: `${routine.id}.json`, data: routine },
    { group: "poses", fileName: `${pose.id}.json`, data: pose },
    {
      group: "poses",
      fileName: "_sources.json",
      data: { src_pose_fixture: source },
    },
    {
      group: "poses",
      fileName: "_extra.json",
      data: {
        extension: {
          poseId: pose.id,
          future: [null, true, { retained: "예" }],
        },
      },
    },
  ];
}

async function fixture() {
  const root = await mkdtemp(resolve(tmpdir(), "mind-gym-t08-content-"));
  tempPaths.push(root);
  const options = {
    sourceRoot: resolve(root, "research"),
    contentRoot: resolve(root, "content"),
    catalogRoot: resolve(root, "catalog"),
    expectedCounts: { exercises: 1, routines: 1, poses: 1 },
  };
  await mkdir(options.sourceRoot);
  await writeFile(
    resolve(options.sourceRoot, "sources.json"),
    JSON.stringify({ src_fixture: source }),
  );
  const documents = fixtureDocuments();
  for (const document of documents) {
    await mkdir(resolve(options.sourceRoot, document.group), {
      recursive: true,
    });
    await writeFile(
      resolve(options.sourceRoot, document.group, document.fileName),
      JSON.stringify(document.data, null, 2),
    );
  }
  return { options, documents };
}

describe("T08 콘텐츠 경계", () => {
  it("검증된 46/44/12 정적 카탈로그와 출처를 브라우저용 API로 제공합니다", () => {
    expect([allExercises.length, allRoutines.length, allPoses.length]).toEqual([
      46, 44, 12,
    ]);
    expect(getExercise("back_squat")?.nameKo).toBe("바벨 백스쿼트");
    expect(getExerciseSources("back_squat").length).toBe(
      getExercise("back_squat")!.sources.length,
    );
    expect(getRoutine(allRoutines[0].id)).toBe(allRoutines[0]);
    expect(getPose(allPoses[0].id)).toBe(allPoses[0]);
    expect(getPoseSource(allPoses[0].sources[0])?.url).toMatch(/^https?:/);
    for (const invalid of [
      "../back_squat",
      "__proto__",
      "constructor",
      "missing",
    ]) {
      expect(getExercise(invalid)).toBeUndefined();
      expect(getSource(invalid)).toBeUndefined();
    }
  });

  it("기본·중첩·알려지지 않은 확장 필드를 Zod 파싱에서도 보존합니다", () => {
    const documents = fixtureDocuments();
    const parsed = validateContent(
      documents,
      { src_fixture: source },
      { expectedCounts: { exercises: 1, routines: 1, poses: 1 } },
    );
    expect(parsed.exercises[0]).toEqual(documents[0].data);
    expect(parsed.routines[0]).toEqual(documents[1].data);
    expect(parsed.poses[0]).toEqual(documents[2].data);
    const malformed = {
      ...parsed.exercises[0],
      beginnerPrescription: {
        ...parsed.exercises[0].beginnerPrescription,
        restSec: [120, 60],
      },
    };
    expect(exerciseSchema.safeParse(malformed).success).toBe(false);
  });

  it("모든 검증 오류를 모으고 잘못된 개수·파일 id·운동·출처·포즈 참조를 거부합니다", () => {
    const documents = fixtureDocuments();
    const exercise = exerciseSchema.parse(documents[0].data);
    exercise.alternatives = ["missing_exercise"];
    exercise.sources = ["missing_source"];
    documents[0] = { ...documents[0], data: exercise, fileName: "wrong.json" };
    documents.push({
      group: "poses",
      fileName: "_bad_refs.json",
      data: { poseId: "missing_pose", exerciseId: "__proto__" },
    });
    try {
      validateContent(documents, { src_fixture: source });
      expect.fail("검증에 실패해야 합니다.");
    } catch (error) {
      expect(error).toBeInstanceOf(ContentValidationError);
      const message = (error as Error).message;
      for (const detail of [
        "46개",
        "44개",
        "12개",
        "wrong.json",
        "missing_exercise",
        "missing_source",
        "missing_pose",
        "__proto__",
      ])
        expect(message).toContain(detail);
    }
  });

  it("원본 JSON 바이트와 메타데이터를 보존하고 반복 동기화는 파일 시간도 바꾸지 않습니다", async () => {
    const { options, documents } = await fixture();
    const first = await syncContent(options);
    expect(first.counts).toEqual({ exercises: 1, routines: 1, poses: 1 });
    expect(first.written).toBe(9);
    for (const document of documents) {
      expect(
        await readFile(
          resolve(options.contentRoot, document.group, document.fileName),
        ),
      ).toEqual(
        await readFile(
          resolve(options.sourceRoot, document.group, document.fileName),
        ),
      );
    }
    expect(
      await readFile(resolve(options.contentRoot, "exercises/_sources.json")),
    ).toEqual(await readFile(resolve(options.sourceRoot, "sources.json")));
    const target = resolve(options.contentRoot, "exercises/back_squat.json");
    const before = (await stat(target)).mtimeMs;
    const catalogBefore = (
      await stat(resolve(options.catalogRoot, "exercises.generated.ts"))
    ).mtimeMs;
    const second = await syncContent(options);
    expect(second).toMatchObject({ written: 0, unchanged: 9, removed: 0 });
    expect((await stat(target)).mtimeMs).toBe(before);
    expect(
      (await stat(resolve(options.catalogRoot, "exercises.generated.ts")))
        .mtimeMs,
    ).toBe(catalogBefore);
  });

  it("잘못된 JSON과 참조를 모두 보고하며 검증 실패 시 출력은 전혀 변경하지 않습니다", async () => {
    const { options } = await fixture();
    await syncContent(options);
    const target = resolve(options.contentRoot, "exercises/back_squat.json");
    const before = await readFile(target);
    const beforeTime = (await stat(target)).mtimeMs;
    await writeFile(
      resolve(options.sourceRoot, "exercises/back_squat.json"),
      "{ broken json",
    );
    await writeFile(
      resolve(options.sourceRoot, "poses/_extra.json"),
      JSON.stringify({ exerciseId: "missing" }),
    );
    const extra = resolve(options.contentRoot, "poses/stale.json");
    await writeFile(extra, "preserve on validation failure");
    await expect(syncContent(options)).rejects.toThrow(/콘텐츠 검증 실패/);
    expect(await readFile(target)).toEqual(before);
    expect((await stat(target)).mtimeMs).toBe(beforeTime);
    expect(await readFile(extra, "utf8")).toBe(
      "preserve on validation failure",
    );
  });

  it("원본과 출력 경로가 겹치면 원본 수정 전에 거부합니다", async () => {
    const { options } = await fixture();
    await expect(
      syncContent({ ...options, contentRoot: options.sourceRoot }),
    ).rejects.toThrow("원본 경로와 출력 경로");
    await expect(
      syncContent({
        ...options,
        catalogRoot: resolve(options.sourceRoot, "generated"),
      }),
    ).rejects.toThrow("원본 경로와 출력 경로");
  });

  it("--check 모드는 출력 디렉터리조차 만들지 않습니다", async () => {
    const { options } = await fixture();
    expect(await syncContent({ ...options, checkOnly: true })).toMatchObject({
      written: 0,
      checkOnly: true,
    });
    await expect(stat(options.contentRoot)).rejects.toMatchObject({
      code: "ENOENT",
    });
    await expect(stat(options.catalogRoot)).rejects.toMatchObject({
      code: "ENOENT",
    });
  });

  it("현재 원본 전체의 개수와 모든 참조가 통과합니다", async () => {
    const projectWeb = fileURLToPath(new URL("../../", import.meta.url));
    const result = await syncContent({
      sourceRoot: resolve(projectWeb, "../research/out"),
      contentRoot: resolve(projectWeb, "content"),
      catalogRoot: resolve(projectWeb, "lib/content"),
      checkOnly: true,
    });
    expect(result.counts).toEqual({ exercises: 46, routines: 44, poses: 12 });
    expect(result.metadataFiles).toBeGreaterThanOrEqual(3);
  });
});

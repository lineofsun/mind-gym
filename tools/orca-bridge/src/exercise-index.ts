import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** 작업자 프롬프트에 넣는 exerciseId 색인: 이름·구역·주근육(·난이도)만. 본문 콘텐츠는 넣지 않는다. */
export interface ExerciseIndexEntry {
  id: string;
  nameKo: string;
  zone: string;
  primaryMuscles: string[];
  difficulty?: string;
}

export interface ExerciseIndex {
  entries: ExerciseIndexEntry[];
  ids: Set<string>;
  sourceDir: string;
}

export const ZONE_LABELS: Record<string, string> = {
  free: "프리웨이트 Zone",
  lower: "하체 Zone",
  upper: "상체 Zone",
  cardio: "유산소 Zone",
  yoga: "요가·명상 Zone",
};

function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : undefined;
}

export function toIndexEntry(raw: unknown): ExerciseIndexEntry | null {
  if (typeof raw !== "object" || raw === null) return null;
  const record = raw as Record<string, unknown>;
  const id = asString(record.id);
  if (!id || !/^[a-z0-9_]+$/.test(id)) return null;
  const nameKo = asString(record.nameKo) ?? asString(record.nameEn) ?? id;
  const zone = asString(record.zone) ?? "-";
  const primaryMuscles = Array.isArray(record.primaryMuscles)
    ? record.primaryMuscles.filter((muscle): muscle is string => typeof muscle === "string")
    : [];
  const difficulty = asString(record.difficulty);
  return difficulty ? { id, nameKo, zone, primaryMuscles, difficulty } : { id, nameKo, zone, primaryMuscles };
}

/** 후보 디렉터리 중 운동 JSON 이 있는 첫 번째 것을 색인한다(web/content/exercises → research/out/exercises). */
export function loadExerciseIndex(candidateDirs: string[]): ExerciseIndex {
  for (const dir of candidateDirs) {
    if (!existsSync(dir)) continue;
    const files = readdirSync(dir)
      .filter((file) => file.endsWith(".json") && !file.startsWith("_"))
      .sort();
    const entries: ExerciseIndexEntry[] = [];
    for (const file of files) {
      try {
        const entry = toIndexEntry(JSON.parse(readFileSync(join(dir, file), "utf8")));
        if (entry) entries.push(entry);
      } catch {
        // 손상된 파일은 건너뛴다(콘텐츠 검증은 content:validate 의 몫)
      }
    }
    if (entries.length > 0) {
      return { entries, ids: new Set(entries.map((entry) => entry.id)), sourceDir: dir };
    }
  }
  throw new Error(`exerciseId 색인을 만들 수 없습니다. 후보 경로: ${candidateDirs.join(", ")}`);
}

export function renderExerciseIndex(entries: ExerciseIndexEntry[]): string {
  const lines = ["exerciseId | 이름 | 구역 | 주근육 | 난이도"];
  for (const entry of entries) {
    lines.push(
      `${entry.id} | ${entry.nameKo} | ${ZONE_LABELS[entry.zone] ?? entry.zone} | ${
        entry.primaryMuscles.join(", ") || "-"
      } | ${entry.difficulty ?? "-"}`,
    );
  }
  return lines.join("\n");
}

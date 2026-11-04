import type { OrcaCli } from "./orca-cli.ts";

/**
 * 브리지 전용 Orca Run 을 준비한다. BRIDGE_RUN_ID 가 있으면 run-use, 없으면 run-create.
 * 둘 다 호출한 터미널을 코디네이터로 바인딩하므로 Orca 터미널 안에서만 성공한다(stable_pane_required).
 */
export async function ensureRun(orca: OrcaCli, objective: string, runId?: string): Promise<string> {
  if (runId) {
    const bound = await orca.run(["orchestration", "run-use", "--id", runId]);
    if (!bound.ok) {
      throw new Error(`run-use 실패(${bound.error?.code ?? "unknown"}): ${bound.error?.message ?? ""}`);
    }
    return runId;
  }
  const created = await orca.run(["orchestration", "run-create", "--objective", objective]);
  const run = created.result?.run as { id?: string } | undefined;
  if (!created.ok || typeof run?.id !== "string") {
    throw new Error(
      `run-create 실패(${created.error?.code ?? "unknown"}): ${created.error?.message ?? "Orca 터미널 안에서 실행했는지 확인"}`,
    );
  }
  return run.id;
}

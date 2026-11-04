"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Button, GlassPanel, Input } from "../../components/ui/kit.tsx";

type Job = { id: string; code: string; status: string; stage: string; createdAt: string;
  validation?: unknown; reviewStatus?: string; answerVersion?: number };
type Queue = { settings: { autoPublish: boolean; dailyCap: number };
  bridge: { online: boolean; lastHeartbeat: string | null }; jobs: Job[] };
type OpenedAnswer = { gender?: "male" | "female"; code: string; answer: Record<string, unknown> | null; validation: unknown };
type Action = "approve" | "edit" | "retract" | "retry";
type Nutrition = { weightKg: number; tdeeKcal: number; tdeeRationale: string; dailyKcal: number; proteinG: number };
const statusLabels: Record<string, string> = { queued: "대기열", claimed: "답변 작성 중", answered: "검사 중", held: "승인 대기",
  published: "게시됨", needs_human: "사람 답변 필요", cancelled: "취소됨" };
const stageLabels: Record<string, string> = { agy: "agy", codex: "Codex", claude: "Claude" };
const actionLabels: Record<Action, string> = { approve: "초안 승인 및 게시", edit: "수정본 게시", retract: "답변 철회", retry: "다시 작성 요청" };

async function request<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(path, { method: body === undefined ? "GET" : "POST", credentials: "same-origin", cache: "no-store",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const result = await response.json();
  if (!response.ok) throw new Error(result?.error?.message ?? "운영 요청을 처리하지 못했어요.");
  return result as T;
}

export function BotAdminPanel() {
  const [queue, setQueue] = useState<Queue | null>(null);
  const [autoPublish, setAutoPublish] = useState(false);
  const [dailyCap, setDailyCap] = useState(200);
  const [selected, setSelected] = useState<Job | null>(null);
  const [pin, setPin] = useState("");
  const [opened, setOpened] = useState<OpenedAnswer | null>(null);
  const [answerText, setAnswerText] = useState("");
  const [attachmentText, setAttachmentText] = useState("");
  const [risk, setRisk] = useState(false);
  const [riskReasons, setRiskReasons] = useState("");
  const [nutrition, setNutrition] = useState<Nutrition | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pendingAction, setPendingAction] = useState<Action | null>(null);

  const reload = useCallback(async () => {
    const result = await request<Queue>("/api/admin/bot");
    setQueue(result); setAutoPublish(result.settings.autoPublish); setDailyCap(result.settings.dailyCap);
  }, []);

  useEffect(() => {
    let active = true;
    void request<Queue>("/api/admin/bot").then((result) => {
      if (active) { setQueue(result); setAutoPublish(result.settings.autoPublish); setDailyCap(result.settings.dailyCap); }
    }).catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : "대기열을 불러오지 못했어요."); });
    return () => { active = false; };
  }, []);

  function clearAnswer() { setOpened(null); setAnswerText(""); setAttachmentText(""); setPin(""); setPendingAction(null); setRisk(false); setRiskReasons(""); setNutrition(null); }

  async function saveSettings() {
    setBusy(true); setError(""); setNotice("");
    try {
      await request("/api/admin/bot/settings", { autoPublish, dailyCap });
      await reload(); setNotice("게시 방식과 일일 상한을 저장했어요.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "설정을 저장하지 못했어요."); }
    finally { setBusy(false); }
  }

  async function openAnswer() {
    if (!selected) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await request<OpenedAnswer>(`/api/admin/bot/jobs/${encodeURIComponent(selected.id)}/open`, { pin });
      setOpened(result); setAnswerText(typeof result.answer?.body === "string" ? result.answer.body : "");
      setAttachmentText(JSON.stringify(result.answer?.attachments ?? [], null, 2));
      setRisk(result.answer?.risk === true);
      setRiskReasons(Array.isArray(result.answer?.riskReasons) ? result.answer.riskReasons.filter((reason) => typeof reason === "string").join("\n") : "");
      setNutrition(result.answer?.nutrition && typeof result.answer.nutrition === "object" ? result.answer.nutrition as Nutrition : null);
      setPendingAction(null);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "PIN을 확인해 주세요."); }
    finally { setPin(""); setBusy(false); }
  }

  async function review() {
    if (!selected || !pendingAction) return;
    setBusy(true); setError(""); setNotice("");
    try {
      let answer: Record<string, unknown> | undefined;
      if (pendingAction === "edit") {
        if (!opened?.answer) throw new Error("PIN으로 초안을 먼저 열어 주세요.");
        let attachments: unknown;
        try { attachments = JSON.parse(attachmentText); } catch { throw new Error("설계표 형식을 확인해 주세요. 배열 형식의 JSON이어야 합니다."); }
        if (!Array.isArray(attachments)) throw new Error("설계표는 배열 형식이어야 합니다.");
        answer = { ...opened.answer, body: answerText, attachments, risk, riskReasons: riskReasons.split("\n").map((reason) => reason.trim()).filter(Boolean),
          ...(nutrition ? { nutrition } : {}) };
      }
      await request(`/api/admin/bot/jobs/${encodeURIComponent(selected.id)}/review`, { action: pendingAction, pin, ...(answer ? { answer } : {}) });
      const completed = actionLabels[pendingAction];
      clearAnswer(); setSelected(null); await reload(); setNotice(`${completed} 처리를 완료했어요.`);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "검토 작업을 처리하지 못했어요."); }
    finally { setPin(""); setBusy(false); }
  }

  return <section aria-labelledby="bot-admin-title" className="mt-10 border-t border-white/15 pt-8">
    <div className="flex flex-wrap items-center justify-between gap-4"><h2 id="bot-admin-title" className="text-2xl font-semibold">하니램봇 답변 관리</h2>
      <Button variant="secondary" disabled={busy} onClick={() => { void reload().catch(() => setError("대기열 새로고침을 다시 시도해 주세요.")); }}>대기열 새로고침</Button></div>
    <p className="mt-3 max-w-2xl text-sm leading-7 text-[var(--mg-muted)]">AI 초안의 게시 상태를 확인하고 수정·철회할 수 있어요. 통증/부상 문의와 외부 AI 처리에 동의하지 않은 문의는 사람이 직접 답변합니다.</p>
    {error && <p role="alert" className="mt-5 rounded-xl border border-red-300/40 p-4 text-red-100">{error}</p>}
    {notice && <p role="status" className="mt-5 rounded-xl border border-[var(--mg-lime)]/30 p-4">{notice}</p>}
    {!queue && !error && <p role="status" className="mt-5">자동 답변 상태를 확인하고 있어요.</p>}
    {queue && <>
      <GlassPanel className="mt-6 p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold">답변 연결 상태: {queue.bridge.online ? "온라인" : "오프라인"}</h3>
          <p className="mt-2 text-sm text-[var(--mg-muted)]">최근 연결 {queue.bridge.lastHeartbeat ? new Date(queue.bridge.lastHeartbeat).toLocaleString("ko-KR") : "기록 없음"}</p></div>
          <span className="rounded-full border border-white/20 px-3 py-1 text-sm">{queue.jobs.filter((job) => ["queued", "claimed", "held", "needs_human"].includes(job.status)).length}건 처리 대기</span></div>
        {!queue.bridge.online && <p className="mb-5 text-sm leading-7 text-[var(--mg-muted)]">자동 답변 연결이 끊겨 대기열에 머물러 있어요. 상담실의 수동 답변은 계속 사용할 수 있습니다.</p>}
        <form onSubmit={(event) => { event.preventDefault(); void saveSettings(); }} className="grid gap-5">
          <label className="flex items-start gap-3"><input type="checkbox" className="mt-1 size-5 accent-[var(--mg-lime)]" checked={autoPublish} onChange={(event) => setAutoPublish(event.target.checked)} />
            <span><span className="block font-medium">검사를 통과한 AI 답변 자동 게시</span><span className="mt-1 block text-sm leading-6 text-[var(--mg-muted)]">끄면 모든 AI 답변이 관리자 승인을 기다립니다. 첫 주 운영은 승인 후 게시로 시작합니다.</span></span></label>
          <div className="max-w-xs"><Input label="하루 자동 답변 상한 (건)" type="number" min={0} max={10000} step={1} value={dailyCap} required onChange={(event) => setDailyCap(Number(event.target.value))} /></div>
          <Button type="submit" disabled={busy}>게시 설정 저장</Button>
        </form>
      </GlassPanel>
      <div className="mt-8 grid gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <section aria-label="AI 답변 대기열"><h3 className="mb-4 text-lg font-semibold">대기열과 게시 이력</h3>
          {queue.jobs.length === 0 ? <p className="text-sm text-[var(--mg-muted)]">자동 답변 작업이 없어요.</p> : <ul className="divide-y divide-white/15">{queue.jobs.map((job) => <li key={job.id}>
            <button className="w-full rounded-lg px-2 py-4 text-left hover:bg-white/5" type="button" disabled={busy} onClick={() => { clearAnswer(); setSelected(job); setError(""); setNotice(""); }}>
              <span className="block break-all font-medium">{job.code}</span><span className="mt-2 block text-sm">{statusLabels[job.status] ?? job.status} · {stageLabels[job.stage] ?? job.stage}</span>
              <span className="mt-1 block text-sm text-[var(--mg-muted)]">{new Date(job.createdAt).toLocaleString("ko-KR")}{job.answerVersion ? ` · v${job.answerVersion}` : ""}</span>
            </button></li>)}</ul>}
        </section>
        <section aria-label="AI 초안 검토" className="min-w-0">
          {!selected ? <p className="border-l-2 border-[var(--mg-violet)] pl-4 text-sm leading-7 text-[var(--mg-muted)]">대기열에서 접수를 선택해 주세요. 초안과 설계표는 PIN 확인 후 열립니다.</p>
            : <GlassPanel className="p-5 sm:p-6"><h3 className="break-all text-lg font-semibold">{selected.code}</h3>
              <span className="mt-3 inline-block rounded-full border border-[var(--mg-violet)] px-3 py-1 text-sm">AI 초안 · {statusLabels[selected.status] ?? selected.status}</span>
              <p className="mt-4 text-sm leading-7 text-[var(--mg-muted)]">이 접수의 PIN을 입력해 주세요. 검토 작업을 실행할 때 PIN을 다시 확인합니다.</p>
              <form onSubmit={(event) => { event.preventDefault(); void openAnswer(); }} className="mt-5 grid gap-4">
                <Input label="초안 열람 PIN" type="password" inputMode="numeric" pattern="[0-9]{4,6}" minLength={4} maxLength={6} value={pin} onChange={(event) => setPin(event.target.value)} required autoComplete="off" />
                <Button type="submit" disabled={busy}>AI 초안 열기</Button>
              </form>
              {opened && <div className="mt-6 grid gap-5">
                {opened.gender && <p className="text-sm">성별: {opened.gender === "male" ? "남성" : "여성"}</p>}
                <ValidationSummary validation={opened.validation} />
                {opened.answer ? <>
                  <label className="grid gap-2">AI 답변 내용<textarea className="mg-input min-h-48" value={answerText} maxLength={10000} onChange={(event) => setAnswerText(event.target.value)} /></label>
                  <label className="flex items-center gap-3"><input type="checkbox" checked={risk} className="size-5" onChange={(event) => setRisk(event.target.checked)} />위험 신호가 있는 답변</label>
                  <label className="grid gap-2">위험 신호와 검토 사유<textarea className="mg-input min-h-24" value={riskReasons} maxLength={10000} onChange={(event) => setRiskReasons(event.target.value)} /></label>
                  {nutrition && <fieldset className="grid gap-3 rounded-lg border border-white/15 p-4"><legend className="px-2">식단 산출 근거</legend>
                    {(["weightKg", "tdeeKcal", "dailyKcal", "proteinG"] as const).map((field) => <Input key={field} label={{ weightKg: "적용 몸무게 (kg)", tdeeKcal: "추정 일일 에너지 소비량 (kcal)", dailyKcal: "설계 일일 열량 (kcal)", proteinG: "설계 일일 단백질 (g)" }[field]} type="number" min={0} max={10000} step="0.1" value={nutrition[field]} onChange={(event) => setNutrition((value) => value ? { ...value, [field]: Number(event.target.value) } : value)} />)}
                    <Input label="에너지 소비량 산출 근거" value={nutrition.tdeeRationale} maxLength={2000} onChange={(event) => setNutrition((value) => value ? { ...value, tdeeRationale: event.target.value } : value)} />
                  </fieldset>}
                  <details><summary className="min-h-11 py-2 font-medium">식단표·루틴표 수정</summary><p className="mb-3 text-sm leading-6 text-[var(--mg-muted)]">설계표 구조와 exerciseId를 유지해 수정해 주세요. 게시 전에 서버가 형식과 운동·식단 안전 조건을 다시 검사합니다.</p>
                    <label className="grid gap-2">설계표 JSON<textarea className="mg-input min-h-64 font-mono text-sm" spellCheck={false} value={attachmentText} onChange={(event) => setAttachmentText(event.target.value)} /></label>
                  </details>
                </> : <p className="text-sm text-[var(--mg-muted)]">작성된 초안이 없어요. 다시 작성 요청하거나 상담실에서 직접 답변해 주세요.</p>}
                <div className="flex flex-wrap gap-3">
                  {opened.answer && <><Button disabled={busy || selected.status === "published"} onClick={() => { setPin(""); setPendingAction("approve"); }}>승인</Button>
                    <Button variant="secondary" disabled={busy} onClick={() => { setPin(""); setPendingAction("edit"); }}>수정본 게시</Button></>}
                  {selected.status === "published" && <Button variant="secondary" disabled={busy} onClick={() => { setPin(""); setPendingAction("retract"); }}>철회</Button>}
                  <Button variant="secondary" disabled={busy || selected.status === "claimed"} onClick={() => { setPin(""); setPendingAction("retry"); }}>다시 작성 요청</Button>
                </div>
                {pendingAction && <form onSubmit={(event) => { event.preventDefault(); void review(); }} className="grid gap-4 border-t border-white/20 pt-5">
                  <p className="text-sm leading-7">{pendingAction === "retract" ? "철회하면 방문자에게 ‘답변 검토 중’으로 표시됩니다." : pendingAction === "retry" ? "새 답변 작성을 대기열에 다시 등록합니다." : "게시하면 방문자가 이 답변을 열람할 수 있습니다."}</p>
                  <Input label="검토 실행 PIN" type="password" inputMode="numeric" pattern="[0-9]{4,6}" minLength={4} maxLength={6} required value={pin} onChange={(event) => setPin(event.target.value)} autoComplete="off" />
                  <div className="flex flex-wrap gap-3"><Button type="submit" disabled={busy}>{actionLabels[pendingAction]}</Button><Button variant="ghost" disabled={busy} onClick={() => { setPendingAction(null); setPin(""); }}>취소</Button></div>
                </form>}
                <Link href={`/trainer/inquiries/${encodeURIComponent(selected.code)}`} className="mg-button mg-button-secondary">상담실에서 직접 답변</Link>
              </div>}
            </GlassPanel>}
        </section>
      </div>
    </>}
  </section>;
}

function ValidationSummary({ validation }: { validation: unknown }) {
  const value = validation && typeof validation === "object" ? validation as Record<string, unknown> : null;
  const issues = Array.isArray(value?.reasons) ? value.reasons : Array.isArray(value?.issues) ? value.issues : Array.isArray(value?.errors) ? value.errors : [];
  const labels: Record<string, string> = {
    SCHEMA_INVALID: "답변·설계표 형식을 확인해야 합니다.", INPUT_RISK: "문의에 위험 신호가 있어 사람 검토가 필요합니다.",
    WORKER_RISK: "작성 과정에서 위험 신호가 표시됐습니다.", PROHIBITED_ADVICE: "허용되지 않은 진단·처방·보충제 안내를 확인해야 합니다.",
    DIET_CARD_REQUIRED: "식단 설계표가 필요합니다.", ROUTINE_CARD_REQUIRED: "루틴 설계표가 필요합니다.",
    NUTRITION_INPUT_REQUIRED: "몸무게 등 식단 산출 정보를 확인해야 합니다.", TDEE_RATIONALE_REQUIRED: "일일 에너지 소비량의 산출 근거를 확인해야 합니다.",
    CALORIES_TOO_LOW: "설계 열량이 일일 하한보다 낮습니다.", PROTEIN_OUT_OF_RANGE: "단백질 양이 허용 범위를 벗어났습니다.",
    NUTRITION_TOTAL_MISMATCH: "끼니 합계와 영양 산출값이 일치하지 않습니다.", UNKNOWN_EXERCISE: "등록되지 않은 운동이 포함됐습니다.",
    BEGINNER_REST_TOO_SHORT: "초급 복합 운동의 휴식이 너무 짧습니다.", BEGINNER_RIR_TOO_LOW: "초급 운동의 반복 여유가 부족합니다.",
    BEGINNER_SUPERSET_FORBIDDEN: "초급 복합 운동을 쉬지 않고 묶어 수행하도록 작성됐습니다.", BEGINNER_DEADLIFT_REPS_UNSAFE: "초급 데드리프트 반복 범위를 확인해야 합니다.",
  };
  return <div className="rounded-lg border border-white/15 p-4"><h4 className="font-medium">서버 검사 결과</h4>
    {issues.length ? <ul className="mt-2 list-inside list-disc text-sm leading-7">{issues.map((issue, index) => <li key={index}>{typeof issue === "string" ? labels[issue] ?? issue : JSON.stringify(issue)}</li>)}</ul>
      : <p className="mt-2 text-sm text-[var(--mg-muted)]">{value?.valid === true || value?.passed === true ? "자동 검사 통과" : "검사 세부 결과를 확인해 주세요. 승인 시에도 게시 조건을 다시 검사합니다."}</p>}
  </div>;
}

"use client";

import Script from "next/script";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Button, GlassPanel, Input } from "../../components/ui/kit.tsx";
import type { InquiryAttachment, InquiryDetail, InquirySummary, Meal } from "../../lib/client-api/index.ts";

type TrainerSession = { authenticated: boolean; trainerId?: string; displayName?: string; isAdmin?: boolean };
type Exercise = { id: string; name: string };
type TrainerDetail = InquiryDetail & { gender?: "male" | "female"; answerSource?: "ai" | "human"; answerVersion?: number;
  reviewStatus?: "unreviewed" | "reviewed" | "edited" | "retracted" };
type DietEntry = { meal: Meal; foodName: string; kcal: number; carbG: number; proteinG: number; fatG: number };
type RoutineEntry = { day: string; exerciseId: string; sets: number; reps: string; restSec: number };
type TelegramWindow = Window & { Telegram?: { WebApp?: { initData?: string; ready?: () => void; expand?: () => void } } };
const disclaimer = "일반 정보이며 의료적 조언이 아니에요.";
const categoryLabels: Record<string, string> = { exercise: "운동법", diet: "식단", pain: "통증/부상", other: "기타", cardio: "유산소" };
const inquiryStatusLabels: Record<string, string> = { received: "답변 대기", queued: "자동 답변 대기열", writing: "AI 답변 작성 중", reviewing: "검토 대기",
  answered: "답변 완료", updated: "답변 업데이트", needs_human: "사람 답변 필요", revoked: "철회 후 검토 중" };
const mealLabels: Record<Meal, string> = { breakfast: "아침", lunch: "점심", dinner: "저녁", snack: "간식" };

async function call<T>(path: string, body?: unknown, method = body === undefined ? "GET" : "POST"): Promise<T> {
  const response = await fetch(path, { method, credentials: "same-origin", cache: "no-store",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const result = response.status === 204 ? undefined : await response.json();
  if (!response.ok) throw new Error(result?.error?.message ?? "요청을 처리하지 못했어요. 다시 시도해 주세요.");
  return result as T;
}

export function TrainerConsole({ initialCode = "" }: { initialCode?: string }) {
  const [session, setSession] = useState<TrainerSession>({ authenticated: false });
  const [sessionChecked, setSessionChecked] = useState(false);
  const [trainerId, setTrainerId] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState(initialCode);
  const [pin, setPin] = useState("");
  const [inquiries, setInquiries] = useState<InquirySummary[]>([]);
  const [detail, setDetail] = useState<TrainerDetail | null>(null);
  const [body, setBody] = useState("");
  const [template, setTemplate] = useState<"none" | "diet" | "routine">("none");
  const [title, setTitle] = useState("");
  const [rationale, setRationale] = useState("");
  const [diet, setDiet] = useState<DietEntry[]>([{ meal: "breakfast", foodName: "", kcal: 0, carbG: 0, proteinG: 0, fatG: 0 }]);
  const [routine, setRoutine] = useState<RoutineEntry[]>([{ day: "1일차", exerciseId: "", sets: 3, reps: "8~12회", restSec: 120 }]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const telegramAttempted = useRef(false);

  function resetDraft() {
    setBody(""); setTemplate("none"); setTitle(""); setRationale("");
    setDiet([{ meal: "breakfast", foodName: "", kcal: 0, carbG: 0, proteinG: 0, fatG: 0 }]);
    setRoutine([{ day: "1일차", exerciseId: "", sets: 3, reps: "8~12회", restSec: 120 }]);
  }

  const loadList = useCallback(async () => {
    const rows = await call<InquirySummary[]>("/api/trainer/inquiries");
    setInquiries(rows);
  }, []);

  useEffect(() => {
    let active = true;
    void call<TrainerSession>("/api/trainer/session").then((result) => {
      if (active && !telegramAttempted.current) { setSession(result); setSessionChecked(true); }
    }).catch(() => { if (active) setSessionChecked(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!session.authenticated) return;
    let active = true;
    void Promise.all([call<InquirySummary[]>("/api/trainer/inquiries"), call<Exercise[]>("/api/trainer/exercises")])
      .then(([rows, choices]) => { if (active) { setInquiries(rows); setExercises(choices); } })
      .catch(() => { if (active) setError("접수 목록을 불러오지 못했어요. 새로고침하거나 접수번호를 직접 입력해 주세요."); });
    return () => { active = false; };
  }, [session.authenticated]);

  async function telegramLogin() {
    const miniApp = (window as TelegramWindow).Telegram?.WebApp;
    if (!miniApp?.initData || telegramAttempted.current) return;
    telegramAttempted.current = true;
    miniApp.ready?.();
    miniApp.expand?.();
    setBusy(true);
    setError("");
    try {
      const result = await call<TrainerSession>("/api/trainer/session", { initData: miniApp.initData });
      setSession(result);
      setSessionChecked(true);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "텔레그램 로그인을 확인해 주세요."); }
    finally { setBusy(false); }
  }

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try { setSession(await call<TrainerSession>("/api/trainer/session", { trainerId, password })); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "로그인을 확인해 주세요."); }
    finally { setPassword(""); setBusy(false); }
  }

  async function logout() {
    setBusy(true); setError("");
    try {
      await call("/api/trainer/session", undefined, "DELETE");
      setSession({ authenticated: false }); setDetail(null); setPin(""); resetDraft();
      setInquiries([]); setNotice("");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "로그아웃을 다시 시도해 주세요."); }
    finally { setBusy(false); }
  }

  async function open(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setNotice(""); setDetail(null);
    try {
      const result = await call<TrainerDetail>(`/api/trainer/inquiries/${encodeURIComponent(code.trim())}/open`, { pin });
      setDetail(result); resetDraft();
      setNotice("열람이 확인됐어요. 15분 안에 답변을 제출해 주세요. 시간이 지나면 PIN으로 다시 열어 주세요.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "PIN을 확인해 주세요."); }
    finally { setPin(""); setBusy(false); }
  }

  function attachments(): InquiryAttachment[] {
    if (template === "diet") return [{ type: "diet", card: { title, rationale, meals: diet, note: disclaimer, demo: false } }];
    if (template === "routine") {
      const labels = [...new Set(routine.map((row) => row.day.trim()))];
      return [{ type: "routine", card: { title, note: disclaimer, demo: false,
        days: labels.map((label) => ({ label, exercises: routine.filter((row) => row.day.trim() === label).map((row) => ({
          exerciseId: row.exerciseId, name: exercises.find((exercise) => exercise.id === row.exerciseId)?.name ?? row.exerciseId,
          sets: row.sets, reps: row.reps, restSec: row.restSec,
        })) })) } }];
    }
    return [];
  }

  async function reply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!detail) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await call(`/api/trainer/inquiries/${encodeURIComponent(detail.code)}/reply`, { body, attachments: attachments() });
      setNotice("답변을 등록했어요. 방문자에게 답변 도착 알림이 표시됩니다.");
      setDetail(null); resetDraft();
      await loadList();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "답변 등록을 다시 시도해 주세요."); }
    finally { setBusy(false); }
  }

  return <main className="mx-auto min-h-screen max-w-6xl px-4 py-8 sm:px-8 sm:py-12">
    <Script src="https://telegram.org/js/telegram-web-app.js" strategy="afterInteractive" onReady={() => { void telegramLogin(); }} />
    <header className="mb-8 flex flex-wrap items-start justify-between gap-4 border-b border-white/15 pb-6">
      <div><Link href="/" className="text-sm text-[var(--mg-muted)]">MIND GYM</Link>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">트레이너 상담실</h1>
        <p className="mt-3 max-w-xl text-[var(--mg-muted)]">방문자의 이야기를 읽고, 직접 답변을 전해 주세요.</p></div>
      {session.authenticated && <div className="flex flex-wrap items-center gap-3"><span>{session.displayName ?? session.trainerId ?? "담당자"}</span>
        {session.isAdmin && <Link href="/admin" className="mg-button mg-button-secondary">관리</Link>}
        <Button variant="secondary" disabled={busy} onClick={() => { void logout(); }}>로그아웃</Button></div>}
    </header>
    {error && <p role="alert" className="mb-5 rounded-xl border border-red-300/40 bg-red-400/10 p-4 text-red-100">{error}</p>}
    {notice && <p role="status" className="mb-5 rounded-xl border border-[var(--mg-lime)]/30 p-4">{notice}</p>}
    {!sessionChecked && <p role="status">로그인 상태를 확인하고 있어요.</p>}
    {sessionChecked && !session.authenticated && <GlassPanel className="max-w-lg p-6 sm:p-8">
      <h2 className="text-xl font-semibold">담당자 로그인</h2>
      <p className="mb-6 mt-3 text-sm leading-6 text-[var(--mg-muted)]">텔레그램 알림의 열람 버튼으로 들어오면 등록된 담당자를 확인합니다. 웹에서는 발급받은 트레이너 ID와 비밀번호로 로그인해 주세요.</p>
      <form onSubmit={login} className="grid gap-5">
        <Input label="트레이너 ID" name="trainerId" autoComplete="username" value={trainerId} onChange={(event) => setTrainerId(event.target.value)} required maxLength={100} />
        <Input label="트레이너 비밀번호" name="password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} maxLength={200} />
        <Button type="submit" disabled={busy}>{busy ? "확인 중…" : "상담실 입장"}</Button>
      </form>
    </GlassPanel>}
    {session.authenticated && <div className="grid gap-8 lg:grid-cols-[280px_minmax(0,1fr)]">
      <aside aria-label="담당 접수 목록" className="min-w-0">
        <div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-lg font-semibold">담당 접수</h2>
          <Button variant="ghost" disabled={busy} onClick={() => { void loadList().catch(() => setError("목록을 새로고침하지 못했어요.")); }}>새로고침</Button></div>
        {inquiries.length === 0 ? <p className="text-sm leading-6 text-[var(--mg-muted)]">접수된 문의가 없어요. 알림에서 받은 접수번호를 직접 입력할 수도 있어요.</p>
          : <ul className="divide-y divide-white/15">{inquiries.map((item) => <li key={item.code}>
            <button type="button" disabled={busy} className="w-full rounded-lg px-2 py-4 text-left hover:bg-white/5" onClick={() => { setCode(item.code); setDetail(null); resetDraft(); setNotice(""); }}>
              <span className="block break-all font-medium">{item.code}</span><span className="mt-1 block text-sm text-[var(--mg-muted)]">{categoryLabels[item.category] ?? item.category} · {inquiryStatusLabels[item.status] ?? "답변 대기"}</span>
            </button></li>)}</ul>}
      </aside>
      <section className="min-w-0" aria-label="문의 열람 및 답변">
        <GlassPanel className="p-5 sm:p-7"><h2 className="mb-5 text-xl font-semibold">PIN으로 문의 열기</h2>
          <form onSubmit={open} className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_150px]">
            <Input label="접수번호" name="code" value={code} onChange={(event) => { setCode(event.target.value); setDetail(null); resetDraft(); }} required maxLength={80} autoComplete="off" />
            <Input label="열람 PIN" name="pin" type="password" inputMode="numeric" pattern="[0-9]{4,6}" minLength={4} maxLength={6} value={pin} onChange={(event) => setPin(event.target.value)} required autoComplete="off" />
            <p className="text-sm leading-6 text-[var(--mg-muted)] sm:col-span-2">PIN을 5회 잘못 입력하면 15분 동안 잠깁니다. 관리자 공동 접수는 처음 연 담당자가 30분 동안 처리합니다.</p>
            <Button type="submit" disabled={busy} className="sm:col-span-2">{busy ? "처리 중…" : "내용 열기"}</Button>
          </form>
        </GlassPanel>
        {detail && <section className="mt-8" aria-labelledby="inquiry-detail-title">
          <div className="border-b border-white/15 pb-6"><h2 id="inquiry-detail-title" className="text-xl font-semibold">{categoryLabels[detail.category]} 문의</h2>
            {detail.answerSource === "ai" && <p className="mt-4 rounded-lg border border-[var(--mg-violet)] p-3 text-sm" role="status">AI 작성 답변 · v{detail.answerVersion ?? 1} · {detail.reviewStatus === "reviewed" ? "관리자 검토됨" : detail.reviewStatus === "edited" ? "관리자 수정됨" : detail.reviewStatus === "retracted" ? "철회 후 검토 중" : "관리자 미검토"}{session.isAdmin && <Link className="ml-3 underline underline-offset-4" href="/admin">AI 초안 수정·철회</Link>}</p>}
            {detail.gender && <p className="mt-4 text-sm">성별: {detail.gender === "male" ? "남성" : "여성"}</p>}
            <p className="mt-4 whitespace-pre-wrap break-words leading-8">{detail.content}</p>
            {detail.meta && <dl className="mt-5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
              {Object.entries(detail.meta).filter(([key]) => key !== "trainerId").map(([key, value]) => <InfoField key={key} name={key} value={value} />)}
            </dl>}
            {detail.answer && <div className="mt-5 border-l-2 border-[var(--mg-lime)] pl-4"><h3 className="font-medium">등록한 답변</h3><p className="mt-2 whitespace-pre-wrap leading-7">{detail.answer}</p></div>}
          </div>
          {!["answered", "updated"].includes(detail.status) && <form onSubmit={reply} className="mt-7 grid gap-5">
            <h2 className="text-xl font-semibold">답변 작성</h2>
            <label className="grid gap-2">답변 내용<textarea className="mg-input min-h-40 w-full" value={body} onChange={(event) => setBody(event.target.value)} required minLength={2} maxLength={10000} /></label>
            <label className="grid gap-2">첨부할 설계표<select className="mg-input min-h-12" value={template} onChange={(event) => setTemplate(event.target.value as typeof template)}><option value="none">텍스트 답변</option><option value="diet">식단표</option><option value="routine">루틴표</option></select></label>
            {template !== "none" && <Input label="설계표 제목" value={title} onChange={(event) => setTitle(event.target.value)} required maxLength={100} />}
            {template === "diet" && <><Input label="식단 구성 근거" value={rationale} onChange={(event) => setRationale(event.target.value)} required maxLength={1000} />
              {diet.map((entry, index) => <fieldset key={index} className="grid gap-3 rounded-xl border border-white/15 p-4 sm:grid-cols-2"><legend className="px-2">식단 {index + 1}</legend>
                <label className="grid gap-2">끼니<select className="mg-input" value={entry.meal} onChange={(event) => setDiet((rows) => rows.map((row, i) => i === index ? { ...row, meal: event.target.value as Meal } : row))}>{Object.entries(mealLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
                <Input label="음식" required maxLength={200} value={entry.foodName} onChange={(event) => setDiet((rows) => rows.map((row, i) => i === index ? { ...row, foodName: event.target.value } : row))} />
                {(["kcal", "carbG", "proteinG", "fatG"] as const).map((field) => <Input key={field} label={{ kcal: "열량 (kcal)", carbG: "탄수화물 (g)", proteinG: "단백질 (g)", fatG: "지방 (g)" }[field]} type="number" min={0} max={10000} step="0.1" value={entry[field]} onChange={(event) => setDiet((rows) => rows.map((row, i) => i === index ? { ...row, [field]: Number(event.target.value) } : row))} required />)}
                {diet.length > 1 && <Button variant="ghost" onClick={() => setDiet((rows) => rows.filter((_, i) => i !== index))}>이 식단 삭제</Button>}
              </fieldset>)}
              <Button variant="secondary" disabled={diet.length >= 20} onClick={() => setDiet((rows) => [...rows, { meal: "lunch", foodName: "", kcal: 0, carbG: 0, proteinG: 0, fatG: 0 }])}>끼니 추가</Button>
            </>}
            {template === "routine" && <>{exercises.length === 0 && <p role="status">운동 목록이 준비되지 않았어요. 목록을 확인한 뒤 루틴표를 작성해 주세요.</p>}
              {routine.map((entry, index) => <fieldset key={index} className="grid gap-3 rounded-xl border border-white/15 p-4 sm:grid-cols-2"><legend className="px-2">운동 {index + 1}</legend>
                <Input label="요일 / 일차" value={entry.day} maxLength={100} required onChange={(event) => setRoutine((rows) => rows.map((row, i) => i === index ? { ...row, day: event.target.value } : row))} />
                <label className="grid gap-2">운동<select className="mg-input" required value={entry.exerciseId} onChange={(event) => setRoutine((rows) => rows.map((row, i) => i === index ? { ...row, exerciseId: event.target.value } : row))}><option value="">운동 선택</option>{exercises.map((exercise) => <option key={exercise.id} value={exercise.id}>{exercise.name}</option>)}</select></label>
                <Input label="세트" type="number" min={1} max={20} value={entry.sets} required onChange={(event) => setRoutine((rows) => rows.map((row, i) => i === index ? { ...row, sets: Number(event.target.value) } : row))} />
                <Input label="반복" value={entry.reps} maxLength={50} required onChange={(event) => setRoutine((rows) => rows.map((row, i) => i === index ? { ...row, reps: event.target.value } : row))} />
                <Input label="휴식 (초)" type="number" min={0} max={1800} value={entry.restSec} required onChange={(event) => setRoutine((rows) => rows.map((row, i) => i === index ? { ...row, restSec: Number(event.target.value) } : row))} />
                {routine.length > 1 && <Button variant="ghost" onClick={() => setRoutine((rows) => rows.filter((_, i) => i !== index))}>이 운동 삭제</Button>}
              </fieldset>)}
              <Button variant="secondary" disabled={routine.length >= 30} onClick={() => setRoutine((rows) => [...rows, { day: rows.at(-1)?.day ?? "1일차", exerciseId: "", sets: 3, reps: "8~12회", restSec: 120 }])}>운동 추가</Button>
            </>}
            <p className="text-sm leading-6 text-[var(--mg-muted)]">답변 끝에 “{disclaimer}”가 자동으로 붙습니다.</p>
            <Button type="submit" disabled={busy || (template === "routine" && exercises.length === 0)}>{busy ? "등록 중…" : "답변 등록"}</Button>
          </form>}
        </section>}
      </section>
    </div>}
  </main>;
}

function InfoField({ name, value }: { name: string; value: unknown }) {
  const names: Record<string, string> = { heightCm: "키 (cm)", weightKg: "몸무게 (kg)", experience: "운동 경력", goal: "목표",
    requestType: "요청 종류", availableDaysPerWeek: "주당 가능 일수", availableMinutesPerDay: "하루 가능 시간 (분)",
    eatingHabits: "식습관", dietaryRestrictions: "알레르기 / 식단 제한" };
  if (!names[name]) return null;
  const text = value === "diet_plan" ? "식단 설계" : value === "routine_plan" ? "루틴 설계" : String(value ?? "");
  return <><dt className="text-[var(--mg-muted)]">{names[name]}</dt><dd className="break-words whitespace-pre-wrap">{text}</dd></>;
}

"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  LockKeyhole,
  MessageCircle,
  Send,
} from "lucide-react";
import { Button, Input, Pill } from "@/components/ui/kit";
import { InquiryAttachments } from "./conversation-attachments";
import {
  ClientApiError,
  getKstDate,
  type ClientApi,
  type InquiryCategory,
  type InquiryDetail,
  type InquiryMeta,
  type InquirySummary,
} from "@/lib/client-api";

export const inquiryCategoryLabels: Record<InquiryCategory, string> = {
  exercise: "운동법",
  diet: "식단",
  pain: "통증·부상",
  other: "기타",
  cardio: "유산소·컨디셔닝",
};

const trainerLabels: Record<string, string> = {
  trainer_lower: "하체 트레이너",
  trainer_upper: "상체 트레이너",
  trainer_free: "프리웨이트 트레이너",
  trainer_yoga: "요가·명상 트레이너",
  ai_honeyram: "하니램봇 설계 요청",
  ai_honeyram_holo: "하니램봇 설계 요청",
};
const muted = "text-sm leading-relaxed text-[var(--mg-muted)]";
const box = "rounded-2xl border border-[var(--mg-border)] bg-white/5 p-4";

export interface InquiryUpdate {
  revision: number;
  summary: InquirySummary;
}

export interface InquiryPanelProps {
  api: ClientApi;
  initialCategory?: InquiryCategory;
  initialTrainerId?: string;
  initialContent?: string;
  initialMeta?: InquiryMeta;
  latestUpdate?: InquiryUpdate;
  latestUpdates?: readonly InquiryUpdate[];
  onNavigateToEquipment?: (exerciseId: string) => void;
  onChanged?: () => void;
}

export function InquiryPanel(props: InquiryPanelProps) {
  return (
    <InquirySession
      key={`${props.initialCategory ?? "list"}:${props.initialTrainerId ?? ""}:${props.initialContent ?? ""}:${JSON.stringify(props.initialMeta ?? {})}`}
      {...props}
    />
  );
}

function InquirySession({
  api,
  initialCategory,
  initialTrainerId = "trainer_free",
  initialContent = "",
  initialMeta,
  latestUpdate,
  latestUpdates,
  onNavigateToEquipment,
  onChanged,
}: InquiryPanelProps) {
  const [view, setView] = useState<"list" | "compose" | "receipt" | "open">(
    initialCategory || initialContent || initialMeta?.requestType
      ? "compose"
      : "list",
  );
  const [step, setStep] = useState<1 | 2>(1);
  const [category, setCategory] = useState<InquiryCategory>(
    initialCategory ??
      (initialMeta?.requestType === "diet_plan" ? "diet" : "exercise"),
  );
  const [content, setContent] = useState(initialContent);
  const [height, setHeight] = useState(initialMeta?.heightCm?.toString() ?? "");
  const [weight, setWeight] = useState(initialMeta?.weightKg?.toString() ?? "");
  const [experience, setExperience] = useState(initialMeta?.experience ?? "");
  const [goal, setGoal] = useState(initialMeta?.goal ?? "");
  const [availableDays, setAvailableDays] = useState(
    initialMeta?.availableDaysPerWeek?.toString() ?? "",
  );
  const [eatingHabits, setEatingHabits] = useState(
    initialMeta?.eatingHabits ?? "",
  );
  const [availableMinutes, setAvailableMinutes] = useState(
    initialMeta?.availableMinutesPerDay?.toString() ?? "",
  );
  const [dietaryRestrictions, setDietaryRestrictions] = useState(
    initialMeta?.dietaryRestrictions ?? "",
  );
  const [requestType, setRequestType] = useState(
    initialMeta?.requestType ??
      (["ai_honeyram", "ai_honeyram_holo"].includes(initialTrainerId)
        ? initialCategory === "diet"
          ? "diet_plan"
          : initialCategory === "exercise"
            ? "routine_plan"
            : undefined
        : undefined),
  );
  const [answerMethod, setAnswerMethod] = useState<"ai" | "human">("ai");
  const [aiConsent, setAiConsent] = useState(false);
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [items, setItems] = useState<InquirySummary[]>([]);
  const [selected, setSelected] = useState<InquirySummary | null>(null);
  const [detail, setDetail] = useState<InquiryDetail | null>(null);
  const [readCodes, setReadCodes] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [listError, setListError] = useState("");
  const [updateNotice, setUpdateNotice] = useState("");
  const [processedRevisions, setProcessedRevisions] = useState(
    () => new Map<string, number>(),
  );
  const [attempts, setAttempts] = useState<number | null>(null);
  const [lockedUntil, setLockedUntil] = useState<string | null>(null);
  const [clock, setClock] = useState(0);
  const [availability, setAvailability] = useState<Awaited<
    ReturnType<ClientApi["inquiries"]["availability"]>
  > | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const lastUpdateRevisions = useRef(new Map<string, number>());
  const updateEpoch = useRef(0);
  const updatesByCode = useRef(
    new Map<string, { epoch: number; summary: InquirySummary }>(),
  );
  const formId = useId();
  const lockedFor = lockedUntil
    ? Math.max(0, Math.ceil((Date.parse(lockedUntil) - clock) / 1000))
    : 0;
  const unreadCount = items.filter(
    (item) =>
      isPublishedAnswer(item) &&
      !readCodes.includes(`${item.code}:${item.answerVersion ?? 1}`),
  ).length;
  const isHoneyramFlow =
    category !== "cardio" &&
    (["ai_honeyram", "ai_honeyram_holo"].includes(initialTrainerId) ||
      ["ai_honeyram", "ai_honeyram_holo"].includes(
        initialMeta?.trainerId ?? "",
      ));
  const recipientId =
    category === "pain"
      ? "trainer_free"
      : isHoneyramFlow
        ? "ai_honeyram"
        : category === "cardio"
          ? "trainer_free"
          : initialTrainerId;
  const honeyramItems = items.filter((item) =>
    ["ai_honeyram", "ai_honeyram_holo"].includes(item.trainerId),
  );
  const todayCount = honeyramItems.filter(
    (item) => getKstDate(new Date(item.createdAt)) === getKstDate(),
  ).length;
  const waitingCount = honeyramItems.filter(
    (item) => !isPublishedAnswer(item),
  ).length;
  const quotaReached =
    recipientId === "ai_honeyram" && (todayCount >= 2 || waitingCount >= 3);
  const quotaUnavailable =
    recipientId === "ai_honeyram" && (loading || Boolean(listError));
  const honeyramCategory = requestType ?? category;
  const requestsAi = recipientId === "ai_honeyram" && answerMethod === "ai";
  const answerPublished = Boolean(detail && isPublishedAnswer(detail));
  const answerVisible =
    answerPublished &&
    (detail?.answerSource !== "ai" || Boolean(detail.disclaimer));

  useEffect(() => {
    let active = true;
    const startedAtEpoch = updateEpoch.current;
    api.inquiries.mine().then(
      (data) => {
        if (!active) return;
        setItems(
          mergeInquiryUpdates(data, updatesByCode.current, startedAtEpoch),
        );
        setLoading(false);
      },
      (cause: unknown) => {
        if (!active) return;
        setListError(errorMessage(cause));
        setLoading(false);
      },
    );
    return () => {
      active = false;
    };
  }, [api]);

  // Adjust prop-derived UI before commit, so a retraction cannot paint stale details.
  const unseenUpdates = unseenInquiryUpdates(
    latestUpdates,
    latestUpdate,
    processedRevisions,
  );
  if (unseenUpdates.length > 0) {
    const revisions = new Map(processedRevisions);
    for (const update of unseenUpdates) {
      revisions.set(update.summary.code, update.revision);
    }
    setProcessedRevisions(revisions);
    setItems((current) =>
      unseenUpdates.reduce(
        (items, update) =>
          upsertInquirySummary(items, inquirySummaryOnly(update.summary)),
        current,
      ),
    );
    const selectedUpdate = unseenUpdates.find(
      (update) => update.summary.code === selected?.code,
    );
    if (selectedUpdate) {
      const summary = inquirySummaryOnly(selectedUpdate.summary);
      setSelected(summary);
      setDetail(null);
      if (view === "open") {
        setPin("");
        setError("");
        setUpdateNotice(
          summary.reviewStatus === "retracted" ||
            ["revoked", "reviewing"].includes(summary.status)
            ? "답변을 검토하고 있어요. 이전 답변은 숨겼어요."
            : "문의 상태가 바뀌었어요. PIN으로 다시 확인해 주세요.",
        );
      }
    }
  }

  // Commit request epochs before pending promises can publish an older result.
  useLayoutEffect(() => {
    for (const update of unseenInquiryUpdates(
      latestUpdates,
      latestUpdate,
      lastUpdateRevisions.current,
    )) {
      const summary = inquirySummaryOnly(update.summary);
      lastUpdateRevisions.current.set(summary.code, update.revision);
      const epoch = ++updateEpoch.current;
      updatesByCode.current.set(summary.code, { epoch, summary });
    }
  }, [latestUpdate, latestUpdates]);

  useEffect(() => {
    if (!isHoneyramFlow) return;
    let active = true;
    api.inquiries.availability().then(
      (status) => {
        if (active) setAvailability(status);
      },
      () => {
        if (active) setAvailability(null);
      },
    );
    return () => {
      active = false;
    };
  }, [api, isHoneyramFlow]);

  useEffect(() => {
    if (!lockedUntil) return;
    const timer = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [lockedUntil]);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [view, step, detail]);

  async function refresh() {
    const startedAtEpoch = updateEpoch.current;
    setLoading(true);
    setListError("");
    try {
      const data = await api.inquiries.mine();
      setItems(
        mergeInquiryUpdates(data, updatesByCode.current, startedAtEpoch),
      );
      onChanged?.();
    } catch (cause) {
      setListError(errorMessage(cause));
    } finally {
      setLoading(false);
    }
  }

  function selectInquiry(item: InquirySummary) {
    setSelected(item);
    setDetail(null);
    setPin("");
    setError("");
    setUpdateNotice("");
    setAttempts(null);
    setLockedUntil(null);
    setView("open");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (quotaReached || quotaUnavailable) {
      setError(
        quotaReached
          ? "접수 한도에 도달했어요. 오늘 접수와 답변 대기 건수를 확인해 주세요."
          : "접수 한도를 확인한 뒤 다시 시도해 주세요.",
      );
      return;
    }
    if (content.trim().length < 10 || content.trim().length > 2000) {
      setError("문의 내용은 10~2,000자로 적어 주세요.");
      return;
    }
    if (requestsAi && !aiConsent) {
      setError(
        "AI 답변을 요청하려면 외부 AI 처리에 따로 동의해 주세요. 동의하지 않으면 '관리자가 직접 답변'을 선택할 수 있어요.",
      );
      return;
    }
    if (step === 1) {
      setStep(2);
      return;
    }
    if (!/^\d{4,6}$/.test(pin)) {
      setError("열람 PIN은 숫자 4~6자리로 정해 주세요.");
      return;
    }
    if (pin !== confirmPin) {
      setError("두 PIN이 같지 않아요. 다시 확인해 주세요.");
      return;
    }
    const meta: InquiryMeta = {
      trainerId: recipientId,
      ...(requestType ? { requestType } : {}),
      ...(height ? { heightCm: Number(height) } : {}),
      ...(weight ? { weightKg: Number(weight) } : {}),
      ...(experience.trim() ? { experience: experience.trim() } : {}),
      ...(goal.trim() ? { goal: goal.trim() } : {}),
      ...(availableDays ? { availableDaysPerWeek: Number(availableDays) } : {}),
      ...(availableMinutes
        ? { availableMinutesPerDay: Number(availableMinutes) }
        : {}),
      ...(eatingHabits.trim() ? { eatingHabits: eatingHabits.trim() } : {}),
      ...(dietaryRestrictions.trim()
        ? { dietaryRestrictions: dietaryRestrictions.trim() }
        : {}),
    };
    setPending(true);
    try {
      const receipt = await api.inquiries.create({
        category,
        content: content.trim(),
        meta,
        pin,
        aiConsent: requestsAi && aiConsent,
      });
      setSelected(receipt);
      setItems((previous) => [
        receipt,
        ...previous.filter((item) => item.code !== receipt.code),
      ]);
      setPin("");
      setConfirmPin("");
      setView("receipt");
      onChanged?.();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setPending(false);
    }
  }

  async function openInquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || lockedFor > 0 || pending) return;
    const code = selected.code;
    const startedAtEpoch = updatesByCode.current.get(code)?.epoch ?? 0;
    const isCurrent = () =>
      (updatesByCode.current.get(code)?.epoch ?? 0) === startedAtEpoch;
    setError("");
    setPending(true);
    try {
      const opened = await api.inquiries.open({ code, pin });
      if (!isCurrent()) return;
      setDetail(opened);
      setUpdateNotice("");
      setPin("");
      setAttempts(null);
      setLockedUntil(null);
      setReadCodes((codes) => [
        ...new Set([...codes, `${opened.code}:${opened.answerVersion ?? 1}`]),
      ]);
      onChanged?.();
    } catch (cause) {
      if (!isCurrent()) return;
      if (cause instanceof ClientApiError) {
        setAttempts(cause.attemptsRemaining ?? null);
        setLockedUntil(cause.lockedUntil ?? null);
        setClock(Date.now());
      }
      setPin("");
      setError(errorMessage(cause));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid min-w-0 gap-5" data-testid="inquiry-panel">
      <p className={muted}>
        {api.demo
          ? "이 브라우저에 저장되는 체험이에요. 외부 AI 서비스나 실제 담당자에게 전송되지 않으니 예시 내용으로 이용해 주세요."
          : "남긴 문의는 열람 PIN으로 확인할 수 있어요. 필요한 정보만 적어 주세요."}
      </p>

      {view === "list" && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3
              ref={heading}
              tabIndex={-1}
              className="text-xl font-semibold outline-none"
            >
              내 문의함
            </h3>
            {unreadCount > 0 && (
              <Pill>
                <MessageCircle size={15} aria-hidden /> 답변 도착 {unreadCount}
              </Pill>
            )}
          </div>
          <Button
            onClick={() => {
              setView("compose");
              setStep(1);
              setError("");
              setPin("");
              setConfirmPin("");
            }}
          >
            <Send size={17} aria-hidden /> 새 문의 작성
          </Button>
          {loading && (
            <p role="status" className={muted}>
              문의 목록을 불러오고 있어요.
            </p>
          )}
          {listError && (
            <p role="alert" className="text-sm text-[#ffada6]">
              {listError}
            </p>
          )}
          {!loading && !listError && items.length === 0 && (
            <div className={box}>
              <p>아직 접수한 문의가 없어요.</p>
              <p className={`${muted} mt-2`}>
                작은 궁금증부터 편하게 남겨 보세요.
              </p>
            </div>
          )}
          <ul className="grid gap-3" aria-label="내 문의 목록">
            {items.map((item) => (
              <li key={item.code} className={box}>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold">
                    {inquiryCategoryLabels[item.category]}
                  </span>
                  <Pill>
                    {inquiryStatusLabel(item)}
                    {item.demo ? " · 체험" : ""}
                  </Pill>
                </div>
                <p className="break-all font-mono text-sm">{item.code}</p>
                <p className={`${muted} mt-2`}>
                  {trainerLabels[item.trainerId] ?? "담당 트레이너"} ·{" "}
                  {formatDate(item.createdAt)}
                </p>
                {isPublishedAnswer(item) &&
                  !readCodes.includes(
                    `${item.code}:${item.answerVersion ?? 1}`,
                  ) && (
                    <p className="mt-3 rounded-xl bg-[var(--mg-violet)]/15 p-3 text-sm">
                      <MessageCircle
                        className="mr-2 inline"
                        size={16}
                        aria-hidden
                      />{" "}
                      {item.status === "updated" ||
                      (item.answerVersion ?? 1) > 1
                        ? "답변이 업데이트됐어요!"
                        : "답변이 도착했어요!"}{" "}
                      PIN으로 확인해 주세요.{" "}
                      {item.demo && (
                        <span className="text-[var(--mg-muted)]">
                          (체험 답변)
                        </span>
                      )}
                    </p>
                  )}
                <Button
                  variant="secondary"
                  className="mt-3 w-full"
                  onClick={() => selectInquiry(item)}
                >
                  <LockKeyhole size={16} aria-hidden /> PIN으로 열기{" "}
                  <span className="sr-only">{item.code}</span>
                </Button>
              </li>
            ))}
          </ul>
          <Button variant="ghost" onClick={refresh} disabled={loading}>
            문의 목록 새로고침
          </Button>
        </>
      )}

      {view === "compose" && (
        <form onSubmit={submit} className="grid gap-5" aria-label="고민 접수">
          {isHoneyramFlow && (
            <p className="rounded-xl border border-[var(--mg-border)] bg-white/5 p-3 text-sm leading-relaxed">
              흉통·어지럼·급성 통증 등 응급 증상은 119/병원
            </p>
          )}
          <div className="flex items-center justify-between gap-2">
            <h3
              ref={heading}
              tabIndex={-1}
              className="text-xl font-semibold outline-none"
            >
              {requestType === "diet_plan"
                ? "식단 설계 요청"
                : requestType === "routine_plan"
                  ? "루틴 설계 요청"
                  : "편하게 이야기해 주세요"}
            </h3>
            <span className={muted}>{step} / 2</span>
          </div>
          <div className="rounded-2xl rounded-tl-sm bg-[var(--mg-violet)]/15 p-4">
            <p className="mb-2 text-xs font-semibold text-[var(--mg-muted)]">
              {trainerLabels[recipientId] ?? "담당 트레이너"} · 접수 안내
            </p>
            <p>
              {step === 1
                ? "어떤 고민이 있으세요? 궁금한 점을 천천히 적어 주세요."
                : "문의 내용과 답변을 열 때 쓸 PIN을 정해 주세요."}
            </p>
          </div>
          {isHoneyramFlow && (
            <div className={box}>
              <p className="text-sm font-medium">
                하니램봇 접수 한도 · 하루 2건 / 답변 대기 최대 3건
              </p>
              <p className={`${muted} mt-1`} role="status">
                {loading
                  ? "접수 현황을 확인하고 있어요."
                  : `오늘 ${todayCount}/2건 · 답변 대기 ${waitingCount}/3건 (한국 시간 기준)`}
              </p>
              {quotaReached && (
                <p className={`${muted} mt-2`}>
                  접수 한도에 도달했어요. 내 문의에서 답변 상태를 확인해 주세요.
                </p>
              )}
              {listError && (
                <>
                  <p className={`${muted} mt-2`}>
                    접수 현황을 확인하지 못했어요. {listError}
                  </p>
                  <Button
                    variant="secondary"
                    onClick={refresh}
                    disabled={loading}
                  >
                    접수 현황 다시 확인
                  </Button>
                </>
              )}
              {category === "pain" && (
                <p className={`${muted} mt-2`}>
                  통증/부상 문의는 프리웨이트 트레이너에게 직접 접수돼요.
                </p>
              )}
            </div>
          )}
          {step === 1 ? (
            <>
              <label className="mg-field" htmlFor={`${formId}-category`}>
                <span>문의 분류</span>
                <select
                  id={`${formId}-category`}
                  className="mg-input"
                  value={isHoneyramFlow ? honeyramCategory : category}
                  onChange={(event) => {
                    const value = event.target.value;
                    if (
                      isHoneyramFlow &&
                      (value === "diet_plan" || value === "routine_plan")
                    ) {
                      setRequestType(value);
                      setCategory(value === "diet_plan" ? "diet" : "exercise");
                    } else {
                      setRequestType(undefined);
                      setCategory(value as InquiryCategory);
                    }
                  }}
                >
                  {Object.entries(
                    isHoneyramFlow
                      ? {
                          diet_plan: "식단 설계",
                          routine_plan: "루틴 설계",
                          exercise: "기구 사용법",
                          pain: "통증/부상",
                          other: "기타",
                        }
                      : inquiryCategoryLabels,
                  ).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="mg-field" htmlFor={`${formId}-content`}>
                <span>
                  문의 내용{" "}
                  <span className="text-[var(--mg-muted)]">(필수)</span>
                </span>
                <textarea
                  id={`${formId}-content`}
                  className="mg-input min-h-36 resize-y"
                  rows={5}
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                  minLength={10}
                  maxLength={2000}
                  required
                  placeholder="운동을 처음 시작할 때 궁금했던 점을 적어 주세요."
                  aria-describedby={`${formId}-count`}
                />
              </label>
              <p id={`${formId}-count`} className={muted}>
                10~2,000자 · 현재 {content.length}자
              </p>
              <details
                open={Boolean(requestType)}
                className="rounded-xl border border-[var(--mg-border)] px-3"
              >
                <summary className="flex min-h-11 cursor-pointer items-center font-medium">
                  {requestType
                    ? "설계에 참고할 정보 (선택)"
                    : "선택 정보 더하기"}
                </summary>
                <div className="grid gap-4 pb-4 pt-2">
                  <p className={muted}>
                    비워 두어도 접수할 수 있어요.{" "}
                    {api.demo && "체험에는 예시 정보를 입력해 주세요."}
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      label="키 (cm, 선택)"
                      type="number"
                      min={1}
                      max={300}
                      step="0.1"
                      value={height}
                      onChange={(event) => setHeight(event.target.value)}
                    />
                    <Input
                      label="몸무게 (kg, 선택)"
                      type="number"
                      min={1}
                      max={500}
                      step="0.1"
                      value={weight}
                      onChange={(event) => setWeight(event.target.value)}
                    />
                  </div>
                  <Input
                    label="운동 경력 (선택)"
                    value={experience}
                    onChange={(event) => setExperience(event.target.value)}
                    maxLength={200}
                    placeholder="예: 처음 시작해요"
                  />
                  <Input
                    label="목표 (선택)"
                    value={goal}
                    onChange={(event) => setGoal(event.target.value)}
                    maxLength={300}
                    placeholder="예: 꾸준히 운동하는 습관"
                  />
                  <label
                    className="mg-field"
                    htmlFor={`${formId}-available-days`}
                  >
                    <span>주당 운동 가능한 일수 (선택)</span>
                    <select
                      id={`${formId}-available-days`}
                      className="mg-input"
                      value={availableDays}
                      onChange={(event) => setAvailableDays(event.target.value)}
                    >
                      <option value="">아직 정하지 않았어요</option>
                      {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                        <option key={day} value={day}>
                          주 {day}일
                        </option>
                      ))}
                    </select>
                  </label>
                  <Input
                    label="하루 운동 가능한 시간 (분, 선택)"
                    type="number"
                    min={1}
                    max={1440}
                    step={1}
                    value={availableMinutes}
                    onChange={(event) =>
                      setAvailableMinutes(event.target.value)
                    }
                  />
                  <label
                    className="mg-field"
                    htmlFor={`${formId}-eating-habits`}
                  >
                    <span>평소 식습관 (선택)</span>
                    <textarea
                      id={`${formId}-eating-habits`}
                      className="mg-input min-h-24 resize-y"
                      rows={3}
                      maxLength={1000}
                      value={eatingHabits}
                      onChange={(event) => setEatingHabits(event.target.value)}
                      placeholder="예: 아침은 간단히, 점심은 구내식당을 이용해요."
                    />
                  </label>
                  <label
                    className="mg-field"
                    htmlFor={`${formId}-dietary-restrictions`}
                  >
                    <span>알레르기·식사 제한 (선택)</span>
                    <textarea
                      id={`${formId}-dietary-restrictions`}
                      className="mg-input min-h-24 resize-y"
                      rows={3}
                      maxLength={1000}
                      value={dietaryRestrictions}
                      onChange={(event) =>
                        setDietaryRestrictions(event.target.value)
                      }
                      placeholder="식단을 준비할 때 참고할 내용을 적어 주세요."
                    />
                  </label>
                </div>
              </details>
              {isHoneyramFlow && category !== "pain" && (
                <fieldset className="grid gap-3 rounded-2xl border border-[var(--mg-border)] p-4">
                  <legend className="px-1 font-semibold">답변 방식</legend>
                  <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-[var(--mg-border)] px-3 py-2">
                    <input
                      type="radio"
                      name={`${formId}-answer-method`}
                      checked={answerMethod === "ai"}
                      onChange={() => {
                        setAnswerMethod("ai");
                        setError("");
                      }}
                      className="h-5 w-5 shrink-0 accent-[var(--mg-violet)]"
                    />
                    <span>AI 답변 요청</span>
                  </label>
                  <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-[var(--mg-border)] px-3 py-2">
                    <input
                      type="radio"
                      name={`${formId}-answer-method`}
                      checked={answerMethod === "human"}
                      onChange={() => {
                        setAnswerMethod("human");
                        setAiConsent(false);
                        setError("");
                      }}
                      className="h-5 w-5 shrink-0 accent-[var(--mg-violet)]"
                    />
                    <span>관리자가 직접 답변</span>
                  </label>
                  {answerMethod === "ai" ? (
                    <div className="grid gap-2">
                      <label className="flex min-h-12 cursor-pointer items-start gap-3 py-3">
                        <input
                          type="checkbox"
                          checked={aiConsent}
                          onChange={(event) => {
                            setAiConsent(event.target.checked);
                            setError("");
                          }}
                          aria-required="true"
                          aria-describedby={`${formId}-ai-consent-description`}
                          className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--mg-violet)]"
                        />
                        <span className="text-sm font-semibold">
                          외부 AI 처리에 동의합니다 (필수)
                        </span>
                      </label>
                      <p
                        className={muted}
                        id={`${formId}-ai-consent-description`}
                      >
                        [필수] 입력한 고민 내용과 선택 입력(키·몸무게·운동
                        경력·목표·식사 제약 등 건강 정보 포함)이 답변 작성을
                        위해 외부 AI 서비스(해외 사업자 포함)로 전송·처리되는 데
                        동의합니다. 처리 항목·수탁자·국가·보유 기간은 개인정보
                        처리방침에서 확인할 수 있어요. 동의하지 않으면 관리자가
                        직접 답변하는 방식으로 접수할 수 있어요.
                      </p>
                    </div>
                  ) : (
                    <p className={muted}>
                      외부 AI 처리 동의 없이 관리자에게 접수해요. AI 답변 작업은
                      만들지 않아요.
                    </p>
                  )}
                  <Link
                    href="/privacy"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-11 items-center text-sm underline decoration-[var(--mg-muted)] underline-offset-4"
                  >
                    개인정보 처리방침<span className="sr-only"> (새 창)</span>
                  </Link>
                </fieldset>
              )}
            </>
          ) : (
            <>
              <div className={box}>
                {isHoneyramFlow && (
                  <p className="mb-3 text-sm font-semibold">
                    {requestsAi
                      ? "AI 답변 요청 · 외부 AI 처리 동의함"
                      : "관리자가 직접 답변 · 외부 AI 처리 동의 없음"}
                  </p>
                )}
                <p className="mb-2 text-sm font-semibold">
                  {inquiryCategoryLabels[category]} 문의
                </p>
                <p className="max-h-40 overflow-auto whitespace-pre-wrap break-words text-sm leading-relaxed">
                  {content}
                </p>
              </div>
              <Input
                label="열람 PIN"
                type="password"
                inputMode="numeric"
                autoComplete="off"
                pattern="[0-9]{4,6}"
                minLength={4}
                maxLength={6}
                required
                value={pin}
                onChange={(event) =>
                  setPin(event.target.value.replace(/\D/g, "").slice(0, 6))
                }
                hint="숫자 4~6자리 · 로그인 비밀번호와 달라요."
              />
              <Input
                label="열람 PIN 확인"
                type="password"
                inputMode="numeric"
                autoComplete="off"
                pattern="[0-9]{4,6}"
                minLength={4}
                maxLength={6}
                required
                value={confirmPin}
                onChange={(event) =>
                  setConfirmPin(
                    event.target.value.replace(/\D/g, "").slice(0, 6),
                  )
                }
              />
              <p className={muted}>
                PIN은 이 문의의 내용과 답변을 열 때 필요해요. 5회 틀리면 15분
                동안 잠깁니다.
              </p>
            </>
          )}
          {error && (
            <p role="alert" className="text-sm text-[#ffada6]">
              {error}
            </p>
          )}
          <Button
            type="submit"
            disabled={pending || quotaReached || quotaUnavailable}
          >
            {pending
              ? "접수하고 있어요…"
              : step === 1
                ? "PIN 설정으로 계속"
                : api.demo
                  ? "체험 문의 접수하기"
                  : "문의 접수하기"}
          </Button>
          <Button
            variant="ghost"
            disabled={pending}
            onClick={() => {
              setError("");
              if (step === 2) setStep(1);
              else setView("list");
            }}
          >
            <ArrowLeft size={16} aria-hidden />{" "}
            {step === 2 ? "내용 수정하기" : "내 문의로 돌아가기"}
          </Button>
        </form>
      )}

      {view === "receipt" && selected && (
        <div className="grid gap-5">
          <Check size={32} className="text-[var(--mg-lime)]" aria-hidden />
          <h3
            ref={heading}
            tabIndex={-1}
            className="text-xl font-semibold outline-none"
          >
            문의가 접수됐어요
          </h3>
          <div className={box}>
            <p className={muted}>접수번호</p>
            <p
              className="mt-2 break-all font-mono text-lg"
              data-testid="inquiry-receipt-code"
            >
              {selected.code}
            </p>
          </div>
          {selected.trainerId === "ai_honeyram" && (
            <p className="text-sm leading-relaxed">
              접수 완료! 접수번호 {selected.code}.{" "}
              {!isPublishedAnswer(selected)
                ? selected.aiConsent
                  ? availability?.status === "online" &&
                    selected.status === "writing"
                    ? "AI가 답변을 작성 중이에요(보통 1시간 안). "
                    : "답변 준비 중(대기열). AI 답변은 보통 1시간 안에 준비되지만, 지금은 대기열이 있어 더 걸릴 수 있어요. "
                  : "관리자 선생님이 직접 읽고 답해 드려요(시간이 좀 걸릴 수 있어요). "
                : "답변이 도착했어요! "}
              답변이 오면 제 머리 위에 &apos;답변 도착!&apos;이 떠요 — 열람
              비밀번호(PIN)를 꼭 기억해 주세요 🤖
            </p>
          )}
          <p className={muted}>
            답변 상태는 내 문의에서 확인할 수 있어요.{" "}
            {selected.demo &&
              "이 접수는 체험용이며 실제 메시지를 보내지는 않아요."}
          </p>
          <p
            className="rounded-xl bg-[var(--mg-violet)]/15 p-3 text-sm"
            role="status"
          >
            {inquiryStatusLabel(selected)}
            {selected.demo ? " · 체험 상태" : ""} · 목록에서 상태를 확인할 수
            있어요.
          </p>
          <Button onClick={() => selectInquiry(selected)}>
            <LockKeyhole size={17} aria-hidden /> PIN으로 열기
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              setView("list");
              void refresh();
            }}
          >
            내 문의 목록
          </Button>
        </div>
      )}

      {view === "open" && selected && (
        <div className="grid gap-5">
          <h3
            ref={heading}
            tabIndex={-1}
            className="text-xl font-semibold outline-none"
          >
            {detail ? "문의와 답변" : "PIN으로 문의 열기"}
          </h3>
          <p className="break-all font-mono text-sm">{selected.code}</p>
          {updateNotice && (
            <p role="status" className={muted}>
              {updateNotice}
            </p>
          )}
          {!detail ? (
            <form
              onSubmit={openInquiry}
              className="grid gap-4"
              aria-label="문의 PIN 열람"
            >
              <p className={muted}>
                접수할 때 정한 PIN을 입력해 주세요. 확인 전에는 내용과 답변을
                표시하지 않아요.
              </p>
              <Input
                label="문의 열람 PIN"
                type="password"
                inputMode="numeric"
                autoComplete="off"
                pattern="[0-9]{4,6}"
                minLength={4}
                maxLength={6}
                required
                disabled={pending || lockedFor > 0}
                value={pin}
                onChange={(event) =>
                  setPin(event.target.value.replace(/\D/g, "").slice(0, 6))
                }
              />
              {error && (
                <p role="alert" className="text-sm text-[#ffada6]">
                  {error}
                </p>
              )}
              {attempts !== null && lockedFor === 0 && !lockedUntil && (
                <p className={muted}>
                  남은 시도 {attempts}회 · 5회 실패하면 15분 잠겨요.
                </p>
              )}
              {lockedUntil && lockedFor === 0 && (
                <p role="status" className={muted}>
                  잠금 시간이 지났어요. PIN을 다시 입력할 수 있어요.
                </p>
              )}
              {lockedFor > 0 && (
                <div className={box}>
                  <p className="font-semibold">
                    <LockKeyhole
                      className="mr-2 inline"
                      size={17}
                      aria-hidden
                    />{" "}
                    잠시 잠겼어요
                  </p>
                  <p className={`${muted} mt-2`}>
                    5회 입력이 맞지 않아 열람을 잠갔어요. 약{" "}
                    {Math.ceil(lockedFor / 60)}분 뒤 다시 시도해 주세요.
                  </p>
                  <p className={`${muted} mt-2`}>
                    해제 예정: {formatDate(lockedUntil!)}
                  </p>
                </div>
              )}
              <Button type="submit" disabled={pending || lockedFor > 0}>
                {pending
                  ? "PIN 확인 중…"
                  : lockedFor > 0
                    ? "잠금 해제를 기다려 주세요"
                    : "내용과 답변 열기"}
              </Button>
            </form>
          ) : (
            <>
              <div className={box}>
                <h4 className="mb-3 font-semibold">내가 남긴 문의</h4>
                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                  {detail.content}
                </p>
              </div>
              {detail.meta && (
                <details className={box}>
                  <summary className="flex min-h-11 cursor-pointer items-center font-semibold">
                    함께 남긴 정보
                  </summary>
                  <dl className="mt-3 grid gap-3 text-sm">
                    {detail.meta.requestType && (
                      <div>
                        <dt className="text-[var(--mg-muted)]">요청 유형</dt>
                        <dd>
                          {detail.meta.requestType === "diet_plan"
                            ? "식단 설계"
                            : "운동 루틴 설계"}
                        </dd>
                      </div>
                    )}
                    {detail.meta.goal && (
                      <div>
                        <dt className="text-[var(--mg-muted)]">목표</dt>
                        <dd className="whitespace-pre-wrap break-words">
                          {detail.meta.goal}
                        </dd>
                      </div>
                    )}
                    {detail.meta.heightCm && (
                      <div>
                        <dt className="text-[var(--mg-muted)]">키</dt>
                        <dd>{detail.meta.heightCm} cm</dd>
                      </div>
                    )}
                    {detail.meta.weightKg && (
                      <div>
                        <dt className="text-[var(--mg-muted)]">몸무게</dt>
                        <dd>{detail.meta.weightKg} kg</dd>
                      </div>
                    )}
                    {detail.meta.experience && (
                      <div>
                        <dt className="text-[var(--mg-muted)]">운동 경력</dt>
                        <dd className="whitespace-pre-wrap break-words">
                          {detail.meta.experience}
                        </dd>
                      </div>
                    )}
                    {detail.meta.availableDaysPerWeek && (
                      <div>
                        <dt className="text-[var(--mg-muted)]">
                          운동 가능한 일수
                        </dt>
                        <dd>주 {detail.meta.availableDaysPerWeek}일</dd>
                      </div>
                    )}
                    {detail.meta.eatingHabits && (
                      <div>
                        <dt className="text-[var(--mg-muted)]">평소 식습관</dt>
                        <dd className="whitespace-pre-wrap break-words">
                          {detail.meta.eatingHabits}
                        </dd>
                      </div>
                    )}
                    {detail.meta.availableMinutesPerDay && (
                      <div>
                        <dt className="text-[var(--mg-muted)]">
                          하루 운동 가능한 시간
                        </dt>
                        <dd>{detail.meta.availableMinutesPerDay}분</dd>
                      </div>
                    )}
                    {detail.meta.dietaryRestrictions && (
                      <div>
                        <dt className="text-[var(--mg-muted)]">
                          알레르기·식사 제한
                        </dt>
                        <dd className="whitespace-pre-wrap break-words">
                          {detail.meta.dietaryRestrictions}
                        </dd>
                      </div>
                    )}
                  </dl>
                </details>
              )}
              <div className="rounded-2xl rounded-tl-sm border border-[var(--mg-border)] bg-[var(--mg-violet)]/15 p-4">
                {answerPublished && detail.answerSource === "ai" && (
                  <p
                    data-testid="inquiry-answer-badge"
                    className="mb-3 rounded-xl border border-[var(--mg-border)] px-3 py-2 text-sm leading-relaxed"
                  >
                    🤖 AI 작성 답변 ·{" "}
                    {detail.answeredAt
                      ? formatDate(detail.answeredAt)
                      : "작성 시각 확인 중"}{" "}
                    · 관리자 검토{" "}
                    {detail.reviewStatus === "reviewed" ||
                    detail.reviewStatus === "edited"
                      ? `검토됨${detail.reviewerName ? ` · ${detail.reviewerName}` : ""}`
                      : "미검토"}
                  </p>
                )}
                <h4 className="mb-3 flex items-center gap-2 font-semibold">
                  <MessageCircle size={17} aria-hidden />{" "}
                  {answerVisible
                    ? detail.status === "updated" ||
                      (detail.answerVersion ?? 1) > 1
                      ? `답변 업데이트됨 · v${detail.answerVersion ?? 2}`
                      : detail.demo
                        ? "체험 답변"
                        : detail.answerSource === "ai"
                          ? "하니램봇의 답변"
                          : "담당자의 답변"
                    : inquiryStatusLabel(detail)}
                </h4>
                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                  {answerVisible
                    ? (detail.answer ?? "아래 첨부 표를 확인해 주세요.")
                    : answerPublished && detail.answerSource === "ai"
                      ? "AI 답변의 안내 문구를 확인하지 못했어요. 잠시 후 다시 열어 주세요."
                      : detail.status === "reviewing" ||
                          detail.status === "revoked" ||
                          detail.reviewStatus === "retracted"
                        ? "답변을 다시 검토하고 있어요. 검토가 끝날 때까지 이전 답변과 첨부 표는 표시하지 않아요."
                        : detail.status === "writing"
                          ? "AI가 답변을 준비하고 있어요. 답변이 도착하면 목록에서 알려 드려요."
                          : detail.status === "queued"
                            ? "답변 준비 중(대기열). 접수한 순서대로 답변을 준비해요."
                            : detail.status === "needs_human"
                              ? "관리자가 직접 답변을 준비하고 있어요. 답변이 도착하면 알려 드려요."
                              : "아직 답변을 기다리고 있어요. 문의 목록에서 답변 상태를 확인해 주세요."}
                </p>
                {answerVisible && detail.demo && (
                  <p className={`${muted} mt-3`}>
                    흐름 확인을 위한 정적 예시이며, 실제 AI 처리나 담당자의
                    답변이 아니에요.
                  </p>
                )}
              </div>
              {answerVisible &&
                detail.attachments &&
                detail.attachments.length > 0 && (
                  <InquiryAttachments
                    attachments={detail.attachments}
                    onNavigateToEquipment={onNavigateToEquipment}
                  />
                )}
              {answerVisible && (
                <p className={muted} data-testid="inquiry-answer-disclaimer">
                  {detail.disclaimer ?? "일반 정보이며 의료적 조언이 아니에요."}
                </p>
              )}
              <Button
                variant="secondary"
                onClick={() => {
                  setDetail(null);
                  setPin("");
                }}
              >
                내용 다시 잠그기
              </Button>
            </>
          )}
          <Button
            variant="ghost"
            disabled={pending}
            onClick={() => {
              setDetail(null);
              setPin("");
              setView("list");
            }}
          >
            <ArrowLeft size={16} aria-hidden /> 내 문의 목록
          </Button>
        </div>
      )}
    </div>
  );
}

function unseenInquiryUpdates(
  updates: readonly InquiryUpdate[] | undefined,
  update: InquiryUpdate | undefined,
  revisions: ReadonlyMap<string, number>,
) {
  const byCode = new Map<string, InquiryUpdate>();
  for (const incoming of [...(updates ?? []), ...(update ? [update] : [])]) {
    const code = incoming.summary.code;
    if (
      incoming.revision > (revisions.get(code) ?? -Infinity) &&
      incoming.revision > (byCode.get(code)?.revision ?? -Infinity)
    )
      byCode.set(code, incoming);
  }
  return [...byCode.values()].sort((a, b) => a.revision - b.revision);
}

function upsertInquirySummary(
  items: InquirySummary[],
  summary: InquirySummary,
) {
  return items.some((item) => item.code === summary.code)
    ? items.map((item) => (item.code === summary.code ? summary : item))
    : [summary, ...items];
}

function mergeInquiryUpdates(
  items: InquirySummary[],
  updates: Map<string, { epoch: number; summary: InquirySummary }>,
  startedAtEpoch: number,
) {
  let result = items;
  for (const { epoch, summary } of updates.values()) {
    if (epoch > startedAtEpoch) result = upsertInquirySummary(result, summary);
  }
  return result;
}

// Subscription payloads can update public metadata, never PIN-gated details.
function inquirySummaryOnly(inquiry: InquirySummary): InquirySummary {
  return {
    code: inquiry.code,
    category: inquiry.category,
    status: inquiry.status,
    aiConsent: inquiry.aiConsent,
    createdAt: inquiry.createdAt,
    answeredAt: inquiry.answeredAt,
    answerSource: inquiry.answerSource,
    answerVersion: inquiry.answerVersion,
    reviewStatus: inquiry.reviewStatus,
    reviewerName: inquiry.reviewerName,
    trainerId: inquiry.trainerId,
    demo: inquiry.demo,
  };
}

function isPublishedAnswer(inquiry: InquirySummary) {
  return (
    ["answered", "updated"].includes(inquiry.status) &&
    inquiry.reviewStatus !== "retracted"
  );
}

function inquiryStatusLabel(inquiry: InquirySummary) {
  if (
    inquiry.reviewStatus === "retracted" ||
    inquiry.status === "revoked" ||
    inquiry.status === "reviewing"
  )
    return "답변 검토 중";
  if (
    inquiry.status === "updated" ||
    (inquiry.status === "answered" && (inquiry.answerVersion ?? 1) > 1)
  )
    return `답변 업데이트됨 · v${inquiry.answerVersion ?? 2}`;
  if (inquiry.status === "answered") return "답변 완료";
  if (inquiry.status === "writing") return "AI 답변 작성 중";
  if (inquiry.status === "queued") return "답변 준비 중(대기열)";
  if (inquiry.status === "needs_human") return "관리자 답변 대기 중";
  return "답변 대기 중";
}

function errorMessage(cause: unknown) {
  return cause instanceof Error
    ? cause.message
    : "처리하지 못했어요. 잠시 후 다시 시도해 주세요.";
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "시간 확인 중"
    : new Intl.DateTimeFormat("ko-KR", {
        timeZone: "Asia/Seoul",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(date);
}

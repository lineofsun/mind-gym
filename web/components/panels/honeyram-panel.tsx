"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  MapPin,
  MessageCircle,
  UserRound,
} from "lucide-react";
import { Button, Input, Pill } from "@/components/ui/kit";
import type { ClientApi, InquiryCategory, InquiryMeta } from "@/lib/client-api";
import { getExercise, getSource, type Routine } from "@/lib/content";
import { allRoutines, getRoutine } from "@/lib/content/routines";
import {
  routineLevels,
  resolveRoutineExercise,
  type UserLevel,
} from "@/lib/content/routines";
import type { HoneyramView } from "@/lib/npc-ui-bridge";

export interface TrainerRequest {
  category: InquiryCategory;
  content: string;
  trainerId: string;
  meta?: InquiryMeta;
}

export interface HoneyramPanelProps {
  api: ClientApi;
  mode?: "ai_honeyram" | "ai_honeyram_holo";
  initialView?: HoneyramView;
  onNavigateToEquipment: (exerciseId: string) => void;
  onRequestTrainer: (draft: TrainerRequest) => void;
}

const muted = "text-sm leading-relaxed text-[var(--mg-muted)]";
const box = "rounded-2xl border border-[var(--mg-border)] bg-white/5 p-4";
const levelLabels: Record<UserLevel, string> = {
  novice: "입문",
  beginner: "초급",
  intermediate: "중급",
  advanced: "상급",
};
const goalLabels: Record<Routine["goal"], string> = {
  fat_loss: "체지방 감량",
  hypertrophy: "근비대",
  strength: "근력",
  health: "건강·체력",
};
const tour = [
  {
    title: "나에게 편한 출발점",
    description:
      "처음에는 공간을 둘러보세요. 왼쪽의 출석·식단·운동 메뉴에서 내 기록을 확인할 수 있어요.",
    exerciseId: null,
  },
  {
    title: "하체 Zone",
    description:
      "레그 프레스의 위치를 확인하고 기구 안내에서 사용 순서와 안전 수칙을 읽어 보세요.",
    exerciseId: "leg_press",
  },
  {
    title: "상체 Zone",
    description:
      "랫풀다운의 기구 안내에는 세팅, 동작, 흔한 실수와 출처가 함께 있어요.",
    exerciseId: "lat_pulldown",
  },
  {
    title: "유산소 Zone",
    description:
      "트레드밀의 위치와 기구 안내를 확인할 수 있어요. 이곳의 하니램봇에서도 같은 설계 요청을 접수할 수 있어요.",
    exerciseId: "treadmill",
  },
] as const;
const faq = [
  {
    question: "식단·운동 설계는 어떻게 요청하나요?",
    answer:
      "프로필의 설계 요청 버튼을 누르고 목표와 참고 정보를 적어 주세요. 열람 PIN을 정해 접수한 다음, 내 문의에서 상태와 답변을 확인할 수 있어요.",
  },
  {
    question: "설계 요청은 누가 답해 주나요?",
    answer:
      "외부 AI 처리에 따로 동의하면 접수 후 AI가 답변을 준비해요. 답변은 관리자가 검토·수정할 수 있어요. 동의하지 않으면 관리자가 직접 답변하는 방식으로 접수할 수 있어요. 투어와 FAQ는 미리 작성된 안내를 바로 보여 드려요.",
  },
  {
    question: "작성된 루틴은 나만을 위한 계획인가요?",
    answer:
      "루틴 목록은 수준과 목표별로 작성된 공통 자료예요. 개인별 상황을 반영한 설계를 원하면 운동 루틴 설계를 요청해 주세요.",
  },
  {
    question: "답변을 열 때 어떤 비밀번호를 쓰나요?",
    answer:
      "로그인 비밀번호가 아니라 해당 문의를 접수할 때 정한 숫자 PIN을 써요. PIN을 5회 틀리면 그 문의는 15분 동안 잠깁니다.",
  },
];

export function HoneyramPanel({
  api,
  mode = "ai_honeyram",
  initialView = "profile",
  onNavigateToEquipment,
  onRequestTrainer,
}: HoneyramPanelProps) {
  const [view, setView] = useState<"profile" | "tour" | "faq" | "routines">(
    initialView,
  );
  const [tourIndex, setTourIndex] = useState(0);
  const [availability, setAvailability] = useState<Awaited<
    ReturnType<ClientApi["inquiries"]["availability"]>
  > | null>(null);
  const [availabilityError, setAvailabilityError] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const holo = mode === "ai_honeyram_holo";
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
  }, [view]);
  useEffect(() => {
    let active = true;
    api.inquiries.availability().then(
      (status) => {
        if (active) setAvailability(status);
      },
      () => {
        if (active) setAvailabilityError(true);
      },
    );
    return () => {
      active = false;
    };
  }, [api]);

  function request(requestType: "diet_plan" | "routine_plan") {
    onRequestTrainer({
      trainerId: "ai_honeyram",
      category: requestType === "diet_plan" ? "diet" : "exercise",
      content:
        requestType === "diet_plan"
          ? "식단 설계를 요청합니다. 목표와 평소 식습관을 함께 참고해 주세요."
          : "운동 루틴 설계를 요청합니다. 목표와 운동 가능한 일수를 함께 참고해 주세요.",
      meta: { trainerId: "ai_honeyram", requestType },
    });
  }

  return (
    <div
      className="grid min-w-0 gap-4"
      data-testid="honeyram-panel"
      data-mode={mode}
    >
      <div className="flex items-start gap-3">
        <span
          className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${holo ? "bg-[var(--mg-zone-cardio)]/15 text-[var(--mg-zone-cardio)]" : "bg-[var(--mg-violet)]/20"}`}
        >
          <UserRound size={25} aria-hidden />
        </span>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3
              ref={title}
              tabIndex={-1}
              className="text-xl font-semibold outline-none"
            >
              하니램봇
            </h3>
            {holo && <Pill tone="cardio">HOLO</Pill>}
          </div>
          <p className={muted}>
            AI GUIDE · {holo ? "유산소 Zone" : "인포데스크"}
          </p>
          <p className={muted}>인포데스크 AI 안내 로봇</p>
        </div>
      </div>
      <div
        className="rounded-2xl border border-[var(--mg-border)] bg-white/5 p-3"
        data-testid="honeyram-availability"
        role="status"
      >
        <p className="flex items-center gap-2 text-sm font-semibold">
          <span
            aria-hidden
            className={`h-2.5 w-2.5 shrink-0 rounded-full ${availability?.status === "online" ? "bg-[var(--mg-lime)]" : "bg-amber-400"}`}
          />
          {availability?.status === "online"
            ? "AI 답변 접수 가능"
            : availability || availabilityError
              ? "답변 준비 중(대기열)"
              : "답변 연결 상태 확인 중"}
        </p>
        {availability && (
          <p className="mt-1 text-xs leading-5 text-[var(--mg-muted)]">
            내 요청 대기 {availability.queueDepth}건
            {availability.autoPublish ? "" : " · 관리자 승인 후 게시"}
          </p>
        )}
        {availabilityError && (
          <p className={`${muted} mt-2`}>
            연결 상태를 확인하지 못했어요. 관리자에게 직접 요청할 수 있어요.
          </p>
        )}
        {api.demo && (
          <div className="mt-1 text-xs leading-5 text-[var(--mg-muted)]">
            <p>체험 모드 · 외부 AI 서비스에 연결되지 않아요.</p>
            <p>이 브라우저에만 저장하며 실제 답변을 전송하지 않아요.</p>
          </div>
        )}
      </div>

      {view === "profile" && (
        <>
          <div className="grid grid-cols-2 gap-2" aria-label="하니램봇 메뉴">
            <Button onClick={() => request("diet_plan")}>식단 설계 요청</Button>
            <Button variant="secondary" onClick={() => request("routine_plan")}>
              루틴 설계 요청
            </Button>
            <Button
              className="col-span-2"
              variant="secondary"
              onClick={() => setView("routines")}
            >
              <BookOpen size={17} aria-hidden /> 추천 루틴 보기
            </Button>
            <Button variant="secondary" onClick={() => setView("tour")}>
              헬스장 투어
            </Button>
            <Button variant="secondary" onClick={() => setView("faq")}>
              <MessageCircle size={17} aria-hidden /> FAQ
            </Button>
          </div>
          <div className="rounded-2xl rounded-tl-sm bg-[var(--mg-violet)]/15 p-4">
            {api.demo && (
              <p className="mb-2 text-xs font-semibold text-[var(--mg-muted)]">
                실서비스 안내 예시
              </p>
            )}
            <p className="text-sm leading-relaxed">
              안녕하세요, 인포데스크 AI 안내 로봇 하니램봇입니다 🤖
              투어·FAQ·추천 루틴 44종은 바로 보여 드리고, 식단·루틴 설계 요청은
              접수 후 AI가 답변을 작성해요(보통 1시간 안, 늦어지면 관리자가 직접
              답해 드려요). 답변은 MIND GYM 관리자가 검토·수정할 수 있어요.
            </p>
          </div>
          <p className={muted}>
            접수번호와 답변 상태는 내 문의에서 확인해 주세요. 답변 내용은 PIN을
            입력한 뒤 열 수 있어요.
          </p>
        </>
      )}

      {view === "tour" && (
        <section className="grid gap-4" aria-label="준비된 헬스장 투어">
          <p className="text-sm text-[var(--mg-muted)]">
            공간 안내 {tourIndex + 1} / {tour.length}
          </p>
          <div className={box} aria-live="polite">
            <h4 className="mb-3 text-lg font-semibold">
              {tour[tourIndex].title}
            </h4>
            <p className={muted}>{tour[tourIndex].description}</p>
          </div>
          {tour[tourIndex].exerciseId && (
            <Button
              onClick={() => onNavigateToEquipment(tour[tourIndex].exerciseId!)}
            >
              <MapPin size={17} aria-hidden />{" "}
              {getExercise(tour[tourIndex].exerciseId!)?.nameKo ?? "기구"} 위치
              안내
            </Button>
          )}
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="secondary"
              disabled={tourIndex === 0}
              onClick={() => setTourIndex((index) => index - 1)}
            >
              이전 공간
            </Button>
            <Button
              variant="secondary"
              disabled={tourIndex === tour.length - 1}
              onClick={() => setTourIndex((index) => index + 1)}
            >
              다음 공간
            </Button>
          </div>
        </section>
      )}

      {view === "faq" && (
        <section className="grid gap-3" aria-label="하니램봇 자주 묻는 질문">
          <h4 className="text-lg font-semibold">자주 묻는 질문</h4>
          <p className={muted}>
            미리 작성된 안내예요. 더 궁금한 내용은 설계 요청의 문의란에 남겨
            주세요.
          </p>
          {faq.map((item) => (
            <details
              key={item.question}
              className="rounded-xl border border-[var(--mg-border)] px-4"
            >
              <summary className="flex min-h-12 cursor-pointer items-center py-3 text-sm font-semibold">
                {item.question}
              </summary>
              <p className={`${muted} pb-4`}>{item.answer}</p>
            </details>
          ))}
        </section>
      )}

      {view === "routines" && (
        <RoutineBrowser onNavigateToEquipment={onNavigateToEquipment} />
      )}
      {view !== "profile" && (
        <Button variant="ghost" onClick={() => setView("profile")}>
          <ArrowLeft size={16} aria-hidden /> 하니램봇 메뉴로
        </Button>
      )}
    </div>
  );
}

function RoutineBrowser({
  onNavigateToEquipment,
}: Pick<HoneyramPanelProps, "onNavigateToEquipment">) {
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("");
  const [goal, setGoal] = useState("");
  const [days, setDays] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const formId = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const selected = selectedId ? getRoutine(selectedId) : undefined;
  const matches = allRoutines
    .filter(
      (routine) =>
        (!query.trim() ||
          routine.nameKo.toLowerCase().includes(query.trim().toLowerCase())) &&
        (!level || routineLevels(routine.level).includes(level as UserLevel)) &&
        (!goal || routine.goal === goal) &&
        (!days || routine.daysPerWeek === Number(days)),
    )
    .sort(
      (a, b) =>
        Math.min(
          ...routineLevels(a.level).map((item) =>
            Object.keys(levelLabels).indexOf(item),
          ),
        ) -
        Math.min(
          ...routineLevels(b.level).map((item) =>
            Object.keys(levelLabels).indexOf(item),
          ),
        ),
    );
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [selectedId]);

  return (
    <section className="grid min-w-0 gap-4" aria-label="작성된 루틴 탐색">
      <h4
        ref={heading}
        tabIndex={-1}
        className="text-lg font-semibold outline-none"
      >
        {selected ? selected.nameKo : "작성된 루틴"}
      </h4>
      {selected ? (
        <>
          <RoutineDetail
            key={selected.id}
            routine={selected}
            initialUserLevel={(level as UserLevel) || "beginner"}
            onNavigateToEquipment={onNavigateToEquipment}
          />
          <Button variant="secondary" onClick={() => setSelectedId(null)}>
            <ArrowLeft size={16} aria-hidden /> 루틴 목록으로
          </Button>
        </>
      ) : (
        <>
          <p className={muted}>
            총 {allRoutines.length}개 자료에서 수준과 목표에 맞는 구성을
            살펴보세요. 개인별 설계는 요청 접수로 이어갈 수 있어요.
          </p>
          <Input
            label="루틴 이름 검색"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="예: 전신, 요가, 건강"
          />
          <div className="grid grid-cols-2 gap-3">
            <label className="mg-field" htmlFor={`${formId}-level`}>
              <span>운동 수준</span>
              <select
                id={`${formId}-level`}
                className="mg-input"
                value={level}
                onChange={(event) => setLevel(event.target.value)}
              >
                <option value="">전체 수준</option>
                {Object.entries(levelLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="mg-field" htmlFor={`${formId}-goal`}>
              <span>운동 목표</span>
              <select
                id={`${formId}-goal`}
                className="mg-input"
                value={goal}
                onChange={(event) => setGoal(event.target.value)}
              >
                <option value="">전체 목표</option>
                {Object.entries(goalLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="mg-field" htmlFor={`${formId}-days`}>
            <span>주당 운동일</span>
            <select
              id={`${formId}-days`}
              className="mg-input"
              value={days}
              onChange={(event) => setDays(event.target.value)}
            >
              <option value="">전체 일수</option>
              {[...new Set(allRoutines.map((routine) => routine.daysPerWeek))]
                .sort()
                .map((day) => (
                  <option key={day} value={day}>
                    주 {day}일
                  </option>
                ))}
            </select>
          </label>
          <p role="status" className={muted}>
            조건에 맞는 루틴 {matches.length}개
          </p>
          <ul className="grid gap-3" aria-label="루틴 목록">
            {matches.map((routine) => (
              <li key={routine.id} className={box}>
                <p className="text-sm font-semibold leading-relaxed">
                  {routine.nameKo}
                </p>
                <p className={`${muted} mt-2`}>
                  {routineLevels(routine.level)
                    .map((item) => levelLabels[item])
                    .join("·")}{" "}
                  · 주 {routine.daysPerWeek}일 · 회당 {routine.sessionMinutes}분
                </p>
                <Button
                  className="mt-3 w-full"
                  variant="secondary"
                  onClick={() => setSelectedId(routine.id)}
                >
                  루틴 보기 <span className="sr-only">{routine.nameKo}</span>
                </Button>
              </li>
            ))}
          </ul>
          {matches.length === 0 && (
            <Button
              variant="secondary"
              onClick={() => {
                setQuery("");
                setLevel("");
                setGoal("");
                setDays("");
              }}
            >
              검색 조건 초기화
            </Button>
          )}
        </>
      )}
    </section>
  );
}

function RoutineDetail({
  routine,
  initialUserLevel,
  onNavigateToEquipment,
}: {
  routine: Routine;
  initialUserLevel: UserLevel;
  onNavigateToEquipment: (exerciseId: string) => void;
}) {
  const [weekIndex, setWeekIndex] = useState(0);
  const [userLevel, setUserLevel] = useState<UserLevel>(initialUserLevel);
  const selectId = useId();
  const week = routine.weeks[weekIndex];
  return (
    <div className="grid min-w-0 gap-4">
      <div className="flex flex-wrap gap-2">
        <Pill>
          {routineLevels(routine.level)
            .map((item) => levelLabels[item])
            .join("·")}
        </Pill>
        <Pill>주 {routine.daysPerWeek}일</Pill>
        <Pill>
          {routine.reviewStatus === "trainer_approved"
            ? "트레이너 승인"
            : routine.reviewStatus === "claude_reviewed"
              ? "자료 검토 완료"
              : "검토 대기"}
        </Pill>
      </div>
      <p className={muted}>{routine.notesKo}</p>
      <label className="mg-field">
        <span>내 운동 경력</span>
        <select
          className="mg-input"
          aria-label="내 운동 경력"
          value={userLevel}
          onChange={(event) => setUserLevel(event.target.value as UserLevel)}
        >
          {Object.entries(levelLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <small>
          경력을 정하지 않으면 초급으로 표시해요. 수준별 값이 없는 항목은 확인이
          필요하다고 안내해요.
        </small>
      </label>
      <label className="mg-field" htmlFor={selectId}>
        <span>주차 선택</span>
        <select
          id={selectId}
          className="mg-input"
          value={weekIndex}
          onChange={(event) => setWeekIndex(Number(event.target.value))}
        >
          {routine.weeks.map((item, index) => (
            <option key={item.week} value={index}>
              {item.week}주 차
            </option>
          ))}
        </select>
      </label>
      <p className={muted}>{week.focusKo}</p>
      {week.sessions.map((session, sessionIndex) => (
        <div key={`${session.day}-${sessionIndex}`} className={box}>
          <h5 className="mb-3 font-semibold leading-relaxed">{session.day}</h5>
          <ul className="grid gap-3">
            {session.exercises.map((original, index) => {
              const exercise = resolveRoutineExercise(original, userLevel);
              return (
                <li
                  key={`${exercise.exerciseId}-${index}`}
                  className="rounded-xl bg-black/15 p-3"
                >
                  <p className="font-medium">
                    {getExercise(exercise.exerciseId)?.nameKo ??
                      exercise.exerciseId}
                  </p>
                  <p className={`${muted} mt-2`}>
                    {exercise.sets === undefined
                      ? "세트 확인 필요"
                      : `${exercise.sets}세트`}{" "}
                    · {exercise.reps ?? "반복 수 확인 필요"} · 휴식{" "}
                    {exercise.restSec
                      ? `${exercise.restSec.join("~")}초`
                      : "확인 필요"}
                  </p>
                  <p className={`${muted} mt-1`}>
                    남길 수 있는 반복 수(RIR): {exercise.rir ?? "확인 필요"}
                  </p>
                  {exercise.tempo && (
                    <p className={`${muted} mt-1`}>
                      동작 속도: {exercise.tempo}
                    </p>
                  )}
                  <Button
                    variant="secondary"
                    className="mt-3 w-full"
                    onClick={() => onNavigateToEquipment(exercise.exerciseId)}
                  >
                    <MapPin size={16} aria-hidden /> 위치 안내{" "}
                    <span className="sr-only">
                      {getExercise(exercise.exerciseId)?.nameKo ??
                        exercise.exerciseId}
                    </span>
                  </Button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <details className={box}>
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold">
          준비 운동·마무리·진행 기준
        </summary>
        <div className="mt-3 grid gap-4">
          <div>
            <h5 className="mb-2 font-semibold">준비 운동</h5>
            <ul className={`${muted} list-disc space-y-2 pl-5`}>
              {routine.warmup.map((text, index) => (
                <li key={index}>{text}</li>
              ))}
            </ul>
          </div>
          <div>
            <h5 className="mb-2 font-semibold">마무리</h5>
            <ul className={`${muted} list-disc space-y-2 pl-5`}>
              {routine.cooldown.map((text, index) => (
                <li key={index}>{text}</li>
              ))}
            </ul>
          </div>
          <div>
            <h5 className="mb-2 font-semibold">운동량 진행 기준</h5>
            <p className={muted}>{routine.progression}</p>
          </div>
          <div>
            <h5 className="mb-2 font-semibold">회복 주기</h5>
            <p className={muted}>{routine.deload}</p>
          </div>
        </div>
      </details>
      <details className={box}>
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold">
          근거와 출처
        </summary>
        <p className={`${muted} mt-3`}>{routine.consensusNotes}</p>
        <ul className="mt-3 grid gap-2">
          {routine.sources.map((id) => {
            const source = getSource(id);
            return (
              <li key={id}>
                {source ? (
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex min-h-11 items-center break-words py-2 text-sm underline underline-offset-4"
                  >
                    {source.title}
                    <span className="sr-only"> (새 창)</span>
                  </a>
                ) : (
                  <span className={muted}>{id}</span>
                )}
              </li>
            );
          })}
        </ul>
      </details>
    </div>
  );
}

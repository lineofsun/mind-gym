"use client";
import * as Dialog from "@radix-ui/react-dialog";
import {
  CalendarCheck,
  Check,
  ChevronRight,
  Dumbbell,
  Hand,
  Handshake,
  Heart,
  Menu,
  MessageCircle,
  Moon,
  Settings2,
  Sun,
  ThumbsUp,
  Utensils,
  View,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";
import { SettingsPanel } from "./settings-panel";
import { GraphicsBoundary } from "./graphics-boundary";
import { graphicsPolicy } from "@/lib/graphics";
import { useGraphicsStore } from "@/lib/graphics-store";
import { subscribeNpcUiActions, type HoneyramView } from "@/lib/npc-ui-bridge";
import { useInquiryUpdates } from "@/lib/client-api/use-inquiry-updates";
import { Button } from "@/components/ui/kit";
import type {
  ClientApi,
  GrowthStatus,
  InquiryCategory,
  WorkoutInput,
} from "@/lib/client-api";
import { AttendancePanel } from "@/components/panels/attendance-panel";
import { DietPanel } from "@/components/panels/diet-panel";
import { WorkoutPanel } from "@/components/panels/workout-panel";
import { GrowthPanel } from "@/components/panels/growth-panel";
import { EquipmentPanel } from "@/components/panels/equipment-panel";
import { getExercise } from "@/lib/content";
import type { ViewMode } from "@/lib/world/types";
import type { SimSummary } from "@/lib/sim";
import { InquiryPanel } from "@/components/panels/inquiry-panel";
import {
  HoneyramPanel,
  type TrainerRequest,
} from "@/components/panels/honeyram-panel";
const navigation = [
  { id: "attendance", label: "출석", icon: CalendarCheck },
  { id: "meals", label: "식단", icon: Utensils },
  { id: "workouts", label: "운동", icon: Dumbbell },
  { id: "inquiries", label: "문의", icon: MessageCircle },
  { id: "menu", label: "메뉴", icon: Menu },
] as const;
type PanelId =
  (typeof navigation)[number]["id"] | "honeyram" | "equipment" | "trainer";
const viewportQuery = "(max-width: 1279px)";
function subscribeViewport(onChange: () => void) {
  const media = window.matchMedia(viewportQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}
export interface HudWorldActions {
  nickname?: string;
  gender?: "male" | "female";
  onEquipmentSelect: (exerciseId: string) => void;
  onTrainerSelect: (trainerId: string) => void;
  onExperienceComplete: (result: WorkoutInput) => void;
}
export interface HudShellProps {
  nickname: string;
  gender?: "male" | "female";
  api: ClientApi;
  onLogout: () => void;
  children?: ReactNode;
  renderWorld?: (actions: HudWorldActions) => ReactNode;
  onNavigateToEquipment?: (exerciseId: string) => void;
}

/** V1 배선: T09 체험 요약 → 운동기록 자동 입력 제안(§6.9 ⑥ "운동기록에 저장" → §6.7 제안 카드). */
function experienceToWorkout(summary: SimSummary): WorkoutInput {
  const sets = Math.max(1, summary.sets);
  const reps = Math.max(1, summary.reps);
  const score =
    summary.formScore <= 1
      ? Math.round(summary.formScore * 100)
      : Math.round(summary.formScore);
  return {
    date: new Date(Date.now() + 9 * 3_600_000).toISOString().slice(0, 10),
    exerciseId: summary.exerciseId,
    exerciseName: getExercise(summary.exerciseId)?.nameKo ?? summary.exerciseId,
    sets: Array.from({ length: sets }, () => ({
      reps,
      weightKg: summary.loadKg,
      rpe: 6,
    })),
    durationMin: Math.max(1, Math.round((sets * reps * 6) / 60)),
    note: `체험 모드 · 템포 정확도 ${Math.round(summary.tempoAccuracy * 100)}% · 입력 연습 점수 ${score}`,
    source: "simulation",
    sourceEventId: `sim-${summary.exerciseId}-${Date.now()}`,
  };
}
export function HudShell({
  nickname,
  gender = "male",
  api,
  onLogout,
  children,
  renderWorld: WorldContent,
  onNavigateToEquipment,
}: HudShellProps) {
  const graphics = useGraphicsStore();
  const spatialControls =
    graphics.capabilities &&
    !graphics.failure &&
    !graphicsPolicy(graphics.capabilities, graphics.preferences).simple;
  const [panel, setPanel] = useState<PanelId | null>(null),
    [sheetHeight, setSheetHeight] = useState(60),
    [settingsOpen, setSettingsOpen] = useState(false);
  const [sound, setSound] = useState(false),
    [night, setNight] = useState(false),
    [worldView, setWorldView] = useState<ViewMode>("third"),
    [notice, setNotice] = useState("");
  const [revision, setRevision] = useState(0),
    [exerciseId, setExerciseId] = useState("back_squat"),
    [trainerId, setTrainerId] = useState("trainer_free");
  const [honeyramMode, setHoneyramMode] = useState<
      "ai_honeyram" | "ai_honeyram_holo"
    >("ai_honeyram"),
    [inquiryDraft, setInquiryDraft] = useState<TrainerRequest | null>(null),
    [draftId, setDraftId] = useState(0),
    [proposal, setProposal] = useState<WorkoutInput | null>(null);
  const [unread, setUnread] = useState(0),
    [arrivalError, setArrivalError] = useState("");
  const [growth, setGrowth] = useState<GrowthStatus | null>(null);
  const [honeyramView, setHoneyramView] = useState<HoneyramView>("profile");
  const [honeyramVisit, setHoneyramVisit] = useState(0);
  const previousLevel = useRef<number | null>(null);
  const compact = useSyncExternalStore(
    subscribeViewport,
    () => window.matchMedia(viewportQuery).matches,
    () => false,
  );
  const returnFocus = useRef<HTMLElement | null>(null),
    settingsTrigger = useRef<HTMLButtonElement | null>(null),
    hintTrigger = useRef<HTMLButtonElement | null>(null);
  const changed = useCallback(() => setRevision((n) => n + 1), []);
  useEffect(() => {
    const changed = (event: Event) =>
      setWorldView((event as CustomEvent<ViewMode>).detail);
    window.addEventListener("mind-gym:view-changed", changed);
    return () => window.removeEventListener("mind-gym:view-changed", changed);
  }, []);
  const inquiryUpdates = useInquiryUpdates(api, changed);
  useEffect(() => {
    let active = true;
    api.growth
      .points()
      .then((value) => {
        if (!active) return;
        setGrowth(value);
        if (
          previousLevel.current !== null &&
          value.level > previousLevel.current
        )
          setNotice(`레벨 ${value.level}! 꾸준한 움직임이 쌓였어요.`);
        previousLevel.current = value.level;
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [api, revision]);
  useEffect(() => {
    let active = true;
    api.attendance
      .checkIn()
      .then((result) => {
        if (active) {
          changed();
          if (result.created)
            setNotice(`오늘 출석 완료 · +${result.pointsAwarded} P`);
        }
      })
      .catch((error) => {
        if (active)
          setArrivalError(
            error instanceof Error
              ? error.message
              : "자동 출석을 기록하지 못했어요.",
          );
      });
    return () => {
      active = false;
    };
  }, [api, changed]);
  useEffect(() => {
    let active = true;
    api.inquiries
      .mine()
      .then((items) => {
        if (active)
          setUnread(
            items.filter(
              (item) =>
                (item.status === "answered" || item.status === "updated") &&
                item.reviewStatus !== "retracted",
            ).length,
          );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [api, revision]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);
  const openPanel = useCallback((id: PanelId, trigger?: HTMLElement) => {
    if (trigger || !returnFocus.current?.isConnected)
      returnFocus.current =
        trigger ??
        (document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null);
    setPanel(id);
  }, []);
  useEffect(
    () =>
      subscribeNpcUiActions((route) => {
        setSettingsOpen(false);
        if (route.type === "inquiry") {
          setInquiryDraft(route.draft);
          setDraftId((n) => n + 1);
          openPanel("inquiries");
        } else if (route.type === "honeyram") {
          setHoneyramMode(route.mode);
          setHoneyramView(route.view);
          setHoneyramVisit((n) => n + 1);
          openPanel("honeyram");
        } else {
          setTrainerId(route.npcId);
          openPanel("trainer");
          if (route.type === "classReminder")
            setNotice(
              "3분 호흡 클래스는 매시 정각과 30분에 시작해요. 요가 Zone에서 참여할 수 있어요.",
            );
        }
      }),
    [openPanel],
  );
  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if (
        panel ||
        settingsOpen ||
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      )
        return;
      const target = event.target;
      // V1 배선: 월드 캔버스가 포커스/포인터락을 가진 동안 E는 월드의 기구 선택(마스터 §6.2)이 맡는다.
      if (document.pointerLockElement) return;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT", "BUTTON", "A", "CANVAS"].includes(
            target.tagName,
          ))
      )
        return;
      if (event.key.toLowerCase() === "e") {
        event.preventDefault();
        openPanel("menu", hintTrigger.current ?? undefined);
      }
    }
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [panel, settingsOpen, openPanel]);
  function openSettings() {
    setPanel(null);
    setSettingsOpen(true);
  }
  function openEquipment(id: string) {
    setExerciseId(id);
    openPanel("equipment");
  }
  function navigate(id: string) {
    onNavigateToEquipment?.(id);
    window.dispatchEvent(
      new CustomEvent("mind-gym:navigate-to-equipment", {
        detail: { exerciseId: id },
      }),
    );
    setNotice(
      "위치 안내를 요청했어요. 가상 공간에서 그 기구 쪽으로 걸어갑니다.",
    );
  }
  function requestTrainer(draft: TrainerRequest) {
    setInquiryDraft(draft);
    setDraftId((n) => n + 1);
    openPanel("inquiries");
  }
  function openInquiry(category: InquiryCategory) {
    requestTrainer({ category, content: "", trainerId });
  }
  function openHoneyram(mode: "ai_honeyram" | "ai_honeyram_holo") {
    setHoneyramMode(mode);
    setHoneyramView("profile");
    setHoneyramVisit((n) => n + 1);
    openPanel("honeyram");
  }
  const actions: HudWorldActions = {
    nickname,
    gender,
    onEquipmentSelect: openEquipment,
    onTrainerSelect: (id) => {
      if (id === "ai_honeyram" || id === "ai_honeyram_holo") openHoneyram(id);
      else {
        setTrainerId(id);
        openPanel("trainer");
      }
    },
    onExperienceComplete: (result) => {
      setProposal(result);
      openPanel("workouts");
    },
  };
  const activeTitle =
    panel === "equipment"
      ? "기구 정보"
      : panel === "honeyram"
        ? "하니램봇"
        : panel === "trainer"
          ? "트레이너 문의"
          : (navigation.find((item) => item.id === panel)?.label ?? "내 기록");
  function renderPanel() {
    if (panel === "attendance")
      return <AttendancePanel api={api} onChanged={changed} />;
    if (panel === "meals") return <DietPanel api={api} onChanged={changed} />;
    if (panel === "workouts")
      return (
        <WorkoutPanel
          api={api}
          onChanged={changed}
          proposal={proposal}
          onProposalHandled={() => setProposal(null)}
        />
      );
    if (panel === "inquiries")
      return (
        <InquiryPanel
          key={draftId}
          api={api}
          initialCategory={inquiryDraft?.category}
          initialTrainerId={inquiryDraft?.trainerId}
          initialContent={inquiryDraft?.content}
          initialMeta={inquiryDraft?.meta}
          latestUpdates={inquiryUpdates}
          onNavigateToEquipment={navigate}
          onChanged={changed}
        />
      );
    if (panel === "honeyram")
      return (
        <HoneyramPanel
          key={honeyramVisit}
          api={api}
          mode={honeyramMode}
          initialView={honeyramView}
          onNavigateToEquipment={navigate}
          onRequestTrainer={requestTrainer}
        />
      );
    if (panel === "equipment")
      return (
        <EquipmentPanel
          exerciseId={exerciseId}
          onSelect={setExerciseId}
          onNavigateToEquipment={navigate}
          onExperienceComplete={(summary) =>
            actions.onExperienceComplete(experienceToWorkout(summary))
          }
        />
      );
    if (panel === "trainer")
      return (
        <section className="mt-5 grid gap-4">
          <div className="rounded-2xl border border-white/15 bg-white/5 p-4">
            <p className="text-xs text-[var(--mg-muted)]">
              {trainerId === "trainer_yoga"
                ? "헐크호건 · 요가·명상"
                : trainerId === "trainer_lower"
                  ? "하체 트레이너"
                  : trainerId === "trainer_upper"
                    ? "상체 트레이너"
                    : "프리웨이트 트레이너"}
            </p>
            <h3 className="mt-2 text-xl font-semibold">
              편하게 질문해 주세요.
            </h3>
            <p className="mt-2 text-sm text-[var(--mg-muted)]">
              {api.demo
                ? "실제 담당자에게 전달되지 않는 로컬 체험이에요."
                : "담당자에게 질문을 남기고 내 문의에서 답변을 확인해 주세요."}
            </p>
          </div>
          {(
            [
              { category: "exercise", label: "운동법 문의" },
              { category: "diet", label: "식단 문의" },
              { category: "other", label: "고민 접수" },
            ] as const
          ).map((item) => (
            <Button
              key={item.category}
              variant="secondary"
              onClick={() => openInquiry(item.category)}
            >
              {item.label}
            </Button>
          ))}
          {unread > 0 && (
            <p
              className="rounded-2xl bg-[var(--mg-violet)]/20 p-4 text-sm"
              role="status"
            >
              답변이 도착했어요! 내 문의에서 PIN으로 확인해 주세요.
            </p>
          )}
        </section>
      );
    return (
      <div className="mt-5 grid gap-4">
        <h3 className="text-xl font-semibold">{nickname}님의 MIND GYM</h3>
        <GrowthPanel api={api} revision={revision} />
        <Button variant="secondary" onClick={() => openHoneyram("ai_honeyram")}>
          하니램봇 안내
        </Button>
        <Button
          variant="secondary"
          onClick={() => openHoneyram("ai_honeyram_holo")}
        >
          유산소 홀로그램
        </Button>
        <Button variant="secondary" onClick={() => openEquipment(exerciseId)}>
          기구 살펴보기
        </Button>
        <Button variant="secondary" onClick={() => openPanel("trainer")}>
          트레이너에게 문의
        </Button>
        <Button variant="secondary" onClick={openSettings}>
          환경 설정
        </Button>
        <details className="mg-hud-help">
          <summary>{api.demo ? "체험 공간 안내" : "공간 안내"}</summary>
          <p className="mt-3 text-sm leading-relaxed text-[var(--mg-muted)]">
            {api.demo
              ? "이 브라우저에서 가입·출석·기록·문의 흐름을 체험해요. 실제 상담 전달은 연결 전이에요."
              : "출석·식단·운동 기록을 모으고, 담당자에게 문의를 남길 수 있어요. 답변은 내 문의에서 PIN으로 확인해 주세요."}
          </p>
        </details>
        <Button variant="ghost" onClick={onLogout}>
          로그아웃
        </Button>
      </div>
    );
  }
  return (
    <main
      className="mg-hud"
      data-lighting={night ? "night" : "day"}
      data-view={worldView === "dollhouse" ? "overview" : "eye-level"}
    >
      <h1 className="sr-only">MIND GYM 가상 헬스장 미리보기</h1>
      <div className="mg-hud-world">
        <GraphicsBoundary onOpenGuide={() => openPanel("menu")}>
          {WorldContent ? (
            <WorldContent {...actions} />
          ) : (
            (children ?? (
              <div className="mg-hud-world-placeholder">
                <div className="mg-hud-room-floor" />
                <div className="mg-hud-room-wall" />
                <p>나만의 속도로, MIND GYM</p>
              </div>
            ))
          )}
        </GraphicsBoundary>
      </div>
      <header className="mg-hud-top">
        <div className="mg-pill mg-glass mg-hud-instance">
          <strong>MIND GYM</strong>
          <span>1관</span>
          <span>{api.demo ? "12/30 · 예시" : "베타"}</span>
          {growth && <span aria-label="성장 레벨">Lv. {growth.level}</span>}
        </div>
        <div className="mg-hud-tools mg-glass" aria-label="공간 설정">
          <button
            className="mg-icon-button"
            type="button"
            aria-label={sound ? "소리 끄기" : "소리 켜기"}
            aria-pressed={sound}
            onClick={() => {
              setSound((v) => !v);
              setNotice(
                "소리 설정을 바꿨어요. 현재 미리보기에는 소리가 없어요.",
              );
            }}
          >
            {sound ? <Volume2 size={20} /> : <VolumeX size={20} />}
          </button>
          <button
            className="mg-icon-button"
            type="button"
            aria-label={night ? "주간 조명 보기" : "야간 조명 보기"}
            aria-pressed={night}
            onClick={() => setNight((v) => !v)}
          >
            {night ? <Moon size={20} /> : <Sun size={20} />}
          </button>
          <button
            className="mg-icon-button"
            type="button"
            aria-label={
              worldView === "third" ? "1인칭 시점 선택" : "근접 시점 선택"
            }
            aria-pressed={worldView === "first"}
            onClick={() => {
              const next = worldView === "third" ? "first" : "third";
              setWorldView(next);
              window.dispatchEvent(
                new CustomEvent("mind-gym:set-view", { detail: next }),
              );
              setNotice(
                next === "first"
                  ? "눈높이로 둘러봐요."
                  : "내 아바타 뒤에서 둘러봐요.",
              );
            }}
          >
            <View size={20} />
          </button>
          <button
            ref={settingsTrigger}
            className="mg-icon-button"
            type="button"
            aria-label="설정 열기"
            onClick={openSettings}
          >
            <Settings2 size={20} />
          </button>
        </div>
      </header>
      <nav className="mg-hud-rail mg-glass" aria-label="내 활동">
        {navigation.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            className="mg-hud-nav-item"
            type="button"
            aria-label={`${label}${id === "inquiries" && unread > 0 ? ` ${unread}` : ""} 열기`}
            aria-expanded={panel === id}
            aria-controls={panel === id ? "hud-activity-panel" : undefined}
            onClick={(event) => {
              if (id === "inquiries") {
                setInquiryDraft(null);
                setDraftId((n) => n + 1);
              }
              openPanel(id, event.currentTarget);
            }}
          >
            <Icon size={21} aria-hidden />
            <span>
              {label}
              {id === "inquiries" && unread > 0 ? ` ${unread}` : ""}
            </span>
          </button>
        ))}
      </nav>
      {spatialControls && (
        <>
          <div className="mg-hud-reticle" aria-hidden />
          <button
            ref={hintTrigger}
            className="mg-hud-hint mg-pill mg-glass"
            type="button"
            onClick={(event) => openPanel("menu", event.currentTarget)}
          >
            <span className="mg-hud-key" aria-hidden>
              E
            </span>{" "}
            공간 안내 보기
          </button>
        </>
      )}
      <aside className="mg-hud-context mg-glass" aria-label="주변 공간 안내">
        <p>{api.demo ? "인포데스크 · 체험" : "인포데스크"}</p>
        <h2>어디부터 둘러볼까요?</h2>
        <Button variant="secondary" onClick={() => openHoneyram("ai_honeyram")}>
          하니램봇 안내 <ChevronRight size={16} />
        </Button>
        {unread > 0 && (
          <Button
            variant="ghost"
            onClick={() => {
              setInquiryDraft(null);
              openPanel("inquiries");
            }}
          >
            {api.demo ? "체험 답변 도착" : "답변 도착"} · {unread}건
          </Button>
        )}
      </aside>
      <nav className="mg-hud-actions mg-glass" aria-label="인사와 응원">
        {[
          { label: "인사", icon: Hand },
          { label: "엄지척", icon: ThumbsUp },
          { label: "화이팅", icon: Heart },
          { label: "하이파이브", icon: Handshake },
        ].map(({ label, icon: Icon }) => (
          <button
            key={label}
            className="mg-hud-emote"
            type="button"
            onClick={() =>
              setNotice(
                `${label} 동작을 선택했어요. 캐릭터 연결 전 미리보기예요.`,
              )
            }
          >
            <Icon size={20} aria-hidden />
            <span>{label}</span>
          </button>
        ))}
      </nav>
      <p className="mg-hud-demo-badge">
        {api.demo ? "로컬 체험 · 이 브라우저에만 저장" : "나의 운동 공간"}
      </p>
      <nav className="mg-hud-tabs mg-glass" aria-label="내 활동 모바일">
        {navigation.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            className="mg-hud-nav-item"
            type="button"
            aria-label={`${label}${id === "inquiries" && unread > 0 ? ` ${unread}` : ""} 열기`}
            aria-expanded={panel === id}
            aria-controls={panel === id ? "hud-activity-panel" : undefined}
            onClick={(event) => {
              if (id === "inquiries") {
                setInquiryDraft(null);
                setDraftId((n) => n + 1);
              }
              openPanel(id, event.currentTarget);
            }}
          >
            <Icon size={20} aria-hidden />
            <span>
              {label}
              {id === "inquiries" && unread > 0 ? ` ${unread}` : ""}
            </span>
          </button>
        ))}
      </nav>
      <Dialog.Root
        open={panel !== null}
        onOpenChange={(value) => {
          if (!value) setPanel(null);
        }}
        modal={compact}
      >
        <Dialog.Portal>
          {compact && (
            <Dialog.Overlay className="mg-overlay mg-hud-sheet-overlay" />
          )}
          <Dialog.Content
            id="hud-activity-panel"
            className="mg-hud-panel mg-hud-sheet mg-glass"
            style={
              {
                "--sheet-height": `${sheetHeight}dvh`,
                left: panel === "equipment" && !compact ? "auto" : undefined,
                right: panel === "equipment" && !compact ? 24 : undefined,
              } as CSSProperties
            }
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              if (!settingsOpen)
                (returnFocus.current?.isConnected
                  ? returnFocus.current
                  : (hintTrigger.current ?? settingsTrigger.current)
                )?.focus();
              returnFocus.current = null;
            }}
            onInteractOutside={(event) => {
              if (!compact) event.preventDefault();
            }}
          >
            <div className="mg-hud-panel-header">
              <Dialog.Title>{activeTitle}</Dialog.Title>
              <Dialog.Close
                className="mg-icon-button"
                aria-label={`${activeTitle} 닫기`}
              >
                <X size={20} aria-hidden />
              </Dialog.Close>
            </div>
            <Dialog.Description className="mg-hud-demo-note">
              {api.demo
                ? "로컬 체험 · 기록과 문의는 이 브라우저에만 저장돼요."
                : "내 계정의 기록과 문의를 확인해요."}
            </Dialog.Description>
            <div
              className="mg-hud-sheet-sizes"
              role="group"
              aria-label="패널 높이"
            >
              {[25, 60, 95].map((height) => (
                <button
                  key={height}
                  className="mg-button mg-button-secondary"
                  type="button"
                  aria-pressed={sheetHeight === height}
                  onClick={() => setSheetHeight(height)}
                >
                  {height === 25 ? "작게" : height === 60 ? "기본" : "크게"}
                </button>
              ))}
            </div>
            {renderPanel()}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <SettingsPanel
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        onLogout={onLogout}
        returnFocusRef={settingsTrigger}
        sound={sound}
        onSoundChange={setSound}
      />
      <div
        className="mg-hud-toast"
        role="status"
        aria-live="polite"
        aria-atomic
      >
        {(notice || arrivalError) && (
          <div className="mg-toast mg-glass">
            <Check size={18} aria-hidden />
            <span>{arrivalError || notice}</span>
            <button
              type="button"
              className="mg-icon-button"
              aria-label="알림 닫기"
              onClick={() => {
                setNotice("");
                setArrivalError("");
              }}
            >
              <X size={18} aria-hidden />
            </button>
          </div>
        )}
      </div>
    </main>
  );
}

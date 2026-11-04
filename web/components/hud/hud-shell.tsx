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
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";
import { SettingsPanel } from "./settings-panel";

const navigation = [
  { id: "attendance", label: "출석", icon: CalendarCheck },
  { id: "meals", label: "식단", icon: Utensils },
  { id: "workouts", label: "운동", icon: Dumbbell },
  { id: "inquiries", label: "문의", icon: MessageCircle },
  { id: "menu", label: "메뉴", icon: Menu },
] as const;
type PanelId = (typeof navigation)[number]["id"];
const viewportQuery = "(max-width: 1279px)";
function subscribeViewport(onChange: () => void) {
  const media = window.matchMedia(viewportQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}
function compactSnapshot() {
  return window.matchMedia(viewportQuery).matches;
}
function serverSnapshot() {
  return false;
}

export function HudShell({
  nickname,
  onLogout,
  children,
}: {
  nickname: string;
  onLogout: () => void;
  children?: ReactNode;
}) {
  const [panel, setPanel] = useState<PanelId | null>(null);
  const [sheetHeight, setSheetHeight] = useState(60);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sound, setSound] = useState(false);
  const [night, setNight] = useState(false);
  const [overview, setOverview] = useState(true);
  const [notice, setNotice] = useState("");
  const [checkedIn, setCheckedIn] = useState(false);
  const [mealAdded, setMealAdded] = useState(false);
  const [workoutAdded, setWorkoutAdded] = useState(false);
  const [inquiry, setInquiry] = useState("");
  const [inquirySaved, setInquirySaved] = useState(false);
  const compact = useSyncExternalStore(
    subscribeViewport,
    compactSnapshot,
    serverSnapshot,
  );
  const returnFocus = useRef<HTMLButtonElement | null>(null);
  const settingsTrigger = useRef<HTMLButtonElement | null>(null);
  const hintTrigger = useRef<HTMLButtonElement | null>(null);
  const activeTitle =
    navigation.find((item) => item.id === panel)?.label ?? "내 기록";

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 4500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target;
      if (
        panel ||
        settingsOpen ||
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      )
        return;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
      )
        return;
      if (event.key.toLowerCase() === "e") {
        event.preventDefault();
        returnFocus.current = hintTrigger.current;
        setPanel("menu");
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [panel, settingsOpen]);

  function openPanel(id: PanelId, trigger: HTMLButtonElement) {
    returnFocus.current = trigger;
    setPanel((previous) => (previous === id ? null : id));
  }

  function openSettings() {
    setPanel(null);
    setSettingsOpen(true);
  }

  function renderPanel() {
    if (panel === "attendance")
      return (
        <div className="mg-hud-data">
          <p className="mg-hud-greeting">{nickname}님의 작은 시작</p>
          <h3>오늘도 한 걸음.</h3>
          <div className="mg-hud-stat-row">
            <span>이번 주 출석</span>
            <strong>
              {checkedIn ? 3 : 2}
              <small> / 3일</small>
            </strong>
          </div>
          <progress
            aria-label="예시 주간 출석 목표"
            max={3}
            value={checkedIn ? 3 : 2}
          />
          <button
            className="mg-button"
            type="button"
            disabled={checkedIn}
            onClick={() => {
              setCheckedIn(true);
              setNotice("오늘의 예시 출석을 체크했어요.");
            }}
          >
            {checkedIn ? (
              <>
                <Check size={18} aria-hidden="true" /> 오늘 출석 완료
              </>
            ) : (
              "오늘 출석해 보기"
            )}
          </button>
          <h4>
            2026년 11월 <small>예시</small>
          </h4>
          <div className="mg-hud-calendar" aria-label="11월 출석 예시 달력">
            {["일", "월", "화", "수", "목", "금", "토"].map((day) => (
              <span
                key={day}
                className="mg-calendar-weekday"
                aria-hidden="true"
              >
                {day}
              </span>
            ))}
            {Array.from({ length: 30 }, (_, index) => index + 1).map((day) => {
              const attended = [2, 3].includes(day) || (day === 4 && checkedIn);
              return (
                <span
                  key={day}
                  className="mg-hud-calendar-day"
                  data-attended={attended}
                  aria-label={`11월 ${day}일${attended ? ", 출석" : ", 출석 기록 없음"}`}
                >
                  {day}
                  {attended && <Check size={11} aria-hidden="true" />}
                </span>
              );
            })}
          </div>
          <p className="mg-hud-demo-note">
            완벽한 기록보다 다시 오는 마음이 중요해요.
          </p>
        </div>
      );
    if (panel === "meals")
      return (
        <div className="mg-hud-data">
          <h3>무엇을 먹었나요?</h3>
          <p>기억나는 한 끼부터 천천히 기록해요.</p>
          <ul className="mg-hud-list">
            {["아침", "점심", "저녁"].map((meal) => (
              <li key={meal}>
                <span>{meal}</span>
                <span>
                  {meal === "점심" && mealAdded
                    ? "식사 메모 예시"
                    : "기록 없음"}
                </span>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="mg-button"
            disabled={mealAdded}
            onClick={() => {
              setMealAdded(true);
              setNotice("식단 기록 예시를 추가했어요.");
            }}
          >
            {mealAdded ? "예시 기록 추가됨" : "식단 기록해 보기"}
          </button>
          <p className="mg-hud-demo-note">
            예시 기록은 이 화면에서만 유지돼요.
          </p>
        </div>
      );
    if (panel === "workouts")
      return (
        <div className="mg-hud-data">
          <h3>오늘의 움직임</h3>
          <p>가볍게 둘러보는 것도 좋은 시작이에요.</p>
          {workoutAdded ? (
            <ul className="mg-hud-list">
              <li>
                <span>공간 둘러보기</span>
                <span>10분 · 예시</span>
              </li>
            </ul>
          ) : (
            <p className="mg-hud-empty">아직 기록한 운동이 없어요.</p>
          )}
          <button
            className="mg-button"
            type="button"
            disabled={workoutAdded}
            onClick={() => {
              setWorkoutAdded(true);
              setNotice("운동 기록 예시를 추가했어요.");
            }}
          >
            {workoutAdded ? "예시 기록 추가됨" : "운동 기록해 보기"}
          </button>
        </div>
      );
    if (panel === "inquiries")
      return (
        <form
          className="mg-hud-data"
          onSubmit={(event) => {
            event.preventDefault();
            setInquirySaved(true);
            setNotice("문의 예시를 저장했어요. 실제로 전송되지는 않아요.");
          }}
        >
          <h3>궁금한 건 편하게.</h3>
          <p>여기서 작성한 내용은 전송되지 않아요.</p>
          <label className="mg-field">
            <span>트레이너에게 물어보고 싶은 것</span>
            <textarea
              className="mg-input"
              rows={4}
              maxLength={300}
              required
              value={inquiry}
              onChange={(event) => {
                setInquiry(event.target.value);
                setInquirySaved(false);
              }}
              placeholder="처음 온 헬스장에서 무엇부터 살펴볼까요?"
            />
          </label>
          <button
            className="mg-button"
            type="submit"
            disabled={!inquiry.trim() || inquirySaved}
          >
            {inquirySaved ? "문의 예시 저장됨" : "문의 예시 저장"}
          </button>
        </form>
      );
    return (
      <div className="mg-hud-data">
        <h3>나의 MIND GYM</h3>
        <p>{nickname}님, 반가워요.</p>
        <button
          type="button"
          className="mg-button mg-button-secondary"
          onClick={openSettings}
        >
          <Settings2 size={18} aria-hidden="true" /> 환경 설정{" "}
          <ChevronRight size={16} aria-hidden="true" />
        </button>
        <details className="mg-hud-help">
          <summary>공간 이용 안내</summary>
          <p>
            지금은 화면 구성 미리보기예요. 실제 가상 공간이 연결되면 바닥을
            누르거나 방향키로 이동할 수 있어요.
          </p>
        </details>
        <button
          type="button"
          className="mg-button mg-button-secondary"
          onClick={onLogout}
        >
          로그아웃
        </button>
      </div>
    );
  }

  return (
    <main
      className="mg-hud"
      data-lighting={night ? "night" : "day"}
      data-view={overview ? "overview" : "eye-level"}
    >
      <h1 className="sr-only">MIND GYM 가상 헬스장 미리보기</h1>
      <div className="mg-hud-world" aria-hidden="true">
        {children ?? (
          <div className="mg-hud-world-placeholder">
            <div className="mg-hud-room-floor" />
            <div className="mg-hud-room-wall" />
            <p>나만의 속도로, MIND GYM</p>
          </div>
        )}
      </div>
      <header className="mg-hud-top">
        <div className="mg-pill mg-glass mg-hud-instance">
          <strong>MIND GYM</strong>
          <span>1관</span>
          <span>12/30 · 예시</span>
        </div>
        <div className="mg-hud-tools mg-glass" aria-label="공간 설정">
          <button
            className="mg-icon-button"
            type="button"
            aria-label={sound ? "소리 끄기" : "소리 켜기"}
            aria-pressed={sound}
            onClick={() => {
              setSound((value) => !value);
              setNotice(
                "소리 설정을 바꿨어요. 현재 미리보기에는 소리가 없어요.",
              );
            }}
          >
            {sound ? (
              <Volume2 size={20} aria-hidden="true" />
            ) : (
              <VolumeX size={20} aria-hidden="true" />
            )}
          </button>
          <button
            className="mg-icon-button"
            type="button"
            aria-label={night ? "주간 조명 보기" : "야간 조명 보기"}
            aria-pressed={night}
            onClick={() => {
              setNight((value) => !value);
              setNotice("조명 미리보기를 전환했어요.");
            }}
          >
            {night ? (
              <Moon size={20} aria-hidden="true" />
            ) : (
              <Sun size={20} aria-hidden="true" />
            )}
          </button>
          <button
            className="mg-icon-button"
            type="button"
            aria-label={overview ? "눈높이 시점 선택" : "전체 보기 시점 선택"}
            aria-pressed={!overview}
            onClick={() => {
              setOverview((value) => !value);
              setNotice("시점을 선택했어요. 실제 공간 이동은 준비 중이에요.");
            }}
          >
            <View size={20} aria-hidden="true" />
          </button>
          <button
            ref={settingsTrigger}
            className="mg-icon-button"
            type="button"
            aria-label="설정 열기"
            onClick={openSettings}
          >
            <Settings2 size={20} aria-hidden="true" />
          </button>
        </div>
      </header>

      <nav className="mg-hud-rail mg-glass" aria-label="내 활동">
        {navigation.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            className="mg-hud-nav-item"
            type="button"
            aria-label={`${label} 열기`}
            aria-expanded={panel === id}
            aria-controls={panel === id ? "hud-activity-panel" : undefined}
            onClick={(event) => openPanel(id, event.currentTarget)}
          >
            <Icon size={21} aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      <div className="mg-hud-reticle" aria-hidden="true" />
      <button
        ref={hintTrigger}
        className="mg-hud-hint mg-pill mg-glass"
        type="button"
        onClick={(event) => openPanel("menu", event.currentTarget)}
      >
        <span className="mg-hud-key" aria-hidden="true">
          E
        </span>{" "}
        공간 안내 보기
      </button>
      <aside className="mg-hud-context mg-glass" aria-label="주변 공간 안내">
        <p>인포데스크 · 예시</p>
        <h2>어디부터 둘러볼까요?</h2>
        <p>공간을 익히고 내 페이스를 찾아요.</p>
        <button
          className="mg-button mg-button-secondary"
          type="button"
          onClick={(event) => openPanel("menu", event.currentTarget)}
        >
          이용 안내 <ChevronRight size={16} aria-hidden="true" />
        </button>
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
            <Icon size={20} aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </nav>
      <p className="mg-hud-demo-badge">화면 체험 · 기록은 예시예요</p>

      <nav className="mg-hud-tabs mg-glass" aria-label="내 활동 모바일">
        {navigation.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            className="mg-hud-nav-item"
            type="button"
            aria-label={`${label} 열기`}
            aria-expanded={panel === id}
            aria-controls={panel === id ? "hud-activity-panel" : undefined}
            onClick={(event) => openPanel(id, event.currentTarget)}
          >
            <Icon size={20} aria-hidden="true" />
            <span>{label}</span>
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
            style={{ "--sheet-height": `${sheetHeight}dvh` } as CSSProperties}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              if (!settingsOpen) returnFocus.current?.focus();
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
                <X size={20} aria-hidden="true" />
              </Dialog.Close>
            </div>
            <Dialog.Description className="mg-hud-demo-note">
              이 기록은 화면을 체험하기 위한 예시예요.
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
        aria-atomic="true"
      >
        {notice && (
          <div className="mg-toast mg-glass">
            <Check size={18} aria-hidden="true" />
            <span>{notice}</span>
            <button
              type="button"
              className="mg-icon-button"
              aria-label="알림 닫기"
              onClick={() => setNotice("")}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </main>
  );
}

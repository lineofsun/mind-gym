"use client";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  ArrowUpRight,
  Dumbbell,
  Eye,
  EyeOff,
  MoveUpRight,
  UserRound,
} from "lucide-react";
import {
  createAuthClient,
  type AuthClient,
  type Gender,
  type Visitor,
} from "./auth-client";
import { Button, Input, SegmentedControl, Toast } from "@/components/ui/kit";
import { HudShell } from "@/components/hud/hud-shell";
import { LoadingScreen } from "@/components/hud/loading-screen";
import { GraphicsBoundary } from "@/components/hud/graphics-boundary";
import {
  RecoveryCodeForm,
  RecoveryCodeNotice,
} from "@/components/panels/recovery-code-panel";
import { TurnstileField } from "@/components/ui/turnstile-field";
import type { ClientApi } from "@/lib/client-api";
import { LandingScene } from "@/components/world";
import type { HudWorldActions } from "@/components/hud/hud-shell";
import { exerciseIdForEquipment } from "@/lib/world/equipment-exercise";
import type { Equipment } from "@/lib/world/types";
// V1 배선: T02 월드(LandingScene)를 직접 연결한다. 로딩·간편 보기·WebGL 실패 처리는
// T08b 그래픽 모듈(GraphicsBoundary, lib/graphics)이 맡는다(ADR-007: 구동·의미 전달 > 그래픽).
/** HudShell의 renderWorld 슬롯(모듈 수준이라 재렌더 시 월드가 다시 마운트되지 않는다). */
function HudWorld(actions: HudWorldActions) {
  return (
    <LandingScene
      entered
      initialView="third"
      nickname={actions.nickname}
      gender={actions.gender}
      className="mg-scene-hud"
      onEquipmentSelect={(equipment: Equipment) => {
        const id = exerciseIdForEquipment(equipment);
        if (id) actions.onEquipmentSelect(id);
      }}
    />
  );
}
export default function LandingClient() {
  const authRef = useRef<AuthClient | null>(null);
  const authPromise = useRef<Promise<AuthClient> | null>(null);
  const authIntent = useRef(0);
  const submitting = useRef(false);
  const turnstileToken = useRef<string | null>(null);
  const [securityAttempt, setSecurityAttempt] = useState(0);
  const [recoveryCode, setRecoveryCode] = useState<string | null>(null);
  const [recovering, setRecovering] = useState(false);
  const live = process.env.NEXT_PUBLIC_API_MODE === "live";
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const [mode, setMode] = useState<"signup" | "signin">("signup");
  const [gender, setGender] = useState<Gender>("male");
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [visitor, setVisitor] = useState<Visitor | null>(null);
  const [clientApi, setClientApi] = useState<ClientApi | null>(null);
  const [error, setError] = useState("");
  const getAuth = useCallback(() => {
    if (!authPromise.current) {
      authPromise.current = createAuthClient({
        mode: process.env.NEXT_PUBLIC_API_MODE,
        storage: () => window.localStorage,
        loadLive: async () => {
          const { createRealClientApi } = await import("@/lib/client-api/real");
          return createRealClientApi({
            onRecoveryCode: setRecoveryCode,
            turnstileToken: () => turnstileToken.current ?? undefined,
          });
        },
      })
        .then((auth) => {
          authRef.current = auth;
          return auth;
        })
        .catch((cause: unknown) => {
          authPromise.current = null;
          throw cause;
        });
    }
    return authPromise.current;
  }, []);
  const changeToken = useCallback((token: string | null) => {
    turnstileToken.current = token;
  }, []);
  useEffect(() => {
    let active = true;
    const intent = authIntent.current;
    void getAuth()
      .then(async (auth) => {
        if (!active) return;
        setClientApi(auth.api);
        const user = await auth.api.auth.session();
        if (active && intent === authIntent.current && user) setVisitor(user);
      })
      .catch((cause: unknown) => {
        if (active && intent === authIntent.current)
          setError(
            live
              ? "기록 서비스에 연결하지 못했어요. 연결을 확인하거나 닉네임으로 다시 로그인해 주세요."
              : cause instanceof Error
                ? cause.message
                : "체험 데이터를 읽지 못했어요. 브라우저 저장소 설정을 확인해 주세요.",
          );
      });
    return () => {
      active = false;
    };
  }, [getAuth, live]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    setError("");
    const form = new FormData(event.currentTarget);
    const nickname = String(form.get("nickname") || "").trim(),
      password = String(form.get("password") || "");
    if (mode === "signup" && form.get("ageConfirmed") !== "on") {
      setError(
        "만 14세 이상인 분만 가입할 수 있어요. 연령 확인을 체크해 주세요.",
      );
      return;
    }
    if (mode === "signup" && password !== String(form.get("confirm") || "")) {
      setError("두 비밀번호가 같지 않아요. 다시 확인해 주세요.");
      return;
    }
    if (mode === "signup" && live && siteKey && !turnstileToken.current) {
      setError("가입 보안 확인을 완료해 주세요.");
      return;
    }
    authIntent.current += 1;
    submitting.current = true;
    setPending(true);
    try {
      const auth = await getAuth();
      setClientApi(auth.api);
      const user =
        mode === "signup"
          ? await auth.signUp({
              nickname,
              password,
              gender,
              ageConfirmed: true,
            })
          : await auth.signIn({ nickname, password });
      setVisitor(user);
    } catch (e) {
      if (
        mode === "signup" &&
        e instanceof Error &&
        "code" in e &&
        e.code === "UNAUTHENTICATED"
      )
        setMode("signin");
      setError(
        e instanceof Error
          ? e.message
          : "입장하지 못했어요. 다시 시도해 주세요.",
      );
    } finally {
      submitting.current = false;
      if (mode === "signup") {
        turnstileToken.current = null;
        setSecurityAttempt((value) => value + 1);
      }
      setPending(false);
    }
  }
  const recoveryNotice = recoveryCode ? (
    <RecoveryCodeNotice
      code={recoveryCode}
      onDone={() => setRecoveryCode(null)}
    />
  ) : null;
  if (visitor && clientApi)
    return (
      <>
        <HudShell
          api={clientApi}
          nickname={visitor.nickname}
          gender={visitor.gender}
          renderWorld={HudWorld}
          onLogout={async () => {
            authIntent.current += 1;
            try {
              await authRef.current?.signOut();
              setVisitor(null);
              setError("");
              setMode("signin");
            } catch {
              setError("로그아웃하지 못했어요. 잠시 후 다시 시도해 주세요.");
            }
          }}
        />
        {recoveryNotice}
        {error && <Toast message={error} onDismiss={() => setError("")} />}
      </>
    );
  return (
    <main className="mg-landing">
      <header className="mg-brandbar">
        <Link className="mg-wordmark" href="/" aria-label="MIND GYM 홈">
          <Dumbbell aria-hidden size={25} />
          <span>MIND GYM</span>
        </Link>
        <span className="mg-brandline">운동을 시작하는, 가장 편한 방법</span>
        {process.env.NODE_ENV === "development" && (
          <Link href="/dev/ui" className="mg-gallery-link">
            디자인 둘러보기 <ArrowUpRight size={16} aria-hidden />
          </Link>
        )}
      </header>
      <div className="mg-landing-stage">
        <section className="mg-entry mg-glass" aria-labelledby="entry-title">
          <div className="mg-entry-heading">
            <span className="mg-entry-kicker">당신의 속도로 시작해요</span>
            <h1 id="entry-title">
              처음이어도 괜찮아요.
              <br />
              천천히 둘러보세요.
            </h1>
            <p>
              눈치 보지 않고, 서두르지 않고.
              <br />
              나에게 맞는 운동을 알아가는 곳.
            </p>
          </div>
          {recovering ? (
            <RecoveryCodeForm
              recover={async (input) => {
                setPending(true);
                try {
                  const auth = await getAuth();
                  if (!auth.recover)
                    throw new Error("복구 서비스를 연결하지 못했어요.");
                  await auth.recover(input);
                } finally {
                  setPending(false);
                }
              }}
              onRecovered={() => {
                setRecovering(false);
                setMode("signin");
                setError("");
              }}
              onCancel={() => {
                setRecovering(false);
                setError("");
              }}
            />
          ) : (
            <form onSubmit={submit} className="mg-entry-form">
              {mode === "signup" && (
                <>
                  <div className="mg-avatar-preview">
                    <div className={"mg-avatar mg-avatar-" + gender}>
                      <UserRound size={48} strokeWidth={1.2} aria-hidden />
                    </div>
                    <div>
                      <strong>나의 첫 모습</strong>
                      <span>기본 아바타 미리보기</span>
                    </div>
                  </div>
                  <SegmentedControl
                    label="캐릭터 성별"
                    value={gender}
                    onValueChange={(v) => setGender(v as Gender)}
                    options={[
                      { value: "male", label: "남" },
                      { value: "female", label: "여" },
                    ]}
                  />
                </>
              )}
              {mode === "signin" && (
                <h2 className="mg-form-title">다시 만나 반가워요.</h2>
              )}
              <Input
                label="닉네임"
                name="nickname"
                placeholder="어떻게 불러드릴까요?"
                autoComplete="username"
                minLength={2}
                maxLength={12}
                pattern="[가-힣a-zA-Z0-9]{2,12}"
                required
                hint="한글·영문·숫자 2~12자"
              />
              <div className="mg-password-field">
                <Input
                  label="비밀번호"
                  name="password"
                  placeholder="8자 이상 입력해 주세요"
                  type={showPassword ? "text" : "password"}
                  autoComplete={
                    mode === "signup" ? "new-password" : "current-password"
                  }
                  minLength={8}
                  maxLength={128}
                  required
                />
                <button
                  type="button"
                  className="mg-password-reveal mg-icon-button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={
                    showPassword ? "비밀번호 숨기기" : "비밀번호 보기"
                  }
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
              {mode === "signup" && (
                <Input
                  label="비밀번호 확인"
                  name="confirm"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="한 번 더 입력해 주세요"
                  minLength={8}
                  maxLength={128}
                  required
                />
              )}
              {error && (
                <p role="alert" className="mg-form-error">
                  {error}
                </p>
              )}
              {mode === "signup" && (
                <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-white/15 px-3 py-3 text-sm leading-6">
                  <input
                    type="checkbox"
                    name="ageConfirmed"
                    required
                    className="mt-1 h-5 w-5 shrink-0 accent-[var(--mg-lime)]"
                    aria-describedby="entry-age-note"
                  />
                  <span>
                    <span className="font-semibold">만 14세 이상입니다</span>
                    <span className="ml-1 text-[var(--mg-muted)]">(필수)</span>
                    <span
                      id="entry-age-note"
                      className="block text-xs text-[var(--mg-muted)]"
                    >
                      만 14세 미만은 가입할 수 없어요.
                    </span>
                  </span>
                </label>
              )}
              {mode === "signup" && live && siteKey && (
                <TurnstileField
                  key={securityAttempt}
                  siteKey={siteKey}
                  onTokenChange={changeToken}
                  onError={setError}
                />
              )}
              <Button
                type="submit"
                disabled={pending}
                className="mg-entry-submit"
              >
                {pending ? "입장 준비 중…" : "MIND GYM 입장하기"}
                <MoveUpRight size={18} aria-hidden />
              </Button>
              <p className="mg-entry-help">
                닉네임으로 가볍게 시작하는 운동 기록
              </p>
              <button
                type="button"
                className="mg-mode-switch"
                disabled={pending}
                onClick={() => {
                  authIntent.current += 1;
                  turnstileToken.current = null;
                  setSecurityAttempt((value) => value + 1);
                  setMode(mode === "signup" ? "signin" : "signup");
                  setError("");
                }}
              >
                {mode === "signup"
                  ? "다시 오셨나요? 닉네임으로 입장"
                  : "처음 오셨나요? 나만의 캐릭터 만들기"}
              </button>
              {mode === "signin" && live && (
                <Button
                  variant="ghost"
                  disabled={pending}
                  onClick={() => {
                    authIntent.current += 1;
                    setRecovering(true);
                    setError("");
                  }}
                >
                  복구 코드로 비밀번호 재설정
                </Button>
              )}
            </form>
          )}
          <p className="mg-demo-disclosure">
            {live
              ? "닉네임으로 로그인하면 내 기록과 문의를 이어갈 수 있어요."
              : "체험 모드 · 이 브라우저에만 저장됩니다."}
            <br />
            다른 서비스에서 쓰지 않는 비밀번호를 사용해 주세요.
          </p>
          <nav
            aria-label="서비스 정책"
            className="mt-3 flex flex-wrap gap-2 text-xs text-[var(--mg-muted)]"
          >
            <Link
              className="inline-flex min-h-11 items-center px-2 underline underline-offset-4"
              href="/privacy"
              target="_blank"
              rel="noopener noreferrer"
            >
              개인정보 처리방침
            </Link>
            <Link
              className="inline-flex min-h-11 items-center px-2 underline underline-offset-4"
              href="/terms"
              target="_blank"
              rel="noopener noreferrer"
            >
              이용약관
            </Link>
          </nav>
        </section>
        <section
          className="mg-landing-visual"
          aria-label="가상 헬스장 미리보기"
        >
          <GraphicsBoundary className="mg-landing-preview">
            <div className="mg-scene mg-scene-world">
              <LandingScene
                initialView="third"
                gender={gender}
                entered={false}
                showControls={false}
                interactive={false}
              />
            </div>
          </GraphicsBoundary>
          <div className="mg-welcome-note">
            <span className="mg-welcome-dot" />
            <span>운동을 몰라도, 둘러보기부터.</span>
          </div>
        </section>
      </div>
      <footer className="mg-landing-footer">
        <span>잘하는 것보다, 시작하는 마음.</span>
        <span>
          {live
            ? "베타 서비스 · 내 속도로 운동 습관을 만들어 가요."
            : "아직은 체험 공간이에요. 함께 채워갈 준비 중입니다."}
        </span>
      </footer>
      {pending && !recoveryCode && <LoadingScreen />}
      {recoveryNotice}
    </main>
  );
}

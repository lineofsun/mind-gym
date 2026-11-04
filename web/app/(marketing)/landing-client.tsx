"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import {
  ArrowUpRight,
  Dumbbell,
  Eye,
  EyeOff,
  MoveUpRight,
  UserRound,
} from "lucide-react";
import {
  MockAuthClient,
  type AuthClient,
  type Gender,
  type Visitor,
} from "./auth-client";
import { Button, Input, SegmentedControl, Toast } from "@/components/ui/kit";
import { HudShell } from "@/components/hud/hud-shell";
import { LoadingScreen } from "@/components/hud/loading-screen";
const LandingScene = dynamic(() => import("./landing-scene"), {
  ssr: false,
  loading: () => (
    <div className="mg-scene mg-scene-wait">
      공간 미리보기를 준비하고 있어요.
    </div>
  ),
});
// V1 병합 후 위 import를 @/components/world의 LandingScene으로 교체합니다.
// entered / onEntered / className 계약은 T02의 공개 API와 같습니다.
export default function LandingClient() {
  const authRef = useRef<AuthClient | null>(null);
  const [mode, setMode] = useState<"signup" | "signin">("signup");
  const [gender, setGender] = useState<Gender>("male");
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [visitor, setVisitor] = useState<Visitor | null>(null);
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const nickname = String(form.get("nickname") || "").trim(),
      password = String(form.get("password") || "");
    if (mode === "signup" && password !== String(form.get("confirm") || "")) {
      setError("두 비밀번호가 같지 않아요. 다시 확인해 주세요.");
      return;
    }
    setPending(true);
    try {
      const auth = new MockAuthClient(window.localStorage);
      authRef.current = auth;
      const user =
        mode === "signup"
          ? await auth.signUp({ nickname, password, gender })
          : await auth.signIn({ nickname, password });
      setVisitor(user);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "입장하지 못했어요. 다시 시도해 주세요.",
      );
    } finally {
      setPending(false);
    }
  }
  if (visitor)
    return (
      <>
        <HudShell
          nickname={visitor.nickname}
          onLogout={async () => {
            try {
              await authRef.current?.signOut();
              setVisitor(null);
              setError("");
              setMode("signin");
            } catch {
              setError("로그아웃하지 못했어요. 잠시 후 다시 시도해 주세요.");
            }
          }}
        >
          <LandingScene entered className="mg-scene-hud" />
        </HudShell>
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
        <Link href="/dev/ui" className="mg-gallery-link">
          디자인 둘러보기 <ArrowUpRight size={16} aria-hidden />
        </Link>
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
                aria-label={showPassword ? "비밀번호 숨기기" : "비밀번호 보기"}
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
            <Button
              type="submit"
              disabled={pending}
              className="mg-entry-submit"
            >
              {pending ? "입장 준비 중…" : "MIND GYM 입장하기"}
              <MoveUpRight size={18} aria-hidden />
            </Button>
            <p className="mg-entry-help">
              회원가입 양식 없이 · 닉네임과 비밀번호만
            </p>
            <button
              type="button"
              className="mg-mode-switch"
              onClick={() => {
                setMode(mode === "signup" ? "signin" : "signup");
                setError("");
              }}
            >
              {mode === "signup"
                ? "다시 오셨나요? 닉네임으로 입장"
                : "처음 오셨나요? 나만의 캐릭터 만들기"}
            </button>
          </form>
          <p className="mg-demo-disclosure">
            체험 모드 · 이 브라우저에만 저장됩니다.
            <br />
            다른 서비스에서 쓰지 않는 비밀번호를 사용해 주세요.
          </p>
        </section>
        <section
          className="mg-landing-visual"
          aria-label="가상 헬스장 미리보기"
        >
          <LandingScene entered={false} />
          <div className="mg-welcome-note">
            <span className="mg-welcome-dot" />
            <span>운동을 몰라도, 둘러보기부터.</span>
          </div>
        </section>
      </div>
      <footer className="mg-landing-footer">
        <span>잘하는 것보다, 시작하는 마음.</span>
        <span>아직은 체험 공간이에요. 함께 채워갈 준비 중입니다.</span>
      </footer>
      {pending && <LoadingScreen progress={65} />}
    </main>
  );
}

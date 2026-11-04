"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { Check, Copy, KeyRound } from "lucide-react";
import { Button, Dialog, Input } from "@/components/ui/kit";

export interface RecoveryCodeNoticeProps {
  code: string;
  /** The host must clear the code from memory when this callback runs. */
  onDone: () => void;
}

export function RecoveryCodeNotice(props: RecoveryCodeNoticeProps) {
  return <RecoveryCodeNoticeSession key={props.code} {...props} />;
}

function RecoveryCodeNoticeSession({ code, onDone }: RecoveryCodeNoticeProps) {
  const [saved, setSaved] = useState(false);
  const [copying, setCopying] = useState(false);
  const [message, setMessage] = useState("");
  const noticeId = useId();

  function finish() {
    if (!saved) {
      setMessage("코드를 저장한 뒤 아래 확인란을 체크해 주세요.");
      return;
    }
    onDone();
  }

  async function copy() {
    if (copying) return;
    setCopying(true);
    try {
      await navigator.clipboard.writeText(code);
      setMessage("코드를 복사했어요. 안전한 곳에 저장해 주세요.");
    } catch {
      setMessage(
        "자동 복사를 사용할 수 없어요. 위 코드를 선택해 직접 복사해 주세요.",
      );
    } finally {
      setCopying(false);
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) finish();
      }}
      title="복구 코드를 저장해 주세요"
      description="이 코드를 저장하면 비밀번호를 잊어도 다시 설정할 수 있어요. 이 안내를 닫으면 코드를 다시 볼 수 없어요."
    >
      <div className="grid gap-5" data-testid="recovery-code-notice">
        <div className="flex items-start gap-3 rounded-2xl border border-[var(--mg-border)] bg-white/5 p-4">
          <KeyRound
            className="mt-0.5 shrink-0 text-[var(--mg-lime)]"
            size={22}
            aria-hidden
          />
          <p
            id={noticeId}
            className="text-sm leading-relaxed text-[var(--mg-muted)]"
          >
            코드는 한 번만 보여 드려요. 비밀번호 관리자나 본인만 볼 수 있는 곳에
            보관하고, 다른 사람에게 알려 주지 마세요. 비밀번호를 복구하면 이전
            코드는 새 코드로 바뀝니다.
          </p>
        </div>
        <Input
          label="나의 복구 코드"
          value={code}
          readOnly
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby={noticeId}
          onFocus={(event) => event.currentTarget.select()}
          onClick={(event) => event.currentTarget.select()}
          className="font-mono text-lg tracking-wider"
        />
        <Button variant="secondary" onClick={copy} disabled={copying}>
          <Copy size={18} aria-hidden /> {copying ? "복사 중…" : "코드 복사"}
        </Button>
        <p
          role="status"
          className="min-h-6 text-sm leading-relaxed text-[var(--mg-muted)]"
        >
          {message}
        </p>
        <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-[var(--mg-border)] p-3 text-sm leading-6">
          <input
            type="checkbox"
            checked={saved}
            onChange={(event) => setSaved(event.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--mg-lime)]"
          />
          <span>복구 코드를 안전한 곳에 저장했어요</span>
        </label>
        <Button onClick={finish} disabled={!saved}>
          <Check size={18} aria-hidden /> 저장했어요
        </Button>
      </div>
    </Dialog>
  );
}

export interface RecoveryCodeFormProps {
  recover: (input: {
    nickname: string;
    recoveryCode: string;
    password: string;
  }) => Promise<void>;
  /** A replacement recovery code is delivered separately by the host API callback. */
  onRecovered: () => void;
  onCancel: () => void;
}

type RecoveryFields = "nickname" | "recoveryCode" | "password" | "confirm";
const emptyFields = {
  nickname: "",
  recoveryCode: "",
  password: "",
  confirm: "",
};

function recoveryError(error: unknown): string {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? error.code
      : undefined;
  if (code === "RATE_LIMITED")
    return "복구 요청이 많아요. 잠시 기다린 뒤 다시 시도해 주세요.";
  if (code === "INVALID_CREDENTIALS")
    return "닉네임 또는 복구 코드를 확인해 주세요. 이미 사용한 코드는 다시 쓸 수 없어요.";
  if (code === "VALIDATION")
    return "입력한 닉네임·복구 코드·새 비밀번호를 확인해 주세요.";
  return "비밀번호를 재설정하지 못했어요. 연결을 확인한 뒤 다시 시도해 주세요.";
}

export function RecoveryCodeForm({
  recover,
  onRecovered,
  onCancel,
}: RecoveryCodeFormProps) {
  const [fields, setFields] = useState(emptyFields);
  const [errors, setErrors] = useState<Partial<Record<RecoveryFields, string>>>(
    {},
  );
  const [requestError, setRequestError] = useState("");
  const [pending, setPending] = useState(false);
  const submitting = useRef(false);
  const headingId = useId();

  function change(field: RecoveryFields, value: string) {
    setFields((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setRequestError("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const nickname = fields.nickname.trim().normalize("NFKC");
    const recoveryCode = fields.recoveryCode.trim();
    const nextErrors: Partial<Record<RecoveryFields, string>> = {};
    if (!/^[가-힣a-zA-Z0-9]{2,12}$/.test(nickname))
      nextErrors.nickname = "닉네임은 한글·영문·숫자 2~12자로 입력해 주세요.";
    if (!/^[A-Za-z0-9_-]{12}$/.test(recoveryCode))
      nextErrors.recoveryCode = "복구 코드는 영문·숫자·밑줄·하이픈 12자리예요.";
    if (fields.password.length < 8 || fields.password.length > 128)
      nextErrors.password = "새 비밀번호는 8~128자로 입력해 주세요.";
    if (!fields.confirm || fields.password !== fields.confirm)
      nextErrors.confirm = "두 비밀번호가 같지 않아요.";
    setErrors(nextErrors);
    setRequestError("");
    const firstError = Object.keys(nextErrors)[0];
    if (firstError) {
      const invalidInput = event.currentTarget.elements.namedItem(firstError);
      if (invalidInput instanceof HTMLElement) invalidInput.focus();
      return;
    }
    submitting.current = true;
    setPending(true);
    try {
      await recover({ nickname, recoveryCode, password: fields.password });
    } catch (error) {
      setRequestError(recoveryError(error));
      return;
    } finally {
      submitting.current = false;
      setPending(false);
    }
    setFields(emptyFields);
    onRecovered();
  }

  return (
    <section
      className="grid gap-5"
      aria-labelledby={headingId}
      data-testid="recovery-code-form"
    >
      <div>
        <h2 id={headingId} className="text-xl font-semibold">
          비밀번호를 다시 설정해요
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[var(--mg-muted)]">
          가입할 때 저장한 복구 코드를 입력해 주세요. 재설정 후에는 새 복구
          코드를 저장하고 새 비밀번호로 로그인할 수 있어요.
        </p>
      </div>
      <form
        onSubmit={submit}
        noValidate
        className="grid gap-4"
        aria-busy={pending}
      >
        <Input
          label="닉네임"
          name="nickname"
          value={fields.nickname}
          onChange={(event) => change("nickname", event.target.value)}
          autoComplete="username"
          maxLength={24}
          required
          disabled={pending}
          error={errors.nickname}
        />
        <Input
          label="복구 코드"
          name="recoveryCode"
          value={fields.recoveryCode}
          onChange={(event) => change("recoveryCode", event.target.value)}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={64}
          hint="대문자·소문자를 구분해요. 숫자 PIN과 다른 12자리 코드예요."
          required
          disabled={pending}
          error={errors.recoveryCode}
          className="font-mono"
        />
        <Input
          label="새 비밀번호"
          name="password"
          type="password"
          value={fields.password}
          onChange={(event) => change("password", event.target.value)}
          autoComplete="new-password"
          minLength={8}
          maxLength={128}
          required
          disabled={pending}
          error={errors.password}
        />
        <Input
          label="새 비밀번호 확인"
          name="confirm"
          type="password"
          value={fields.confirm}
          onChange={(event) => change("confirm", event.target.value)}
          autoComplete="new-password"
          minLength={8}
          maxLength={128}
          required
          disabled={pending}
          error={errors.confirm}
        />
        {requestError && (
          <p role="alert" className="mg-form-error">
            {requestError}
          </p>
        )}
        <Button type="submit" disabled={pending}>
          {pending ? "재설정 중…" : "비밀번호 재설정"}
        </Button>
        <Button
          variant="ghost"
          disabled={pending}
          onClick={() => {
            setFields(emptyFields);
            setErrors({});
            setRequestError("");
            onCancel();
          }}
        >
          로그인으로 돌아가기
        </Button>
      </form>
    </section>
  );
}

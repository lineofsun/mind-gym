"use client";

import Script from "next/script";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/kit";

export interface TurnstileFieldProps {
  siteKey: string;
  onTokenChange: (token: string | null) => void;
  onError?: (message: string) => void;
}

interface TurnstileApi {
  render(
    container: HTMLElement,
    options: {
      sitekey: string;
      action: string;
      language: string;
      theme: "dark";
      size: "compact";
      "response-field": false;
      retry: "never";
      "refresh-expired": "never";
      "refresh-timeout": "never";
      callback: (token: string) => void;
      "error-callback": () => boolean;
      "expired-callback": () => void;
      "timeout-callback": () => void;
      "unsupported-callback": () => void;
    },
  ): string;
  reset(widgetId: string): void;
  remove(widgetId: string): void;
}

const failedMessage = "보안 확인을 완료하지 못했어요. 다시 확인해 주세요.";
const messages = {
  loading: "가입 보안 확인을 불러오고 있어요.",
  checking: "아래 보안 확인을 완료해 주세요.",
  verified: "가입 보안 확인이 완료됐어요.",
  expired: "확인 시간이 지나 다시 보안 확인을 진행하고 있어요.",
  error: failedMessage,
  scriptError:
    "보안 확인을 불러오지 못했어요. 연결을 확인한 뒤 페이지를 새로고침해 주세요. 입력한 내용은 다시 작성해야 해요.",
};

/** Remount with a new React key after every signup attempt: tokens are single-use. */
export function TurnstileField(props: TurnstileFieldProps) {
  return <TurnstileFieldSession key={props.siteKey} {...props} />;
}

function TurnstileFieldSession({
  siteKey,
  onTokenChange,
  onError,
}: TurnstileFieldProps) {
  const container = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onTokenChange, onError });
  const resetWidget = useRef<(() => void) | null>(null);
  const scriptLoaded = useRef(false);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState<keyof typeof messages>("loading");
  const labelId = useId(),
    statusId = useId();

  function handleScriptReady() {
    // A pending shared script can finish after its original field unmounted.
    if (!container.current || scriptLoaded.current) return;
    scriptLoaded.current = true;
    setReady(true);
    setStatus("checking");
  }

  useEffect(() => {
    callbacks.current = { onTokenChange, onError };
  }, [onTokenChange, onError]);

  useEffect(() => {
    if (!ready || !container.current) {
      callbacks.current.onTokenChange(null);
      return () => callbacks.current.onTokenChange(null);
    }
    const api = (window as Window & { turnstile?: TurnstileApi }).turnstile;
    let disposed = false;
    let widgetId: string | undefined;
    callbacks.current.onTokenChange(null);

    function fail() {
      if (!disposed) {
        callbacks.current.onTokenChange(null);
        setStatus("error");
        callbacks.current.onError?.(failedMessage);
      }
      return true; // The widget must not log provider errors after we handled them.
    }

    if (!api) {
      queueMicrotask(() => {
        if (disposed) return;
        setStatus("scriptError");
        callbacks.current.onError?.(messages.scriptError);
      });
    } else {
      try {
        widgetId = api.render(container.current, {
          sitekey: siteKey,
          action: "signup",
          language: "ko",
          theme: "dark",
          size: "compact",
          "response-field": false,
          retry: "never",
          "refresh-expired": "never",
          "refresh-timeout": "never",
          callback: (token) => {
            if (disposed) return;
            if (!token) {
              fail();
              return;
            }
            callbacks.current.onTokenChange(token);
            setStatus("verified");
          },
          "error-callback": fail,
          "expired-callback": () => {
            if (disposed) return;
            callbacks.current.onTokenChange(null);
            setStatus("expired");
            queueMicrotask(() => {
              if (disposed || widgetId === undefined) return;
              try {
                api.reset(widgetId);
              } catch {
                fail();
              }
            });
          },
          "timeout-callback": fail,
          "unsupported-callback": fail,
        });
        resetWidget.current = () => {
          if (disposed || widgetId === undefined) return;
          try {
            api.reset(widgetId);
          } catch {
            fail();
          }
        };
      } catch {
        queueMicrotask(fail);
      }
    }
    return () => {
      disposed = true;
      resetWidget.current = null;
      callbacks.current.onTokenChange(null);
      if (api && widgetId !== undefined) {
        try {
          api.remove(widgetId);
        } catch {
          /* Token is already invalidated. */
        }
      }
    };
  }, [ready, siteKey]);

  return (
    <section
      className="grid min-w-0 gap-3"
      aria-labelledby={labelId}
      aria-describedby={statusId}
    >
      <Script
        id="mind-gym-turnstile"
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onLoad={handleScriptReady}
        onReady={handleScriptReady}
        onError={() => {
          if (!container.current) return;
          callbacks.current.onTokenChange(null);
          setStatus("scriptError");
          callbacks.current.onError?.(messages.scriptError);
        }}
      />
      <p id={labelId} className="text-sm font-semibold">
        가입 보안 확인
      </p>
      <div ref={container} className="min-w-0" />
      <p
        id={statusId}
        role="status"
        aria-live="polite"
        className="text-sm leading-relaxed text-[var(--mg-muted)]"
      >
        {messages[status]}
      </p>
      {status === "error" && (
        <Button
          variant="secondary"
          onClick={() => {
            callbacks.current.onTokenChange(null);
            setStatus("checking");
            if (resetWidget.current) resetWidget.current();
            else setStatus("scriptError");
          }}
        >
          보안 확인 다시 하기
        </Button>
      )}
      {status === "scriptError" && (
        <Button variant="secondary" onClick={() => window.location.reload()}>
          페이지 새로고침
        </Button>
      )}
    </section>
  );
}

"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { LogOut, X } from "lucide-react";
import { useState, type RefObject } from "react";
import {
  graphicsPolicy,
  type GraphicsQuality,
  type GraphicsView,
} from "@/lib/graphics";
import { useGraphicsStore } from "@/lib/graphics-store";

export type HudPreferences = {
  quality: "auto" | "low" | "medium" | "high";
  sound: boolean;
  sensitivity: number;
  inverted: boolean;
  fov: number;
  headBob: boolean;
  textSize: "normal" | "large";
};

export function SettingsPanel({
  open,
  onOpenChange,
  onLogout,
  returnFocusRef,
  sound,
  onSoundChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onLogout: () => void;
  returnFocusRef?: RefObject<HTMLButtonElement | null>;
  sound?: boolean;
  onSoundChange?: (enabled: boolean) => void;
}) {
  const {
    capabilities,
    preferences,
    update: updateGraphics,
  } = useGraphicsStore();
  const policy = capabilities
    ? graphicsPolicy(capabilities, preferences)
    : null;
  const [settings, setSettings] = useState<HudPreferences>({
    quality: "auto",
    sound: false,
    sensitivity: 50,
    inverted: false,
    fov: 70,
    headBob: false,
    textSize: "normal",
  });

  function update<Key extends keyof HudPreferences>(
    key: Key,
    value: HudPreferences[Key],
  ) {
    setSettings((previous) => ({ ...previous, [key]: value }));
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="mg-overlay" />
        <Dialog.Content
          className="mg-dialog mg-glass mg-settings-panel"
          onCloseAutoFocus={(event) => {
            if (returnFocusRef?.current) {
              event.preventDefault();
              returnFocusRef.current.focus();
            }
          }}
        >
          <div className="mg-hud-panel-header">
            <Dialog.Title>나에게 편한 환경</Dialog.Title>
            <Dialog.Close className="mg-icon-button" aria-label="설정 닫기">
              <X size={20} aria-hidden="true" />
            </Dialog.Close>
          </div>
          <Dialog.Description className="mg-hud-demo-note">
            그래픽과 화면 방식은 이 기기에 저장돼요. 그림자와 후처리를 끄고
            가볍게 시작해요.
          </Dialog.Description>
          <div className="mg-settings-grid">
            <label className="mg-settings-field">
              <span>그래픽 품질</span>
              <select
                className="mg-input"
                aria-label="그래픽 품질"
                value={preferences.quality}
                onChange={(event) =>
                  updateGraphics({
                    quality: event.target.value as GraphicsQuality,
                  })
                }
              >
                <option value="auto">기기에 맞게 자동</option>
                <option value="low">가볍게</option>
                <option value="medium">균형 있게</option>
                <option value="high">선명하게</option>
              </select>
              <small>
                자동 설정: PC는 균형 있게, 휴대폰은 가볍게
                {policy
                  ? ` · 현재 ${policy.tier === "low" ? "가볍게" : policy.tier === "medium" ? "균형 있게" : "선명하게"}`
                  : ""}
              </small>
            </label>
            <label className="mg-settings-field">
              <span>화면 방식</span>
              <select
                className="mg-input"
                aria-label="화면 방식"
                value={preferences.view}
                onChange={(event) =>
                  updateGraphics({ view: event.target.value as GraphicsView })
                }
              >
                <option value="auto">기기에 맞게 자동</option>
                <option value="3d" disabled={capabilities?.webgl === false}>
                  3D 공간 보기
                </option>
                <option value="simple">간편 보기 · 기록과 문의</option>
              </select>
              <small>
                간편 보기에서는 3D 없이 모든 기록과 문의를 사용할 수 있어요.
              </small>
            </label>
            <label className="mg-settings-field mg-settings-switch-row">
              <span>환경음</span>
              <input
                className="mg-switch"
                type="checkbox"
                role="switch"
                checked={sound ?? settings.sound}
                onChange={(event) => {
                  update("sound", event.target.checked);
                  onSoundChange?.(event.target.checked);
                }}
              />
            </label>
            <label className="mg-settings-field">
              <span>
                시점 감도 <output>{settings.sensitivity}%</output>
              </span>
              <input
                type="range"
                min={10}
                max={100}
                step={5}
                value={settings.sensitivity}
                onChange={(event) =>
                  update("sensitivity", Number(event.target.value))
                }
              />
            </label>
            <label className="mg-settings-field mg-settings-switch-row">
              <span>위아래 시점 반전</span>
              <input
                className="mg-switch"
                type="checkbox"
                role="switch"
                checked={settings.inverted}
                onChange={(event) => update("inverted", event.target.checked)}
              />
            </label>
            <label className="mg-settings-field">
              <span>
                시야각 <output>{settings.fov}°</output>
              </span>
              <input
                type="range"
                min={60}
                max={90}
                step={5}
                value={settings.fov}
                onChange={(event) => update("fov", Number(event.target.value))}
              />
              <small>한 화면에 보이는 공간의 넓이예요.</small>
            </label>
            <label className="mg-settings-field mg-settings-switch-row">
              <span>걷기 흔들림</span>
              <input
                className="mg-switch"
                type="checkbox"
                role="switch"
                checked={settings.headBob}
                onChange={(event) => update("headBob", event.target.checked)}
              />
            </label>
            <label className="mg-settings-field">
              <span>글자 크기</span>
              <select
                className="mg-input"
                value={settings.textSize}
                onChange={(event) =>
                  update(
                    "textSize",
                    event.target.value as HudPreferences["textSize"],
                  )
                }
              >
                <option value="normal">기본</option>
                <option value="large">크게</option>
              </select>
              <p
                style={{
                  fontSize: settings.textSize === "large" ? "1.25rem" : "1rem",
                }}
              >
                내 속도로, 한 걸음씩.
              </p>
            </label>
          </div>
          <button
            type="button"
            className="mg-button mg-button-secondary"
            onClick={() => {
              onOpenChange(false);
              onLogout();
            }}
          >
            <LogOut size={18} aria-hidden="true" /> 로그아웃
          </button>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

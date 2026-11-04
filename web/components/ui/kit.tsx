"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import * as TabsPrimitive from "@radix-ui/react-tabs";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { Check, UserRound, X } from "lucide-react";
import {
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type ReactElement,
  type ReactNode,
} from "react";

function classes(...values: (string | undefined | false)[]) {
  return values.filter(Boolean).join(" ");
}

export function GlassPanel({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return <div className={classes("mg-glass", className)} {...props} />;
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost";
}

export function Button({
  variant = "primary",
  className,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={classes(
        "mg-button min-h-11",
        variant !== "primary" && `mg-button-${variant}`,
        className,
      )}
      {...props}
    />
  );
}

export function IconButton({
  label,
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type={type}
      aria-label={label}
      className={classes("mg-icon-button min-h-11 min-w-11", className)}
      {...props}
    />
  );
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
  error?: string;
}

export function Input({
  label,
  hint,
  error,
  id,
  className,
  "aria-describedby": describedBy,
  ...props
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const descriptions =
    [describedBy, hint && `${inputId}-hint`, error && `${inputId}-error`]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <div className="mg-field">
      <label htmlFor={inputId}>
        {label}
        {props.required && <span className="sr-only"> (필수)</span>}
      </label>
      <input
        {...props}
        id={inputId}
        aria-invalid={error ? true : props["aria-invalid"]}
        aria-describedby={descriptions}
        className={classes("mg-input min-h-11", className)}
      />
      {hint && (
        <p id={`${inputId}-hint`} className="mg-field-hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${inputId}-error`} className="mg-field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export interface PinInputProps extends Omit<
  InputProps,
  "value" | "onChange" | "type" | "maxLength" | "minLength"
> {
  value: string;
  onChange: (value: string) => void;
  length?: 4 | 5 | 6;
}

export function PinInput({
  value,
  onChange,
  length = 6,
  hint,
  ...props
}: PinInputProps) {
  return (
    <Input
      {...props}
      value={value}
      onChange={(event) =>
        onChange(event.target.value.replace(/\D/g, "").slice(0, length))
      }
      type="text"
      inputMode="numeric"
      autoComplete="one-time-code"
      minLength={4}
      maxLength={length}
      pattern={`[0-9]{4,${length}}`}
      hint={hint ?? `숫자 4~${length}자리로 입력해 주세요.`}
      className={classes("mg-pin-input", props.className)}
    />
  );
}

export function Toggle({
  label,
  checked,
  onCheckedChange,
  disabled = false,
}: {
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className="mg-toggle min-h-11"
    >
      <span>{label}</span>
      <span
        className="mg-toggle-track"
        data-state={checked ? "checked" : "unchecked"}
        aria-hidden="true"
      >
        <span>{checked ? <Check size={12} /> : null}</span>
      </span>
    </button>
  );
}

export interface SegmentOption {
  value: string;
  label: string;
}

export function SegmentedControl({
  label,
  value,
  onValueChange,
  options,
  name,
  disabled = false,
}: {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  options: SegmentOption[];
  name?: string;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <fieldset className="mg-segmented" disabled={disabled}>
      <legend>{label}</legend>
      <div className="mg-segmented-options">
        {options.map((option) => (
          <label
            key={option.value}
            className="mg-segment min-h-11"
            data-state={value === option.value ? "checked" : "unchecked"}
          >
            <input
              type="radio"
              className="sr-only"
              name={name ?? id}
              value={option.value}
              checked={value === option.value}
              onChange={() => onValueChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export interface TabItem {
  value: string;
  label: string;
  content: ReactNode;
}

export function Tabs({
  label,
  items,
  defaultValue,
  value,
  onValueChange,
}: {
  label: string;
  items: TabItem[];
  defaultValue?: string;
  value?: string;
  onValueChange?: (value: string) => void;
}) {
  return (
    <TabsPrimitive.Root
      className="mg-tabs"
      defaultValue={defaultValue ?? items[0]?.value}
      value={value}
      onValueChange={onValueChange}
    >
      <TabsPrimitive.List className="mg-tabs-list" aria-label={label}>
        {items.map((item) => (
          <TabsPrimitive.Trigger
            key={item.value}
            className="mg-tabs-trigger min-h-11"
            value={item.value}
          >
            {item.label}
          </TabsPrimitive.Trigger>
        ))}
      </TabsPrimitive.List>
      {items.map((item) => (
        <TabsPrimitive.Content
          className="mg-tabs-content"
          key={item.value}
          value={item.value}
        >
          {item.content}
        </TabsPrimitive.Content>
      ))}
    </TabsPrimitive.Root>
  );
}

export function Tooltip({
  content,
  children,
}: {
  content: ReactNode;
  children: ReactElement;
}) {
  return (
    <TooltipPrimitive.Provider delayDuration={250}>
      <TooltipPrimitive.Root>
        <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
        <TooltipPrimitive.Portal>
          <TooltipPrimitive.Content
            className="mg-tooltip"
            sideOffset={8}
            collisionPadding={12}
          >
            {content}
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
}

export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  trigger?: ReactElement;
}

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  trigger,
}: DialogProps) {
  const descriptionId = useId();
  const returnFocus = useRef<HTMLElement | null>(null);
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      {trigger && (
        <DialogPrimitive.Trigger asChild>{trigger}</DialogPrimitive.Trigger>
      )}
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="mg-overlay" />
        <DialogPrimitive.Content
          className="mg-dialog mg-glass"
          aria-describedby={description ? descriptionId : undefined}
          onOpenAutoFocus={() => {
            returnFocus.current =
              document.activeElement instanceof HTMLElement
                ? document.activeElement
                : null;
          }}
          onCloseAutoFocus={(event) => {
            if (!trigger && returnFocus.current?.isConnected) {
              event.preventDefault();
              returnFocus.current.focus();
            }
          }}
        >
          <header className="mg-dialog-header">
            <DialogPrimitive.Title>{title}</DialogPrimitive.Title>
            <DialogPrimitive.Close asChild>
              <IconButton label={`${title} 닫기`}>
                <X aria-hidden="true" size={20} />
              </IconButton>
            </DialogPrimitive.Close>
          </header>
          {description && (
            <DialogPrimitive.Description
              id={descriptionId}
              className="mg-dialog-description"
            >
              {description}
            </DialogPrimitive.Description>
          )}
          <div className="mg-dialog-body">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export function BottomSheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  trigger,
  initialSnap = 60,
}: DialogProps & { initialSnap?: 25 | 60 | 95 }) {
  const [snap, setSnap] = useState<25 | 60 | 95>(initialSnap);
  const descriptionId = useId();
  const returnFocus = useRef<HTMLElement | null>(null);
  const dragStart = useRef<{ y: number; snap: number } | null>(null);
  const dragged = useRef(false);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      {trigger && (
        <DialogPrimitive.Trigger asChild>{trigger}</DialogPrimitive.Trigger>
      )}
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="mg-overlay" />
        <DialogPrimitive.Content
          className="mg-sheet mg-glass"
          style={{ height: `${snap}dvh`, maxHeight: "95dvh" }}
          aria-describedby={description ? descriptionId : undefined}
          onOpenAutoFocus={() => {
            returnFocus.current =
              document.activeElement instanceof HTMLElement
                ? document.activeElement
                : null;
          }}
          onCloseAutoFocus={(event) => {
            if (!trigger && returnFocus.current?.isConnected) {
              event.preventDefault();
              returnFocus.current.focus();
            }
          }}
        >
          <button
            type="button"
            className="mg-sheet-grip min-h-11"
            style={{ touchAction: "none" }}
            aria-label={`패널 높이 조절, 현재 ${snap}%. 누르거나 위아래로 끌어 변경`}
            onPointerDown={(event) => {
              if (event.button !== 0) return;
              dragStart.current = { y: event.clientY, snap };
              dragged.current = false;
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerUp={(event) => {
              if (!dragStart.current) return;
              const distance = dragStart.current.y - event.clientY;
              if (Math.abs(distance) > 8) {
                dragged.current = true;
                const target =
                  dragStart.current.snap +
                  (distance / window.innerHeight) * 100;
                const closest = ([25, 60, 95] as const).reduce(
                  (best, candidate) =>
                    Math.abs(candidate - target) < Math.abs(best - target)
                      ? candidate
                      : best,
                );
                setSnap(closest);
              }
              dragStart.current = null;
            }}
            onPointerCancel={() => {
              dragStart.current = null;
            }}
            onClick={(event) => {
              if (dragged.current && event.detail !== 0) {
                dragged.current = false;
                return;
              }
              dragged.current = false;
              setSnap((value) => (value === 25 ? 60 : value === 60 ? 95 : 25));
            }}
          >
            <span className="mg-sheet-handle" aria-hidden="true" />
          </button>
          <header className="mg-dialog-header">
            <DialogPrimitive.Title>{title}</DialogPrimitive.Title>
            <DialogPrimitive.Close asChild>
              <IconButton label={`${title} 닫기`}>
                <X aria-hidden="true" size={20} />
              </IconButton>
            </DialogPrimitive.Close>
          </header>
          {description && (
            <DialogPrimitive.Description
              id={descriptionId}
              className="mg-dialog-description"
            >
              {description}
            </DialogPrimitive.Description>
          )}
          <div
            className="mg-sheet-controls"
            role="group"
            aria-label="패널 높이"
          >
            {([25, 60, 95] as const).map((height) => (
              <button
                key={height}
                type="button"
                aria-pressed={snap === height}
                onClick={() => setSnap(height)}
                className="mg-button mg-button-secondary min-h-11"
              >
                {height}%
              </button>
            ))}
          </div>
          <div className="mg-sheet-body">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export function Toast({
  message,
  onDismiss,
}: {
  message: string;
  onDismiss: () => void;
}) {
  return (
    <div
      className="mg-toast"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      <Check size={20} aria-hidden="true" />
      <p>{message}</p>
      <IconButton label="알림 닫기" onClick={onDismiss}>
        <X size={18} aria-hidden="true" />
      </IconButton>
    </div>
  );
}

export function Pill({
  children,
  tone = "neutral",
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { tone?: string }) {
  return (
    <span {...props} data-tone={tone} className={classes("mg-pill", className)}>
      {children}
    </span>
  );
}

export function StatChip({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="mg-stat">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

export function ProfileCard({
  name,
  role,
  description,
  avatar,
  children,
}: {
  name: string;
  role: string;
  description?: string;
  avatar?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <article className="mg-profile">
      <div className="mg-profile-avatar" aria-hidden="true">
        {avatar ?? <UserRound size={36} />}
      </div>
      <div>
        <h3>{name}</h3>
        <p className="mg-profile-role">{role}</p>
        {description && <p>{description}</p>}
      </div>
      {children}
    </article>
  );
}

export function ProgressRing({
  value,
  label,
}: {
  value: number;
  label: string;
}) {
  const percent = Math.min(
    100,
    Math.max(0, Number.isFinite(value) ? value : 0),
  );
  const circumference = 2 * Math.PI * 42;
  return (
    <div
      className="mg-ring"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-label={label}
    >
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle
          cx="50"
          cy="50"
          r="42"
          fill="none"
          stroke="currentColor"
          strokeWidth="6"
          opacity="0.18"
        />
        <circle
          cx="50"
          cy="50"
          r="42"
          fill="none"
          stroke="var(--mg-lime, #c6ff3d)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - percent / 100)}
          transform="rotate(-90 50 50)"
        />
      </svg>
      <span className="mg-ring-value" aria-hidden="true">
        {Math.round(percent)}%
      </span>
      <span className="mg-ring-label">{label}</span>
    </div>
  );
}

export function CalendarCell({
  day,
  count,
  onClick,
}: {
  day: string | number;
  count: number;
  onClick?: () => void;
}) {
  const label = `${day}일, 기록 ${Math.max(0, count)}회`;
  const content = (
    <>
      <span>{day}일</span>
      {count > 0 && <Check size={12} aria-hidden="true" />}
    </>
  );
  return onClick ? (
    <button
      type="button"
      className="mg-calendar min-h-11 min-w-11"
      aria-label={label}
      data-count={Math.min(3, Math.max(0, count))}
      onClick={onClick}
    >
      {content}
    </button>
  ) : (
    <span
      className="mg-calendar"
      role="img"
      aria-label={label}
      data-count={Math.min(3, Math.max(0, count))}
    >
      {content}
    </span>
  );
}

export interface RailItem {
  id: string;
  label: string;
  icon: ReactNode;
}

export function IconRail({
  items,
  value,
  onValueChange,
  label = "기록 메뉴",
}: {
  items: RailItem[];
  value?: string;
  onValueChange: (value: string) => void;
  label?: string;
}) {
  return (
    <nav className="mg-icon-rail" aria-label={label}>
      {items.map((item) => (
        <Tooltip key={item.id} content={item.label}>
          <IconButton
            label={item.label}
            aria-pressed={value === item.id}
            onClick={() => onValueChange(item.id)}
          >
            {item.icon}
          </IconButton>
        </Tooltip>
      ))}
    </nav>
  );
}

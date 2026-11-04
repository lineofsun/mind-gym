import { appendFileSync, mkdirSync, readdirSync, statSync, unlinkSync } from "node:fs";
import { join } from "node:path";

/**
 * 브리지 로거. 호출자는 작업 id·카운트·분류 문자열만 넘긴다(페이로드·답변 본문 금지, D10 §4).
 * 방어적으로 연락처·URL 패턴을 가리고 길이를 자른다. 파일 로그는 기본 꺼짐이며 켜도 7일 순환.
 */
export interface Logger {
  info(message: string): void;
  warn(message: string): void;
  error(message: string): void;
  debug(message: string): void;
}

export interface DebugFileOptions {
  dir: string;
  retentionDays: number;
}

export interface LoggerOptions {
  debugFile?: DebugFileOptions;
  /** 콘솔 대신 받을 싱크(테스트용). 지정하지 않으면 stdout/stderr. */
  sink?: (line: string) => void;
  now?: () => Date;
  maxLength?: number;
}

export interface BridgeLogger extends Logger {
  readonly debugEnabled: boolean;
  close(): void;
}

const URL_PATTERN = /https?:\/\/[^\s"'<>]+/gi;
const EMAIL_PATTERN = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
// 한국 전화번호 형태(0으로 시작: 010-1234-5678, 02-123-4567, 01012345678)
const PHONE_PATTERN = /\b0\d{1,2}[-.\s]?\d{3,4}[-.\s]?\d{4}\b/g;

export function redact(text: string, maxLength = 400): string {
  let output = text
    .replace(URL_PATTERN, "[url]")
    .replace(EMAIL_PATTERN, "[email]")
    .replace(PHONE_PATTERN, "[phone]");
  if (output.length > maxLength) output = `${output.slice(0, maxLength)}…(truncated)`;
  return output;
}

function dayStamp(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function rotateDebugLogs(dir: string, retentionDays: number, now: Date): string[] {
  const removed: string[] = [];
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return removed;
  }
  const cutoff = now.getTime() - retentionDays * 24 * 60 * 60 * 1000;
  for (const entry of entries) {
    if (!/^bridge-\d{4}-\d{2}-\d{2}\.log$/.test(entry)) continue;
    const path = join(dir, entry);
    let mtime: number;
    try {
      mtime = statSync(path).mtimeMs;
    } catch {
      continue;
    }
    // 파일 이름의 날짜와 mtime 중 더 이른 쪽을 기준으로 삼는다(시계 조정에 안전).
    const named = Date.parse(`${entry.slice(7, 17)}T00:00:00Z`);
    const reference = Number.isFinite(named) ? Math.min(named, mtime) : mtime;
    if (reference < cutoff) {
      try {
        unlinkSync(path);
        removed.push(entry);
      } catch {
        // 삭제 실패는 무시(다음 회전 때 재시도)
      }
    }
  }
  return removed;
}

export function createLogger(options: LoggerOptions = {}): BridgeLogger {
  const now = options.now ?? (() => new Date());
  const maxLength = options.maxLength ?? 400;
  const sink =
    options.sink ??
    ((line: string) => {
      if (line.includes(" ERROR ") || line.includes(" WARN ")) process.stderr.write(`${line}\n`);
      else process.stdout.write(`${line}\n`);
    });
  const debugFile = options.debugFile;
  let currentDay = "";
  let closed = false;

  function ensureFile(date: Date): string | null {
    if (!debugFile || closed) return null;
    const day = dayStamp(date);
    if (day !== currentDay) {
      mkdirSync(debugFile.dir, { recursive: true });
      rotateDebugLogs(debugFile.dir, debugFile.retentionDays, date);
      currentDay = day;
    }
    return join(debugFile.dir, `bridge-${day}.log`);
  }

  function emit(level: "INFO" | "WARN" | "ERROR" | "DEBUG", message: string): void {
    const date = now();
    const line = `[${date.toISOString()}] ${level} ${redact(message, maxLength)}`;
    if (level !== "DEBUG") sink(line);
    const path = ensureFile(date);
    if (path) {
      try {
        appendFileSync(path, `${line}\n`, "utf8");
      } catch {
        // 파일 로그 실패는 운영을 막지 않는다
      }
    }
  }

  return {
    debugEnabled: Boolean(debugFile),
    info: (message) => emit("INFO", message),
    warn: (message) => emit("WARN", message),
    error: (message) => emit("ERROR", message),
    debug: (message) => {
      if (debugFile) emit("DEBUG", message);
    },
    close: () => {
      closed = true;
    },
  };
}

export const silentLogger: Logger = {
  info: () => {},
  warn: () => {},
  error: () => {},
  debug: () => {},
};

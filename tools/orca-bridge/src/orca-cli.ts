import { execFile } from "node:child_process";

/** `orca … --json` 호출 결과. ok=false 면 error 에 코드·메시지가 있다. */
export interface OrcaError {
  code?: string;
  message?: string;
  data?: unknown;
}

export interface OrcaResult {
  ok: boolean;
  exitCode: number | null;
  result?: Record<string, unknown>;
  error?: OrcaError;
  raw: string;
  stderr: string;
}

export interface OrcaRunOptions {
  timeoutMs?: number;
  signal?: AbortSignal;
}

export interface OrcaCli {
  run(args: string[], options?: OrcaRunOptions): Promise<OrcaResult>;
}

/** stdout 에서 마지막 JSON 객체를 찾는다(앞뒤에 다른 출력이 섞여도 견딘다). */
export function parseOrcaJson(stdout: string): unknown {
  const text = stdout.trim();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    // 마지막 '{' 부터 시도
  }
  const lines = text.split(/\r?\n/);
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    const line = (lines[i] ?? "").trim();
    if (!line.startsWith("{")) continue;
    try {
      return JSON.parse(line);
    } catch {
      // 다음 후보
    }
  }
  const start = text.indexOf("{");
  if (start !== -1) {
    try {
      return JSON.parse(text.slice(start));
    } catch {
      return undefined;
    }
  }
  return undefined;
}

export class OrcaCliProcess implements OrcaCli {
  readonly command: string;

  constructor(command?: string) {
    this.command = command ?? process.env.ORCA_CLI_COMMAND ?? "orca";
  }

  run(args: string[], options: OrcaRunOptions = {}): Promise<OrcaResult> {
    const finalArgs = args.includes("--json") ? [...args] : [...args, "--json"];
    return new Promise((resolve) => {
      const child = execFile(
        this.command,
        finalArgs,
        {
          windowsHide: true,
          maxBuffer: 32 * 1024 * 1024,
          timeout: options.timeoutMs ?? 120_000,
          signal: options.signal,
          encoding: "utf8",
        },
        (error, stdout, stderr) => {
          const raw = String(stdout ?? "");
          const errText = String(stderr ?? "");
          const parsed = parseOrcaJson(raw);
          if (parsed && typeof parsed === "object") {
            const envelope = parsed as Record<string, unknown>;
            resolve({
              ok: envelope.ok === true,
              exitCode: child.exitCode,
              result:
                typeof envelope.result === "object" && envelope.result !== null
                  ? (envelope.result as Record<string, unknown>)
                  : undefined,
              error:
                typeof envelope.error === "object" && envelope.error !== null
                  ? (envelope.error as OrcaError)
                  : undefined,
              raw,
              stderr: errText,
            });
            return;
          }
          const failure = error as (NodeJS.ErrnoException & { killed?: boolean }) | null;
          let code = "no_json";
          if (failure) {
            if (failure.name === "AbortError") code = "aborted";
            else if (failure.killed) code = "timeout";
            else if (typeof failure.code === "string") code = failure.code;
            else code = "spawn_error";
          }
          resolve({
            ok: false,
            exitCode: child.exitCode,
            error: { code, message: failure ? failure.message : "출력에 JSON 이 없습니다" },
            raw,
            stderr: errText,
          });
        },
      );
    });
  }
}

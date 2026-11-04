import type { Logger } from "./logger.ts";
import type { OrcaCli } from "./orca-cli.ts";

/** Run 받은편지함의 작업자 메일(worker_done / escalation / question) 정규화 형태 */
export interface WorkerMail {
  id: string;
  type: string;
  subject: string;
  fromHandle?: string;
  taskId?: string;
  dispatchId?: string;
  outcome?: string;
  reportPath?: string;
  filesModified?: string[];
}

export class WorkerEscalation extends Error {
  readonly mail: WorkerMail;

  constructor(mail: WorkerMail) {
    super(`작업자 escalation (dispatch ${mail.dispatchId ?? "?"})`);
    this.name = "WorkerEscalation";
    this.mail = mail;
  }
}

export interface RunInboxOptions {
  orca: OrcaCli;
  log: Logger;
  /** 브리지 터미널에 바인딩된 Run. 지정하면 --run 으로 명시한다. */
  runId?: string;
  /** check --wait 의 대기 시간 */
  waitMs?: number;
  errorBackoffMs?: number;
  /** 작업자 question 에 자동으로 보내는 답 */
  replyBody?: string;
}

interface Waiter {
  resolve: (mail: WorkerMail) => void;
  reject: (error: Error) => void;
}

const DEFAULT_REPLY =
  "추가 정보는 없습니다. 프롬프트 파일의 지침과 주어진 입력만으로 답변 JSON 을 지정 경로에 저장한 뒤 worker_done 으로 끝내 주세요.";

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === "object" && value !== null ? (value as Record<string, unknown>) : undefined;
}

function pickString(record: Record<string, unknown> | undefined, ...keys: string[]): string | undefined {
  if (!record) return undefined;
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.length > 0) return value;
  }
  return undefined;
}

/** Orca 메일 행 → WorkerMail. payload 는 JSON 문자열 또는 객체, 키는 camelCase/snake_case 모두 허용. */
export function normalizeMail(raw: unknown): WorkerMail | null {
  const row = asRecord(raw);
  if (!row) return null;
  let payload = asRecord(row.payload);
  if (!payload && typeof row.payload === "string") {
    try {
      payload = asRecord(JSON.parse(row.payload));
    } catch {
      payload = undefined;
    }
  }
  const id = pickString(row, "id") ?? "";
  const type = pickString(row, "type") ?? "";
  if (!id || !type) return null;
  const filesRaw = payload?.filesModified ?? payload?.files_modified;
  const filesModified = Array.isArray(filesRaw)
    ? filesRaw.filter((item): item is string => typeof item === "string")
    : typeof filesRaw === "string"
      ? filesRaw.split(",").map((item) => item.trim()).filter(Boolean)
      : undefined;
  const mail: WorkerMail = { id, type, subject: pickString(row, "subject") ?? "" };
  const fromHandle = pickString(row, "from_handle", "fromHandle");
  if (fromHandle) mail.fromHandle = fromHandle;
  const taskId = pickString(payload, "taskId", "task_id");
  if (taskId) mail.taskId = taskId;
  const dispatchId = pickString(payload, "dispatchId", "dispatch_id");
  if (dispatchId) mail.dispatchId = dispatchId;
  const outcome = pickString(payload, "outcome");
  if (outcome) mail.outcome = outcome;
  const reportPath = pickString(payload, "reportPath", "report_path");
  if (reportPath) mail.reportPath = reportPath;
  if (filesModified) mail.filesModified = filesModified;
  return mail;
}

/**
 * 브리지 Run 의 받은편지함을 단일 소비자로 읽는다(check --wait → 처리 → 다음 호출에서 --ack).
 * 디스패치별 대기자에게 worker_done 을 전달하고, escalation 은 실패로, question 은 자동 회신한다.
 */
export class RunInbox {
  private readonly orca: OrcaCli;
  private readonly log: Logger;
  private readonly runId: string | undefined;
  private readonly waitMs: number;
  private readonly errorBackoffMs: number;
  private readonly replyBody: string;
  private readonly waiters = new Map<string, Waiter>();
  private readonly early = new Map<string, WorkerMail>();
  private running = false;
  private loop: Promise<void> | null = null;
  private abort: AbortController | null = null;
  private pendingAck: string | null = null;
  private wake: (() => void) | null = null;

  constructor(options: RunInboxOptions) {
    this.orca = options.orca;
    this.log = options.log;
    this.runId = options.runId;
    this.waitMs = options.waitMs ?? 20_000;
    this.errorBackoffMs = options.errorBackoffMs ?? 2_000;
    this.replyBody = options.replyBody ?? DEFAULT_REPLY;
  }

  get pendingWaiters(): number {
    return this.waiters.size;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.loop = this.consume();
  }

  async stop(): Promise<void> {
    this.running = false;
    this.abort?.abort();
    this.wake?.();
    if (this.loop) await this.loop.catch(() => {});
    this.loop = null;
    for (const [dispatchId, waiter] of this.waiters) {
      waiter.reject(new Error(`inbox stopped (dispatch ${dispatchId})`));
    }
    this.waiters.clear();
  }

  /** dispatchId 의 worker_done 을 기다린다. signal 이 중단되면 AbortError 로 거부한다. */
  waitFor(dispatchId: string, signal?: AbortSignal): Promise<WorkerMail> {
    const earlyMail = this.early.get(dispatchId);
    if (earlyMail) {
      this.early.delete(dispatchId);
      if (earlyMail.type === "escalation") return Promise.reject(new WorkerEscalation(earlyMail));
      return Promise.resolve(earlyMail);
    }
    return new Promise<WorkerMail>((resolve, reject) => {
      if (signal?.aborted) {
        reject(abortError());
        return;
      }
      const onAbort = () => {
        this.waiters.delete(dispatchId);
        reject(abortError());
      };
      signal?.addEventListener("abort", onAbort, { once: true });
      this.waiters.set(dispatchId, {
        resolve: (mail) => {
          signal?.removeEventListener("abort", onAbort);
          resolve(mail);
        },
        reject: (error) => {
          signal?.removeEventListener("abort", onAbort);
          reject(error);
        },
      });
    });
  }

  private async consume(): Promise<void> {
    while (this.running) {
      const args = [
        "orchestration",
        "check",
        "--wait",
        "--types",
        "worker_done,escalation,question",
        "--timeout-ms",
        String(this.waitMs),
      ];
      if (this.pendingAck) args.push("--ack", this.pendingAck);
      if (this.runId) args.push("--run", this.runId);
      this.abort = new AbortController();
      const response = await this.orca.run(args, {
        timeoutMs: this.waitMs + 60_000,
        signal: this.abort.signal,
      });
      this.abort = null;
      if (!this.running) return;
      if (!response.ok) {
        this.log.warn(
          `inbox check 실패(${response.error?.code ?? "unknown"}): ${response.error?.message ?? ""}`,
        );
        await this.sleep(this.errorBackoffMs);
        continue;
      }
      const result = response.result ?? {};
      const deliveryId = typeof result.deliveryId === "string" ? result.deliveryId : null;
      const messages = Array.isArray(result.messages) ? result.messages : [];
      for (const row of messages) {
        const mail = normalizeMail(row);
        if (mail) await this.handle(mail);
      }
      // 전부 처리한 뒤에만 ack(다음 check 호출에 실어 보낸다)
      this.pendingAck = deliveryId;
    }
  }

  private async handle(mail: WorkerMail): Promise<void> {
    if (mail.type === "worker_done" || mail.type === "escalation") {
      if (!mail.dispatchId) {
        this.log.debug(`${mail.type} 메일에 dispatchId 없음(msg ${mail.id})`);
        return;
      }
      const waiter = this.waiters.get(mail.dispatchId);
      if (!waiter) {
        // waitFor 보다 메일이 먼저 올 수 있다(worker-start 영수증 처리 중). 잠시 보관.
        this.early.set(mail.dispatchId, mail);
        return;
      }
      this.waiters.delete(mail.dispatchId);
      if (mail.type === "escalation") waiter.reject(new WorkerEscalation(mail));
      else waiter.resolve(mail);
      return;
    }
    if (mail.type === "question") {
      const known = mail.dispatchId ? this.waiters.has(mail.dispatchId) : false;
      if (!known) return;
      const reply = await this.orca.run(["orchestration", "reply", "--id", mail.id, "--body", this.replyBody], {
        timeoutMs: 30_000,
      });
      if (!reply.ok) this.log.warn(`question 자동 회신 실패(msg ${mail.id}): ${reply.error?.code ?? "unknown"}`);
      else this.log.info(`작업자 question 자동 회신(dispatch ${mail.dispatchId ?? "?"})`);
    }
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        this.wake = null;
        resolve();
      }, ms);
      this.wake = () => {
        clearTimeout(timer);
        this.wake = null;
        resolve();
      };
    });
  }
}

function abortError(): Error {
  const error = new Error("aborted");
  error.name = "AbortError";
  return error;
}

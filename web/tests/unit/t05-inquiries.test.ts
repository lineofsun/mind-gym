// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createEncryption } from "../../lib/server/security/crypto.ts";
import { hashPin, hashSecret, verifyPin, verifySecret } from "../../lib/server/security/password.ts";
import { InquiryService, REPLY_DISCLAIMER, inquirySummary, outboxContext, requireDatabaseResult } from "../../lib/server/inquiries/service.ts";
import { parseInquiryInput, parseReplyInput, resolveTrainer } from "../../lib/server/inquiries/validation.ts";
import { inquiryMessage, telegramTransport } from "../../lib/server/telegram/messages.ts";
import { botContext } from "../../lib/server/bot/privacy.ts";
import type { CreateInquiryData, DatabaseResult, InquiryInput, InquiryRepository, InquiryRow, OutboxPayload, ReplyRow } from "../../lib/server/inquiries/types.ts";

const crypto = createEncryption(Buffer.alloc(32, 23));
const now = () => new Date("2026-11-04T05:00:00.000Z");
const visitor = "visitor-one";
const admin = "admin-one";
const inquiry: InquiryInput = { category: "diet", content: "운동 후 식사 구성이 궁금합니다.", pin: "4821", meta: { trainerId: "ai_honeyram", requestType: "diet_plan", weightKg: 72 } };

describe("검토자 표시명 최소 공개", () => {
  const row: InquiryRow = { id:"test-id",public_code:"MG-2611-12345678901234567890",user_id:"visitor",trainer_id:"ai_honeyram",category:"diet",request_type:"diet_plan",content_enc:"enc",meta_enc:null,pin_hash:"hash",status:"answered",created_at:now().toISOString(),answered_at:now().toISOString(),answer_source:"ai",review_status:"reviewed",inquiry_replies:{source:"ai",trainer_recipients:{display_name:"등록 관리자"}} };
  it("검토된 AI 답변에서 실제 관계의 표시명만 제공한다", () => {
    expect(inquirySummary(row).reviewerName).toBe("등록 관리자");
    expect(inquirySummary({...row,review_status:"edited"}).reviewerName).toBe("등록 관리자");
    expect(inquirySummary({...row,inquiry_replies:null}).reviewerName).toBeUndefined();
    expect(inquirySummary(row)).not.toHaveProperty("inquiry_replies");
  });
  it("미검토·철회·사람 답변에는 검토자 이름을 추정하지 않는다", () => {
    for (const review_status of ["unreviewed","retracted"] as const) expect(inquirySummary({...row,review_status}).reviewerName).toBeUndefined();
    expect(inquirySummary({...row,answer_source:"human"}).reviewerName).toBeUndefined();
  });
});

class MockRepository implements InquiryRepository {
  rows: InquiryRow[] = [];
  outbox: Array<{ recipient_id: string; payload_enc: string }> = [];
  replies: ReplyRow[] = [];
  actorResult: DatabaseResult | undefined;
  grant = false;
  claimed: string | undefined;
  createdData: CreateInquiryData | undefined;
  requestedTrainer = "";
  gender: "male" | "female" | undefined = "male";
  async profile() { return { nickname: "근손실방지", gender: this.gender }; }
  async recipients(trainerId: string) {
    this.requestedTrainer = trainerId;
    return trainerId === "ai_honeyram" ? [{ id: admin, trainer_id: trainerId }, { id: "admin-two", trainer_id: trainerId }] : [{ id: "free-trainer", trainer_id: trainerId }];
  }
  async create(userId: string, data: CreateInquiryData, outbox: Array<{ recipient_id: string; payload_enc: string }>) {
    this.createdData = data;
    this.outbox.push(...outbox);
    const row: InquiryRow = { ...data, id: "inquiry-one", user_id: userId, status: "received", created_at: now().toISOString(), answered_at: null };
    this.rows.push(row);
    return row;
  }
  async mine(userId: string) { return this.rows.filter((row) => row.user_id === userId); }
  async authorize(code: string, actor: "user" | "trainer", actorId: string): Promise<DatabaseResult> {
    if (this.actorResult) return this.actorResult;
    const row = this.rows.find((entry) => entry.public_code === code);
    if (!row) return { ok: false, code: "NOT_FOUND" };
    if ((actor === "user" && actorId !== row.user_id) || (actor === "trainer" && !this.outbox.some((entry) => entry.recipient_id === actorId))) return { ok: false, code: "FORBIDDEN" };
    return { ok: true, inquiry: row };
  }
  async attempt(_id: string, actor: "user" | "trainer", actorId: string, valid: boolean): Promise<DatabaseResult> {
    if (!valid) return { ok: false, code: "PIN_INVALID", attempts_remaining: 4 };
    if (actor === "trainer") {
      if (this.claimed && this.claimed !== actorId) return { ok: false, code: "CLAIMED" };
      this.claimed = actorId;
      this.grant = true;
    }
    return { ok: true, inquiry: this.rows[0], replies: this.replies };
  }
  async reply(_id: string, recipientId: string, bodyEnc: string): Promise<DatabaseResult> {
    if (!this.grant) return { ok: false, code: "PIN_REQUIRED" };
    if (this.claimed !== recipientId) return { ok: false, code: "CLAIMED" };
    this.replies.push({ body_enc: bodyEnc, created_at: now().toISOString() });
    this.rows[0].status = "answered";
    this.rows[0].answered_at = now().toISOString();
    return { ok: true, inquiry: this.rows[0] };
  }
}

describe("T05 AES-256-GCM and argon2id", () => {
  it("uses unique nonces and rejects tampering, wrong AAD, key and envelope version", () => {
    const first = crypto.encrypt({ content: "개인 상담" }, "record-one:content");
    const second = crypto.encrypt({ content: "개인 상담" }, "record-one:content");
    expect(first).not.toBe(second);
    expect(first).not.toContain("개인 상담");
    expect(crypto.decrypt(first, "record-one:content")).toEqual({ content: "개인 상담" });
    expect(() => crypto.decrypt(first, "record-two:content")).toThrow();
    expect(() => createEncryption(Buffer.alloc(32, 24)).decrypt(first, "record-one:content")).toThrow();
    const parts = first.split(".");
    parts[3] = `${parts[3][0] === "A" ? "B" : "A"}${parts[3].slice(1)}`;
    expect(() => crypto.decrypt(parts.join("."), "record-one:content")).toThrow();
    expect(() => crypto.decrypt(first.replace("mg1.", "mg2."), "record-one:content")).toThrow();
    expect(() => createEncryption("short-key")).toThrow();
  });

  it("hashes PIN with argon2id and random salts; malformed and wrong values fail", async () => {
    const first = await hashPin("4821");
    const second = await hashPin("4821");
    expect(first).toMatch(/^\$argon2id\$v=19\$m=65536,t=3,p=1\$/);
    expect(first).not.toBe(second);
    expect(await verifyPin("4821", first)).toBe(true);
    expect(await verifyPin("4822", first)).toBe(false);
    expect(await verifyPin("abcd", first)).toBe(false);
    expect(await verifyPin("4821", first.replace("m=65536", "m=999999999"))).toBe(false);
    await expect(hashPin("123")).rejects.toThrow();
    const recovery = await hashSecret("ABCD1234WXYZ");
    expect(await verifySecret("ABCD1234WXYZ", recovery)).toBe(true);
  });
});

describe("T05 recipient and input rules", () => {
  it("routes pain to free weights, Hani/hologram to shared administrators", () => {
    expect(resolveTrainer({ ...inquiry, category: "pain" })).toBe("trainer_free");
    expect(resolveTrainer({ ...inquiry, meta: { trainerId: "ai_honeyram_holo" } })).toBe("ai_honeyram_holo");
    expect(resolveTrainer({ ...inquiry, meta: { trainerId: "trainer_yoga" } })).toBe("trainer_yoga");
    expect(resolveTrainer({ ...inquiry, meta: { requestType: "routine_plan" } })).toBe("ai_honeyram");
  });

  it("rejects unknown fields, invalid PIN, oversized content and fabricated exercise IDs", () => {
    expect(() => parseInquiryInput({ ...inquiry, injectedRole: "admin" })).toThrow();
    expect(() => parseInquiryInput({ ...inquiry, content: "짧음" })).toThrow();
    expect(() => parseInquiryInput({ ...inquiry, content: "x".repeat(2_001) })).toThrow();
    expect(() => parseInquiryInput({ ...inquiry, pin: "1234567" })).toThrow();
    const reply = { body: "기본 운동을 권합니다.", attachments: [{ type: "routine", card: { title: "기본 루틴", days: [{ label: "월요일", exercises: [{ exerciseId: "invented", name: "가짜 운동", sets: 3, reps: "8~10", restSec: 120 }] }], note: "천천히 진행해 주세요.", demo: false } }] };
    expect(() => parseReplyInput(reply, new Set(["back-squat"])) ).toThrow();
  });

  it.each(["RATE_LIMITED", "PIN_LOCKED", "CLAIMED", "PIN_REQUIRED", "ALREADY_ANSWERED"])("preserves DB atomic protection result %s", (code) => {
    expect(() => requireDatabaseResult({ ok: false, code, attempts_remaining: 0, locked_until: "2026-11-04T06:00:00Z" })).toThrow(expect.objectContaining({ code }));
  });
});

describe("T05 inquiry service integration with mocked persistence and notifications", () => {
  let repository: MockRepository;
  let service: InquiryService;
  beforeEach(() => {
    repository = new MockRepository();
    service = new InquiryService(repository, { crypto, now, exerciseIds: new Set(["back-squat"]) });
  });

  it.each(["male", "female", undefined] as const)("T16 profile gender %s stays inside authorized inquiry paths", async (gender) => {
    repository.gender = gender;
    const result = await service.create(visitor, { ...inquiry, aiConsent: true });
    expect(result).not.toHaveProperty("gender");
    expect((await service.mine(visitor))[0]).not.toHaveProperty("gender");
    const notification = crypto.decrypt<OutboxPayload>(repository.outbox[0].payload_enc, outboxContext(result.code, admin));
    expect(notification.gender).toBe(gender);
    const message = inquiryMessage(101, notification, "https://mindgym.test").text;
    if (gender) expect(message).toContain(`성별: ${gender === "male" ? "남성" : "여성"}`);
    else expect(message).not.toContain("성별:");
    const opened = await service.openTrainer(admin, result.code, inquiry.pin);
    expect(opened.gender).toBe(gender);
    expect(opened.meta).not.toHaveProperty("gender");
    const visitorDetail = await service.openVisitor(visitor, result.code, inquiry.pin);
    expect(visitorDetail).not.toHaveProperty("gender");
    expect(visitorDetail.meta).not.toHaveProperty("gender");
    const data = repository.createdData!;
    const payload = crypto.decrypt<Record<string, unknown>>(data.bot_payload_enc!, botContext(data.bot_job_id!, "payload"));
    expect(payload.gender).toBe(gender === "male" ? "남성" : gender === "female" ? "여성" : undefined);
    expect(payload).not.toHaveProperty("nickname");
    expect(() => parseInquiryInput({ ...inquiry, meta: { ...inquiry.meta, gender: "female" } })).toThrow();
  });

  it("T16 old encrypted meta without gender remains readable", async () => {
    repository.gender = undefined;
    const result = await service.create(visitor, { ...inquiry, meta: undefined });
    expect(repository.rows[0].meta_enc).toBeNull();
    const opened = await service.openTrainer("free-trainer", result.code, inquiry.pin);
    expect(opened).not.toHaveProperty("gender");
    expect(opened).not.toHaveProperty("meta");
  });

  it("creates encrypted records/outbox, opens with PIN, claims once, replies and opens visitor answer", async () => {
    const result = await service.create(visitor, inquiry);
    expect(result.code).toMatch(/^MG-2611-[A-F\d]{20}$/);
    expect(result.demo).toBe(false);
    expect(repository.outbox).toHaveLength(2);
    expect(JSON.stringify(repository.createdData)).not.toContain(inquiry.content);
    expect(JSON.stringify(repository.createdData)).not.toContain('"weightKg":72');
    expect(JSON.stringify(await service.mine(visitor))).not.toContain("pin_hash");
    const notification = crypto.decrypt<OutboxPayload>(repository.outbox[0].payload_enc, outboxContext(result.code, admin));
    expect(notification.pin).toBe("4821");
    expect(notification).not.toHaveProperty("content");
    expect(notification).not.toHaveProperty("meta");
    const telegramRequest = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    const transport = telegramTransport("unit-test-token", true, telegramRequest);
    await transport.send(inquiryMessage("123456789", notification, "https://mindgym.test"));
    const sent = JSON.parse(String(telegramRequest.mock.calls[0][1]?.body));
    expect(sent.text).toContain("<tg-spoiler>4821</tg-spoiler>");
    expect(sent.text).not.toContain(inquiry.content);
    expect(sent.text).not.toContain("weightKg");
    expect(sent.reply_markup.inline_keyboard[0][0].web_app.url).toBe(`https://mindgym.test/trainer/inquiries/${result.code}`);
    expect(sent.chat_id).toBe("123456789");
    await expect(service.reply(admin, result.code, { body: "먼저 열람해 주세요." })).rejects.toMatchObject({ code: "PIN_REQUIRED" });
    await expect(service.openTrainer(admin, result.code, "0000")).rejects.toMatchObject({ code: "PIN_INVALID", attemptsRemaining: 4 });
    const opened = await service.openTrainer(admin, result.code, "4821");
    expect(opened.content).toBe(inquiry.content);
    expect(opened.meta?.weightKg).toBe(72);
    await expect(service.openTrainer("admin-two", result.code, "4821")).rejects.toMatchObject({ code: "CLAIMED" });
    await service.reply(admin, result.code, {
      body: "식사 시간과 운동 강도를 함께 기록해 주세요.",
      attachments: [{ type: "routine", card: { title: "기본 루틴", days: [{ label: "월요일", exercises: [{ exerciseId: "back-squat", name: "백스쿼트", sets: 3, reps: "8~10", restSec: 120 }] }], note: "자세 확인을 먼저 해 주세요.", demo: false } }],
    });
    expect(repository.replies[0].body_enc).not.toContain("식사 시간");
    const answer = await service.openVisitor(visitor, result.code, "4821");
    expect(answer.status).toBe("answered");
    expect(answer.answer).toContain(REPLY_DISCLAIMER);
    expect(answer.attachments?.[0].card.note).toContain(REPLY_DISCLAIMER);
    expect(answer.attachments?.[0].type).toBe("routine");
  });

  it("does not decrypt on authorization, lock or incorrect PIN failure", async () => {
    const decrypt = vi.spyOn(crypto, "decrypt");
    const result = await service.create(visitor, inquiry);
    await expect(service.openVisitor("another-user", result.code, "4821")).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(service.openTrainer("unassigned", result.code, "4821")).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(service.openVisitor(visitor, result.code, "1111")).rejects.toMatchObject({ code: "PIN_INVALID" });
    repository.actorResult = { ok: false, code: "PIN_LOCKED", locked_until: "2026-11-04T05:15:00Z" };
    await expect(service.openVisitor(visitor, result.code, "4821")).rejects.toMatchObject({ code: "PIN_LOCKED" });
    expect(decrypt).not.toHaveBeenCalled();
    decrypt.mockRestore();
  });

  it("normalizes only recipients for hologram and overrides pain recipient", async () => {
    const holo = await service.create(visitor, { ...inquiry, meta: { trainerId: "ai_honeyram_holo" } });
    expect(holo.trainerId).toBe("ai_honeyram_holo");
    expect(repository.requestedTrainer).toBe("ai_honeyram");
    const pain = await service.create(visitor, { ...inquiry, category: "pain" });
    expect(pain.trainerId).toBe("trainer_free");
    expect(repository.requestedTrainer).toBe("trainer_free");
  });

  it.each([
    [true, "ai_honeyram", "diet", "diet_plan", true],
    [true, "ai_honeyram_holo", "exercise", "routine_plan", true],
    [false, "ai_honeyram", "diet", "diet_plan", false],
    [true, "trainer_yoga", "diet", "diet_plan", false],
    [true, "ai_honeyram", "pain", "diet_plan", false],
    [true, "ai_honeyram", "other", undefined, false],
  ] as const)("D10 queue consent=%s recipient=%s category=%s type=%s", async (aiConsent, trainerId, category, requestType, expected) => {
    await service.create(visitor, { ...inquiry, category, aiConsent, meta: { trainerId, ...(requestType ? { requestType } : {}) } });
    expect(Boolean(repository.createdData?.bot_payload_enc)).toBe(expected);
    if (expected) {
      const data = repository.createdData!;
      const payload = crypto.decrypt<Record<string, unknown>>(data.bot_payload_enc!, botContext(data.bot_job_id!, "payload"));
      expect(payload).not.toHaveProperty("pin");
      expect(payload).not.toHaveProperty("nickname");
      expect(payload).not.toHaveProperty("userId");
      expect(JSON.stringify(payload)).not.toContain("4821");
    }
  });
});

// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { createTestDatabase } from "../../supabase/tests/pglite.ts";
import { createEncryption } from "../../lib/server/security/crypto.ts";
import { InquiryService, requireDatabaseResult } from "../../lib/server/inquiries/service.ts";
import type { DatabaseResult, InquiryRepository, InquiryRow, Recipient } from "../../lib/server/inquiries/types.ts";
import { drainOutbox } from "../../lib/server/telegram/outbox.ts";
import type { OutboxRow, OutboxStore } from "../../lib/server/telegram/outbox.ts";
import type { TelegramTransport } from "../../lib/server/telegram/messages.ts";
import { BotService } from "../../lib/server/bot/service.ts";
import type { BotJob, BotRepository, BotResult } from "../../lib/server/bot/service.ts";
import type { BotAnswer } from "../../lib/server/bot/schema.ts";

const visitor = "30000000-0000-4000-8000-000000000001";
const other = "30000000-0000-4000-8000-000000000002";
const adminA = "40000000-0000-4000-8000-000000000001";
const adminB = "40000000-0000-4000-8000-000000000002";
const crypto = createEncryption(Buffer.alloc(32, 17));
let db: PGlite;
let service: InquiryService;
let outbox: OutboxStore;

async function rpc(name: string, args: unknown[]): Promise<DatabaseResult> {
  const placeholders = args.map((_, i) => `$${i + 1}`).join(",");
  const result = await db.query<{ result: DatabaseResult }>(`select ${name}(${placeholders}) as result`, args);
  return result.rows[0].result;
}

beforeAll(async () => {
  db = await createTestDatabase();
  await db.query("insert into auth.users(id) values($1),($2)", [visitor, other]);
  await db.query("insert into profiles(id,nickname,gender) values($1,'통합방문자','male'),($2,'다른방문자','female')", [visitor, other]);
  await db.query("insert into trainer_recipients(id,trainer_id,is_admin,display_name,telegram_user_id,telegram_chat_id) values($1,'ai_honeyram',true,'관리자A',123,123),($2,'ai_honeyram',true,'관리자B',456,456)", [adminA, adminB]);
  const repository: InquiryRepository = {
    async profile(userId) { return (await db.query<{ nickname: string; gender: "male" | "female" }>("select nickname,gender from profiles where id=$1", [userId])).rows[0]; },
    async recipients(trainerId) { return (await db.query<Recipient>("select id,trainer_id from trainer_recipients where trainer_id=$1 and active and ($1<>'ai_honeyram' or is_admin)", [trainerId])).rows; },
    async create(userId, data, items) { return requireDatabaseResult(await rpc("mg_create_inquiry", [userId, data, items])); },
    async mine(userId) { return (await db.query<InquiryRow>("select * from inquiries where user_id=$1 order by created_at", [userId])).rows; },
    async authorize(code, actor, actorId) {
      const row = (await db.query<{ id: string }>("select id from inquiries where public_code=$1", [code])).rows[0];
      return row ? rpc("mg_inquiry_authorize", [row.id, actor, actorId]) : { ok: false, code: "NOT_FOUND" };
    },
    attempt: (id, actor, actorId, valid) => rpc("mg_inquiry_pin_attempt", [id, actor, actorId, valid]),
    reply: (id, recipient, body) => rpc("mg_reply_inquiry", [id, recipient, body]),
  };
  service = new InquiryService(repository, { crypto, exerciseIds: new Set(["barbell-back-squat"]) });
  outbox = {
    async claim() { return (await db.query<OutboxRow>("select * from mg_claim_outbox(20)")).rows; },
    async recipient(id) {
      const row = (await db.query<{ telegram_chat_id: number; active: boolean }>("select telegram_chat_id,active from trainer_recipients where id=$1", [id])).rows[0];
      return row ? { chatId: row.telegram_chat_id, active: row.active } : null;
    },
    async inquiry(id) {
      const row = (await db.query<{ public_code: string; status: string }>("select public_code,status from inquiries where id=$1", [id])).rows[0];
      return row ? { code: row.public_code, answered: row.status === "answered" } : null;
    },
    async finish(row, success, errorCode) {
      const result = await db.query<{ ok: boolean }>("select mg_finish_outbox($1,$2,$3,$4) as ok", [row.id, row.lease_token, success, errorCode ?? null]);
      if (!result.rows[0].ok) throw new Error("OUTBOX_ACK_FAILED");
    },
  };
}, 60_000);
afterAll(async () => { await db?.close(); });

describe("T05 §6.5 PGlite + 실제 암호화 + 텔레그램 목 통합", () => {
  it("접수 → 암호화 아웃박스 → 관리자 1:1 알림 → PIN·담당 잠금 → 답변 → 방문자 PIN 열람", async () => {
    const content = "운동 뒤 저녁 식사 구성을 함께 검토해 주세요.";
    const created = await service.create(visitor, { category: "diet", content, pin: "8351", meta: { trainerId: "ai_honeyram_holo", requestType: "diet_plan", weightKg: 73 } });
    expect(created.trainerId).toBe("ai_honeyram_holo");
    const stored = (await db.query<InquiryRow>("select * from inquiries where public_code=$1", [created.code])).rows[0];
    expect(stored.content_enc).not.toContain(content);
    expect(stored.pin_hash).toMatch(/^\$argon2id\$/);
    const transport: TelegramTransport = { send: vi.fn().mockResolvedValue(undefined) };
    expect(await drainOutbox(outbox, crypto, transport, "https://mindgym.test")).toEqual({ claimed: 2, sent: 2, failed: 0 });
    const messages = vi.mocked(transport.send).mock.calls.map(([message]) => message);
    expect(messages.map((message) => Number(message.chat_id)).sort()).toEqual([123, 456]);
    for (const message of messages) {
      expect(message.text).toContain("<tg-spoiler>8351</tg-spoiler>");
      expect(message.text).toContain("성별: 남성");
      expect(message.text).not.toContain(content);
      expect(message.reply_markup?.inline_keyboard[0][0].web_app.url).toBe(`https://mindgym.test/trainer/inquiries/${created.code}`);
    }
    const afterDelivery = await db.query<{ payload_enc: string | null; status: string }>("select payload_enc,status from notification_outbox where inquiry_id=$1", [stored.id]);
    expect(afterDelivery.rows).toEqual([{ payload_enc: null, status: "sent" }, { payload_enc: null, status: "sent" }]);
    expect(await drainOutbox(outbox, crypto, transport, "https://mindgym.test")).toEqual({ claimed: 0, sent: 0, failed: 0 });
    await expect(service.openVisitor(other, created.code, "8351")).rejects.toMatchObject({ code: "NOT_FOUND" });
    for (let i = 0; i < 4; i++) await expect(service.openVisitor(visitor, created.code, "0000")).rejects.toMatchObject({ code: "PIN_INVALID" });
    await expect(service.openVisitor(visitor, created.code, "0000")).rejects.toMatchObject({ code: "PIN_LOCKED" });
    await expect(service.openVisitor(visitor, created.code, "8351")).rejects.toMatchObject({ code: "PIN_LOCKED" });
    // 방문자의 실패는 트레이너의 별도 PIN 검증을 잠그지 않는다.
    expect(await service.openTrainer(adminA, created.code, "8351")).toMatchObject({ content, gender: "male" });
    await expect(service.openTrainer(adminB, created.code, "8351")).rejects.toMatchObject({ code: "CLAIMED" });
    // 30분 무응답에 해당하는 DB 시각 상태를 만들어 다른 관리자가 맡을 수 있는지 검증한다.
    await db.query("update inquiries set claim_expires_at=now()-interval '1 second' where id=$1", [stored.id]);
    await service.openTrainer(adminB, created.code, "8351");
    await expect(service.reply(adminA, created.code, { body: "이전 담당자의 답변" })).rejects.toMatchObject({ code: "CLAIMED" });
    await service.reply(adminB, created.code, { body: "식사 시간과 운동 강도를 함께 기록해 주세요.", attachments: [{ type: "diet", card: { title: "식단 기록 안내", rationale: "생활 패턴 확인", meals: [{ meal: "dinner", foodName: "밥과 반찬", kcal: 600, carbG: 80, proteinG: 30, fatG: 15 }], note: "개인 상황에 맞게 조정해 주세요.", demo: false } }] });
    const notification = (await db.query<Record<string, unknown>>("select * from inquiry_notifications where inquiry_id=$1", [stored.id])).rows[0];
    expect(notification.status).toBe("answered");
    expect(notification).not.toHaveProperty("content_enc");
    expect(notification).not.toHaveProperty("pin_hash");
    // 15분 잠금 만료를 DB에서 재현한 뒤 원래 PIN으로 답변을 확인한다.
    await db.query("update inquiry_pin_attempts set locked_until=now()-interval '1 second' where inquiry_id=$1 and actor_kind='user'", [stored.id]);
    const opened = await service.openVisitor(visitor, created.code, "8351");
    expect(opened.answer).toContain("일반 정보이며 의료적 조언이 아니에요.");
    expect(opened.attachments?.[0].type).toBe("diet");
    expect(opened.meta?.weightKg).toBe(73);
    expect(opened.status).toBe("answered");
  }, 30_000);

  it("D10 동의 → 봇 클레임 → 암호화 초안 보류 → PIN 승인 → v2 편집 → 철회", async () => {
    const getJob = async (id: string) => (await db.query<BotJob>("select b.*,i.public_code as inquiry_code,i.ai_consent as inquiry_consent,i.trainer_id as inquiry_trainer,i.category as inquiry_category from bot_jobs b join inquiries i on i.id=b.inquiry_id where b.id=$1", [id])).rows[0] ?? null;
    const botRepository: BotRepository = {
      get: getJob,
      async claim(engine, max) {
        const rows = (await db.query<{ id: string }>("select * from mg_bot_claim($1,$2)", [engine, max])).rows;
        return (await Promise.all(rows.map((row) => getJob(row.id)))).filter((job): job is BotJob => job !== null);
      },
      answer: (a) => rpc("mg_bot_answer", [a.p_job_id, a.p_lease_token, a.p_engine, a.p_model, a.p_guide_version, a.p_answer_enc, a.p_body_enc, a.p_validation, a.p_risk_flag]) as Promise<BotResult>,
      fail: (a) => rpc("mg_bot_fail", [a.p_job_id, a.p_lease_token, a.p_engine, a.p_reason, a.p_transient]) as Promise<BotResult>,
      review: (a) => rpc("mg_bot_review", [a.p_job_id, a.p_recipient_id, a.p_action, a.p_body_enc, a.p_answer_enc, a.p_validation, a.p_note]) as Promise<BotResult>,
      async canReview(recipient, inquiryId) {
        return (await db.query<{ ok: boolean }>("select exists(select 1 from inquiry_access_grants g join trainer_recipients t on t.id=g.recipient_id where g.inquiry_id=$1 and g.recipient_id=$2 and g.expires_at>now() and t.active and t.is_admin) as ok", [inquiryId, recipient])).rows[0].ok;
      },
    };
    const bot = new BotService(botRepository, { crypto, exerciseIds: new Set(["back_squat"]) });
    const created = await service.create(visitor, { category: "diet", content: "저녁 식사 구성을 알려 주세요. 010-1234-5678", pin: "9228", aiConsent: true, meta: { trainerId: "ai_honeyram", requestType: "diet_plan", weightKg: 70 } });
    const jobs = await bot.claim("agy", 2);
    expect(jobs).toHaveLength(1);
    expect(JSON.stringify(jobs)).not.toContain("010-1234-5678");
    expect(JSON.stringify(jobs)).not.toContain(visitor);
    expect(JSON.stringify(jobs)).not.toContain(created.code);
    expect(JSON.stringify(jobs)).not.toContain("9228");
    const job = jobs[0];
    const answer: BotAnswer = { schemaVersion: "1.0", body: "규칙적인 식사 시간을 먼저 기록해 주세요.", risk: false, riskReasons: [],
      attachments: [{ type: "diet", card: { title: "식사 구성 예시", rationale: "입력한 체중을 참고한 일반 예시", meals: ["breakfast", "lunch", "dinner"].map((meal) => ({ meal: meal as "breakfast" | "lunch" | "dinner", foodName: "밥과 두부 반찬", kcal: 600, carbG: 80, proteinG: 35, fatG: 15 })), note: "기록 후 조정해 주세요.", demo: false } }],
      nutrition: { weightKg: 70, tdeeKcal: 2200, tdeeRationale: "입력 체중과 활동을 참고한 추정 예시이며 미입력 개인 정보는 가정하지 않았습니다.", dailyKcal: 1800, proteinG: 105 },
    };
    expect(await bot.answer(job.id, { leaseToken: job.leaseToken, engine: "agy", model: "gemini-3.8-flash-high", guideVersion: job.guideVersion, answer })).toEqual({ status: "held" });
    expect((await service.openVisitor(visitor, created.code, "9228")).answer).toBeUndefined();
    await expect(bot.adminOpen(adminA, job.id)).rejects.toMatchObject({ code: "PIN_REQUIRED" });
    await service.openTrainer(adminA, created.code, "9228");
    expect((await bot.adminOpen(adminA, job.id)).answer).toEqual(answer);
    expect(await bot.adminReview(adminA, job.id, { action: "approve" })).toEqual({ status: "published" });
    const published = await service.openVisitor(visitor, created.code, "9228");
    expect(published.answerSource).toBe("ai");
    expect(published.answerVersion).toBe(1);
    expect(published.reviewStatus).toBe("reviewed");
    expect(published.answer).toContain("AI(하니램봇)");
    await bot.adminReview(adminA, job.id, { action: "edit", answer: { ...answer, body: "관리자 수정본: 식사 시간을 기록한 뒤 상담해 주세요." } });
    const edited = await service.openVisitor(visitor, created.code, "9228");
    expect(edited.answerVersion).toBe(2);
    expect(edited.reviewStatus).toBe("edited");
    expect(edited.answer).toContain("관리자 수정본");
    await bot.adminReview(adminA, job.id, { action: "retract" });
    const withdrawn = await service.openVisitor(visitor, created.code, "9228");
    expect(withdrawn.reviewStatus).toBe("retracted");
    expect(withdrawn.status).toBe("revoked");
    expect(withdrawn.answer).toBeUndefined();
  }, 30_000);
});

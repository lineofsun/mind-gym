// @vitest-environment node
import { createHmac, randomBytes } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { validateInitData, validateWebhookSecret } from "../../lib/server/telegram/validation.ts";
import { inquiryMessage, telegramTransport } from "../../lib/server/telegram/messages.ts";
import { processUpdate } from "../../lib/server/telegram/webhook.ts";
import { createEncryption } from "../../lib/server/security/crypto.ts";
import { drainOutbox } from "../../lib/server/telegram/outbox.ts";
import type { OutboxRow, OutboxStore } from "../../lib/server/telegram/outbox.ts";

const token = "test-bot-token-for-unit-tests";
const now = Date.parse("2026-11-04T12:00:00Z");
function initData(age = 0, extra: Record<string,string> = {}) {
  const params = new URLSearchParams({ auth_date: String(now / 1000 - age), user: JSON.stringify({ id: 101, first_name: "테스트" }), ...extra });
  const check = [...params.entries()].sort(([a],[b]) => a.localeCompare(b)).map(([key,value]) => `${key}=${value}`).join("\n");
  params.set("hash", createHmac("sha256", createHmac("sha256", "WebAppData").update(token).digest()).update(check).digest("hex"));
  return params.toString();
}
describe("Telegram 신뢰 경계", () => {
  it("HMAC과 한 시간 유효기간을 검증한다", () => {
    expect(validateInitData(initData(), token, now)).toEqual({ id:101 });
    expect(validateInitData(initData(3600), token, now)).toEqual({ id:101 });
    expect(() => validateInitData(initData(3601), token, now)).toThrow();
    expect(() => validateInitData(initData(-1), token, now)).toThrow();
  });
  it("변조·다른 봇·중복 필드·봇 사용자를 거절한다", () => {
    expect(() => validateInitData(initData().replace("101", "102"), token, now)).toThrow();
    expect(() => validateInitData(initData(), "another-token", now)).toThrow();
    expect(() => validateInitData(`${initData()}&auth_date=1`, token, now)).toThrow();
    expect(() => validateInitData(initData(0, {user: JSON.stringify({id:101,is_bot:true})}), token, now)).toThrow();
    expect(() => validateInitData("hash=x", token, now)).toThrow();
  });
  it("웹훅 시크릿이 없거나 위조되면 거절한다", () => {
    expect(() => validateWebhookSecret(null, "expected")).toThrow();
    expect(() => validateWebhookSecret("spoofed", "expected")).toThrow();
    expect(() => validateWebhookSecret("", "")).toThrow();
    expect(() => validateWebhookSecret("expected", "expected")).not.toThrow();
  });
  it("등록 처리는 private user/chat 바인딩과 고정 명령만 허용한다", async () => {
    const store = { process: vi.fn().mockResolvedValue("processed") };
    const crypto = createEncryption(randomBytes(32));
    const message = { from:{id:101},chat:{id:101,type:"private"},text:`/start reg_${"x".repeat(32)}` };
    expect(await processUpdate({update_id:1,message},store,crypto)).toEqual({ok:true,status:"processed"});
    const args = store.process.mock.calls[0][0];
    expect(args.p_code_hash).toMatch(/^[a-f0-9]{64}$/);
    expect(args.p_payload_enc).not.toContain("등록");
    await processUpdate({update_id:2,message:{...message,chat:{id:-1,type:"group"}}},store,crypto);
    await processUpdate({update_id:3,message:{...message,chat:{id:102,type:"private"}}},store,crypto);
    await processUpdate({update_id:4,message:{...message,text:"/start reg_short"}},store,crypto);
    expect(store.process).toHaveBeenCalledTimes(1);
  });
  it("알림은 본문 없이 PIN spoiler와 web_app만 포함하며 HTML을 이스케이프한다", () => {
    const result = inquiryMessage(101,{code:"MG-2611-ABCDEF",pin:"1234",nickname:"<b>이름</b>",category:"pain",trainerId:"trainer_free",createdAt:new Date(now).toISOString()},"https://mindgym.test");
    expect(result.text).toContain("<tg-spoiler>1234</tg-spoiler>");
    expect(result.text).toContain("&lt;b&gt;");
    expect(result.reply_markup?.inline_keyboard[0][0].web_app.url).toBe("https://mindgym.test/trainer/inquiries/MG-2611-ABCDEF");
    expect(result.protect_content).toBe(true);
  });
  it("G4 비활성 상태에서는 fetch를 호출하지 않는다", async () => {
    const fetcher = vi.fn();
    await expect(telegramTransport(token,false,fetcher).send({chat_id:101,text:"test",parse_mode:"HTML",protect_content:true})).rejects.toThrow("DISABLED");
    expect(fetcher).not.toHaveBeenCalled();
  });
});
describe("아웃박스 실행", () => {
  it("만료가 임박한 리스는 다른 실행과 중복 전송하기 전에 중단한다", async () => {
    const crypto = createEncryption(randomBytes(32));
    const code = "MG-2611-ABCDEF";
    const row: OutboxRow = {id:"1",inquiry_id:"2",recipient_id:"3",kind:"inquiry",payload_enc:crypto.encrypt({code,pin:"1234",nickname:"방문자",category:"exercise",trainerId:"trainer_free",createdAt:new Date().toISOString()},`outbox:${code}:3`),expires_at:new Date(Date.now()+3600_000).toISOString(),lease_token:"lease",locked_until:new Date(Date.now()+10_000).toISOString(),delivery_context:null};
    const store: OutboxStore = {claim:vi.fn().mockResolvedValue([row]),recipient:vi.fn().mockResolvedValue({chatId:101,active:true}),inquiry:vi.fn().mockResolvedValue({code,answered:false}),finish:vi.fn()};
    const send = vi.fn();
    expect(await drainOutbox(store,crypto,{send},"https://mindgym.test")).toEqual({claimed:1,sent:0,failed:1});
    expect(send).not.toHaveBeenCalled();
  });
  it("TTL 만료 항목을 복호화·발송하지 않고 실패 처리한다", async () => {
    const row: OutboxRow = {id:"1",inquiry_id:"2",recipient_id:"3",kind:"inquiry",payload_enc:"expired",expires_at:new Date(now-1).toISOString(),lease_token:"lease",delivery_context:null};
    const store: OutboxStore = {claim:vi.fn().mockResolvedValue([row]),recipient:vi.fn(),inquiry:vi.fn(),finish:vi.fn()};
    const send = vi.fn();
    expect(await drainOutbox(store,createEncryption(randomBytes(32)),{send},"https://mindgym.test",now)).toEqual({claimed:1,sent:0,failed:1});
    expect(send).not.toHaveBeenCalled();
    expect(store.recipient).not.toHaveBeenCalled();
    expect(store.finish).toHaveBeenCalledWith(row,false,"DELIVERY_FAILED");
  });
});

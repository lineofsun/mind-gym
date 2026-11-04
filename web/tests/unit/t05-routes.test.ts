// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  requireVisitor: vi.fn(), requireTrainer: vi.fn(), create: vi.fn(), openVisitor: vi.fn(), openTrainer: vi.fn(), reply: vi.fn(),
  signup: vi.fn(), rpc: vi.fn(), rateLimit: vi.fn(),
}));
vi.mock("../../lib/server/supabase.ts", () => ({
  adminDb: () => ({ rpc:mocks.rpc }), requireVisitor:mocks.requireVisitor, rateLimit:mocks.rateLimit, visitorDb:vi.fn(),
}));
vi.mock("../../lib/server/runtime.ts", () => ({
  inquiryService:async () => ({create:mocks.create,openVisitor:mocks.openVisitor,openTrainer:mocks.openTrainer,reply:mocks.reply}),
  encryption:vi.fn(),exerciseCatalog:async () => [],
}));
vi.mock("../../lib/server/trainer-session.ts", async (original) => ({...(await original<Record<string,unknown>>()),requireTrainer:mocks.requireTrainer}));
vi.mock("../../lib/server/auth.ts", async (original) => ({...(await original<Record<string,unknown>>()),signup:mocks.signup}));
import { handleApiRequest } from "../../lib/server/router.ts";
import { ApiError } from "../../lib/server/http.ts";

function request(path: string, value?: unknown, extra: Record<string,string> = {}) {
  return new Request(`https://mindgym.test${path}`,{method:value===undefined?"GET":"POST",headers:{origin:"https://mindgym.test","content-type":"application/json",...extra},body:value===undefined?undefined:JSON.stringify(value)});
}
beforeEach(() => {
  vi.resetAllMocks(); vi.stubEnv("APP_URL","https://mindgym.test"); vi.stubEnv("RATE_LIMIT_SECRET","test-rate-key");
  vi.stubEnv("TELEGRAM_WEBHOOK_SECRET","test-webhook-secret"); vi.stubEnv("CRON_SECRET","test-cron-secret"); vi.stubEnv("TELEGRAM_DELIVERY_ENABLED","");
  mocks.requireVisitor.mockResolvedValue({user:{id:"visitor"}}); mocks.requireTrainer.mockResolvedValue({recipientId:"recipient"});
  mocks.create.mockResolvedValue({code:"MG-2611-12345678"}); mocks.openVisitor.mockResolvedValue({content:"비공개 본문"});
});
afterEach(() => vi.unstubAllEnvs());
describe("Route Handlers 보안·연결", () => {
  it("잘못된 Origin은 서비스 호출 전에 거절한다", async () => {
    const response = await handleApiRequest(request("/api/inquiries",{content:"test"},{origin:"https://evil.test"}));
    expect(response.status).toBe(403); expect(mocks.create).not.toHaveBeenCalled();
  });
  it("인증된 사용자만 접수·PIN 열람을 호출한다", async () => {
    const created = await handleApiRequest(request("/api/inquiries",{category:"exercise",content:"충분히 긴 문의 내용입니다",pin:"1234"}));
    expect(created.status).toBe(200); expect(mocks.create.mock.calls[0][0]).toBe("visitor");
    mocks.requireVisitor.mockRejectedValueOnce(new ApiError("UNAUTHENTICATED","로그인 필요",401));
    expect((await handleApiRequest(request("/api/inquiries/MG-2611-12345678/open",{pin:"1234"}))).status).toBe(401);
    expect(mocks.openVisitor).not.toHaveBeenCalled();
    expect((await handleApiRequest(request("/api/inquiries/MG-2611-12345678/open",{pin:"1234"}))).status).toBe(200);
    expect(mocks.openVisitor).toHaveBeenCalledWith("visitor","MG-2611-12345678","1234");
  });
  it("웹훅 위조는 DB 접근 전에 거절한다", async () => {
    const response = await handleApiRequest(request("/api/telegram/webhook",{update_id:1},{"X-Telegram-Bot-Api-Secret-Token":"forged"}));
    expect(response.status).toBe(401); expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("크론 시크릿과 G4 발송 스위치를 검증한다", async () => {
    expect((await handleApiRequest(request("/api/cron/outbox"))).status).toBe(401);
    const response = await handleApiRequest(request("/api/cron/outbox",undefined,{authorization:"Bearer test-cron-secret"}));
    expect(await response.json()).toEqual({deliveryEnabled:false,claimed:0,sent:0,failed:0});
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("가입은 만14세 확인 없이 진행하지 않는다", async () => {
    const input = {nickname:"방문자",password:"test-password",gender:"male"};
    expect((await handleApiRequest(request("/api/auth/signup",input))).status).toBe(400);
    expect((await handleApiRequest(request("/api/auth/signup",{...input,age14Confirmed:false}))).status).toBe(400);
    expect(mocks.signup).not.toHaveBeenCalled();
    mocks.signup.mockResolvedValue({id:"visitor"});
    expect((await handleApiRequest(request("/api/auth/signup",{...input,age14Confirmed:true}))).status).toBe(200);
  });
});

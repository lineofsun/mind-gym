// @vitest-environment node
import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({claim:vi.fn(),answer:vi.fn(),fail:vi.fn(),adminOpen:vi.fn(),adminReview:vi.fn(),openTrainer:vi.fn(),requireTrainer:vi.fn(),rpc:vi.fn(),audit:vi.fn(),rateLimit:vi.fn()}));
vi.mock("../../lib/server/supabase.ts", () => ({
  rateLimit:mocks.rateLimit,requireVisitor:vi.fn(),visitorDb:vi.fn(),
  adminDb:() => ({rpc:mocks.rpc,from:(table:string) => table === "bot_api_audit" ? {insert:mocks.audit} : {
    select:()=>({eq:()=>({maybeSingle:async()=>({data:{inquiries:{public_code:"MG-2611-12345678"}},error:null})})}),
  }}),
}));
vi.mock("../../lib/server/runtime.ts", () => ({
  botService:async()=>({claim:mocks.claim,answer:mocks.answer,fail:mocks.fail,adminOpen:mocks.adminOpen,adminReview:mocks.adminReview}),
  inquiryService:async()=>({openTrainer:mocks.openTrainer}),encryption:vi.fn(),exerciseCatalog:vi.fn(),
}));
vi.mock("../../lib/server/trainer-session.ts", async original=>({...await original<Record<string,unknown>>(),requireTrainer:mocks.requireTrainer}));
import { handleApiRequest } from "../../lib/server/router.ts";
import { ApiError } from "../../lib/server/http.ts";
const raw="test_"+"x".repeat(40);
const jobId="10000000-0000-4000-8000-000000000001";
const lease="20000000-0000-4000-8000-000000000002";
function request(path:string,value?:unknown,authorization=`Bearer ${raw}`) {
  return new Request(`https://mindgym.test${path}`,{method:value===undefined?"GET":"POST",headers:{origin:"https://mindgym.test",authorization,"Content-Type":"application/json"},body:value===undefined?undefined:JSON.stringify(value)});
}
beforeEach(()=>{
  vi.resetAllMocks(); vi.stubEnv("APP_URL","https://mindgym.test");
  vi.stubEnv("BOT_API_TOKENS",JSON.stringify([{id:"bridge",hash:createHash("sha256").update(raw).digest("hex"),scopes:["bot:jobs"]}]));
  mocks.audit.mockResolvedValue({error:null});mocks.rpc.mockResolvedValue({data:{bridge:"online"},error:null});
  mocks.claim.mockResolvedValue([{id:jobId,leaseToken:lease,payload:{content:"마스킹된 내용"}}]);
  mocks.requireTrainer.mockResolvedValue({recipientId:"admin",isAdmin:true}); mocks.openTrainer.mockResolvedValue({});
  mocks.adminOpen.mockResolvedValue({answer:{body:"관리자 초안"}}); mocks.adminReview.mockResolvedValue({status:"published"});
  mocks.answer.mockResolvedValue({status:"held"});mocks.fail.mockResolvedValue({status:"queued"});
});
afterEach(()=>vi.unstubAllEnvs());
describe("봇·관리자 API 연결",()=>{
  it("위조 토큰은 작업을 주지 않고 감사 기록에 원문을 남기지 않는다",async()=>{
    expect((await handleApiRequest(request("/api/bot/jobs",undefined,"Bearer "+"y".repeat(40)))).status).toBe(401);
    expect(mocks.claim).not.toHaveBeenCalled();expect(mocks.audit).toHaveBeenCalledWith({token_id:null,operation:"GET:jobs.claim",success:false});
  });
  it("스코프가 없으면403, 회수된 토큰도 거절한다",async()=>{
    vi.stubEnv("BOT_API_TOKENS",JSON.stringify([{id:"bridge",hash:createHash("sha256").update(raw).digest("hex"),scopes:[]} ]));
    expect((await handleApiRequest(request("/api/bot/jobs"))).status).toBe(403); expect(mocks.claim).not.toHaveBeenCalled();
  });
  it("클레임 응답과 max·engine 경계를 유지한다",async()=>{
    const response=await handleApiRequest(request("/api/bot/jobs?max=2&engine=agy"));
    expect(await response.json()).toMatchObject({jobs:[{id:jobId,leaseToken:lease}]});expect(mocks.claim).toHaveBeenCalledWith("agy",2);
    expect((await handleApiRequest(request("/api/bot/jobs?max=3&engine=agy"))).status).toBe(400);
    expect(mocks.audit.mock.calls[0][0].success).toBe(true);
  });
  it("answer·fail은 리스 토큰을 그대로 서비스로 전달한다",async()=>{
    const answer={leaseToken:lease,engine:"agy",model:"gemini-3.8-flash-high",guideVersion:"1.0",answer:{body:"draft"}};
    expect(await (await handleApiRequest(request(`/api/bot/jobs/${jobId}/answer`,answer))).json()).toEqual({status:"held"});
    expect(mocks.answer).toHaveBeenCalledWith(jobId,answer);
    const failure={leaseToken:lease,engine:"agy",reason:"network",transient:true};
    await handleApiRequest(request(`/api/bot/jobs/${jobId}/fail`,failure));expect(mocks.fail).toHaveBeenCalledWith(jobId,failure);
  });
  it.each(["male", "female", undefined])("T16 PIN 확인 뒤 관리자 초안에 gender %s만 추가한다",async(gender)=>{
    mocks.openTrainer.mockResolvedValue({gender,content:"상담 원문",meta:{weightKg:70}});
    const result=await (await handleApiRequest(request(`/api/admin/bot/jobs/${jobId}/open`,{pin:"1234"}))).json();
    expect(result.gender).toBe(gender);
    expect(result).not.toHaveProperty("content");
    expect(result).not.toHaveProperty("meta");
    if(!gender)expect(result).not.toHaveProperty("gender");
  });
  it("관리자 아닌 트레이너는 AI 초안을 열 수 없다",async()=>{
    mocks.requireTrainer.mockResolvedValue({recipientId:"trainer",isAdmin:false});
    expect((await handleApiRequest(request(`/api/admin/bot/jobs/${jobId}/open`,{pin:"1234"}))).status).toBe(403);expect(mocks.adminOpen).not.toHaveBeenCalled();
  });
  it("초안 열기·승인 모두 담당자 PIN 확인을 통과해야 한다",async()=>{
    mocks.openTrainer.mockRejectedValueOnce(new ApiError("PIN_INVALID","잘못된 PIN"));
    expect((await handleApiRequest(request(`/api/admin/bot/jobs/${jobId}/review`,{pin:"0000",action:"approve"}))).status).toBe(400);expect(mocks.adminReview).not.toHaveBeenCalled();
    expect((await handleApiRequest(request(`/api/admin/bot/jobs/${jobId}/open`,{pin:"1234"}))).status).toBe(200);
    expect(mocks.openTrainer).toHaveBeenCalledWith("admin","MG-2611-12345678","1234");
    expect((await handleApiRequest(request(`/api/admin/bot/jobs/${jobId}/review`,{pin:"1234",action:"approve"}))).status).toBe(200);
    expect(mocks.adminReview).toHaveBeenCalledWith("admin",jobId,{action:"approve",answer:undefined,note:undefined});
  });
});

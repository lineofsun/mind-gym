// @vitest-environment node
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { createTestDatabase } from "../../supabase/tests/pglite.ts";

const owner="31000000-0000-4000-8000-000000000001";
const admin="32000000-0000-4000-8000-000000000001";
const admin2="32000000-0000-4000-8000-000000000002";
const human="32000000-0000-4000-8000-000000000003";
interface Job { id:string; inquiry_id:string; status:string; stage:string; lease_token:string; lease_until:string; attempts:unknown[] }
interface Result { ok:boolean; code?:string; status?:string; job?:Job; inquiry?:{id:string;answer_version:number;review_status:string}; [key:string]:unknown }
let db:PGlite;
async function rpc<T=Result>(name:string,args:unknown[]=[]):Promise<T> {
  const result=await db.query<{result:T}>(`select ${name}(${args.map((_,index)=>`$${index+1}`).join(",")}) as result`,args);
  return result.rows[0].result;
}
async function claim(engine="agy",max=2) { return (await db.query<Job>("select * from mg_bot_claim($1,$2)",[engine,max])).rows; }
async function fixture(stage="agy") {
  const inquiry=(await db.query<{id:string}>(`insert into inquiries(public_code,user_id,trainer_id,category,request_type,content_enc,pin_hash,ai_consent)
    values($1,$2,'ai_honeyram','diet','diet_plan','encrypted-content','hash',true) returning id`,[`MG-BOT-${crypto.randomUUID()}`,owner])).rows[0];
  await db.query("insert into inquiry_recipients values($1,$2),($1,$3)",[inquiry.id,admin,admin2]);
  return (await db.query<Job>("insert into bot_jobs(inquiry_id,stage,payload_enc,guide_version) values($1,$2,'encrypted-job-payload','v1') returning *",[inquiry.id,stage])).rows[0];
}
async function answer(job:Job,valid=true,risk=false) {
  return rpc("mg_bot_answer",[job.id,job.lease_token,job.stage,"test-model","v1","encrypted-answer","encrypted-visitor-answer",{valid,reasons:valid?[]:["CALORIE_FLOOR"]},risk]);
}
async function openPin(job:Job,recipient=admin) { return rpc("mg_inquiry_pin_attempt",[job.inquiry_id,"trainer",recipient,true]); }
async function review(job:Job,action:string,valid=true,recipient=admin) {
  return rpc("mg_bot_review",[job.id,recipient,action,action==="edit"?"encrypted-edited-reply":null,action==="edit"?"encrypted-edited-answer":null,action==="edit"?{valid,reasons:[]}:null,null]);
}
async function denied(sql:string,args:unknown[]=[],role:"anon"|"authenticated"="authenticated") {
  await db.exec("savepoint denied");
  try { await db.exec(`set local role ${role}`); return await db.query(sql,args); }
  finally { await db.exec("rollback to savepoint denied; release savepoint denied"); }
}

beforeAll(async()=>{
  db=await createTestDatabase();
  await db.query("insert into auth.users(id) values($1)",[owner]);
  await db.query("insert into profiles(id,nickname,gender) values($1,'봇검증','male')",[owner]);
  await db.query(`insert into trainer_recipients(id,trainer_id,is_admin,display_name) values
    ($1,'ai_honeyram',true,'관리자1'),($2,'ai_honeyram',true,'관리자2'),($3,'trainer_free',false,'프리담당')`,[admin,admin2,human]);
},60_000);
beforeEach(async()=>{await db.exec("begin");});
afterEach(async()=>{await db.exec("rollback");});
afterAll(async()=>{await db?.close();});

describe("D10 봇 큐 보안·동의",()=>{
  it("일반 클라이언트는 큐·설정·감사 정보와 봇 RPC에 접근하지 못한다",async()=>{
    for(const table of ["bot_jobs","bot_settings","bot_bridge_state","bot_daily_usage","bot_api_audit","bot_admin_audit"])
      for(const role of ["anon","authenticated"] as const) await expect(denied(`select * from ${table}`,[],role)).rejects.toThrow(/permission denied/);
    await expect(denied("select * from mg_bot_claim('agy',2)")).rejects.toThrow(/permission denied/);
    await expect(denied("select mg_bot_status()")).rejects.toThrow(/permission denied/);
    await expect(denied("select mg_create_inquiry_manual($1,'{}','[]')",[owner])).rejects.toThrow(/permission denied/);
  });
  it("동의 없는 요청·사람 트레이너·통증 문의는 큐를 만들지 않는다",async()=>{
    for(const config of [{consent:false,category:"diet",trainer:"ai_honeyram"},{consent:true,category:"pain",trainer:"ai_honeyram"},{consent:true,category:"diet",trainer:"trainer_free"}]) {
      const target=config.category==="pain"?"trainer_free":config.trainer;
      const result=await rpc("mg_create_inquiry",[owner,{
        public_code:`MG-${crypto.randomUUID()}`,trainer_id:config.trainer,category:config.category,request_type:"diet_plan",
        content_enc:"enc",meta_enc:null,pin_hash:"hash",ai_consent:config.consent,bot_job_id:crypto.randomUUID(),bot_payload_enc:"enc-bot",guide_version:"v1",
      },(target==="trainer_free"?[human]:[admin,admin2]).map((recipient_id)=>({recipient_id,payload_enc:"pin-encrypted"}))]);
      expect(result.ok).toBe(true);
      await db.query("update inquiries set status='closed',created_at=now()-interval '2 days' where id=$1",[result.inquiry?.id]);
    }
    expect((await db.query("select * from bot_jobs")).rows).toHaveLength(0);
  });
  it("동의한 설계 요청만 원자적으로 등록하며 일일 200건 기본값과 상한을 보장한다",async()=>{
    const settings=await db.query<{auto_publish:boolean;daily_cap:number}>("select auto_publish,daily_cap from bot_settings");
    expect(settings.rows[0]).toEqual({auto_publish:false,daily_cap:200});
    await rpc("mg_bot_settings",[admin,false,1]);
    for(let index=0;index<2;index++) {
      const result=await rpc("mg_create_inquiry",[owner,{
        public_code:`MG-${crypto.randomUUID()}`,trainer_id:"ai_honeyram_holo",category:"diet",request_type:"diet_plan",
        content_enc:"enc",pin_hash:"hash",ai_consent:true,bot_job_id:crypto.randomUUID(),bot_payload_enc:"enc-bot",guide_version:"v1",
      },[admin,admin2].map((recipient_id)=>({recipient_id,payload_enc:"encrypted-pin"}))]);
      expect(result.ok).toBe(true);
      expect(result.bot_queued).toBe(index===0);
      if(index===1)expect(result.bot_reason).toBe("DAILY_CAP");
    }
    expect((await db.query("select * from bot_jobs")).rows).toHaveLength(1);
    expect((await db.query("select * from inquiries")).rows).toHaveLength(2);
    expect((await db.query("select * from notification_outbox where kind='inquiry'")).rows).toHaveLength(4);
  });
  it("관리자만 설정을 바꾸며 변경 값은 감사 기록에 남는다",async()=>{
    expect(await rpc("mg_bot_settings",[human,true,1])).toMatchObject({ok:false,code:"FORBIDDEN"});
    expect(await rpc("mg_bot_settings",[admin,true,-1])).toMatchObject({ok:false,code:"VALIDATION"});
    expect(await rpc("mg_bot_settings",[admin,true,10])).toMatchObject({ok:true,settings:{auto_publish:true,daily_cap:10}});
    expect((await db.query("select * from bot_admin_audit where action='settings'")).rows).toHaveLength(1);
  });
});

describe("D10 리스·동시 처리·폴백",()=>{
  it("이월 대기열도 당일 최초 시작 상한을 지키며 이미 시작한 단계 승계는 허용한다",async()=>{
    await rpc("mg_bot_settings",[admin,false,1]);
    await fixture();await fixture();
    await db.exec("update bot_jobs set created_at=now()-interval '2 days'");
    const jobs=await claim();expect(jobs).toHaveLength(1);
    expect(await claim()).toHaveLength(0);
    await rpc("mg_bot_fail",[jobs[0].id,jobs[0].lease_token,"agy","ENGINE_ERROR",false]);
    expect(await claim("codex")).toHaveLength(1);
    expect(await rpc("mg_bot_status")).toMatchObject({startedToday:1});
  });
  it("FIFO·회당 최대2·agy2/codex1/claude1·전역3 제한을 지킨다",async()=>{
    const first=await fixture();
    await db.query("update bot_jobs set created_at=now()-interval '1 minute' where id=$1",[first.id]);
    await fixture();await fixture();await fixture("codex");await fixture("claude");
    const agy=await claim("agy",100);
    expect(agy).toHaveLength(2);expect(agy[0].id).toBe(first.id);
    expect(await claim()).toHaveLength(0);
    expect(await claim("codex")).toHaveLength(1);
    expect(await claim("claude")).toHaveLength(0);
    expect((await db.query("select * from bot_jobs where status='claimed'")).rows).toHaveLength(3);
  });
  it("잘못된 리스·엔진·만료된 응답은 저장되지 않는다",async()=>{
    await fixture();const job=(await claim())[0];
    expect(await answer({...job,lease_token:crypto.randomUUID()})).toMatchObject({ok:false,code:"LEASE_CONFLICT"});
    expect(await answer({...job,stage:"codex"})).toMatchObject({ok:false,code:"LEASE_CONFLICT"});
    await db.query("update bot_jobs set lease_until=now()-interval '1 second' where id=$1",[job.id]);
    expect(await answer(job)).toMatchObject({ok:false,code:"LEASE_CONFLICT"});
    expect((await db.query("select * from inquiry_replies")).rows).toHaveLength(0);
  });
  it("일시 오류는 같은 단계에서 한 번만 재시도하고 이후 엔진을 순서대로 승계한다",async()=>{
    await fixture();let job=(await claim())[0];
    expect(await rpc("mg_bot_fail",[job.id,job.lease_token,"agy","NETWORK",true])).toMatchObject({ok:true,status:"queued",job:{stage:"agy",stage_retry_count:1}});
    job=(await claim())[0];
    expect(await rpc("mg_bot_fail",[job.id,job.lease_token,"agy","NETWORK",true])).toMatchObject({ok:true,job:{stage:"codex",stage_retry_count:0}});
    job=(await claim("codex"))[0];
    expect(await rpc("mg_bot_fail",[job.id,job.lease_token,"codex","ENGINE_ERROR",false])).toMatchObject({ok:true,job:{stage:"claude"}});
    job=(await claim("claude"))[0];
    expect(await rpc("mg_bot_fail",[job.id,job.lease_token,"claude","ENGINE_ERROR",false])).toMatchObject({ok:true,status:"needs_human"});
    expect((await db.query("select * from notification_outbox where kind='bot_alert' and delivery_context::jsonb->>'event'='needs_human'")).rows).toHaveLength(2);
  });
  it("재시도 리스는 단계15분까지로 줄이고 전체45분 초과는 사람이 처리하게 한다",async()=>{
    await fixture();let job=(await claim())[0];
    await db.query("update bot_jobs set stage_started_at=now()-interval '12 minutes' where id=$1",[job.id]);
    await rpc("mg_bot_fail",[job.id,job.lease_token,"agy","NETWORK",true]);
    job=(await claim())[0];
    const ttl=await db.query<{short:boolean}>("select lease_until<=now()+interval '3 minutes' as short from bot_jobs where id=$1",[job.id]);
    expect(ttl.rows[0].short).toBe(true);
    await db.query("update bot_jobs set first_claimed_at=now()-interval '46 minutes' where id=$1",[job.id]);
    expect(await rpc("mg_bot_reclaim")).toMatchObject({reclaimed:1});
    expect((await db.query<{status:string}>("select status from bot_jobs where id=$1",[job.id])).rows[0].status).toBe("needs_human");
  });
  it("크론이 만료 리스를 회수하며 이전 작업자는 새 리스로 답할 수 없다",async()=>{
    await fixture();const first=(await claim())[0];
    await db.query("update bot_jobs set lease_until=now()-interval '1 second' where id=$1",[first.id]);
    expect(await rpc("mg_bot_reclaim")).toMatchObject({reclaimed:1});
    const next=(await claim("codex"))[0];
    expect(next.lease_token).not.toBe(first.lease_token);
    expect(await answer(first)).toMatchObject({ok:false,code:"LEASE_CONFLICT"});
    expect(await answer(next)).toMatchObject({ok:true,status:"held"});
  });
});

describe("D10 관리자 승인·철회·사람 우선",()=>{
  it("기본 OFF에서는 정상 답변도 보류하고 PIN 확인한 관리자가 승인하면 게시한다",async()=>{
    await fixture();const job=(await claim())[0];
    expect(await answer(job)).toMatchObject({ok:true,status:"held"});
    expect((await db.query("select * from inquiry_replies")).rows).toHaveLength(0);
    expect(await review(job,"approve")).toMatchObject({ok:false,code:"PIN_REQUIRED"});
    await openPin(job);
    expect(await review(job,"approve")).toMatchObject({ok:true,status:"published",inquiry:{answer_source:"ai",answer_version:1,review_status:"reviewed"}});
    expect((await db.query("select * from inquiry_notifications")).rows).toHaveLength(1);
  });
  it("autoPublish ON이어도 위험·게이트 실패는 보류하고 안전한 수정이 있어야 게시한다",async()=>{
    await rpc("mg_bot_settings",[admin,true,null]);
    await fixture();const job=(await claim())[0];
    expect(await answer(job,false,true)).toMatchObject({ok:true,status:"held"});
    await openPin(job);
    expect(await review(job,"approve")).toMatchObject({ok:false,code:"EDIT_REQUIRED"});
    expect(await review(job,"edit",false)).toMatchObject({ok:false,code:"VALIDATION"});
    expect(await review(job,"edit",true)).toMatchObject({ok:true,status:"published",inquiry:{review_status:"edited"}});
  });
  it("수정은 v2·알림을 만들고 철회는 방문자 답변을 제거하며 감사 기록을 남긴다",async()=>{
    await rpc("mg_bot_settings",[admin,true,null]);
    await fixture();const job=(await claim())[0];
    expect(await answer(job)).toMatchObject({ok:true,status:"published"});
    await openPin(job);
    expect(await review(job,"edit")).toMatchObject({ok:true,inquiry:{answer_version:2,review_status:"edited"}});
    expect(await review(job,"retract")).toMatchObject({ok:true,status:"needs_human",inquiry:{answer_version:2,review_status:"retracted"}});
    expect((await db.query("select * from inquiry_replies")).rows).toHaveLength(0);
    const notifications=await db.query<{status:string;answer_version:number}>("select status,answer_version from inquiry_notifications order by created_at,id");
    expect(notifications.rows.map((row)=>row.status).sort()).toEqual(["answered","retracted","updated"]);
    expect((await db.query("select * from bot_admin_audit where action in ('edit','retract')")).rows).toHaveLength(2);
    expect(await review(job,"retry")).toMatchObject({ok:true,status:"queued",job:{stage:"agy"}});
  });
  it("사람 답변이 먼저 등록되면 AI job이 취소되고 늦은 답변은 덮어쓰지 못한다",async()=>{
    await fixture();const job=(await claim())[0];
    await openPin(job);
    expect(await rpc("mg_reply_inquiry",[job.inquiry_id,admin,"encrypted-human-answer"])).toMatchObject({ok:true,inquiry:{answer_source:"human",answer_version:1}});
    expect((await db.query<{status:string}>("select status from bot_jobs where id=$1",[job.id])).rows[0].status).toBe("cancelled");
    expect(await answer(job)).toMatchObject({ok:false,code:"LEASE_CONFLICT"});
    expect((await db.query<{body_enc:string}>("select body_enc from inquiry_replies")).rows[0].body_enc).toBe("encrypted-human-answer");
  });
  it("자동 게시 원문은30일 뒤 job에서만 제거하고 방문자 열람본을 유지한다",async()=>{
    await rpc("mg_bot_settings",[admin,true,null]);
    await fixture();const job=(await claim())[0];await answer(job);
    await db.query("update bot_jobs set purge_after=now()-interval '1 second' where id=$1",[job.id]);
    await rpc("mg_bot_reclaim");
    const row=await db.query("select payload_enc,answer_enc,publish_body_enc from bot_jobs where id=$1",[job.id]);
    expect(row.rows[0]).toEqual({payload_enc:null,answer_enc:null,publish_body_enc:null});
    expect((await db.query("select * from inquiry_replies")).rows).toHaveLength(1);
  });
});

describe("D10 브리지 상태·알림",()=>{
  it("하트비트는5분 유효하고 오프라인 알림은 연속1시간에 한 번만 보낸다",async()=>{
    await fixture();
    expect(await rpc("mg_bot_status")).toMatchObject({bridge:"offline"});
    await rpc("mg_bot_heartbeat",["test-bridge"]);
    expect(await rpc("mg_bot_status")).toMatchObject({bridge:"online"});
    await db.exec("update bot_bridge_state set last_heartbeat_at=now()-interval '6 minutes'");
    await rpc("mg_bot_reclaim");await rpc("mg_bot_reclaim");
    expect((await db.query("select * from notification_outbox where kind='bot_alert' and delivery_context::jsonb->>'event'='bridge_offline'")).rows).toHaveLength(2);
    expect(await rpc("mg_bot_status")).toMatchObject({bridge:"offline"});
  });
});

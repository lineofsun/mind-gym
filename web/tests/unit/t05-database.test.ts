// @vitest-environment node
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { createTestDatabase } from "../../supabase/tests/pglite.ts";

const owner = "10000000-0000-4000-8000-000000000001";
const other = "10000000-0000-4000-8000-000000000002";
const trainer = "10000000-0000-4000-8000-000000000003";
const adminA = "20000000-0000-4000-8000-000000000001";
const adminB = "20000000-0000-4000-8000-000000000002";
const freeTrainer = "20000000-0000-4000-8000-000000000003";
const lowerTrainer = "20000000-0000-4000-8000-000000000004";
type DbResult = { ok: boolean; code?: string; [key: string]: unknown };
let db: PGlite;

async function rpc(name: string, args: unknown[]): Promise<DbResult> {
  const parameters = args.map((_, index) => `$${index + 1}`).join(",");
  const result = await db.query<{ result: DbResult }>(`select public.${name}(${parameters}) as result`, args);
  return result.rows[0].result;
}
async function asRole(role: "anon" | "authenticated" | "service_role", userId: string | null, sql: string, args: unknown[] = []) {
  await db.exec("savepoint role_test");
  try {
    await db.exec(`set local role ${role}`);
    await db.query("select set_config('request.jwt.claim.sub',$1,true)", [userId ?? ""]);
    return await db.query(sql, args);
  } finally {
    await db.exec("rollback to savepoint role_test; release savepoint role_test");
  }
}
async function createInquiry(options: { code?: string; target?: string; category?: string; requestType?: string; recipients?: string[] } = {}) {
  const target = options.target ?? "ai_honeyram";
  const recipients = options.recipients ?? (target === "trainer_lower" ? [lowerTrainer] : [adminA, adminB]);
  return rpc("mg_create_inquiry", [owner, {
    public_code: options.code ?? `MG-TEST-${crypto.randomUUID()}`,
    trainer_id: target, category: options.category ?? "exercise", request_type: options.requestType ?? null,
    content_enc: "encrypted-content", meta_enc: "encrypted-meta", pin_hash: "argon2id-hash",
  }, recipients.map((id) => ({ recipient_id: id, payload_enc: "encrypted-pin-notification" }))]);
}
function inquiryId(result: DbResult) { return (result.inquiry as { id: string }).id; }

beforeAll(async () => {
  db = await createTestDatabase();
  await db.query("insert into auth.users(id) values($1),($2),($3)", [owner, other, trainer]);
  await db.query("insert into profiles(id,nickname,gender) values($1,'방문자','male'),($2,'다른방문자','female'),($3,'트레이너','male')", [owner, other, trainer]);
  await db.query(`insert into trainer_recipients(id,trainer_id,is_admin,display_name) values
    ($1,'ai_honeyram',true,'관리자A'),($2,'ai_honeyram',true,'관리자B'),
    ($3,'trainer_free',false,'프리담당'),($4,'trainer_lower',false,'하체담당')`, [adminA,adminB,freeTrainer,lowerTrainer]);
}, 60_000);
beforeEach(async () => { await db.exec("begin"); });
afterEach(async () => { await db.exec("rollback"); });
afterAll(async () => { await db?.close(); });

describe("T05 PostgreSQL RLS 역할별 접근", () => {
  it("모든 기반 테이블에 RLS를 적용하고 LLM 테이블을 생성하지 않는다", async () => {
    const tables = await db.query<{ tablename: string; rowsecurity: boolean }>("select tablename,rowsecurity from pg_tables where schemaname='public'");
    expect(tables.rows.length).toBeGreaterThanOrEqual(18);
    expect(tables.rows.every((table) => table.rowsecurity)).toBe(true);
    expect(tables.rows.map((table) => table.tablename)).not.toContain("ai_messages");
  });
  it.each([
    ["익명", "anon", null], ["본인", "authenticated", owner],
    ["타인", "authenticated", other], ["트레이너", "authenticated", trainer],
  ] as const)("%s는 공개 표시 정보만 읽고 상담 원문·운영 정보는 직접 읽지 못한다", async (_label, role, userId) => {
    const visible = await asRole(role, userId, "select * from profiles_public");
    expect(visible.rows).toHaveLength(3);
    expect(Object.keys(visible.rows[0] as object).sort()).toEqual(["gender","id","level","nickname"]);
    const trainers = await asRole(role,userId,"select * from trainers_public");
    expect(trainers.rows).toHaveLength(6);
    for (const table of ["inquiries","inquiry_replies","inquiry_pin_attempts","inquiry_access_grants","inquiry_access_logs","notification_outbox","trainer_recipients","trainer_registration_codes","reports","growth_events"]) {
      await expect(asRole(role,userId,`select * from ${table}`)).rejects.toThrow(/permission denied/);
    }
    await expect(asRole(role,userId,"select mg_inquiry_authorize($1,'user',$2)",[owner,owner])).rejects.toThrow(/permission denied/);
  });
  it("기록은 본인만 조회·수정할 수 있고 소유자 변경을 거부한다", async () => {
    const inserted = await db.query<{ id: string }>("insert into diet_logs(user_id,date,meal,food_name,kcal,carb_g,protein_g,fat_g) values($1,current_date,'breakfast','밥',300,60,5,1) returning id",[owner]);
    const id=inserted.rows[0].id;
    expect((await asRole("authenticated",owner,"select * from diet_logs")).rows).toHaveLength(1);
    expect((await asRole("authenticated",other,"select * from diet_logs")).rows).toHaveLength(0);
    expect((await asRole("authenticated",trainer,"select * from diet_logs")).rows).toHaveLength(0);
    await expect(asRole("anon",null,"select * from diet_logs")).rejects.toThrow(/permission denied/);
    expect((await asRole("authenticated",other,"update diet_logs set food_name='변조' where id=$1 returning id",[id])).rows).toHaveLength(0);
    await expect(asRole("authenticated",owner,"update diet_logs set user_id=$1 where id=$2",[other,id])).rejects.toThrow(/row-level security/);
    await expect(asRole("authenticated",other,"insert into attendance(user_id,date) values($1,(now() at time zone 'Asia/Seoul')::date)",[owner])).rejects.toThrow(/row-level security/);
    await expect(asRole("authenticated",owner,"update profiles set growth_points=9999 where id=$1",[owner])).rejects.toThrow(/permission denied/);
  });
  it("대소문자를 무시한 닉네임 유일성을 보장한다", async () => {
    await db.query("update profiles set nickname='Tester' where id=$1",[owner]);
    await expect(asRole("service_role",null,"update profiles set nickname='tester' where id=$1",[other])).rejects.toThrow(/unique/);
  });
  it("공개 뷰를 통해 성장값을 갱신하거나 운동 이벤트 식별자를 바꿀 수 없다", async () => {
    await expect(asRole("authenticated",owner,"update profiles_public set level=10 where id=$1",[owner])).rejects.toThrow(/permission denied/);
    const result=await db.query<{id:string}>("insert into workout_logs(user_id,date,exercise_id,exercise_name,source,source_event_id) values($1,current_date,'squat','스쿼트','simulation','event-1') returning id",[owner]);
    await expect(asRole("authenticated",owner,"update workout_logs set source_event_id='event-2' where id=$1",[result.rows[0].id])).rejects.toThrow(/IMMUTABLE/);
    await expect(asRole("authenticated",owner,"update workout_logs set sets='[{\"reps\":-1,\"weightKg\":20,\"rpe\":5}]' where id=$1",[result.rows[0].id])).rejects.toThrow(/INVALID_WORKOUT_SET/);
  });
});

describe("T05 문의 트랜잭션", () => {
  it("서비스 역할만 서버용 조회 함수로 권한을 확인한 암호문을 받는다", async () => {
    const id=inquiryId(await createInquiry());
    const permitted=await asRole("service_role",null,"select mg_inquiry_authorize($1,'user',$2) as result",[id,owner]);
    expect(permitted.rows[0]).toMatchObject({result:{ok:true,inquiry:{content_enc:"encrypted-content"}}});
  });
  it("하니램봇·홀로그램은 관리자 전원에게 암호화 아웃박스를 한 트랜잭션으로 생성한다", async () => {
    const result=await createInquiry({target:"ai_honeyram_holo"});
    expect(result.ok).toBe(true);
    expect((result.inquiry as {trainer_id:string}).trainer_id).toBe("ai_honeyram_holo");
    expect((await db.query("select * from inquiry_recipients where inquiry_id=$1",[inquiryId(result)])).rows).toHaveLength(2);
    const outbox=await db.query<{payload_enc:string;ttl:boolean}>("select payload_enc,expires_at<=created_at+interval '24 hours' as ttl from notification_outbox");
    expect(outbox.rows).toHaveLength(2);
    expect(outbox.rows.every((row)=>row.payload_enc==="encrypted-pin-notification"&&row.ttl)).toBe(true);
  });
  it("통증 분류는 프리웨이트 담당자로 강제 전환한다", async () => {
    const result=await createInquiry({category:"pain",recipients:[freeTrainer]});
    expect(result.ok).toBe(true);
    expect((result.inquiry as {trainer_id:string}).trainer_id).toBe("trainer_free");
  });
  it("수신자 일부 누락·추가와 활성 담당자 없는 문의를 원자적으로 거부한다", async () => {
    expect(await createInquiry({recipients:[adminA]})).toMatchObject({ok:false,code:"NO_RECIPIENT"});
    expect(await createInquiry({recipients:[adminA,adminB,freeTrainer]})).toMatchObject({ok:false,code:"NO_RECIPIENT"});
    await db.query("update trainer_recipients set active=false where id in ($1,$2)",[adminA,adminB]);
    expect(await createInquiry()).toMatchObject({ok:false,code:"NO_RECIPIENT"});
    expect((await db.query("select * from inquiries")).rows).toHaveLength(0);
    expect((await db.query("select * from notification_outbox")).rows).toHaveLength(0);
  });
  it("일일 문의 5건 및 설계 요청 2건 한도를 적용한다", async () => {
    for(let i=0;i<5;i++) expect((await createInquiry({target:"trainer_lower"})).ok).toBe(true);
    expect(await createInquiry({target:"trainer_lower"})).toMatchObject({ok:false,code:"RATE_LIMITED"});
    await db.exec("delete from inquiries");
    expect((await createInquiry({requestType:"diet_plan"})).ok).toBe(true);
    expect((await createInquiry({requestType:"routine_plan"})).ok).toBe(true);
    expect(await createInquiry({requestType:"routine_plan"})).toMatchObject({ok:false,code:"RATE_LIMITED"});
  });
  it("전날 접수까지 포함해 미답변 설계 요청을 3건으로 제한한다", async () => {
    for(let i=0;i<3;i++) {
      const result=await createInquiry({requestType:"diet_plan"});
      expect(result.ok).toBe(true);
      await db.query("update inquiries set created_at=now()-interval '2 days' where id=$1",[inquiryId(result)]);
    }
    expect(await createInquiry({requestType:"routine_plan"})).toMatchObject({ok:false,code:"RATE_LIMITED"});
  });
  it("PIN 5회 실패 후 15분 잠금, 사용자와 트레이너 실패 횟수 분리, 만료 후 재시도를 보장한다", async () => {
    const id=inquiryId(await createInquiry());
    for(let attempt=1;attempt<=4;attempt++) expect(await rpc("mg_inquiry_pin_attempt",[id,"user",owner,false])).toMatchObject({ok:false,code:"PIN_INVALID",attempts_remaining:5-attempt});
    expect(await rpc("mg_inquiry_pin_attempt",[id,"user",owner,false])).toMatchObject({ok:false,code:"PIN_LOCKED",attempts_remaining:0});
    expect(await rpc("mg_inquiry_pin_attempt",[id,"user",owner,true])).toMatchObject({ok:false,code:"PIN_LOCKED"});
    expect(await rpc("mg_inquiry_pin_attempt",[id,"trainer",adminA,true])).toMatchObject({ok:true});
    const locks=await db.query<{valid:boolean}>("select locked_until between now()+interval '14 minutes' and now()+interval '16 minutes' as valid from inquiry_pin_attempts where actor_kind='user'");
    expect(locks.rows[0].valid).toBe(true);
    await db.exec("update inquiry_pin_attempts set locked_until=now()-interval '1 second' where actor_kind='user'");
    expect(await rpc("mg_inquiry_pin_attempt",[id,"user",owner,false])).toMatchObject({ok:false,code:"PIN_INVALID",attempts_remaining:4});
    expect(await rpc("mg_inquiry_pin_attempt",[id,"user",owner,true])).toMatchObject({ok:true});
  });
  it("소유자·배정 담당자만 PIN 검증을 시도할 수 있다", async () => {
    const id=inquiryId(await createInquiry());
    expect(await rpc("mg_inquiry_authorize",[id,"user",other])).toMatchObject({ok:false,code:"NOT_FOUND"});
    expect(await rpc("mg_inquiry_authorize",[id,"user",null])).toMatchObject({ok:false,code:"NOT_FOUND"});
    expect(await rpc("mg_inquiry_pin_attempt",[id,"trainer",freeTrainer,true])).toMatchObject({ok:false,code:"NOT_FOUND"});
    await db.query("update trainer_recipients set active=false where id=$1",[adminA]);
    expect(await rpc("mg_inquiry_pin_attempt",[id,"trainer",adminA,true])).toMatchObject({ok:false,code:"NOT_FOUND"});
    expect((await db.query("select * from inquiry_access_grants")).rows).toHaveLength(0);
  });
  it("먼저 PIN을 통과한 관리자에게 30분 claim을 주고 만료 후 다른 관리자가 인수한다", async () => {
    const id=inquiryId(await createInquiry());
    expect(await rpc("mg_reply_inquiry",[id,adminA,"encrypted-reply"])).toMatchObject({ok:false,code:"PIN_REQUIRED"});
    expect(await rpc("mg_inquiry_pin_attempt",[id,"trainer",adminA,true])).toMatchObject({ok:true});
    expect(await rpc("mg_inquiry_pin_attempt",[id,"trainer",adminB,true])).toMatchObject({ok:false,code:"CLAIMED"});
    expect(await rpc("mg_reply_inquiry",[id,adminB,"encrypted-reply"])).toMatchObject({ok:false,code:"PIN_REQUIRED"});
    await db.query("update inquiries set claim_expires_at=now()-interval '1 second' where id=$1",[id]);
    expect(await rpc("mg_inquiry_pin_attempt",[id,"trainer",adminB,true])).toMatchObject({ok:true});
    expect(await rpc("mg_reply_inquiry",[id,adminA,"encrypted-reply"])).toMatchObject({ok:false,code:"CLAIMED"});
    expect(await rpc("mg_reply_inquiry",[id,adminB,"encrypted-reply"])).toMatchObject({ok:true});
    expect(await rpc("mg_reply_inquiry",[id,adminB,"encrypted-reply"])).toMatchObject({ok:false,code:"ALREADY_ANSWERED"});
    const audit=await db.query<{action:string}>("select action from inquiry_access_logs where inquiry_id=$1",[id]);
    expect(audit.rows.map((row)=>row.action)).toContain("claim_expired");
  });
  it("답변 제출은 PIN 열람 권한 만료 후 다시 열람해야 가능하다", async () => {
    const id=inquiryId(await createInquiry({target:"trainer_lower"}));
    await rpc("mg_inquiry_pin_attempt",[id,"trainer",lowerTrainer,true]);
    await db.query("update inquiry_access_grants set expires_at=now()-interval '1 second' where inquiry_id=$1",[id]);
    expect(await rpc("mg_reply_inquiry",[id,lowerTrainer,"encrypted-reply"])).toMatchObject({ok:false,code:"PIN_REQUIRED"});
  });
  it("답변 생성·상태 전환·본문 없는 개인 Realtime 알림을 함께 저장한다", async () => {
    const id=inquiryId(await createInquiry());
    await rpc("mg_inquiry_pin_attempt",[id,"trainer",adminA,true]);
    expect(await rpc("mg_reply_inquiry",[id,adminA,"encrypted-answer-with-templates"])).toMatchObject({ok:true});
    const mine=await asRole("authenticated",owner,"select * from inquiry_notifications");
    expect(mine.rows).toHaveLength(1);
    expect(Object.keys(mine.rows[0] as object).sort()).toEqual(["answer_version","code","created_at","id","inquiry_id","status","trainer_id","user_id"]);
    expect((await asRole("authenticated",other,"select * from inquiry_notifications")).rows).toHaveLength(0);
    const opened=await rpc("mg_inquiry_pin_attempt",[id,"user",owner,true]);
    expect(opened.ok).toBe(true);
    expect(opened.replies).toEqual([expect.objectContaining({body_enc:"encrypted-answer-with-templates"})]);
  });
});

describe("T05 성장 포인트", () => {
  it("출석·식단·운동 이벤트를 합산하며 하루 30점을 넘지 않는다", async () => {
    await db.query("insert into attendance(user_id,date) values($1,(now() at time zone 'Asia/Seoul')::date) on conflict do nothing",[owner]);
    await db.query("insert into attendance(user_id,date) values($1,(now() at time zone 'Asia/Seoul')::date) on conflict do nothing",[owner]);
    for(let i=0;i<2;i++) await db.query("insert into diet_logs(user_id,date,meal,food_name,kcal,carb_g,protein_g,fat_g) values($1,current_date,'breakfast','밥',300,60,5,1)",[owner]);
    for(let i=0;i<6;i++) await db.query("insert into workout_logs(user_id,date,exercise_id,exercise_name) values($1,current_date,'squat','스쿼트')",[owner]);
    const result=await asRole("authenticated",owner,"select mg_growth_status() as result");
    expect(result.rows[0]).toMatchObject({result:{points:30,todayPoints:30,dailyCap:30,level:1}});
  });
  it("체험 이벤트 재전송과 과거 날짜 포인트 조작을 거부한다", async () => {
    await db.query("select set_config('request.jwt.claim.sub',$1,true)",[owner]);
    const first=await rpc("mg_award_experience",["stable-event"]);
    const second=await rpc("mg_award_experience",[" stable-event "]);
    expect(first).toMatchObject({points:3,todayPoints:3});
    expect(second).toMatchObject({points:3,todayPoints:3});
    expect(await rpc("mg_award_experience",["e".repeat(200)])).toMatchObject({points:6,todayPoints:6});
    await expect(asRole("authenticated",owner,"select mg_award_experience($1)",["e".repeat(201)])).rejects.toThrow(/VALIDATION/);
    await expect(asRole("authenticated",owner,"select mg_award_experience($1)",["   "])).rejects.toThrow(/VALIDATION/);
    await expect(asRole("authenticated",owner,"select mg_award_experience('backdate','2020-01-01')")).rejects.toThrow(/VALIDATION/);
  });
});

describe("T05 전달·인증 상태 트랜잭션", () => {
  it("IP·닉네임 버킷은 만료 전 상한을 공유하고 만료 뒤 초기화한다", async () => {
    expect(await rpc("mg_take_rate_limit",["hashed-ip",2,900])).toBe(true);
    expect(await rpc("mg_take_rate_limit",["hashed-ip",2,900])).toBe(true);
    expect(await rpc("mg_take_rate_limit",["hashed-ip",2,900])).toBe(false);
    await db.exec("update mg_rate_limits set resets_at=now()-interval '1 second'");
    expect(await rpc("mg_take_rate_limit",["hashed-ip",2,900])).toBe(true);
  });
  it("텔레그램 등록 코드와 update_id는 각각 1회만 처리된다", async () => {
    await db.query("insert into trainer_registration_codes(code_hash,recipient_id,expires_at) values('test-code-hash',$1,now()+interval '1 hour')",[adminA]);
    const args=[101,12345,12345,"test-code-hash","encrypted-system-message","system:test"];
    expect(await rpc("mg_process_telegram_update",args)).toBe("processed");
    expect(await rpc("mg_process_telegram_update",args)).toBe("duplicate");
    expect(await rpc("mg_process_telegram_update",[102,54321,54321,"test-code-hash","enc","ctx"])).toBe("invalid_code");
    expect((await db.query("select * from notification_outbox")).rows).toHaveLength(1);
    const recipient=await db.query<{telegram_user_id:number}>("select telegram_user_id from trainer_recipients where id=$1",[adminA]);
    expect(Number(recipient.rows[0].telegram_user_id)).toBe(12345);
  });
  it("그룹 채팅과 만료된 등록 코드는 담당자를 연결하지 않는다", async () => {
    await db.query("insert into trainer_registration_codes(code_hash,recipient_id,expires_at) values('expired',$1,now()-interval '1 second')",[adminA]);
    expect(await rpc("mg_process_telegram_update",[103,12345,-12345,"expired","enc","ctx"])).toBe("ignored");
    expect(await rpc("mg_process_telegram_update",[104,12345,12345,"expired","enc","ctx"])).toBe("invalid_code");
    expect((await db.query("select * from notification_outbox")).rows).toHaveLength(0);
  });
  it("아웃박스 임대는 중복 인수를 막고 성공 시 PIN 암호문을 지운다", async () => {
    await createInquiry();
    const leased=await db.query<{id:string;lease_token:string}>("select * from mg_claim_outbox(20)");
    expect(leased.rows).toHaveLength(2);
    expect((await db.query("select * from mg_claim_outbox(20)")).rows).toHaveLength(0);
    const item=leased.rows[0];
    expect(await rpc("mg_finish_outbox",[item.id,crypto.randomUUID(),true,null])).toBe(false);
    expect(await rpc("mg_finish_outbox",[item.id,item.lease_token,true,null])).toBe(true);
    const done=await db.query("select status,payload_enc,lease_token from notification_outbox where id=$1",[item.id]);
    expect(done.rows[0]).toMatchObject({status:"sent",payload_enc:null,lease_token:null});
    expect(await rpc("mg_finish_outbox",[item.id,item.lease_token,true,null])).toBe(false);
  });
  it("실패 재시도는 지연하고 24시간 TTL이 지나면 암호화 PIN도 폐기한다", async () => {
    await createInquiry();
    const leased=await db.query<{id:string;lease_token:string}>("select * from mg_claim_outbox(1)");
    const item=leased.rows[0];
    expect(await rpc("mg_finish_outbox",[item.id,item.lease_token,false,"TRANSPORT_FAILED"])).toBe(true);
    const failed=await db.query<{status:string;delayed:boolean;attempts:number}>("select status,available_at>now() as delayed,attempts from notification_outbox where id=$1",[item.id]);
    expect(failed.rows[0]).toMatchObject({status:"pending",delayed:true,attempts:1});
    await db.exec("update notification_outbox set expires_at=now()-interval '1 second'");
    expect((await db.query("select * from mg_claim_outbox(20)")).rows).toHaveLength(0);
    const expired=await db.query<{status:string;payload_enc:null}>("select status,payload_enc from notification_outbox");
    expect(expired.rows.every((row)=>row.status==="expired"&&row.payload_enc===null)).toBe(true);
  });
  it("48시간 미답변 리마인더는 수신자마다 1회만 생성하고 답변된 건은 제외한다", async () => {
    const pending=inquiryId(await createInquiry());
    const answered=inquiryId(await createInquiry());
    await db.query("update inquiries set created_at=now()-interval '49 hours' where id in ($1,$2)",[pending,answered]);
    await db.query("update inquiries set status='answered',answered_at=now() where id=$1",[answered]);
    expect(await rpc("mg_queue_reminders",[])).toBe(2);
    expect(await rpc("mg_queue_reminders",[])).toBe(0);
    const reminders=await db.query<{inquiry_id:string;payload_enc:null}>("select inquiry_id,payload_enc from notification_outbox where kind='reminder'");
    expect(reminders.rows).toHaveLength(2);
    expect(reminders.rows.every((row)=>row.inquiry_id===pending&&row.payload_enc===null)).toBe(true);
  });
});

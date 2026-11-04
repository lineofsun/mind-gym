-- D10. 첫 주 사용자 결정: 전건 관리자 승인, 자동 게시 기본 OFF.
alter table public.inquiries add column ai_consent boolean not null default false;
alter table public.inquiries add column answer_source text check(answer_source in ('ai','human'));
alter table public.inquiries add column answer_version integer not null default 0 check(answer_version>=0);
alter table public.inquiries add column review_status text not null default 'unreviewed' check(review_status in ('unreviewed','reviewed','edited','retracted'));
alter table public.inquiry_replies alter column recipient_id drop not null;
alter table public.inquiry_replies add column source text not null default 'human' check(source in ('ai','human'));
alter table public.inquiry_replies add column version integer not null default 1 check(version>0);
alter table public.inquiry_replies add constraint reply_author_required check(source='ai' or recipient_id is not null);
alter table public.inquiry_notifications drop constraint inquiry_notifications_inquiry_id_key;
alter table public.inquiry_notifications drop constraint inquiry_notifications_status_check;
alter table public.inquiry_notifications add constraint inquiry_notifications_status_check check(status in ('answered','updated','retracted'));
alter table public.inquiry_notifications add column answer_version integer not null default 1;
alter table public.notification_outbox add column dedupe_key text unique;

create table public.bot_settings (
  id boolean primary key default true check(id),
  auto_publish boolean not null default false,
  daily_cap integer not null default 200 check(daily_cap between 0 and 10000),
  last_offline_alert_at timestamptz,
  updated_at timestamptz not null default now(), updated_by uuid references public.trainer_recipients(id)
);
insert into public.bot_settings(id) values(true);
create table public.bot_bridge_state (
  bridge_id text primary key check(char_length(bridge_id) between 1 and 100), last_heartbeat_at timestamptz not null default now()
);
create table public.bot_daily_usage (
  date date primary key, started_count integer not null default 0 check(started_count>=0)
);
create table public.bot_jobs (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid not null unique references public.inquiries(id) on delete cascade,
  status text not null default 'queued' check(status in ('queued','claimed','answered','held','published','needs_human','cancelled')),
  stage text not null default 'agy' check(stage in ('agy','codex','claude')),
  lease_token uuid, lease_until timestamptz,
  first_claimed_at timestamptz, stage_started_at timestamptz,
  stage_retry_count integer not null default 0 check(stage_retry_count between 0 and 1),
  attempts jsonb not null default '[]' check(jsonb_typeof(attempts)='array'),
  payload_enc text, answer_enc text, publish_body_enc text,
  answer_schema_version text not null default '1.0', guide_version text not null,
  validation jsonb not null default '{}', risk_flag boolean not null default false,
  published_automatically boolean not null default false,
  published_at timestamptz,purge_after timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  check((lease_token is null)=(lease_until is null)),
  check((status='claimed')=(lease_token is not null))
);
create index bot_queue_fifo on public.bot_jobs(stage,status,created_at,id);
create table public.bot_api_audit (
  id bigint generated always as identity primary key,
  token_id text, operation text not null, success boolean not null,
  job_id uuid references public.bot_jobs(id) on delete set null,
  created_at timestamptz not null default now()
);
create table public.bot_admin_audit (
  id bigint generated always as identity primary key,
  recipient_id uuid references public.trainer_recipients(id),
  job_id uuid references public.bot_jobs(id) on delete set null,
  action text not null, detail jsonb not null default '{}', note_enc text, created_at timestamptz not null default now()
);
do $$ declare t text; begin
  foreach t in array array['bot_settings','bot_bridge_state','bot_daily_usage','bot_jobs','bot_api_audit','bot_admin_audit'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public,anon,authenticated',t);
    execute format('grant all on public.%I to service_role',t);
  end loop;
end $$;
grant usage,select on sequence public.bot_api_audit_id_seq,public.bot_admin_audit_id_seq to service_role;

-- 알림 본문은 최소 상태 정보만 담고 PIN·사용자 입력은 담지 않는다.
create function public.mg_bot_alert(p_event text,p_job_id uuid default null,p_count integer default null,p_key text default null)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare v_code text;
begin
  if p_job_id is not null then select i.public_code into v_code from bot_jobs j join inquiries i on i.id=j.inquiry_id where j.id=p_job_id; end if;
  insert into notification_outbox(recipient_id,kind,expires_at,delivery_context,dedupe_key)
    select id,'bot_alert',now()+interval '24 hours',jsonb_strip_nulls(jsonb_build_object('event',p_event,'code',v_code,'count',p_count))::text,
      case when p_key is null then null else p_key||':'||id::text end
    from trainer_recipients where active and is_admin on conflict(dedupe_key) do nothing;
end $$;

-- 기존 생성 트랜잭션을 유지하고 동일 트랜잭션 안에서 동의·자동 답변 큐를 확장한다.
alter function public.mg_create_inquiry(uuid,jsonb,jsonb) rename to mg_create_inquiry_manual;
revoke all on function public.mg_create_inquiry_manual(uuid,jsonb,jsonb) from public,anon,authenticated,service_role;
create function public.mg_create_inquiry(p_user_id uuid,p_data jsonb,p_outbox jsonb)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_result jsonb; v_inquiry inquiries; v_cap integer; v_queued boolean:=false; v_reason text;
begin
  v_result:=mg_create_inquiry_manual(p_user_id,p_data,p_outbox);
  if not coalesce((v_result->>'ok')::boolean,false) then return v_result; end if;
  update inquiries set ai_consent=(p_data->'ai_consent'='true'::jsonb) is true
    where id=(v_result->'inquiry'->>'id')::uuid returning * into v_inquiry;
  if v_inquiry.ai_consent and v_inquiry.trainer_id in ('ai_honeyram','ai_honeyram_holo')
    and v_inquiry.category<>'pain' and v_inquiry.request_type in ('diet_plan','routine_plan') then
    select daily_cap into v_cap from bot_settings where id for update;
    if (select count(*) from bot_jobs where created_at>=((now() at time zone 'Asia/Seoul')::date::timestamp at time zone 'Asia/Seoul'))>=v_cap then
      v_reason:='DAILY_CAP';
    elsif coalesce(p_data->>'bot_payload_enc','')='' or coalesce(p_data->>'guide_version','')='' or coalesce(p_data->>'bot_job_id','')='' then
      v_reason:='PAYLOAD_REQUIRED';
    else
      insert into bot_jobs(id,inquiry_id,payload_enc,guide_version,answer_schema_version)
        values((p_data->>'bot_job_id')::uuid,v_inquiry.id,p_data->>'bot_payload_enc',p_data->>'guide_version',coalesce(p_data->>'answer_schema_version','1.0'));
      v_queued:=true;
    end if;
  end if;
  return jsonb_build_object('ok',true,'inquiry',to_jsonb(v_inquiry),'bot_queued',v_queued,'bot_reason',v_reason);
end $$;

create function public.mg_bot_close_attempt(p_attempts jsonb,p_outcome text,p_error text default null,p_model text default null)
returns jsonb language sql stable set search_path=public,pg_temp as $$
  select case when jsonb_array_length(p_attempts)=0 then p_attempts else
    (p_attempts-(jsonb_array_length(p_attempts)-1)) || jsonb_build_array(
      (p_attempts->(jsonb_array_length(p_attempts)-1)) || jsonb_strip_nulls(jsonb_build_object('ended_at',now(),'outcome',p_outcome,'error',p_error,'model',p_model))) end
$$;

create function public.mg_bot_advance(p_job_id uuid,p_reason text,p_transient boolean default false)
returns public.bot_jobs language plpgsql security definer set search_path=public,pg_temp as $$
declare j bot_jobs; v_status text; v_stage text; v_retry boolean;
begin
  select * into j from bot_jobs where id=p_job_id for update;
  v_retry:=p_transient and j.stage_retry_count=0 and now()<j.stage_started_at+interval '15 minutes' and now()<j.first_claimed_at+interval '45 minutes';
  v_status:=case when now()>=j.first_claimed_at+interval '45 minutes' or (j.stage='claude' and not v_retry) then 'needs_human' else 'queued' end;
  v_stage:=case when v_retry or v_status='needs_human' then j.stage when j.stage='agy' then 'codex' else 'claude' end;
  update bot_jobs set status=v_status,stage=v_stage,lease_token=null,lease_until=null,
    stage_retry_count=case when v_retry then 1 else 0 end,
    stage_started_at=case when v_retry then stage_started_at else null end,
    attempts=mg_bot_close_attempt(attempts,'failed',p_reason),updated_at=now() where id=j.id returning * into j;
  if j.status='needs_human' then perform mg_bot_alert('needs_human',j.id,null,'needs-human:'||j.id::text||':'||jsonb_array_length(j.attempts)); end if;
  return j;
end $$;

create function public.mg_bot_reclaim() returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare j bot_jobs; v_reclaimed integer:=0; v_waiting integer; v_online boolean; v_day text; v_last_alert timestamptz;
begin
  -- 클레임과 회수에서 잠금 순서를 통일해 전역 동시 처리 한도를 직렬화한다.
  select last_offline_alert_at into v_last_alert from bot_settings where id for update;
  for j in select * from bot_jobs where
    (status='claimed' and lease_until<=now()) or (status in ('queued','claimed') and first_claimed_at<=now()-interval '45 minutes')
    order by created_at,id for update skip locked loop
    perform mg_bot_advance(j.id,case when j.first_claimed_at<=now()-interval '45 minutes' then 'TOTAL_TIMEOUT' else 'LEASE_TIMEOUT' end,false);
    v_reclaimed:=v_reclaimed+1;
  end loop;
  select exists(select 1 from bot_bridge_state where last_heartbeat_at>now()-interval '5 minutes') into v_online;
  select count(*) into v_waiting from bot_jobs where status in ('queued','claimed');
  if not v_online and v_waiting>0 and (v_last_alert is null or v_last_alert<=now()-interval '1 hour') then
    perform mg_bot_alert('bridge_offline',null,v_waiting,'offline:'||to_char(date_trunc('hour',now()),'YYYYMMDDHH24'));
    update bot_settings set last_offline_alert_at=now() where id;
  end if;
  -- 전날 자동 게시 다이제스트. 승인/수정 알림은 별도 감사·방문자 알림으로 남긴다.
  v_day:=((now() at time zone 'Asia/Seoul')::date-1)::text;
  select count(*) into v_waiting from bot_jobs where published_automatically and published_at>=v_day::date::timestamp at time zone 'Asia/Seoul'
    and published_at<(v_day::date+1)::timestamp at time zone 'Asia/Seoul';
  if v_waiting>0 then perform mg_bot_alert('daily_digest',null,v_waiting,'digest:'||v_day); end if;
  update bot_jobs set payload_enc=null,answer_enc=null,publish_body_enc=null where purge_after<=now();
  delete from bot_api_audit where created_at<now()-interval '1 year';
  delete from bot_admin_audit where created_at<now()-interval '1 year';
  update bot_admin_audit set note_enc=null where created_at<now()-interval '30 days' and note_enc is not null;
  delete from bot_daily_usage where date<(now() at time zone 'Asia/Seoul')::date-365;
  update bot_jobs set attempts='[]' where updated_at<now()-interval '1 year';
  return jsonb_build_object('reclaimed',v_reclaimed,'bridge',case when v_online then 'online' else 'offline' end);
end $$;

create function public.mg_bot_claim(p_engine text,p_max integer default 2) returns setof public.bot_jobs
language plpgsql security definer set search_path=public,pg_temp as $$
declare j bot_jobs; v_engine_limit integer; v_capacity integer; v_total integer; v_engine integer;
  v_day date:=(now() at time zone 'Asia/Seoul')::date; v_remaining integer;
begin
  if p_engine is null or p_engine not in ('agy','codex','claude') then raise exception 'INVALID_ENGINE'; end if;
  perform 1 from bot_settings where id for update;
  perform mg_bot_reclaim();
  v_engine_limit:=case when p_engine='agy' then 2 else 1 end;
  select count(*) into v_total from bot_jobs where status='claimed';
  select count(*) into v_engine from bot_jobs where status='claimed' and stage=p_engine;
  v_capacity:=least(2,greatest(coalesce(p_max,2),0),3-v_total,v_engine_limit-v_engine);
  if v_capacity<=0 then return; end if;
  insert into bot_daily_usage(date) values(v_day) on conflict do nothing;
  select greatest(s.daily_cap-u.started_count,0) into v_remaining from bot_settings s cross join bot_daily_usage u where s.id and u.date=v_day;
  for j in select * from bot_jobs where status='queued' and stage=p_engine and (first_claimed_at is not null or v_remaining>0)
    order by created_at,id limit v_capacity for update skip locked loop
    if j.first_claimed_at is null then
      if v_remaining<=0 then continue; end if;
      update bot_daily_usage set started_count=started_count+1 where date=v_day;
      v_remaining:=v_remaining-1;
    end if;
    update bot_jobs set status='claimed',lease_token=gen_random_uuid(),
      first_claimed_at=coalesce(first_claimed_at,now()),stage_started_at=coalesce(stage_started_at,now()),
      lease_until=least(now()+interval '10 minutes',coalesce(stage_started_at,now())+interval '15 minutes',coalesce(first_claimed_at,now())+interval '45 minutes'),
      attempts=attempts||jsonb_build_array(jsonb_build_object('engine',stage,'started_at',now(),'outcome','running')),
      updated_at=now() where id=j.id returning * into j;
    if j.lease_until<=now() then perform mg_bot_advance(j.id,'STAGE_TIMEOUT',false); else return next j; end if;
  end loop;
end $$;

create function public.mg_bot_fail(p_job_id uuid,p_lease_token uuid,p_engine text,p_reason text,p_transient boolean default false)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare j bot_jobs; v_reason text;
begin
  select * into j from bot_jobs where id=p_job_id for update;
  if not found or j.status<>'claimed' or j.lease_token is distinct from p_lease_token or j.stage is distinct from p_engine or j.lease_until<=now()
    then return jsonb_build_object('ok',false,'code','LEASE_CONFLICT'); end if;
  v_reason:=case when p_reason ~ '^[A-Za-z0-9_-]{1,40}$' then upper(p_reason) else 'ENGINE_ERROR' end;
  j:=mg_bot_advance(j.id,v_reason,p_transient is true and v_reason in ('DISPATCH_FAILED','NETWORK','NETWORK_ERROR','TRANSIENT'));
  return jsonb_build_object('ok',true,'status',j.status,'job',to_jsonb(j));
end $$;

create function public.mg_bot_publish(p_job_id uuid,p_body_enc text,p_review text,p_recipient_id uuid default null)
returns public.inquiries language plpgsql security definer set search_path=public,pg_temp as $$
declare j bot_jobs; i inquiries;
begin
  select * into j from bot_jobs where id=p_job_id;
  select * into i from inquiries where id=j.inquiry_id for update;
  update inquiries set status='answered',answered_at=now(),answer_source='ai',answer_version=answer_version+1,
    review_status=p_review,claimed_by=null,claim_expires_at=null where id=i.id returning * into i;
  insert into inquiry_replies(inquiry_id,recipient_id,body_enc,source,version) values(i.id,p_recipient_id,p_body_enc,'ai',i.answer_version)
    on conflict(inquiry_id) do update set recipient_id=excluded.recipient_id,body_enc=excluded.body_enc,source='ai',version=excluded.version,created_at=now();
  insert into inquiry_notifications(user_id,inquiry_id,code,trainer_id,status,answer_version)
    values(i.user_id,i.id,i.public_code,i.trainer_id,case when i.answer_version>1 then 'updated' else 'answered' end,i.answer_version);
  update bot_jobs set status='published',published_at=now(),published_automatically=(p_review='unreviewed'),purge_after=now()+interval '30 days',lease_token=null,lease_until=null,updated_at=now() where id=j.id;
  return i;
end $$;

create function public.mg_bot_answer(p_job_id uuid,p_lease_token uuid,p_engine text,p_model text,p_guide_version text,
  p_answer_enc text,p_body_enc text,p_validation jsonb,p_risk_flag boolean)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare j bot_jobs; i inquiries; v_auto boolean; v_safe boolean;
begin
  select inquiry_id into j.inquiry_id from bot_jobs where id=p_job_id;
  select * into i from inquiries where id=j.inquiry_id for update;
  select * into j from bot_jobs where id=p_job_id for update;
  if not found or j.status<>'claimed' or j.lease_token is distinct from p_lease_token or j.stage is distinct from p_engine
    or j.lease_until<=now() or j.first_claimed_at<=now()-interval '45 minutes' or j.guide_version is distinct from p_guide_version
    then return jsonb_build_object('ok',false,'code','LEASE_CONFLICT'); end if;
  if i.answer_source='human' or i.status='closed' or not i.ai_consent then
    update bot_jobs set status='cancelled',lease_token=null,lease_until=null,updated_at=now() where id=j.id;
    return jsonb_build_object('ok',false,'code','CANCELLED');
  end if;
  if coalesce(p_answer_enc,'')='' or coalesce(p_model,'')='' then return jsonb_build_object('ok',false,'code','VALIDATION'); end if;
  v_safe:=(p_validation->'valid'='true'::jsonb) is true and p_risk_flag is false and coalesce(p_body_enc,'')<>'';
  select auto_publish into v_auto from bot_settings where id;
  update bot_jobs set status='held',answer_enc=p_answer_enc,publish_body_enc=p_body_enc,validation=coalesce(p_validation,'{}'),risk_flag=coalesce(p_risk_flag,true),
    attempts=mg_bot_close_attempt(attempts,'answered',null,left(p_model,200)),lease_token=null,lease_until=null,updated_at=now() where id=j.id returning * into j;
  if v_auto and v_safe then
    i:=mg_bot_publish(j.id,p_body_enc,'unreviewed',null);
    select * into j from bot_jobs where id=p_job_id;
  else
    perform mg_bot_alert('held',j.id,null,'held:'||j.id::text||':'||jsonb_array_length(j.attempts));
  end if;
  return jsonb_build_object('ok',true,'status',j.status,'job',to_jsonb(j),'inquiry',to_jsonb(i));
end $$;

create function public.mg_bot_human_reply() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare i inquiries;
begin
  if new.source='human' then
    update inquiries set answer_source='human',answer_version=answer_version+1,review_status='reviewed' where id=new.inquiry_id returning * into i;
    new.version:=i.answer_version;
    update bot_jobs set status='cancelled',lease_token=null,lease_until=null,
      attempts=case when status='claimed' then mg_bot_close_attempt(attempts,'cancelled','HUMAN_REPLY') else attempts end,
      updated_at=now(),purge_after=now()+interval '30 days' where inquiry_id=new.inquiry_id and status<>'cancelled';
  end if;
  return new;
end $$;
create trigger bot_human_reply before insert on public.inquiry_replies for each row execute function public.mg_bot_human_reply();

create function public.mg_bot_notification_version() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
  select answer_version into new.answer_version from inquiries where id=new.inquiry_id;
  if new.status='answered' and new.answer_version>1 then new.status:='updated'; end if;
  return new;
end $$;
create trigger bot_notification_version before insert on public.inquiry_notifications for each row execute function public.mg_bot_notification_version();

create function public.mg_bot_review(p_job_id uuid,p_recipient_id uuid,p_action text,p_body_enc text default null,
  p_answer_enc text default null,p_validation jsonb default null,p_note text default null)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare j bot_jobs; i inquiries;
begin
  if not exists(select 1 from trainer_recipients where id=p_recipient_id and active and is_admin)
    then return jsonb_build_object('ok',false,'code','FORBIDDEN'); end if;
  select inquiry_id into j.inquiry_id from bot_jobs where id=p_job_id;
  select * into i from inquiries where id=j.inquiry_id for update;
  select * into j from bot_jobs where id=p_job_id for update;
  if not found then return jsonb_build_object('ok',false,'code','NOT_FOUND'); end if;
  if not exists(select 1 from inquiry_access_grants where inquiry_id=i.id and recipient_id=p_recipient_id and expires_at>now())
    then return jsonb_build_object('ok',false,'code','PIN_REQUIRED'); end if;
  if i.claimed_by is not null and i.claimed_by<>p_recipient_id and i.claim_expires_at>now()
    then return jsonb_build_object('ok',false,'code','CLAIMED'); end if;
  if p_action in ('approve','edit') then
    if i.answer_source='human' or j.status not in ('held','published','needs_human') then return jsonb_build_object('ok',false,'code','STATE_CONFLICT'); end if;
    if p_action='approve' then
      if j.status<>'held' or (j.validation->'valid'='true'::jsonb) is not true or j.risk_flag or j.publish_body_enc is null
        then return jsonb_build_object('ok',false,'code','EDIT_REQUIRED'); end if;
      i:=mg_bot_publish(j.id,j.publish_body_enc,'reviewed',p_recipient_id);
    else
      if (p_validation->'valid'='true'::jsonb) is not true or coalesce(p_body_enc,'')='' or coalesce(p_answer_enc,'')=''
        then return jsonb_build_object('ok',false,'code','VALIDATION'); end if;
      update bot_jobs set answer_enc=p_answer_enc,publish_body_enc=p_body_enc,validation=p_validation,risk_flag=false where id=j.id;
      i:=mg_bot_publish(j.id,p_body_enc,'edited',p_recipient_id);
    end if;
  elsif p_action='retract' then
    if i.answer_source is distinct from 'ai' or j.status<>'published' then return jsonb_build_object('ok',false,'code','STATE_CONFLICT'); end if;
    delete from inquiry_replies where inquiry_id=i.id;
    update inquiries set status='read',answered_at=null,review_status='retracted' where id=i.id returning * into i;
    update bot_jobs set status='needs_human',updated_at=now() where id=j.id;
    insert into inquiry_notifications(user_id,inquiry_id,code,trainer_id,status,answer_version) values(i.user_id,i.id,i.public_code,i.trainer_id,'retracted',i.answer_version);
  elsif p_action='retry' then
    if i.answer_source='human' or i.status='answered' or not i.ai_consent or j.status not in ('held','needs_human') or j.payload_enc is null
      then return jsonb_build_object('ok',false,'code','STATE_CONFLICT'); end if;
    update bot_jobs set status='queued',stage='agy',lease_token=null,lease_until=null,first_claimed_at=null,stage_started_at=null,
      stage_retry_count=0,answer_enc=null,publish_body_enc=null,validation='{}',risk_flag=false,purge_after=null,updated_at=now() where id=j.id;
  else return jsonb_build_object('ok',false,'code','VALIDATION'); end if;
  insert into bot_admin_audit(recipient_id,job_id,action,detail,note_enc) values(p_recipient_id,j.id,p_action,
    jsonb_build_object('answer_version',i.answer_version,'has_note',p_note is not null),p_note);
  insert into inquiry_access_logs(inquiry_id,actor,actor_id,action) values(i.id,'trainer',p_recipient_id::text,'bot_'||p_action);
  select * into j from bot_jobs where id=p_job_id;
  return jsonb_build_object('ok',true,'status',j.status,'job',to_jsonb(j),'inquiry',to_jsonb(i));
end $$;

create function public.mg_bot_heartbeat(p_bridge_id text) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
begin
  insert into bot_bridge_state(bridge_id) values(p_bridge_id) on conflict(bridge_id) do update set last_heartbeat_at=now();
  return jsonb_build_object('bridge','online','server_time',now(),'offline_after_seconds',300);
end $$;
create function public.mg_bot_settings(p_recipient_id uuid,p_auto_publish boolean default null,p_daily_cap integer default null)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare s bot_settings;
begin
  if not exists(select 1 from trainer_recipients where id=p_recipient_id and active and is_admin)
    then return jsonb_build_object('ok',false,'code','FORBIDDEN'); end if;
  if p_daily_cap is not null and p_daily_cap not between 0 and 10000 then return jsonb_build_object('ok',false,'code','VALIDATION'); end if;
  update bot_settings set auto_publish=coalesce(p_auto_publish,auto_publish),daily_cap=coalesce(p_daily_cap,daily_cap),updated_at=now(),updated_by=p_recipient_id where id returning * into s;
  insert into bot_admin_audit(recipient_id,action,detail) values(p_recipient_id,'settings',jsonb_build_object('auto_publish',s.auto_publish,'daily_cap',s.daily_cap));
  return jsonb_build_object('ok',true,'settings',to_jsonb(s));
end $$;
create function public.mg_bot_status() returns jsonb language sql stable security definer set search_path=public,pg_temp as $$
  select jsonb_build_object('bridge',case when exists(select 1 from bot_bridge_state where last_heartbeat_at>now()-interval '5 minutes') then 'online' else 'offline' end,
    'lastHeartbeatAt',(select max(last_heartbeat_at) from bot_bridge_state),
    'queued',(select count(*) from bot_jobs where status='queued'),
    'claimed',(select count(*) from bot_jobs where status='claimed'),
    'held',(select count(*) from bot_jobs where status='held'),
    'needsHuman',(select count(*) from bot_jobs where status='needs_human'),
    'startedToday',coalesce((select started_count from bot_daily_usage where date=(now() at time zone 'Asia/Seoul')::date),0),
    'settings',(select to_jsonb(s) from bot_settings s where id))
$$;

-- 모든 봇·관리자 SQL 호출은 서버 라우트의 토큰/세션 검증 뒤에만 허용한다.
do $$ declare f record; begin
  for f in select p.oid::regprocedure as signature from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.proname like 'mg_bot_%' loop
    execute format('revoke all on function %s from public,anon,authenticated,service_role',f.signature);
  end loop;
end $$;
revoke all on function public.mg_create_inquiry(uuid,jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.mg_create_inquiry(uuid,jsonb,jsonb),public.mg_bot_claim(text,integer),public.mg_bot_answer(uuid,uuid,text,text,text,text,text,jsonb,boolean),
  public.mg_bot_fail(uuid,uuid,text,text,boolean),public.mg_bot_reclaim(),public.mg_bot_review(uuid,uuid,text,text,text,jsonb,text),
  public.mg_bot_heartbeat(text),public.mg_bot_settings(uuid,boolean,integer),public.mg_bot_status() to service_role;

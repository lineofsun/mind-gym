-- MIND GYM: Supabase 초기 스키마(마이그레이션 묶음). SQL Editor에 통째로 붙여 실행합니다.

-- ===== 202611040001_core.sql =====
-- T05: 본문·PIN·수신자 정보는 서버 전용. 공개 뷰에는 표시 정보만 노출한다.
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null check (nickname ~ '^[가-힣A-Za-z0-9]{2,12}$'),
  gender text not null check (gender in ('male','female')),
  avatar_config jsonb not null default '{}',
  growth_points integer not null default 0 check (growth_points >= 0),
  level integer not null default 1 check (level between 1 and 10),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create unique index profiles_nickname_unique on public.profiles(lower(nickname));
create view public.profiles_public with (security_barrier=true) as
  select id,nickname,gender,level from public.profiles;

create table public.attendance (
  user_id uuid not null references public.profiles(id) on delete cascade,
  date date not null default (now() at time zone 'Asia/Seoul')::date,
  checked_at timestamptz not null default now(), primary key(user_id,date)
);
create table public.diet_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  date date not null,
  meal text not null check (meal in ('breakfast','lunch','dinner','snack')),
  food_name text not null check (char_length(food_name) between 1 and 120),
  kcal numeric not null check (kcal between 0 and 10000),
  carb_g numeric not null check (carb_g between 0 and 2000),
  protein_g numeric not null check (protein_g between 0 and 2000),
  fat_g numeric not null check (fat_g between 0 and 2000),
  water_ml numeric not null default 0 check (water_ml between 0 and 20000),
  photo_path text, note text check (char_length(note) <= 2000),
  created_at timestamptz not null default now()
);
create table public.workout_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  date date not null, exercise_id text not null check (char_length(exercise_id) between 1 and 100),
  exercise_name text not null check (char_length(exercise_name) between 1 and 120),
  sets jsonb not null default '[]' check (jsonb_typeof(sets)='array' and jsonb_array_length(sets)<=100),
  duration_min numeric not null default 0 check (duration_min between 0 and 1440),
  source text not null default 'manual' check (source in ('manual','simulation','yoga','posing','routine')),
  source_event_id text check (char_length(source_event_id) between 1 and 200),
  note text check (char_length(note)<=2000), created_at timestamptz not null default now(),
  unique(user_id,source_event_id)
);
create index diet_logs_owner_date on public.diet_logs(user_id,date);
create index workout_logs_owner_date on public.workout_logs(user_id,date);

create function public.mg_validate_workout() returns trigger language plpgsql set search_path=public,pg_temp as $$
declare v_set jsonb;
begin
  if tg_op='UPDATE' and (new.source is distinct from old.source or new.source_event_id is distinct from old.source_event_id)
    then raise exception 'WORKOUT_SOURCE_IMMUTABLE'; end if;
  for v_set in select value from jsonb_array_elements(new.sets) loop
    if jsonb_typeof(v_set) is distinct from 'object' or jsonb_typeof(v_set->'reps') is distinct from 'number'
      or jsonb_typeof(v_set->'weightKg') is distinct from 'number' or jsonb_typeof(v_set->'rpe') is distinct from 'number'
      then raise exception 'INVALID_WORKOUT_SET'; end if;
    if (v_set->>'reps')::numeric not between 1 and 1000 or (v_set->>'reps')::numeric<>trunc((v_set->>'reps')::numeric)
      or (v_set->>'weightKg')::numeric not between 0 and 1500 or (v_set->>'rpe')::numeric not between 1 and 10
      then raise exception 'INVALID_WORKOUT_SET'; end if;
  end loop;
  return new;
end $$;
create trigger workout_validation before insert or update on public.workout_logs for each row execute function public.mg_validate_workout();

create table public.trainers (
  id text primary key,
  display_name text not null, zone text not null, title text not null,
  personality text not null default '', career jsonb not null default '[]',
  tags text[] not null default '{}', is_guide boolean not null default false,
  availability text not null default 'unavailable' check (availability in ('available','delayed','unavailable'))
);
create view public.trainers_public with (security_barrier=true) as
  select id,display_name,zone,title,personality,career,tags,is_guide,availability from public.trainers;
create table public.trainer_recipients (
  id uuid primary key default gen_random_uuid(),
  trainer_id text not null references public.trainers(id),
  is_admin boolean not null default false, display_name text not null,
  telegram_user_id bigint unique, telegram_chat_id bigint unique,
  web_login text unique, web_password_hash text,
  active boolean not null default true, created_at timestamptz not null default now(),
  check (telegram_user_id is null or telegram_user_id > 0),
  check (telegram_chat_id is null or telegram_chat_id > 0)
);
-- 사람 NPC에는 활성 담당자가 1명. 하니램봇은 관리자 여러 명을 허용한다.
create unique index trainer_one_human_recipient on public.trainer_recipients(trainer_id)
  where active and trainer_id <> 'ai_honeyram';
create table public.trainer_registration_codes (
  code_hash text primary key,
  recipient_id uuid not null references public.trainer_recipients(id) on delete cascade,
  expires_at timestamptz not null, used_at timestamptz
);
create table public.inquiries (
  id uuid primary key default gen_random_uuid(), public_code text not null unique,
  user_id uuid not null references public.profiles(id) on delete cascade,
  trainer_id text not null references public.trainers(id),
  category text not null check (category in ('exercise','diet','pain','other','cardio')),
  request_type text check (request_type in ('diet_plan','routine_plan')),
  content_enc text not null, meta_enc text, pin_hash text not null,
  status text not null default 'received' check (status in ('received','notified','read','answered','closed')),
  claimed_by uuid references public.trainer_recipients(id), claim_expires_at timestamptz,
  created_at timestamptz not null default now(), answered_at timestamptz,
  check ((claimed_by is null) = (claim_expires_at is null))
);
create index inquiries_owner_created on public.inquiries(user_id,created_at);
create table public.inquiry_recipients (
  inquiry_id uuid not null references public.inquiries(id) on delete cascade,
  recipient_id uuid not null references public.trainer_recipients(id), primary key(inquiry_id,recipient_id)
);
create table public.inquiry_pin_attempts (
  inquiry_id uuid not null references public.inquiries(id) on delete cascade,
  actor_kind text not null check (actor_kind in ('user','trainer')),
  actor_id text not null, fail_count integer not null default 0 check (fail_count between 0 and 5),
  locked_until timestamptz, primary key(inquiry_id,actor_kind,actor_id)
);
create table public.inquiry_access_grants (
  inquiry_id uuid not null references public.inquiries(id) on delete cascade,
  recipient_id uuid not null references public.trainer_recipients(id),
  expires_at timestamptz not null, primary key(inquiry_id,recipient_id)
);
create table public.inquiry_replies (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid not null unique references public.inquiries(id) on delete cascade,
  recipient_id uuid not null references public.trainer_recipients(id),
  body_enc text not null, created_at timestamptz not null default now()
);
create table public.notification_outbox (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid references public.inquiries(id) on delete cascade,
  recipient_id uuid references public.trainer_recipients(id),
  kind text not null, payload_enc text, expires_at timestamptz not null,
  attempts integer not null default 0 check(attempts>=0),
  status text not null default 'pending' check(status in ('pending','processing','sent','failed','expired')),
  available_at timestamptz not null default now(), locked_until timestamptz, sent_at timestamptz,
  last_error_code text, created_at timestamptz not null default now()
);
create index outbox_due on public.notification_outbox(status,available_at);
create table public.inquiry_access_logs (
  id bigint generated always as identity primary key,
  inquiry_id uuid references public.inquiries(id) on delete cascade,
  actor text not null, actor_id text not null, action text not null,
  ip_hash text, at timestamptz not null default now()
);
-- Realtime에는 상담 원문/암호문/수신자/PIN 해시를 포함하지 않는 이 테이블만 게시한다.
create table public.inquiry_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  inquiry_id uuid not null unique references public.inquiries(id) on delete cascade,
  code text not null, trainer_id text not null,
  status text not null check(status='answered'), created_at timestamptz not null default now()
);
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_user_id uuid references public.profiles(id) on delete set null,
  reason text not null check(char_length(reason) between 1 and 2000), created_at timestamptz not null default now()
);
create table public.growth_events (
  user_id uuid not null references public.profiles(id) on delete cascade,
  event_key text not null, date date not null,
  points integer not null check(points between 0 and 30),
  created_at timestamptz not null default now(), primary key(user_id,event_key)
);

-- 모든 테이블에서 RLS를 활성화하고, 함수 실행 권한은 아래에서 명시적으로 부여한다.
do $$ declare t text; begin
  foreach t in array array['profiles','attendance','diet_logs','workout_logs','trainers','trainer_recipients',
    'trainer_registration_codes','inquiries','inquiry_recipients','inquiry_pin_attempts','inquiry_access_grants',
    'inquiry_replies','notification_outbox','inquiry_access_logs','inquiry_notifications','reports','growth_events']
  loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public, anon, authenticated',t);
    execute format('grant all on public.%I to service_role',t);
  end loop;
end $$;
grant usage,select on all sequences in schema public to service_role;
revoke all on public.profiles_public,public.trainers_public from public,anon,authenticated;
grant select on public.profiles_public,public.trainers_public to anon,authenticated;
grant select on public.profiles to authenticated;
grant update(avatar_config,last_seen_at) on public.profiles to authenticated;
create policy profiles_own_select on public.profiles for select to authenticated using(id=auth.uid());
create policy profiles_own_update on public.profiles for update to authenticated using(id=auth.uid()) with check(id=auth.uid());
grant select,insert on public.attendance to authenticated;
create policy attendance_own_select on public.attendance for select to authenticated using(user_id=auth.uid());
create policy attendance_own_insert on public.attendance for insert to authenticated
  with check(user_id=auth.uid() and date=(now() at time zone 'Asia/Seoul')::date);
grant select,insert,update,delete on public.diet_logs,public.workout_logs to authenticated;
create policy diet_own on public.diet_logs for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy workout_own on public.workout_logs for all to authenticated using(user_id=auth.uid()) with check(user_id=auth.uid());
grant select on public.inquiry_notifications to authenticated;
create policy notifications_own on public.inquiry_notifications for select to authenticated using(user_id=auth.uid());

create function public.mg_growth_award(p_user_id uuid,p_event_key text,p_points integer)
returns integer language plpgsql security definer set search_path=public,pg_temp as $$
declare v_today date := (now() at time zone 'Asia/Seoul')::date; v_awarded integer; v_total integer;
begin
  perform 1 from public.profiles where id=p_user_id for update;
  if not found then return 0; end if;
  if exists(select 1 from public.growth_events where user_id=p_user_id and event_key=p_event_key) then return 0; end if;
  select coalesce(sum(points),0)::integer into v_total from public.growth_events where user_id=p_user_id and date=v_today;
  v_awarded:=least(greatest(p_points,0),greatest(30-v_total,0));
  insert into public.growth_events(user_id,event_key,date,points) values(p_user_id,p_event_key,v_today,v_awarded);
  update public.profiles set growth_points=growth_points+v_awarded,
    level=least(10,1+(growth_points+v_awarded)/100) where id=p_user_id;
  return v_awarded;
end $$;
create function public.mg_record_growth() returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if tg_table_name='attendance' then
    perform public.mg_growth_award(new.user_id,'attendance:'||new.date,10);
  elsif tg_table_name='diet_logs' then
    perform public.mg_growth_award(new.user_id,'diet:'||(now() at time zone 'Asia/Seoul')::date,2);
  else
    perform public.mg_growth_award(new.user_id,'workout:'||new.id,5);
  end if;
  return new;
end $$;
create trigger attendance_growth after insert on public.attendance for each row execute function public.mg_record_growth();
create trigger diet_growth after insert on public.diet_logs for each row execute function public.mg_record_growth();
create trigger workout_growth after insert on public.workout_logs for each row execute function public.mg_record_growth();
create function public.mg_growth_status() returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare p public.profiles; v_today integer;
begin
  select * into p from public.profiles where id=auth.uid();
  if not found then raise exception 'UNAUTHENTICATED' using errcode='42501'; end if;
  select coalesce(sum(points),0)::integer into v_today from public.growth_events
    where user_id=auth.uid() and date=(now() at time zone 'Asia/Seoul')::date;
  return jsonb_build_object('points',p.growth_points,'level',p.level,'todayPoints',v_today,'dailyCap',30,
    'nextLevelAt',case when p.level=10 then null else p.level*100 end);
end $$;
create function public.mg_award_experience(p_event_id text,p_date date default (now() at time zone 'Asia/Seoul')::date)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
begin
  if auth.uid() is null then raise exception 'UNAUTHENTICATED' using errcode='42501'; end if;
  p_event_id := btrim(p_event_id);
  if char_length(p_event_id) not between 1 and 200 or p_event_id is null or p_date is distinct from (now() at time zone 'Asia/Seoul')::date
    then raise exception 'VALIDATION'; end if;
  perform public.mg_growth_award(auth.uid(),'experience:'||p_event_id,3);
  return public.mg_growth_status();
end $$;

create function public.mg_create_inquiry(p_user_id uuid,p_data jsonb,p_outbox jsonb)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_inquiry public.inquiries; v_target text; v_recipients uuid[]; v_supplied uuid[];
  v_start timestamptz:=((now() at time zone 'Asia/Seoul')::date::timestamp at time zone 'Asia/Seoul');
begin
  -- 사용자 행을 잠가 병렬 접수도 같은 일일 한도를 공유한다.
  perform 1 from public.profiles where id=p_user_id for update;
  if not found then return jsonb_build_object('ok',false,'code','NOT_FOUND'); end if;
  v_target:=case when p_data->>'category'='pain' then 'trainer_free' else p_data->>'trainer_id' end;
  if v_target is null or v_target not in ('trainer_lower','trainer_upper','trainer_free','trainer_yoga','ai_honeyram','ai_honeyram_holo')
    or p_data->>'category' is null or p_data->>'category' not in ('exercise','diet','pain','other','cardio')
    or coalesce(p_data->>'content_enc','')=''
    or coalesce(p_data->>'pin_hash','')='' or coalesce(p_data->>'public_code','')=''
    or (p_data->>'request_type' is not null and p_data->>'request_type' not in ('diet_plan','routine_plan'))
    then return jsonb_build_object('ok',false,'code','VALIDATION'); end if;
  if (select count(*) from public.inquiries where user_id=p_user_id and created_at>=v_start)>=5
    or (p_data->>'request_type' is not null and (
      (select count(*) from public.inquiries where user_id=p_user_id and request_type is not null and created_at>=v_start)>=2
      or (select count(*) from public.inquiries where user_id=p_user_id and request_type is not null and status not in ('answered','closed'))>=3
    )) then return jsonb_build_object('ok',false,'code','RATE_LIMITED'); end if;
  select array_agg(id order by id) into v_recipients from public.trainer_recipients
    where active and trainer_id=case when v_target='ai_honeyram_holo' then 'ai_honeyram' else v_target end
      and (v_target not in ('ai_honeyram','ai_honeyram_holo') or is_admin);
  if coalesce(cardinality(v_recipients),0)=0 then return jsonb_build_object('ok',false,'code','NO_RECIPIENT'); end if;
  if jsonb_typeof(p_outbox) is distinct from 'array' then return jsonb_build_object('ok',false,'code','VALIDATION'); end if;
  select array_agg((x->>'recipient_id')::uuid order by (x->>'recipient_id')::uuid) into v_supplied from jsonb_array_elements(p_outbox) x;
  if v_recipients is distinct from v_supplied or exists(select 1 from jsonb_array_elements(p_outbox) x where coalesce(x->>'payload_enc','')='')
    then return jsonb_build_object('ok',false,'code','NO_RECIPIENT'); end if;
  insert into public.inquiries(public_code,user_id,trainer_id,category,request_type,content_enc,meta_enc,pin_hash)
    values(p_data->>'public_code',p_user_id,v_target,p_data->>'category',p_data->>'request_type',p_data->>'content_enc',p_data->>'meta_enc',p_data->>'pin_hash') returning * into v_inquiry;
  insert into public.inquiry_recipients(inquiry_id,recipient_id) select v_inquiry.id,unnest(v_recipients);
  insert into public.notification_outbox(inquiry_id,recipient_id,kind,payload_enc,expires_at)
    select v_inquiry.id,(x->>'recipient_id')::uuid,'inquiry',x->>'payload_enc',now()+interval '24 hours' from jsonb_array_elements(p_outbox) x;
  return jsonb_build_object('ok',true,'inquiry',to_jsonb(v_inquiry));
end $$;

create function public.mg_inquiry_authorize(p_inquiry_id uuid,p_actor_kind text,p_actor_id text)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v public.inquiries; v_locked timestamptz;
begin
  select * into v from public.inquiries where id=p_inquiry_id;
  if not found then return jsonb_build_object('ok',false,'code','NOT_FOUND'); end if;
  if p_actor_kind is null or p_actor_id is null or not ((p_actor_kind='user' and p_actor_id=v.user_id::text) or
    (p_actor_kind='trainer' and exists(select 1 from public.inquiry_recipients ir join public.trainer_recipients tr on tr.id=ir.recipient_id
      where ir.inquiry_id=v.id and ir.recipient_id::text=p_actor_id and tr.active)))
    then return jsonb_build_object('ok',false,'code','NOT_FOUND'); end if;
  select locked_until into v_locked from public.inquiry_pin_attempts where inquiry_id=v.id and actor_kind=p_actor_kind and actor_id=p_actor_id;
  if v_locked>now() then return jsonb_build_object('ok',false,'code','PIN_LOCKED','locked_until',v_locked); end if;
  return jsonb_build_object('ok',true,'inquiry',to_jsonb(v));
end $$;

create function public.mg_inquiry_pin_attempt(p_inquiry_id uuid,p_actor_kind text,p_actor_id text,p_valid boolean)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v public.inquiries; v_auth jsonb; v_attempt public.inquiry_pin_attempts; v_multi boolean;
begin
  select * into v from public.inquiries where id=p_inquiry_id for update;
  v_auth:=public.mg_inquiry_authorize(p_inquiry_id,p_actor_kind,p_actor_id);
  if not coalesce((v_auth->>'ok')::boolean,false) then return v_auth; end if;
  insert into public.inquiry_pin_attempts(inquiry_id,actor_kind,actor_id) values(v.id,p_actor_kind,p_actor_id) on conflict do nothing;
  select * into v_attempt from public.inquiry_pin_attempts where inquiry_id=v.id and actor_kind=p_actor_kind and actor_id=p_actor_id;
  if v_attempt.locked_until is not null and v_attempt.locked_until<=now() then v_attempt.fail_count:=0; end if;
  if not coalesce(p_valid,false) then
    v_attempt.fail_count:=v_attempt.fail_count+1;
    v_attempt.locked_until:=case when v_attempt.fail_count>=5 then now()+interval '15 minutes' else null end;
    update public.inquiry_pin_attempts set fail_count=v_attempt.fail_count,locked_until=v_attempt.locked_until
      where inquiry_id=v.id and actor_kind=p_actor_kind and actor_id=p_actor_id;
    insert into public.inquiry_access_logs(inquiry_id,actor,actor_id,action) values(v.id,p_actor_kind,p_actor_id,'pin_failed');
    return jsonb_build_object('ok',false,'code',case when v_attempt.fail_count>=5 then 'PIN_LOCKED' else 'PIN_INVALID' end,
      'attempts_remaining',greatest(0,5-v_attempt.fail_count),'locked_until',v_attempt.locked_until);
  end if;
  update public.inquiry_pin_attempts set fail_count=0,locked_until=null where inquiry_id=v.id and actor_kind=p_actor_kind and actor_id=p_actor_id;
  if p_actor_kind='trainer' then
    select count(*)>1 into v_multi from public.inquiry_recipients where inquiry_id=v.id;
    if v_multi and v.status not in ('answered','closed') then
      if v.claimed_by is not null and v.claimed_by::text<>p_actor_id and v.claim_expires_at>now()
        then return jsonb_build_object('ok',false,'code','CLAIMED','claim_expires_at',v.claim_expires_at); end if;
      if v.claimed_by is not null and v.claim_expires_at<=now() then
        insert into public.inquiry_access_logs(inquiry_id,actor,actor_id,action) values(v.id,'trainer',p_actor_id,'claim_expired');
      end if;
      update public.inquiries set claimed_by=p_actor_id::uuid,claim_expires_at=now()+interval '30 minutes' where id=v.id returning * into v;
      insert into public.inquiry_access_logs(inquiry_id,actor,actor_id,action) values(v.id,'trainer',p_actor_id,'claimed');
    end if;
    insert into public.inquiry_access_grants(inquiry_id,recipient_id,expires_at) values(v.id,p_actor_id::uuid,now()+interval '15 minutes')
      on conflict(inquiry_id,recipient_id) do update set expires_at=excluded.expires_at;
    update public.inquiries set status='read' where id=v.id and status in ('received','notified') returning * into v;
    if not found then select * into v from public.inquiries where id=p_inquiry_id; end if;
  end if;
  insert into public.inquiry_access_logs(inquiry_id,actor,actor_id,action) values(v.id,p_actor_kind,p_actor_id,'opened');
  return jsonb_build_object('ok',true,'inquiry',to_jsonb(v),'replies',coalesce((select jsonb_agg(to_jsonb(r)) from public.inquiry_replies r where inquiry_id=v.id),'[]'::jsonb));
end $$;

create function public.mg_reply_inquiry(p_inquiry_id uuid,p_recipient_id uuid,p_body_enc text)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v public.inquiries; r public.inquiry_replies; v_auth jsonb;
begin
  select * into v from public.inquiries where id=p_inquiry_id for update;
  v_auth:=public.mg_inquiry_authorize(p_inquiry_id,'trainer',p_recipient_id::text);
  if not coalesce((v_auth->>'ok')::boolean,false) then return v_auth; end if;
  if v.status in ('answered','closed') then return jsonb_build_object('ok',false,'code','ALREADY_ANSWERED'); end if;
  if coalesce(p_body_enc,'')='' then return jsonb_build_object('ok',false,'code','VALIDATION'); end if;
  if not exists(select 1 from public.inquiry_access_grants where inquiry_id=v.id and recipient_id=p_recipient_id and expires_at>now())
    then return jsonb_build_object('ok',false,'code','PIN_REQUIRED'); end if;
  if (select count(*) from public.inquiry_recipients where inquiry_id=v.id)>1 and
    (v.claimed_by is distinct from p_recipient_id or v.claim_expires_at<=now())
    then return jsonb_build_object('ok',false,'code','CLAIMED'); end if;
  insert into public.inquiry_replies(inquiry_id,recipient_id,body_enc) values(v.id,p_recipient_id,p_body_enc) returning * into r;
  update public.inquiries set status='answered',answered_at=now(),claimed_by=null,claim_expires_at=null where id=v.id returning * into v;
  insert into public.inquiry_notifications(user_id,inquiry_id,code,trainer_id,status) values(v.user_id,v.id,v.public_code,v.trainer_id,'answered');
  delete from public.inquiry_access_grants where inquiry_id=v.id;
  insert into public.inquiry_access_logs(inquiry_id,actor,actor_id,action) values(v.id,'trainer',p_recipient_id::text,'replied');
  return jsonb_build_object('ok',true,'reply',to_jsonb(r),'inquiry',to_jsonb(v));
end $$;

revoke all on function public.mg_validate_workout(),public.mg_growth_award(uuid,text,integer),public.mg_record_growth(),public.mg_growth_status(),public.mg_award_experience(text,date),
  public.mg_create_inquiry(uuid,jsonb,jsonb),public.mg_inquiry_authorize(uuid,text,text),public.mg_inquiry_pin_attempt(uuid,text,text,boolean),public.mg_reply_inquiry(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.mg_growth_status(),public.mg_award_experience(text,date) to authenticated;
grant execute on function public.mg_create_inquiry(uuid,jsonb,jsonb),public.mg_inquiry_authorize(uuid,text,text),public.mg_inquiry_pin_attempt(uuid,text,text,boolean),public.mg_reply_inquiry(uuid,uuid,text) to service_role;

-- 로컬 PGlite에는 publication 없음. Supabase에서는 안전한 알림 테이블만 추가한다.
do $$ begin
  if exists(select 1 from pg_publication where pubname='supabase_realtime') then
    execute 'alter publication supabase_realtime add table public.inquiry_notifications';
  end if;
end $$;


-- ===== 202611040002_transport.sql =====
-- 비공개 인증 및 전달 상태. 운영 역할만 호출 가능한 함수들이다.
create table public.mg_auth_credentials (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nickname_key text not null unique,
  email text not null unique,
  recovery_code_hash text not null
);
create table public.mg_rate_limits (key text primary key, count integer not null, resets_at timestamptz not null);
create table public.mg_trainer_sessions (
  token_hash text primary key,
  recipient_id uuid not null references public.trainer_recipients(id) on delete cascade,
  expires_at timestamptz not null
);
create table public.mg_webhook_updates (update_id bigint primary key, processed_at timestamptz not null default now());
alter table public.notification_outbox add column delivery_context text;
alter table public.notification_outbox add column lease_token uuid;
create unique index outbox_reminder_once on public.notification_outbox(inquiry_id,recipient_id,kind) where kind='reminder';
alter table public.mg_auth_credentials enable row level security;
alter table public.mg_rate_limits enable row level security;
alter table public.mg_trainer_sessions enable row level security;
alter table public.mg_webhook_updates enable row level security;
revoke all on public.mg_auth_credentials,public.mg_rate_limits,public.mg_trainer_sessions,public.mg_webhook_updates from anon,authenticated;
grant all on public.mg_auth_credentials,public.mg_rate_limits,public.mg_trainer_sessions,public.mg_webhook_updates to service_role;

create function public.mg_take_rate_limit(p_key text,p_max integer,p_seconds integer) returns boolean
language plpgsql security definer set search_path=public,pg_temp as $$
declare v_count integer;
begin
  if p_key is null or p_max is null or p_seconds is null or p_max<1 or p_seconds<1 then raise exception 'INVALID_LIMIT'; end if;
  insert into mg_rate_limits(key,count,resets_at) values(p_key,1,now()+make_interval(secs=>p_seconds))
  on conflict(key) do update set
    count=case when mg_rate_limits.resets_at<=now() then 1 else mg_rate_limits.count+1 end,
    resets_at=case when mg_rate_limits.resets_at<=now() then now()+make_interval(secs=>p_seconds) else mg_rate_limits.resets_at end
  returning count into v_count;
  return v_count<=p_max;
end $$;

create function public.mg_complete_signup(p_user_id uuid,p_nickname text,p_nickname_key text,p_gender text,p_email text,p_recovery_hash text) returns void
language plpgsql security definer set search_path=public,pg_temp as $$
begin
  insert into profiles(id,nickname,gender) values(p_user_id,p_nickname,p_gender);
  insert into mg_auth_credentials values(p_user_id,p_nickname_key,p_email,p_recovery_hash);
end $$;

create function public.mg_process_telegram_update(p_update_id bigint,p_user_id bigint,p_chat_id bigint,p_code_hash text,p_payload_enc text,p_context text)
returns text language plpgsql security definer set search_path=public,pg_temp as $$
declare v_code trainer_registration_codes; v_recipient uuid;
begin
  insert into mg_webhook_updates(update_id) values(p_update_id) on conflict do nothing;
  if not found then return 'duplicate'; end if;
  if p_user_id is null or p_chat_id is null or p_user_id<>p_chat_id or p_user_id<=0 then return 'ignored'; end if;
  if p_code_hash is not null then
    select * into v_code from trainer_registration_codes where code_hash=p_code_hash for update;
    if not found or v_code.used_at is not null or v_code.expires_at<=now() then return 'invalid_code'; end if;
    select id into v_recipient from trainer_recipients where id=v_code.recipient_id and active and telegram_user_id is null for update;
    if not found or exists(select 1 from trainer_recipients where telegram_user_id=p_user_id) then return 'already_registered'; end if;
    update trainer_recipients set telegram_user_id=p_user_id,telegram_chat_id=p_chat_id where id=v_recipient;
    update trainer_registration_codes set used_at=now() where code_hash=p_code_hash;
  else
    select id into v_recipient from trainer_recipients where telegram_user_id=p_user_id and telegram_chat_id=p_chat_id and active;
    if not found then return 'unregistered'; end if;
  end if;
  insert into notification_outbox(recipient_id,kind,payload_enc,expires_at,delivery_context)
  values(v_recipient,'system',p_payload_enc,now()+interval '24 hours',p_context);
  return 'processed';
end $$;

create function public.mg_claim_outbox(p_limit integer default 3) returns setof public.notification_outbox
language plpgsql security definer set search_path=public,pg_temp as $$
begin
  update notification_outbox set status='expired',payload_enc=null,locked_until=null,lease_token=null
  where status in ('pending','processing','failed') and expires_at<=now();
  return query
  with candidates as (
    select id from notification_outbox where expires_at>now() and attempts<6 and
    ((status='pending' and available_at<=now()) or (status='processing' and locked_until<=now()))
    order by created_at limit least(greatest(p_limit,1),3) for update skip locked
  ) update notification_outbox o set status='processing',attempts=o.attempts+1,
    locked_until=now()+interval '2 minutes',lease_token=gen_random_uuid()
    from candidates c where o.id=c.id returning o.*;
end $$;

create function public.mg_finish_outbox(p_id uuid,p_lease_token uuid,p_success boolean,p_error_code text default null) returns boolean
language plpgsql security definer set search_path=public,pg_temp as $$
declare v_row notification_outbox;
begin
  select * into v_row from notification_outbox where id=p_id and lease_token=p_lease_token and status='processing' for update;
  if not found then return false; end if;
  update notification_outbox set
    status=case when p_success then 'sent' when expires_at<=now() then 'expired' when attempts>=6 then 'failed' else 'pending' end,
    payload_enc=case when p_success or expires_at<=now() or attempts>=6 then null else payload_enc end,
    sent_at=case when p_success then now() else null end,
    available_at=now()+make_interval(secs=>least(3600,power(2,attempts)::integer*30)),
    locked_until=null,lease_token=null,last_error_code=case when p_success then null else left(p_error_code,40) end
    where id=p_id;
  return true;
end $$;

create function public.mg_queue_reminders() returns integer
language plpgsql security definer set search_path=public,pg_temp as $$
declare v_count integer;
begin
  insert into notification_outbox(inquiry_id,recipient_id,kind,expires_at)
  select i.id,r.recipient_id,'reminder',now()+interval '24 hours'
  from inquiries i join inquiry_recipients r on r.inquiry_id=i.id
  join trainer_recipients t on t.id=r.recipient_id and t.active
  where i.status not in ('answered','closed') and i.created_at<=now()-interval '48 hours'
  on conflict do nothing;
  get diagnostics v_count=row_count;
  delete from mg_trainer_sessions where expires_at<=now();
  delete from mg_rate_limits where resets_at<now()-interval '24 hours';
  update notification_outbox set status='expired',payload_enc=null,lease_token=null,locked_until=null where expires_at<=now() and status in ('pending','processing','failed');
  return v_count;
end $$;

revoke all on function public.mg_take_rate_limit(text,integer,integer),public.mg_complete_signup(uuid,text,text,text,text,text),public.mg_process_telegram_update(bigint,bigint,bigint,text,text,text),public.mg_claim_outbox(integer),public.mg_finish_outbox(uuid,uuid,boolean,text),public.mg_queue_reminders() from public,anon,authenticated;
grant execute on function public.mg_take_rate_limit(text,integer,integer),public.mg_complete_signup(uuid,text,text,text,text,text),public.mg_process_telegram_update(bigint,bigint,bigint,text,text,text),public.mg_claim_outbox(integer),public.mg_finish_outbox(uuid,uuid,boolean,text),public.mg_queue_reminders() to service_role;


-- ===== 202611040003_bot.sql =====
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



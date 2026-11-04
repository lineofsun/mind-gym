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

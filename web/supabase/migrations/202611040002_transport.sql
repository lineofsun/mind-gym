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

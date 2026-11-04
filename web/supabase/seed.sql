-- 실제 담당자·텔레그램 ID·등록 코드·비밀번호는 포함하지 않는다.
insert into public.trainers(id,display_name,zone,title,is_guide) values
  ('trainer_lower','하체 Zone 트레이너','lower','하체 운동 안내',false),
  ('trainer_upper','상체 Zone 트레이너','upper','상체 운동 안내',false),
  ('trainer_free','프리웨이트 Zone 트레이너','free','프리웨이트 운동 안내',false),
  ('trainer_yoga','헐크호건','yoga','요가·명상 Zone 트레이너',false),
  ('ai_honeyram','하니램봇','info','인포데스크 안내 로봇',true),
  ('ai_honeyram_holo','하니램봇 홀로그램','cardio','유산소 Zone 안내 로봇',true)
on conflict(id) do nothing;

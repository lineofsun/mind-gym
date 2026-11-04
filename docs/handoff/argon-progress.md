# Antigravity (Argon) 작업 진행 원장 (`argon-progress.md`)

- **Task ID**: `task_695e21a80c2a` (T03 — 리서치 R1: 머신 사용법 · 3대 운동 · 수준별 루틴 비교 조사)
- **Dispatch ID**: `ctx_69bd0fda3047`
- **최종 갱신**: 2026-11-04 (전 우선순위 1~5 100% 완료)

## 1. 완료 항목 (Completed — 100%)
- [x] **출처 레지스트리 (`research/out/sources.json`)**: Tier 1(ACSM, NSCA, WHO, KSPO 국민체력100, 대한스포츠의학회 KSSM, PubMed 생체역학·체계적 리뷰 11종: Schoenfeld 2010/2017/2019, Escamilla 2001, Myer & McGill 2014, Stastny 2017, Green & Comfort 2007, Martín-Fuentes 2020, Hales 2010, Cholewicki & McGill 1991, Schwanbeck 2009, Wiewelhove 2019) 20종 + Tier 2(ACE, NASM, ISSN, Life Fitness, Technogym, Hammer Strength, Concept2) 7종 = **총 27개 검증 출처** 구축 완료
- [x] **우선순위 1 완료 (P0 기구 + 3대 운동 심층 보강 + 초보 대안 16종)**:
  - **3대 운동 심층 생체역학·안전 기준 강화(사용자 직접 지시 반영)**: `back_squat`, `bench_press`, `conventional_deadlift` (항목당 Tier 1·2 출처 6개 교차 검증, 정량적 관절 각도·체크포인트 4개, `biomechanics` 역학 분석, 4대 치명적 보상작용 및 교정 큐, 세이프티 핀·풀그립·데드스톱·임상 적신호 안전 수칙 및 `R1_비교리포트.md` §2-1 심층 비교표 추가)
  - 초보 대안(3종): `goblet_squat`, `dumbbell_bench_press`, `romanian_deadlift`
  - P0 기구(10종): `leg_press`, `leg_extension`, `leg_curl`, `lat_pulldown`, `seated_row`, `chest_press`, `shoulder_press`, `pec_deck`, `treadmill`, `smith_squat`
- [x] **우선순위 2 완료 (입문·초급 루틴 16종)**:
  - 입문(`novice`, 0~3개월) × `{fat_loss,hypertrophy,strength,health}` × `{2d,3d}` (8종)
  - 초급(`beginner`, 3~12개월) × `{fat_loss,hypertrophy,strength,health}` × `{2d,3d}` (8종)
- [x] **우선순위 3 완료 (P1 기구 15종)**:
  - `incline_chest_press`, `biceps_curl_machine`, `triceps_extension_machine`, `cable_crossover`, `hip_abduction`, `hip_adduction`, `glute_machine`, `calf_raise`, `hack_squat`, `elliptical`, `upright_bike`, `recumbent_bike`, `stair_climber`, `rowing_machine`, `spin_bike`
- [x] **우선순위 4 완료 (나머지 기구 15종 — 프리웨이트·컨디셔닝·리커버리·요가)**:
  - `dumbbell_lateral_raise`, `adjustable_bench_dumbbell_row`, `power_rack_overhead_press`, `kettlebell_swing`, `functional_trainer`, `multi_jungle`, `functional_rig`, `battle_rope`, `plyo_box`, `suspension_trainer`, `medicine_ball`, `sled_push`, `stretch_station`, `foam_roller`, `yoga_flow`
- [x] **우선순위 5 완료 (중급·상급 루틴 24종 + 트레이너 성향 루틴 4종 + 매너·불안 해소 팁 + 비교 리포트)**:
  - 중급(`intermediate`, 1~3년) × `{fat_loss,hypertrophy,strength,health}` × `{3d,4d,5d}` (12종)
  - 상급(`advanced`, 3년 이상) × `{fat_loss,hypertrophy,strength,health}` × `{3d,4d,5d}` (12종)
  - 트레이너 성향 루틴(4종): `persona-lower_lover-4d`, `persona-office_40m-3d`, `persona-rehab_conditioning-3d`, `persona-hulkhogan_yoga-3d`
  - 초보 헬스장 매너·불안 해소 팁: `research/out/etiquette_and_tips.json`
  - 시뮬레이션 브레인스토밍 메모: `docs/research/sim-brainstorm/<id>.md` (46종 전부 15줄 이내 검증 통과)
  - 표 중심 비교 리포트: `docs/research/R1_비교리포트.md`

## 2. 진행 중 (In Progress)
- 없음 (T03 전체 완료)

## 3. 다음 할 일 (Remaining Queue — 후속 Task T09 대기)
- T03 남은 항목 0개 (후속 웨이브 T09 시연 시뮬레이션·체험 모드에서 `docs/research/sim-brainstorm/*.md` 및 `research/out/exercises/*.json`을 입력으로 사용)

## 4. 생성·수정 파일 목록 요약
- `research/out/sources.json` (1개)
- `research/out/exercises/*.json` (46개)
- `research/out/routines/*.json` (44개)
- `research/out/etiquette_and_tips.json` (1개)
- `docs/research/sim-brainstorm/*.md` (46개)
- `docs/research/R1_비교리포트.md` (1개)
- `docs/handoff/argon-progress.md` (1개)

## 5. 알려진 이슈 / 할당량 상태
- 스키마 필수 필드 누락 0건, 전 항목 출처 4개(Tier 1·2) 매핑 및 상호 참조 무결성 검증 통과
- 주간 할당량 여유 유지 완료 (T09 작업 진행 가능 상태)

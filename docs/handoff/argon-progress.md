# Antigravity (Argon) 작업 진행 원장 (`argon-progress.md`)

- **Task ID**: `task_695e21a80c2a` (T03 — 리서치 R1)
- **Dispatch ID**: `ctx_69bd0fda3047`
- **최종 갱신**: 2026-11-04

## 1. 완료 항목 (Completed)
- [x] `research/out/sources.json`: Tier 1·2 출처 22종 레지스트리 구축
- [x] 우선순위 1 (3대 운동 및 초보 대안 6종 완료):
  - `back_squat`, `bench_press`, `conventional_deadlift`, `goblet_squat`, `dumbbell_bench_press`, `romanian_deadlift` (`research/out/exercises/*.json` + `docs/research/sim-brainstorm/*.md`)

## 2. 진행 중 (In Progress)
- [ ] 우선순위 1 나머지 P0 기구 10종: `leg_press`, `leg_extension`, `leg_curl`, `lat_pulldown`, `seated_row`, `chest_press`, `shoulder_press`, `pec_deck`, `treadmill`, `smith_squat`

## 3. 다음 할 일 (Remaining Queue)
- [ ] 우선순위 2: 입문(0~3개월)·초급(3~12개월) × 목표 4종 × 주 2·3일 루틴 (`research/out/routines/*.json`)
- [ ] 우선순위 3: P1 기구 14종 (`research/out/exercises/<id>.json` + `docs/research/sim-brainstorm/<id>.md`)
- [ ] 우선순위 4: 나머지 기구 (프리웨이트·컨디셔닝·리커버리·요가)
- [ ] 우선순위 5: 중급·상급 루틴, 트레이너 성향 루틴 4종, 초보 헬스장 매너·불안 해소 팁, `docs/research/R1_비교리포트.md` 완비

## 4. 생성·수정 파일 목록
- `research/out/sources.json`
- `research/out/exercises/{back_squat,bench_press,conventional_deadlift,goblet_squat,dumbbell_bench_press,romanian_deadlift}.json`
- `docs/research/sim-brainstorm/{back_squat,bench_press,conventional_deadlift,goblet_squat,dumbbell_bench_press,romanian_deadlift}.md`
- `docs/handoff/argon-progress.md`

## 5. 알려진 이슈 / 할당량 상태
- 루트 `.gitignore`의 `out/` 규칙 때문에 `research/out/` 추가 시 `git add -f research/out/...` 사용 필요 (정상 커밋 확인됨)
- 할당량 정상

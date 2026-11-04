# Orca 실행 원장

코디네이터가 Run·Task·Dispatch ID와 상태를 기록한다. (최신이 위) · 갱신 2026-11-04 13:4x KST

## Run
| 항목 | 값 |
|---|---|
| run_id | `run_59cc3a585366` |
| coordinator | Claude Code `claude-opus-5-5` max · `term_1fac3464-aa51-4e03-bfa1-7c11baf554a1` |
| objective | MIND GYM 버추얼 헬스장 v1 구축 (마스터 명령프롬프트 기준) |
| 시작 | 2026-11-04 10:54 KST |
| 결정 위임 | 질문·선택·승인 → Fable 결정 에이전트(claude-fable-5-1 max). 사용자 게이트: 결제·공개 배포·자격증명·실존 인물 정보 |
| 최종 보관 | 작업 완료 후 비공개 GitHub 저장소로 push(사용자 지시) |

## 3시간 베타 계획 (사용자 지시 2026-11-04 14:15, 마감 17:15, ADR-007)
| 작업 | 담당 | dispatch | 하드 마감 | 비고 |
|---|---|---|---|---|
| V1 → 최종 통합·검증 | Claude Fable (mg-verify, integration/v1) | `ctx_3ad1c396f9db` | 15:00 1차 그린 / 16:45 최종 병합 / 17:10 검증 | main+world+sim+backend → 이후 npc·characters·main 재병합 |
| T07a NPC | Codex high (mg-npc) | `ctx_211aaf834d10` | 16:15 | 하니램봇은 코드 로봇, GLB 없으면 플레이스홀더 |
| T07b Posing Room | Codex high (mg-npc 공유) | `ctx_fea7b03a6855` · `task_f7973c8927ad` | 16:15 | 가짜 거울·PosingShow·포즈 6종 |
| T08b 실서버 연결·성능 기본값·브리지·D9 | Codex A (main, T08 터미널 재사용) | `task_4a1a46479293` | 16:15 | 15:00 이후 T05 실제 ClientApi 연결 |
| T06 캐릭터(베타-라이트) | Codex (mg-characters) | `ctx_d2b349941c88` | 16:15 | 한 명씩 GLB 커밋, idle·walk·wave |
| T11 orca-bridge | Claude Fable (main) | `ctx_49c0b12d8041` | 15:30 | 모의 E2E 핵심만 |
| C03b | Claude Fable (main) | `ctx_436d56273327` | 즉시 | 마무리 커밋 |
| T05 백엔드 | — | `ctx_c09b2dc7db1b` | **완료** | 3501d3a·5e5ef41·bb945fa·737813e·ce99234 |
| T08 기능 UI | — | `ctx_77d13bd6857b` | **완료** | e1f5c30(API)·eb49f15(UI) |

## Tasks / Dispatches
| Task | task_id | 담당 | 터미널/워크트리 | dispatch_id | 상태 | 결과·비고 |
|---|---|---|---|---|---|---|
| C03b 계측 랜드마크 보정 | `task_f0e6113f8f1d` | Claude Fable (C03 터미널 재사용) | `term_65aa622f…` / main | (재사용) | 진행 중 | 허벅지 맞닿는 체형에서 crotch가 무릎 근처로 내려가는 버그(CP1 .658) 수정 |
| T11 orca-bridge | `task_e5f6e15d8ba7` | Claude Fable | `term_f7d07fdc…` / main | `ctx_49c0b12d8041` | 진행 중 | D10. T05 계약(leaseToken·jobs/answer/fail·answer-schema) 전달 완료 |
| T05 백엔드 | `task_94ed996a05e0` | Codex | `term_b0e4ac00…` / `mg-backend`(feat/backend) | `ctx_c09b2dc7db1b` | 진행 중 | PGlite·SDK 제거 승인. 테스트 129 통과, T08 계약 커밋 cherry-pick 대기 |
| T08 기능 UI 통합(목업) | `task_ccfdf5681819` | Codex A | `term_7b59d0da…` / main | `ctx_77d13bd6857b` | 진행 중 | D10 반영 중. t01b E2E fixture 1줄 승인, 계약 전용 커밋 요청. 다음: T08b(D9 LevelValue) |
| T09V 시연 시각화 | `task_58e480f71116` | Codex | `term_bc7bd67c…` / `mg-sim` | `ctx_eb96c641b84b` | 진행 중 | pause 결함 수정(fcec52f) 반영 회귀 중 |
| T06 캐릭터 3D | `task_320866ce0625` | Codex | `term_6d9b3e83…` / `mg-characters`(feat/characters) | `ctx_d2b349941c88` | 대기(결정) | D8 CP1: 체적 PASS, IoU .814·D5 어깨비율 FAIL. 체크포인트 d373afd. Fable D11/D12 결정 대기 |
| C03 캐릭터 QA 툴킷 | `task_9e08271f840f` | Claude Fable | `term_65aa622f…` / main | `ctx_aa1611ab4445` | **완료** | bd10fdb·216964f, 자가검증 7/7 |
| T02 3D 월드·조작 | `task_f24ed9f531e5` | Codex B | `term_dd42f842…`(해제) / `mg-world`(feat/world) | `ctx_15b8be63d718` | **완료** | b8bd90d. 11구역·177 인스턴스, 모바일 Low 59fps. 데스크톱 GPU 60fps는 V1 |
| T09L 시연 엔진 | `task_479ab0e2a2ce` | Claude Fable | `term_1bc6e946…`(해제) / `mg-sim` | `ctx_603086d460c9` | **완료** | 2c96448·db93bb0·a7095c1. 후속 수정 fcec52f(코디네이터) |
| C02 리서치 검증 | `task_7b5c0ccb13ee` | Claude Fable | `term_eb7772f3…`(사용자 사용 중) / main | `ctx_305f1b68c297` | **완료** | a8487de·276862c, D6 반영 |
| T04b G1 보강 패널 | `task_1fd166811142` | Codex C | `term_c8030d10…` / main | `ctx_c9c57febb5f4` | **완료** | 4a3bee7. 이후 사용자 직접 지시로 하체 증량 bccfa27 |
| T01b 디자인 시스템·HUD | `task_ccfc26c36a58` | Codex A | `term_7b59d0da…` / main | `ctx_5c59d65e790b` | **완료** | cd097bf |
| T09 시연·체험(Argon) | `task_22f5651f70f9` | Antigravity | `term_4cedb52b…` / `mg-sim` | `ctx_d79ba4dc3b20` | **실패→분할** | Argon 주간 한도 소진 → T09L+T09V |
| C01 포즈 데이터 | `task_46621024b37f` | Claude | `term_4f10dcfc…`(사용자 사용 중) / main | `ctx_aae4a1abdf40` | **완료** | d879c18 |
| T03 리서치 R1 | `task_695e21a80c2a` | Antigravity | `term_0ead7b7f…` / main | `ctx_69bd0fda3047` | **완료** | 운동 46·루틴 44·출처 27 |
| T04 컨셉 시트 | `task_aff2bc623b03` | Codex C | `term_c8030d10…` / main | `ctx_9bee60e53db2` | **완료** | 7d97147 |
| T01a web 골격 | `task_15b070d0d6c2` | Codex A | `term_7b59d0da…` / main | `ctx_cb608c3e5c73` | **완료** | ee79965 |

브랜치 병합 대기(코디네이터): feat/world(T02), mg-sim(T09L·T09V), feat/backend(T05), feat/characters(T06). 공유 폴더 main에 활성 작업자가 있는 동안은 병합하지 않고, 통합 워크트리에서 먼저 검증한다.

## 결정 기록
- ADR-002: D1 레퍼런스 매핑, D2 유산소 홀로그램, D3 Path A(Blender+MPFB2).
- ADR-003: G1 조건부 승인, T04b 수정 3건, T06 계측 프로토콜·대비 제약(D5).
- ADR-004: D4 tsconfig(allowImportingTsExtensions), D6 초급 3대 운동 휴식·RIR 안전 규칙.
- D7: 하니램봇 GUIDE BOT 라벨·관리자 수신·청구 잠금·한도 → D10으로 대체.
- D8: T06 Path A 재시도(체적·IoU·D5·랜드마크 객관 기준, 2체크포인트 타임박스).
- D9: 마스터 §7.3 LevelValue(e13bd8f) — 구현은 T08b, persona-lower_lover-4d 데이터 수정은 그 뒤.
- ADR-005(D10): 하니램봇 비동기 AI 답변(orca-bridge, agy flash → Codex → Claude → 관리자), 첫 주 승인 모드, 개인정보 연락처, 만 14세 미만 제한.
- D11·D12·D13(진행 중): T06 CP1 후속, 하체 증량에 따른 D5 개정, 방문자 B6 실패 처리.

## 환경 메모
- **메모리**: 16GB PC 여유 메모리가 100~500MB까지 떨어짐. 무거운 작업은 공용 잠금 `%LOCALAPPDATA%\MIND_GYM\heavy.lock`으로 순차 실행(전원 공지 msg_6661485c79e2). 끝난 작업자 터미널은 worker-release(사용자가 쓰는 터미널은 user_takeover로 유지됨).
- Argon(Antigravity): 2026-11-04 11:3x 주간 한도 소진 → 약 5일 뒤 초기화까지 배정 불가.
- PreToolUse 훅(`~/.ai_guard/guard.py`)·orca-agent-hook 간헐 시간 초과 → 재시도하면 통과. Git for Windows 설치 완료(세션 재시작 후 안정화 예상). 훅은 수정하지 않는다.
- MCP·플러그인 설치는 자동 모드 분류기 차단 → 사용자 직접 실행. T08 Codex 세션은 사용자 요청으로 Chrome DevTools MCP 1.12.0을 등록(실제 연결에는 사용자의 Chrome 원격 디버깅 허용 필요).
- Codex TUI는 긴 프롬프트를 붙여넣은 뒤 자동 전송하지 않는 경우가 있음 → Enter로 전송.
- Vercel CLI 로그인: 컴퓨터 이름(한글) 때문에 ByteString 오류 → 액세스 토큰 방식 예정.
- Orca 워크트리 위치: `C:\Users\dohwa\orca\workspaces\MIND GYM\<name>`.

## 게이트
| 게이트 | 상태 | 비고 |
|---|---|---|
| G0 자격증명 | 일부 완료 | 텔레그램 토큰(@mindgym_alarm_bot)은 web/.env.local에만. Supabase/Vercel은 사용자 계정 로그인 완료(Chrome), 프로젝트 생성·토큰은 대기 |
| G1 컨셉 시트 승인 | **조건부 승인(Fable)** | ADR-003. 하체는 사용자 직접 증량(bccfa27) |
| G2 NPC 대사 승인 | 대기 | Fable 1차 → 트레이너 확인 |
| G3 프로덕션 배포 | 대기 | 사용자 |
| G4 텔레그램 실사용 | 대기 | 사용자 (프리웨이트 트레이너 유산소 문의 수신 동의 포함) |

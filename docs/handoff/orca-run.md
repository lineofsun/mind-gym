# Orca 실행 원장

코디네이터가 Run·Task·Dispatch ID와 상태를 기록한다. (최신이 위)

## Run
| 항목 | 값 |
|---|---|
| run_id | `run_59cc3a585366` |
| coordinator | Claude Code `claude-opus-5-5` max · `term_1fac3464-aa51-4e03-bfa1-7c11baf554a1` |
| objective | MIND GYM 버추얼 헬스장 v1 구축 (마스터 명령프롬프트 기준) |
| 시작 | 2026-11-04 10:54 KST |
| 결정 위임 | 질문·선택·승인 → Fable 결정 에이전트(claude-fable-5-1 max). 사용자 게이트: 결제·공개 배포·자격증명·실존 인물 정보 |

## Tasks / Dispatches
| Task | task_id | 담당 | 터미널/워크트리 | dispatch_id | 상태 | 결과·비고 |
|---|---|---|---|---|---|---|
| T06 캐릭터 3D | `task_320866ce0625` | Codex (gpt-6-astra max) | `term_6d9b3e83…` / `mg-characters` | `ctx_d2b349941c88` | 진행 중 | G1 조건부 승인 후 착수. 프롬프트가 입력란에 남아 Enter로 전송 |
| T04b G1 보강 패널 | `task_1fd166811142` | Codex C (재사용) | `term_c8030d10…` / main | (재사용) | 진행 중 | ADR-003 수정 3건 |
| T09L 시연 엔진 | `task_479ab0e2a2ce` | Claude (claude-fable-5-1 max) | `term_1bc6e946…` / `mg-sim` | `ctx_603086d460c9` | 진행 중 | Argon 인계. ai_guard 훅 시간 초과로 일부 명령 거부되나 진행 |
| T09V 시연 시각화 | `task_58e480f71116` | Codex (gpt-6-astra max) | `term_bc7bd67c…` / `mg-sim` | `ctx_eb96c641b84b` | 진행 중 | Argon 인계. 개발 서버는 T09V만 |
| C02 리서치 검증 | `task_7b5c0ccb13ee` | Claude (claude-fable-5-1 max) | `term_eb7772f3…` / main | `ctx_305f1b68c297` | 진행 중 | 3대 운동 100% 검증 지시 추가 |
| T02 3D 월드·조작 | `task_f24ed9f531e5` | Codex B | `term_dd42f842…` / `mg-world` | `ctx_15b8be63d718` | 진행 중 | tsconfig 질문 → Fable D4 |
| T01b 디자인 시스템·HUD | `task_ccfc26c36a58` | Codex A | `term_7b59d0da…` / main | `ctx_5c59d65e790b` | 진행 중 | 랜딩 3D 슬롯은 대체 화면, V1에서 교체 |
| T09 시연·체험(Argon) | `task_22f5651f70f9` | Antigravity | `term_4cedb52b…`(종료) / `mg-sim` | `ctx_d79ba4dc3b20` | **실패→분할** | Argon 주간 한도 소진(약 5일 후 초기화). worker-stop 후 T09L+T09V로 분할 |
| C01 포즈 데이터 | `task_46621024b37f` | Claude (opus) | `term_4f10dcfc…` / main | `ctx_aae4a1abdf40` | **완료** | d879c18. 포즈 12·출처 18·루틴 3, 검증 0 errors |
| T03 리서치 R1 | `task_695e21a80c2a` | Antigravity | `term_0ead7b7f…` / main | `ctx_69bd0fda3047` | **완료** | 운동 46·루틴 44·출처 27(사용자 지시로 3대 운동 강화 bc6d499)·매너 팁·비교 리포트 |
| T04 컨셉 시트 | `task_aff2bc623b03` | Codex C | `term_c8030d10…` / main | `ctx_9bee60e53db2` | **완료** | 7d97147. G1 조건부 승인(ADR-003) |
| T01a web 골격 | `task_15b070d0d6c2` | Codex A | `term_7b59d0da…` / main | `ctx_cb608c3e5c73` | **완료** | ee79965 |

## 결정 기록
- ADR-002: D1 레퍼런스 매핑, D2 유산소 홀로그램, D3 Path A(Blender+MPFB2).
- ADR-003: G1 조건부 승인, T04b 수정 3건, T06 계측 프로토콜·대비 제약.
- D4(진행 중): T02 tsconfig allowImportingTsExtensions 여부.

## 환경 메모
- Argon(Antigravity): 2026-11-04 11:3x 주간 한도 소진 → 약 5일 뒤 초기화까지 배정 불가.
- 사용자 PC의 PreToolUse 훅(`~/.ai_guard/guard.py`)이 Git Bash 부재로 간헐 시간 초과 → 쓰기·명령이 가끔 거부됨(재시도하면 통과). 근본 해결은 사용자가 Git for Windows 설치.
- MCP·플러그인 설치는 자동 모드 분류기 차단 → 사용자 직접 실행 필요.
- Codex TUI는 긴 프롬프트를 붙여넣은 뒤 자동 전송하지 않는 경우가 있음 → Enter로 전송(T04·T06에서 발생).
- Orca 워크트리 위치: `C:\Users\dohwa\orca\workspaces\MIND GYM\<name>`.

## 게이트
| 게이트 | 상태 | 비고 |
|---|---|---|
| G0 자격증명 | 사용자 대기 | 텔레그램 토큰·Anthropic 키·Supabase/Vercel 로그인·트레이너 정보·유료 플랜 |
| G1 컨셉 시트 승인 | **조건부 승인(Fable)** | ADR-003 |
| G2 NPC 대사 승인 | 대기 | Fable 1차 → 트레이너 확인 |
| G3 프로덕션 배포 | 대기 | 사용자 |
| G4 텔레그램 실사용 | 대기 | 사용자 (프리웨이트 트레이너 유산소 문의 수신 동의 포함) |

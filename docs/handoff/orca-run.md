# Orca 실행 원장

코디네이터가 Run·Task·Dispatch ID와 상태를 기록한다. (최신이 위)

## Run
| 항목 | 값 |
|---|---|
| run_id | `run_59cc3a585366` |
| coordinator | Claude Code `claude-opus-5-5` max · `term_1fac3464-aa51-4e03-bfa1-7c11baf554a1` |
| objective | MIND GYM 버추얼 헬스장 v1 구축 (마스터 명령프롬프트 기준) |
| 시작 | 2026-11-04 10:54 KST |
| 결정 위임 | 사용자 지시로 질문·선택·승인은 Fable 결정 에이전트(claude-fable-5-1 max)가 결정. 사용자 게이트: 결제·공개 배포·자격증명·실존 인물 정보 |

## Tasks / Dispatches
| Task | task_id | 담당 | 터미널/워크트리 | dispatch_id | 상태 | 결과·비고 |
|---|---|---|---|---|---|---|
| T09 시연·체험 | `task_22f5651f70f9` | Antigravity (gemini-4-argon-high) | `term_4cedb52b…` / `mg-sim` (feat/sim) | `ctx_d79ba4dc3b20` | 진행 중 | /dev/sim 샌드박스 선행, 월드 통합은 V1 후 |
| C02 리서치 검증 | `task_7b5c0ccb13ee` | Claude (claude-fable-5-1 max) | `term_eb7772f3…` / main | `ctx_305f1b68c297` | 진행 중 | V1의 콘텐츠 검증을 앞당김 |
| T02 3D 월드·조작 | `task_f24ed9f531e5` | Codex B (gpt-6-astra max) | `term_dd42f842…` / `mg-world` (feat/world) | `ctx_15b8be63d718` | 진행 중 | LandingScene·WorldCanvas export. D2 홀로그램 자리 추가 지시 |
| T01b 디자인 시스템·HUD | `task_ccfc26c36a58` | Codex A (gpt-6-astra max) | `term_7b59d0da…` / main | `ctx_5c59d65e790b` | 진행 중 | T01a 터미널 재사용 |
| C01 포즈 데이터 | `task_46621024b37f` | Claude (claude-opus-5-5 max) | `term_4f10dcfc…` / main | `ctx_aae4a1abdf40` | 진행 중 | demoBy 3종 배정 승인 |
| T03 리서치 R1 | `task_695e21a80c2a` | Antigravity | `term_0ead7b7f…` / main | `ctx_69bd0fda3047` | **완료** | 운동 46·루틴 44·출처 22·매너 팁·비교 리포트, 스키마 누락 0. 커밋 4852217…925b973. 터미널은 사용자 창이라 retained |
| T04 컨셉 시트 | `task_aff2bc623b03` | Codex C | `term_c8030d10…` / main | `ctx_9bee60e53db2` | **완료** | 7d97147. 7종+컨택트·실루엣 시트. G1 판정 Fable 진행 중. 터미널 retained(user_takeover) |
| T01a web 골격 | `task_15b070d0d6c2` | Codex A | `term_7b59d0da…` / main | `ctx_cb608c3e5c73` | **완료** | ee79965. Next 16.4.5·React 19.3.1·three 0.187·R3F 9.8.2, 검증 전부 통과 |
| (T04 1차) | `task_aff2bc623b03` | Codex | `term_fb21cd3a…` | `ctx_e6a18d618ba7` | 실패→재시도 | Codex 폴더 신뢰 확인 창 |

## 결정 기록
- ADR-002 (Fable, 2026-11-04): D1 레퍼런스 매핑 확정, D2 유산소 Zone = 하니램봇 홀로그램(사람 수신자 프리웨이트), D3 3D = Path A(Blender+MPFB2), 유료 이미지→3D 비요청.
- 코디네이터 결정: 진행 원장은 Task별 `docs/handoff/progress/<Task>.md`(Argon은 argon-progress.md), 공유 인덱스 때문에 커밋은 반드시 pathspec.

## 환경 메모
- 설치 완료: Blender, FFmpeg, Vercel CLI. KTX-Software는 T06에서 공식 GitHub 릴리스로.
- MCP·플러그인(Claude local MCP, superpowers, Codex MCP): 자동 모드 분류기 차단 → 사용자 직접 실행 필요(V1 전까지).
- Antigravity에는 MCP 미등록(한도 보존).
- Git 작성자: 로컬 설정 `MIND GYM Agents <agents@mindgym.local>`.
- Codex는 `git init` 이후 저장소 루트 소문자 경로로 신뢰 확인 창을 다시 띄움.
- Orca 워크트리 위치: `C:\Users\dohwa\orca\workspaces\MIND GYM\<name>`.

## 게이트
| 게이트 | 상태 | 비고 |
|---|---|---|
| G0 자격증명 | 사용자 대기 | 텔레그램 토큰·Anthropic 키·Supabase/Vercel 로그인·트레이너 정보·유료 플랜 |
| G1 컨셉 시트 승인 | Fable 판정 중 | |
| G2 NPC 대사 승인 | 대기 | Fable 1차 → 트레이너 확인 |
| G3 프로덕션 배포 | 대기 | 사용자 |
| G4 텔레그램 실사용 | 대기 | 사용자 |

## Argon 할당량
| 시점 | 상태 | 비고 |
|---|---|---|
| 2026-11-04 T03 완료 | 여유 보존 상태라고 보고 | T09 시작 |
| 2026-11-04 10:58 | T03 시작, 주간 한도 약 20% | 사용자 보고 |

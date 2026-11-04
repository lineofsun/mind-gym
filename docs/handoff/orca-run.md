# Orca 실행 원장

코디네이터가 Run·Task·Dispatch ID와 상태를 기록한다. (최신이 위)

## Run
| 항목 | 값 |
|---|---|
| run_id | `run_59cc3a585366` |
| coordinator | Claude Code `term_1fac3464-aa51-4e03-bfa1-7c11baf554a1` |
| objective | MIND GYM 버추얼 헬스장 v1 구축 (마스터 명령프롬프트 기준) |
| 시작 | 2026-11-04 10:54 KST |
| bootstrap 커밋 | `128754a` |

## Tasks / Dispatches
| Task | task_id | 담당 | 터미널/워크트리 | dispatch_id | 상태 | 비고 |
|---|---|---|---|---|---|---|
| T01a web 골격 | `task_15b070d0d6c2` | Codex A (gpt-6-astra max) | `term_7b59d0da…` / main | `ctx_cb608c3e5c73` | 진행 중 | 사용자가 띄운 창 재사용 |
| T03 리서치 R1 | `task_695e21a80c2a` | Antigravity (gemini-4-argon high) | `term_0ead7b7f…` / main | `ctx_69bd0fda3047` | 진행 중 | 사용자가 띄운 창 재사용 |
| T04 컨셉 시트 | `task_aff2bc623b03` | Codex C (gpt-6-astra max) | `term_c8030d10…` / main | `ctx_9bee60e53db2` | 진행 중 | 1차 `ctx_e6a18d618ba7`은 Codex 폴더 신뢰 확인 창 때문에 실패 → 신뢰 확인 후 `--retry-of`로 재시작. 프롬프트가 입력란에 남아 Enter로 전송 |
| C01 포즈 데이터 | `task_46621024b37f` | Claude (claude-opus-5-5 max) | `term_4f10dcfc…` / main | `ctx_aae4a1abdf40` | 진행 중 | |

## 환경 메모
- 설치 완료: Blender(winget), FFmpeg(winget), Vercel CLI(npm -g).
- KTX-Software: winget에 패키지 없음 → T06(캐릭터 3D) 단계에서 KhronosGroup 공식 GitHub 릴리스로 설치.
- MCP·플러그인(Claude local MCP, superpowers, Codex MCP): Claude Code 자동 모드 분류기가 "외부 코드 통합"으로 차단 → 사용자 직접 실행 또는 허용 필요(V1 전까지).
- Antigravity에는 MCP를 붙이지 않음(도구 정의 토큰이 한도를 소모하므로). 런북 §2.3의 "최소 등록"에서 변경.
- Git 작성자: 저장소 로컬 설정 `MIND GYM Agents <agents@mindgym.local>`(전역 설정 없음).
- Codex는 `git init` 이후 저장소 루트를 소문자 경로로 인식해 신뢰 확인 창을 다시 띄움 → 새 Codex 워커 시작 시 주의.

## 게이트
| 게이트 | 상태 | 비고 |
|---|---|---|
| G0 자격증명 | 요청 예정 | 마스터 §15 |
| G1 컨셉 시트 승인 | 대기 | T04 완료 후 |
| G2 NPC 대사 승인 | 대기 | T07 중 |
| G3 프로덕션 배포 | 대기 | V5 후 |
| G4 텔레그램 실사용 | 대기 | D1 |

## Argon 할당량
| 시점 | 상태 | 비고 |
|---|---|---|
| 2026-11-04 10:58 | T03 시작, 주간 한도 약 20% | 사용자 보고 |

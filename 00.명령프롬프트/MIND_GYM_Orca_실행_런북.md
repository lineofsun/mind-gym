# MIND GYM — Orca 실행 런북 (코디네이터용, v1.1)

> 대상: Orca 코디네이터(Claude Code `claude-opus-5-5` · effort max).
> 제품 명세는 `MIND_GYM_마스터_명령프롬프트.md`(이하 "마스터")를 따른다. 이 문서는 **누가·언제·어떤 명령으로** 일하는지를 정한다.
> Orca 명령은 반드시 `orca skills get orchestration` / `orca skills get orca-cli`로 받은 버전별 가이드 규칙을 함께 지킨다.

---

## 0. 현재 환경 (2026-11-04 확인)

- Orca **1.4.235** 실행 중. 워크스페이스 `MIND GYM` — repoId `bff72137-0edc-41f1-b0ec-41db61d46cb4`, 경로 `C:\Users\dohwa\Desktop\MIND GYM`. 모든 에이전트가 이 폴더를 공유한다.
- ⚠️ 아직 Git 저장소가 아니다. P0에서 `git init` 후 첫 커밋을 만든다(새 워크트리는 커밋된 `main`에서만 만들 수 있다).
- 사용자가 미리 띄운 에이전트 터미널(핸들은 Orca를 재시작하면 바뀐다. `orca terminal list --worktree "id:bff72137-0edc-41f1-b0ec-41db61d46cb4::C:\Users\dohwa\Desktop\MIND GYM" --json`으로 재확인):

| 역할 | 에이전트 | 모델 | 터미널 핸들 |
|---|---|---|---|
| 코디네이터 | Claude Code | `claude-opus-5-5` · max | `term_1fac3464-aa51-4e03-bfa1-7c11baf554a1` |
| 디자인·구현 A | Codex | `gpt-6-astra` · max | `term_7b59d0da-e19f-40b8-a957-8ebdbb66ba24` |
| 리서치·시뮬레이션 | Antigravity | `gemini-4-argon` (high) | `term_0ead7b7f-7d7a-4570-b0f2-f301231d0452` |

- 설치됨: orca, codex 0.166, agy 1.4.12, claude, gemini, node v24.22.1, npm 11.19, pnpm 11.25, git(+LFS 3.7.1), gh, python, winget. Codex 시스템 스킬에 `imagegen` 있음.
- 미설치: vercel CLI, supabase CLI(프로젝트 devDependency로 설치), Blender, KTX-Software, FFmpeg, Docker(→ Supabase는 로컬 스택 대신 클라우드 dev 프로젝트 사용).

---

## 1. 역할·모델·호출 규칙

| 역할 | 새 워커 시작 인자 |
|---|---|
| Codex | `--agent codex --model gpt-6-astra --effort max` |
| Claude 검증·오류수정 작업자 | `--agent claude --model claude-fable-5-1 --effort max` (2026-11-04 사용자 결정: 최대 사고 모델. V1~V5, D1, Argon 인계분, 추가 Claude 작업 모두) |
| Claude 코디네이터 | 현재 세션 `claude-opus-5-5` · effort max (모델 변경은 사용자가 `/model`로) |
| Antigravity | `--agent antigravity --model gemini-4-argon-high` |

- **이미 열린 터미널을 쓸 때**: `--terminal <핸들> --worktree current`. 모델·effort는 이미 정해져 있으므로 `--model`/`--effort`를 함께 쓰지 않는다(Orca 규칙상 같이 쓸 수 없다).
- **배치 원칙**
  - 공유 폴더(`--worktree current`) = 사용자가 띄운 Codex A·Antigravity 터미널과 코디네이터. `next dev`는 **공유 폴더에서 한 에이전트만** 실행한다(`.next` 충돌 방지).
  - 개발 서버를 따로 띄워야 하는 큰 병렬 작업은 `--worktree new-top-level --name <mg-…> --repo id:bff72137-0edc-41f1-b0ec-41db61d46cb4 --setup run`으로 별도 워크트리(브랜치)를 쓴다. Claude가 V 게이트에서 검토해 `main`에 병합한다.
- **작업 명세 전달**: 긴 명세는 `docs/handoff/tasks/<ID>.md`에 쓰고 **커밋한 뒤** `--spec`에는 요약(대상·변경·제약·소유·수용 기준)과 파일 경로를 넣는다. 새 워크트리는 커밋된 파일만 볼 수 있다.
- Run·Task·Dispatch ID는 `docs/handoff/orca-run.md` 원장에 즉시 기록한다.

---

## 2. P0 준비 (코디네이터가 직접)

### 2.1 Git과 기본 파일
```powershell
cd "C:\Users\dohwa\Desktop\MIND GYM"
git init -b main
git lfs install --local
```
- `.gitignore`: `node_modules/`, `.next/`, `.env*`(단 `!.env.example`), `.vercel/`, `*.log`, `web/test-results/`, `web/playwright-report/`, `Thumbs.db`, `research/tmp/`
- `.gitattributes`: `assets-src/** filter=lfs diff=lfs merge=lfs -text` (원본 아트만 LFS. 최적화된 `web/public/models/*.glb`는 일반 Git)
- `AGENTS.md`(부록 B 내용), `CLAUDE.md`(`@AGENTS.md` 한 줄 + Claude 전용 메모), `GEMINI.md`(AGENTS.md를 따르라는 안내)
- `docs/reference/space/`에 도면 사본(ASCII 이름), `docs/reference/characters/`에 `.jfif`를 `.jpg`로 바꾼 사본과 `README.md`(원본 파일명 ↔ 사본 ↔ 마스터 §5.0 매핑)
- `docs/handoff/tasks/*.md`(부록 A 명세), `docs/handoff/orca-run.md`(빈 원장), `docs/qa/`, `docs/decisions/`
- 첫 커밋: `chore: bootstrap MIND GYM workspace [claude]`

### 2.2 도구 설치 (사용자 요청 "필요한 모든 스킬과 플러그인 설치 후 진행"에 따름)
```powershell
winget install -e --id BlenderFoundation.Blender      # 캐릭터·환경 에셋 파이프라인
winget install -e --id KhronosGroup.KTX-Software      # toktx (KTX2 텍스처)
winget install -e --id Gyan.FFmpeg                    # 오디오/영상 변환
npm i -g vercel                                       # 배포 CLI
# supabase CLI·gltf-transform·playwright는 web/ devDependency로 설치(T01a)
```
- Blender 설치 후 확장 플랫폼에서 **MPFB**(MakeHuman) 설치. GUI는 Preferences › Get Extensions, CLI 가능 여부는 `blender --command extension --help`로 확인한다.

### 2.3 스킬·플러그인·MCP
| 대상 | 설치 | 용도 |
|---|---|---|
| Claude Code (프로젝트 범위 `.mcp.json`) | `claude mcp add --scope project playwright -- npx -y @playwright/mcp@latest` | E2E·화면 검증 |
| | `claude mcp add --scope project chrome-devtools -- npx -y chrome-devtools-mcp@latest` | 성능 프로파일링 |
| | `claude mcp add --scope project --transport http context7 https://mcp.context7.com/mcp` | 최신 라이브러리 문서 |
| | `claude mcp add --scope project --transport http vercel https://mcp.vercel.com` | 배포 관리(OAuth는 G0에서) |
| | `claude mcp add --scope project --transport http supabase "https://mcp.supabase.com/mcp?project_ref=<ref>"` | DB·마이그레이션(G0 이후) |
| | `claude plugin marketplace add obra/superpowers-marketplace` → `claude plugin install superpowers@superpowers-marketplace` (CLI가 없으면 Claude Code 안에서 `/plugin …`) | `brainstorming`·TDD·체계적 디버깅 스킬 |
| 모든 에이전트 공용 | superpowers의 `brainstorming/SKILL.md`를 라이선스(MIT) 확인 후 리포 `.agents/skills/brainstorming/`에 복사하고 AGENTS.md에서 참조 | Codex·Antigravity도 같은 절차를 쓰게 함 |
| Codex | `codex mcp add playwright -- npx -y @playwright/mcp@latest`, `codex mcp add chrome-devtools -- npx -y chrome-devtools-mcp@latest`, context7(HTTP 등록 방식은 `codex mcp add --help` 확인) | |
| Codex 스킬(이미 설치됨) | `~/.agents/skills`: frontend-design, design-taste-frontend, ui-ux-pro-max, ui-styling, design-system, design, brand, orca-cli, orchestration / `~/.codex/skills`: playwright, screenshot, security-best-practices, imagegen | 디자인·검증 |
| Antigravity | context7·playwright MCP만 최소 등록(`agy mcp add --help`로 구문 확인). 한도 보호를 위해 그 밖의 플러그인은 설치하지 않는다 | |
| 추가 탐색 | `find-skills`로 three.js/React Three Fiber, Supabase Postgres, Vercel/React 모범사례, Telegram bot 스킬을 찾아 **공식 조직 저장소만** 검토 후 설치(스킬 안의 스크립트를 먼저 읽는다) | |

### 2.4 Orca Run
```powershell
orca status --json
orca orchestration run-create --objective "MIND GYM 버추얼 헬스장 v1 구축 (00.명령프롬프트/MIND_GYM_마스터_명령프롬프트.md 기준)" --json
```
반환된 run_id를 원장에 기록한다.

### 2.5 G0 자격증명 요청 (1차 웨이브와 병행)
마스터 §15 체크리스트를 사용자에게 보여 준다. 1차 웨이브(T01a·T03·T04)는 자격증명 없이 진행하고, T05(백엔드)부터 필요하다.

---

## 3. 작업 그래프 (Task DAG)

| ID | 제목 | 담당 | 의존 | 배치 | 핵심 산출물 |
|---|---|---|---|---|---|
| **T01a** | web/ 앱 골격 | Codex A(기존 터미널) | P0 | current | Next.js 골격, 핵심 의존성, 스크립트 |
| **T03** | 리서치 R1(머신·3대 운동·수준별 루틴 비교) | **Antigravity(기존 터미널)** | P0 | current | `research/out/**`, `docs/research/R1_비교리포트.md` |
| **T04** | 오리지널 캐릭터 컨셉 시트 7종 | Codex C(새 터미널) | P0 | current | `assets-src/characters/*/concept/`, 컨택트 시트 → **G1** |
| **T01b** | 디자인 시스템·랜딩/온보딩·HUD 셸 | Codex A(재사용) | T01a | current | 글래스 UI 키트, 반응형 HUD, 목업 인증 |
| **T02** | 3D 월드 블록아웃·조작·품질 티어 | Codex B(새 워커) | T01a | new-top-level `mg-world` | `layout.json`(요가·명상 Zone·Posing Room 포함), FPS/모바일 조작 |
| **V1** | 기반 검증 + 리서치 콘텐츠 검증 + 병합 | Claude(새 워커) | T01b, T02, T03 | new-top-level `mg-verify` | `docs/qa/V1.md`, `main` 병합 |
| **C01** | Posing Room 포즈 데이터 조사 | Claude | P0 | current | `web/content/poses/*.json`(출처 포함) |
| **T05** | 백엔드: Supabase·인증·로그·문의·텔레그램·하니램봇 API | Codex(새 워커) | T01a, **G0** | new-top-level `mg-backend` | 마이그레이션·RLS·Route Handlers |
| **T06** | 캐릭터 3D·리깅·애니메이션 | Codex(새 워커) | T04, **G1** | new-top-level `mg-characters` | `public/models/characters/**` |
| **T07** | NPC 시스템·헐크호건 클래스·Posing Room(거울·포징 타임·포징 체험) | Codex(새 워커) | T02(플레이스홀더로 시작), T06(최종 교체), C01 | new-top-level `mg-npc` | `components/npc`, `components/posing` |
| **T09** | 시연 시뮬레이션·체험 모드 | **Antigravity(새 워커)** → 한도 소진 시 §6 분할 | T02, T03 | new-top-level `mg-sim` | `lib/sim`, `content/sim/**` |
| **T08** | 기능 UI 통합: 좌측 패널·문의 UI·하니램봇 채팅·기구 패널·콘텐츠 동기화 | Codex A | T01b, T02, T05, V1 | current | `components/panels`, `components/hud` |
| **V2** | 캐릭터·NPC·Posing Room 검증 | Claude | T06, T07 | `mg-verify` | `docs/qa/V2.md` |
| **V3** | 서비스·보안 검증 | Claude | T05, T08 | `mg-verify` | `docs/qa/V3.md` |
| **V4** | 시뮬레이션·체험 검증 | Claude | T09 | `mg-verify` | `docs/qa/V4.md` |
| **T10** | 함께 운동하기·사운드·조명·PWA·접근성·성능 | Codex | T07, T08 | new-top-level `mg-polish` | 마스터 §6.10~6.11, §10 |
| **V5** | 전체 회귀·성능·보안·배포 준비 | Claude | T10, V2, V3, V4 | `mg-verify` | `docs/qa/V5.md` |
| **D1** | 배포(Preview → **G3** → Production, 텔레그램 **G4**) | Claude | V5 | current | 프로덕션 URL, 웹훅, 트레이너 온보딩 |

**웨이브 순서**
1. 1차(즉시): T01a · T03 · T04 · C01, 그리고 G0 요청
2. 2차(T01a 완료 후): T01b · T02
3. 3차: V1 → T05(G0 후) · T06(G1 후) · T07 · T09
4. 4차: T08 → V2 · V3 · V4
5. 5차: T10 → V5 → D1

---

## 4. 디스패치 명령 (1·2차 웨이브)

```powershell
# 공통: 아래 <run> <T..> 자리는 원장의 실제 ID로 바꾼다.
# 1차 — Task 생성
orca orchestration task-create --task-title "T01a web 골격" --spec "<부록 A T01a 요약> 상세: docs/handoff/tasks/T01a.md" --json
orca orchestration task-create --task-title "T03 리서치 R1" --spec "<부록 A T03 요약> 상세: docs/handoff/tasks/T03.md" --json
orca orchestration task-create --task-title "T04 컨셉 시트" --spec "<부록 A T04 요약> 상세: docs/handoff/tasks/T04.md" --json
orca orchestration task-create --task-title "C01 포즈 데이터" --spec "<부록 A C01 요약> 상세: docs/handoff/tasks/C01.md" --json

# 1차 — 기존 터미널 재사용(사용자가 띄운 Codex A, Antigravity)
orca orchestration worker-start --task <T01a> --terminal term_7b59d0da-e19f-40b8-a957-8ebdbb66ba24 --worktree current --json
orca orchestration worker-start --task <T03>  --terminal term_0ead7b7f-7d7a-4570-b0f2-f301231d0452 --worktree current --json
# 1차 — 새 워커
orca orchestration worker-start --task <T04> --worktree current --agent codex --model gpt-6-astra --effort max --json
orca orchestration worker-start --task <C01> --worktree current --agent claude --model claude-opus-5-5 --effort max --json

# 2차 — T01a 완료 후
orca orchestration task-create --task-title "T01b 디자인 시스템·HUD" --deps '["<T01a>"]' --spec "… 상세: docs/handoff/tasks/T01b.md" --json
orca orchestration task-create --task-title "T02 3D 월드·조작" --deps '["<T01a>"]' --spec "… 상세: docs/handoff/tasks/T02.md" --json
orca orchestration worker-start --task <T01b> --terminal term_7b59d0da-e19f-40b8-a957-8ebdbb66ba24 --worktree current --json
orca orchestration worker-start --task <T02> --worktree new-top-level --name mg-world --repo id:bff72137-0edc-41f1-b0ec-41db61d46cb4 --setup run --agent codex --model gpt-6-astra --effort max --json
```
- `worker-start`가 0이 아닌 코드로 끝나면 **다시 실행하지 말고** 영수증의 `failedStage`·`residualResources`를 읽은 뒤 Orca 복구 가이드를 따른다.
- 시작 영수증의 `launch.effective`로 실제 모델·effort를 확인해 원장에 기록한다.

---

## 5. 코디네이터 루프

```powershell
orca orchestration check --wait --types "worker_done,escalation,question" --timeout-ms 900000 --json
```
- **question**: 마스터·런북으로 답할 수 있으면 `orca orchestration reply --id <message_id> --body "<답>" --json`으로 답한다. 사용자 결정이 필요하면 사용자에게 묻고 답을 전달한다.
- **worker_done**: 기대한 활성 Dispatch인지 확인하고, 수용 기준의 **증거**(명령 출력, 스크린샷 경로, 커밋 해시)를 확인한다. 이후 다음 중 하나를 고른다: ① 같은 터미널로 바로 다음 Task(`worker-start --task <next> --terminal <handle> --worktree <해당>`) ② `worker-release` ③ 사용자가 원하면 `worker-retain`. 그다음 ack한다.
- **escalation**: 내용에 따라 사용자에게 보고하거나 §6 폴백을 실행한다.
- 빈 대기가 3번 연속이면 `orca orchestration worker-list --run <run> --include-remote --json`으로 각 행의 `projection.liveness`·`nextAction`을 확인한다. `unverifiable`은 아무것도 승인하지 않는다(멈추거나 재시도하지 않는다).
- 체크포인트마다 `orca worktree set --worktree active --comment "<현재 상태>" --json`으로 카드 코멘트를 갱신한다.
- **V 게이트 병합**: Claude 검증 워커가 기능 브랜치를 `main`에 병합하기 전에, 공유 폴더에 다른 에이전트의 미커밋 변경과 겹치는 경로가 없는지 확인한다.

---

## 6. Antigravity(Argon) 할당량 관리와 폴백 — 사용자 지시 반영

> 사용자 지시: "Argon이 담당하다가 사용량이 초과되면 Claude와 Codex가 분할해서 담당해."

### 6.1 Argon이 지켜야 할 체크포인트 규칙 (T03·T09 명세에 포함)
1. 작업을 작은 하위 항목으로 나누고, **하위 항목 하나를 끝낼 때마다** ① 커밋(자기 경로만) ② `docs/handoff/argon-progress.md` 갱신(완료·진행 중·다음 할 일·파일 목록·남은 이슈)을 한다. 한도가 갑자기 끊겨도 잃는 것은 하위 항목 1개뿐이다.
2. 우선순위대로 진행해 중간에 끊겨도 쓸모 있는 결과가 남게 한다.
   - T03: ① P0 기구 + 3대 운동(약 13종) → ② 입문·초급 루틴 → ③ P1 기구 → ④ 나머지 기구 → ⑤ 중급·상급 루틴, 트레이너 성향 루틴, 매너 팁
   - T09: ① `MachineSimulator` 런타임 코어 + 플레이스홀더 마네킹 IK → ② 3대 운동 시연 → ③ 3대 운동 체험(템포·레슨) → ④ P0 머신 시연·체험 → ⑤ P1 머신 → ⑥ 자동 기록·요약 카드
3. 한도 경고(사용량 경고, 429, RESOURCE_EXHAUSTED, quota 등)를 보면 **즉시** 원장을 갱신하고 커밋한 뒤 `worker_done --outcome failed`로 "할당량 소진(임박): 완료 n개, 남은 항목 목록은 argon-progress.md"라고 보고한다.

### 6.2 코디네이터의 감지
- Argon의 `worker_done --outcome failed`(할당량 사유), 또는
- `worker-list`에서 Argon 행이 `exited`이거나, 마지막 에이전트 턴에 `worker_done` 없이 할당량 오류가 남은 경우(긍정적 증거). 이때 Orca 복구 규칙에 따라 `worker-stop` 또는 `worker-abandon`을 명시적으로 고르고, `task-update --id <task> --status failed --result "argon quota exhausted; split"`을 남긴다.
- `unverifiable`이나 단순 무응답만으로는 폴백하지 않는다. 계속 기다리거나 조사한다.

### 6.3 분할 인계 규칙
`docs/handoff/argon-progress.md`의 남은 항목을 아래처럼 나눠 **새 Task**로 만든다(재시도가 아니라 분할이므로 `--retry-of`를 쓰지 않는다).

| 남은 작업 | Codex(`gpt-6-astra` · max) | Claude(`claude-fable-5-1` · max) |
|---|---|---|
| T03 리서치 | 조사된 내용의 JSON 구조화·스키마 맞춤, 비교표 시각화 | 남은 항목의 웹 조사(출처 3개 이상 비교)·사실 검증·안전 검토 |
| T09 시뮬레이션·체험 | 기구 리그 모델링(움직이는 부품 분리), 키프레임·IK 튜닝, 카메라 연출, 체험 HUD·근육 하이라이트 셰이더, 시각 폴리시 | `MachineSimulator` 상태 머신, 리서치 데이터로 sim JSON 작성, 템포·반복 판정, 자동 기록 연동, 단위·E2E 테스트, 성능 |

- 두 Task는 같은 하위 항목 목록을 공유하되 **파일 소유를 나눈다**(Codex: `components/sim/**`, `public/models/equipment/**` / Claude: `lib/sim/**`, `content/sim/**`, `tests/**/sim*`).
- 인계 Task 명세에는 Argon 원장 경로, 마지막 커밋 해시, 남은 항목, 소유 경로, 수용 기준을 넣는다.

---

## 7. 결정 위임과 사용자 승인 게이트

> **2026-11-04 사용자 지시**: "앞으로 요청되는 추천안의 질문과 선택, 승인은 Fable 최대 추론 모델의 선택에 전부 맡기고 수행해줘."
> 코디네이터는 작업자 질문·설계 선택·승인 요청을 **Fable 결정 에이전트**(Claude `claude-fable-5-1` · effort max, 같은 에이전트를 이어서 사용)에 사실과 선택지만 넘겨 결정을 받고, 그대로 실행한 뒤 결과를 사용자에게 보고한다. 결정 기록은 `docs/decisions/`에 남긴다.
> 모델이 대신할 수 없는 항목만 사용자에게 간다: **결제·유료 플랜**, **프로덕션 공개 배포·실사용자/트레이너 대상 메시지 발송**, **자격증명 입력**, **실존 인물 정보(트레이너 이름·이력·공개 동의)**.

| 게이트 | 시점 | 결정 주체 | 내용 |
|---|---|---|---|
| **G0** | P0 직후(1차 웨이브와 병행) | 사용자(자격증명·결제·실존 인물 정보) + Fable(매핑 확인 등 설계 선택) | Supabase·Vercel 로그인, 텔레그램 봇 토큰, Anthropic 키, 트레이너 이름·이력·공개 동의, 유료 플랜 비용 승인 / 레퍼런스·구역 매핑 확인은 Fable |
| **G1** | T04 완료 | Fable | 캐릭터 컨셉 시트 7종 승인 또는 수정 지시(반영 후 T06 시작) |
| **G2** | T07 중 | Fable 1차 승인 → 실제 트레이너 확인은 출시 전 사용자 경유 | NPC 대사 초안 |
| **G3** | V5 통과 후 | 사용자 | 프로덕션 공개 배포 |
| **G4** | D1 | 사용자 | 텔레그램 실사용 전환·트레이너 등록 링크 발송 |

사용자 게이트(G0의 사용자 항목, G3, G4)에서는 반드시 멈추고 사용자 답을 받은 뒤 진행한다.

---

## 8. 장애 대응 요약 (Orca 복구 규칙)
- `worker-start` 실패 → 재실행 금지. 영수증의 `failedStage`·`residualResources`를 보고, 실패가 입증된 경우에만 `--retry-of`로 교체 워커를 시작한다(배치를 다시 명시).
- 결과를 모르는 상태(`outcome_unknown`) → 조사 후 `worker-stop` 또는 `worker-abandon`을 명시적으로 선택한다.
- 정산된 워커는 재사용·보존·`worker-release` 중 하나를 반드시 고른다. `terminal close`로 대신하지 않는다.
- 같은 Task가 3회 실패해 서킷이 끊기면 사용자에게 보고한다(새 Run·Task로 우회하지 않는다).
- `orchestration reset`은 사용자가 명시적으로 포기할 때만 쓴다.

---

## 9. 보고 형식 (사용자에게, 한국어)
각 웨이브가 끝나거나 게이트에 도달할 때:
- Task별 **결과**(성공·실패·진행 중), **증거**(커밋·스크린샷·테스트 결과 경로), **미해결 이슈**
- Argon 할당량 상태와 폴백 여부
- 다음 웨이브 계획과 사용자에게 필요한 것

---

## 부록 A. 작업 명세 (각 파일 `docs/handoff/tasks/<ID>.md`로 저장)

공통 머리말(모든 명세 맨 위): "마스터 명령 프롬프트(`00.명령프롬프트/MIND_GYM_마스터_명령프롬프트.md`)와 `AGENTS.md`를 먼저 읽어라. 자기 소유 경로만 수정하고 `git add <경로>`로만 커밋하라. 막히면 `ask`로 코디네이터에게 묻고, 끝나면 증거와 함께 `worker_done`을 정확히 한 번 보내라."

### T01a — web/ 앱 골격 (Codex A · 공유 폴더)
- **대상**: `web/`(신규), 루트 `.gitignore` 보강
- **변경**: ① `pnpm create next-app`(TypeScript, App Router, Tailwind v4, ESLint, alias `@/*`)로 `web/` 생성 ② 핵심 의존성: three, @react-three/fiber, @react-three/drei, three-mesh-bvh, @recast-navigation/core·three, zustand, motion, lucide-react, 필요한 Radix 패키지, @supabase/supabase-js, @supabase/ssr, @anthropic-ai/sdk, zod / dev: vitest, @testing-library/react, @playwright/test, @gltf-transform/cli, supabase, prettier ③ 마스터 §12 폴더 구조(빈 파일로 자리 잡기) ④ 스크립트 `dev`·`build`·`lint`·`typecheck`·`test`·`test:e2e`·`content:validate`(골격) ⑤ `/`에 "MIND GYM" 플레이스홀더 + R3F 스모크 캔버스(dynamic import, `ssr:false`) ⑥ `.env.example`(키 이름만: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET, ANTHROPIC_API_KEY, INQUIRY_ENC_KEY, TURNSTILE_SECRET_KEY, NEXT_PUBLIC_TURNSTILE_SITE_KEY, UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN) ⑦ `web/README.md` 실행법
- **제약**: 최신 안정판 고정, 시크릿 금지, `web/`과 루트 `.gitignore` 외 수정 금지
- **소유**: `web/**`
- **수용 기준**: `pnpm -C web lint`·`typecheck`·`build` 통과, `pnpm -C web dev`로 `/`에서 캔버스 렌더(스크린샷 `docs/qa/T01a.png`), 커밋 `chore(web): scaffold next app [codex]`, worker_done에 설치 버전 목록

### T01b — 디자인 시스템·랜딩/온보딩·HUD 셸 (Codex A · 공유 폴더)
- **대상**: `web/app/(marketing)`, `web/components/ui`, `web/components/hud`(셸만), `web/styles`, 디자인 토큰
- **변경**: design·frontend-design·design-taste-frontend·ui-ux-pro-max 스킬로 마스터 §6.1·6.3·4.5에 맞는 글래스 디자인 시스템(색·타입·간격·반경·유리 표면·구역 컬러 7종), 컴포넌트(GlassPanel, IconRail, BottomSheet, Pill, Button, Input, Toggle, Tabs, Toast, Dialog, Tooltip, StatChip, ProfileCard, ProgressRing), 랜딩(돌하우스 자리는 T02가 붙일 슬롯으로 두고 임시 이미지), 좌측 입장 카드(성별·닉네임·비밀번호, 목업 `AuthClient` 인터페이스로 T05가 교체), HUD 셸(데스크톱·태블릿·휴대폰 3종 레이아웃, 휴대폰 하단 탭바), 로딩 화면(매너 팁), 설정 패널 골격, `/dev/ui` 컴포넌트 갤러리
- **제약**: OFL 폰트(Pretendard), 3D 화면을 가리지 않는 최소 면적, 터치 타깃 44px 이상, 색만으로 상태 표시 금지
- **소유**: 위 대상 경로
- **수용 기준**: 375·768·1024·1440px 스크린샷(`docs/qa/T01b/`), axe 심각 위반 0, lint·typecheck·build 통과

### T02 — 3D 월드 블록아웃·조작·품질 티어 (Codex B · 워크트리 `mg-world`)
- **대상**: `web/components/world`, `web/lib/world`, `web/content/layout.json`, `web/public/models/env`
- **변경**: ① 도면(`docs/reference/space/`)과 마스터 §4로 `layout.json` 작성: 구역 폴리곤(**요가·명상 Zone = 구 Women's, Posing Room = 구 Private Room**), §4.4 장비 인스턴스 좌표, 거울, 스폰, 투어 ② 건물 셸(벽·통유리·천장·바닥 라인·사인)과 장비 프록시 메시(실제 치수 박스+라벨) ③ BVH 캡슐 충돌 ④ FPS 컨트롤(포인터락, WASD, Shift, 바닥 클릭 이동은 내비메시 경로) ⑤ 모바일 조작(조이스틱·드래그 시점·탭 이동) ⑥ 1/3인칭 토글(캡슐 아바타), 돌하우스 전체 뷰와 입장 플라이인, 미니맵 ⑦ 품질 티어(detect-gpu) ⑧ `pnpm content:validate`에 layout 검증(면적 ±15%, 통로 1.8m 이상, 장비 겹침 없음)
- **제약**: 최종 아트 없이 블록아웃만, `web/package.json` 의존성 추가가 필요하면 코디네이터에게 요청
- **소유**: 위 대상 경로
- **수용 기준**: 데스크톱 60fps·모바일 에뮬레이션 30fps(블록아웃 기준), 전 구역을 끼임 없이 순회, 바닥 클릭 이동 동작, 스크린샷·짧은 GIF, layout 검증 통과, 브랜치 `feat/world` 커밋

### T03 — 리서치 R1 (Antigravity · 공유 폴더)
- **대상**: `research/out/exercises/*.json`, `research/out/routines/*.json`, `research/out/sources.json`, `docs/research/R1_비교리포트.md`, `docs/research/sim-brainstorm/*.md`, `docs/handoff/argon-progress.md`
- **변경**: 마스터 §7.1 범위를 §7.2·7.3 스키마로 조사한다. 항목마다 신뢰 출처 3개 이상을 비교해 `consensusNotes`에 일치·불일치·채택 근거를 쓴다(Google 검색으로 최신 자료 확인). 시뮬레이션 설계용 `brainstorming` 메모는 항목당 15줄 이내.
- **우선순위**: §6.1의 T03 순서(P0 기구+3대 운동 → 입문·초급 루틴 → P1 → 나머지 → 중급·상급·성향 루틴·매너)
- **제약**: 산문 금지·JSON 우선, 출처 재사용, 이미지 생성 금지, `web/`은 건드리지 않음(T01a가 만드는 중), 하위 항목마다 커밋과 원장 갱신, 한도 경고 시 즉시 `worker_done --outcome failed`
- **소유**: 위 대상 경로
- **수용 기준**: P0 13종 이상 + 입문·초급 루틴이 스키마를 만족(코디네이터가 JSON Schema로 검증), 비교 리포트에 항목별 출처 표, 원장 최신

### T04 — 오리지널 캐릭터 컨셉 시트 (Codex C · 공유 폴더)
- **대상**: `assets-src/characters/{trainer_lower,trainer_upper,trainer_free,trainer_yoga,ai_honeyram,visitor_male,visitor_female}/concept/`, `docs/reference/concepts/`
- **변경**: `imagegen`으로 마스터 §5.1~5.3 텍스트만 사용해(레퍼런스 이미지 입력 금지) 캐릭터마다 정면·측면·후면 턴어라운드, 얼굴 클로즈업, 의상 디테일을 만든다. 7명 스타일을 통일한다. 흑백 실루엣 비교 시트와 전체 컨택트 시트(`docs/reference/concepts/contact-sheet.png`)를 만들고, 사용한 프롬프트를 `prompts.md`로 남긴다.
- **제약**: 로고·상표 금지, 원작 캐릭터 얼굴 복제 금지, 실존 인물 사진처럼 보이지 않게(웹툰풍 세미리얼)
- **소유**: 위 대상 경로
- **수용 기준**: 7세트 완비, 실루엣 시트로 5명 NPC 구분 가능, G1 검토용 요약(캐릭터별 체형 수치 표 포함)

### C01 — Posing Room 포즈 데이터 (Claude · 공유 폴더)
- **대상**: `web/content/poses/*.json`(T01a 이후 경로 생성, 그 전에는 `research/out/poses/`), 출처 목록
- **변경**: 보디빌딩·클래식피지크·피지크·스포츠모델 규정 포즈의 이름(한/영)·설명·핵심 팁·자주 하는 실수·어느 트레이너가 시연하는지(마스터 §6.13)를 공신력 있는 연맹·대회 규정 자료로 조사하고 출처를 남긴다. 기본 6종을 먼저 만든다.
- **수용 기준**: 기본 6종 + 확장 포즈, 포즈마다 출처 2개 이상

### T05 — 백엔드 (Codex · 워크트리 `mg-backend`, G0 이후)
마스터 §6.1(인증)·§6.5(문의·텔레그램)·§6.6(하니램봇 API)·§8·§9 전부. Supabase 마이그레이션·RLS·pgTAP 테스트, Route Handlers, 암호화·PIN 해시, 아웃박스·크론, Mini App 콘솔(`/trainer`), 관리자 골격. 텔레그램과 Claude API는 목(mock)으로 테스트한다. 수용 기준: 마스터 §13 P3.

### T06 — 캐릭터 3D (Codex · 워크트리 `mg-characters`, G1 이후)
마스터 §5.4 Path A(기본) 또는 Path B(키 제공 시). LOD 3단계, 애니메이션 목록 전체(포징 포함), gltf-transform 최적화, 라이선스 기록. 수용 기준: 마스터 §5.1 수용 테스트 4종.

### T07 — NPC 시스템·헐크호건 클래스·Posing Room (Codex · 워크트리 `mg-npc`)
마스터 §6.4·§6.13. 상태 머신, 트레이너 카드, 프로필 패널, 대사 JSON(승인 상태 필드), 상체 트레이너 경계 개그, **헐크호건의 요가·명상 Zone 전담 배회와 정시 클래스**, 포징 타임, 포징 체험, 거울. T06 전에는 플레이스홀더 마네킹으로 개발한다. 수용 기준: 마스터 §13 P2.

### T08 — 기능 UI 통합 (Codex A · 공유 폴더)
좌측 패널(출석·식단·운동·내 문의·설정, 휴대폰 하단 탭바), 문의 채팅형 폼과 PIN 열람, 하니램봇 채팅 UI(스트리밍, 식단·루틴 카드, 위치 안내), 기구 패널(사용법·시연·체험·출처 탭), 성장 시스템, `research/out` → `web/content` 동기화(zod 검증). 수용 기준: 마스터 §6.7·§6.8 화면 동작, E2E 초안.

### T09 — 시연 시뮬레이션·체험 모드 (Antigravity · 워크트리 `mg-sim`)
마스터 §6.8 `[시연 보기]`, §6.9 전체, §7.4 스키마. §6.1의 T09 우선순위와 체크포인트 규칙을 지킨다. 한도가 소진되면 §6.3 분할 인계. 수용 기준: 마스터 §13 P4.

### T10 — 함께 운동하기·사운드·조명·PWA·접근성·성능 (Codex · 워크트리 `mg-polish`)
마스터 §6.10·§6.11·§10. 수용 기준: 마스터 §13 P5.

### V1~V5, D1 — 검증·배포 (Claude)
마스터 §14 프로토콜. 각 게이트에서 lint·typecheck·unit·e2e·성능·보안을 확인하고, 실패 항목을 직접 고치거나 소유자에게 수정 Task로 돌린다. 병합은 Claude가 한다. V1에서는 T03 리서치 JSON 표본 30% 이상을 출처와 대조해 `reviewStatus`를 갱신한다. D1은 G3·G4 승인 후에만 진행한다.

---

## 부록 B. `AGENTS.md` 내용 (P0에서 루트에 생성)

```markdown
# MIND GYM — 에이전트 공통 규칙
1. 제품 명세: 00.명령프롬프트/MIND_GYM_마스터_명령프롬프트.md (우선순위: 사용자 > 마스터 > 런북 > 기본값)
2. 내 작업 명세: docs/handoff/tasks/<내 Task ID>.md. 모르면 Orca `ask`로 코디네이터에게 묻는다.
3. 공유 폴더: 모든 에이전트가 같은 폴더를 쓴다. 내 소유 경로만 수정, `git add <경로>`로만 커밋(`git add -A` 금지), 다른 사람의 미커밋 변경을 되돌리거나 포맷하지 않는다.
4. 커밋 메시지: Conventional Commits + 태그 [codex]/[claude]/[argon]. 시크릿 커밋 금지(.env.local만).
5. 원본 레퍼런스(01.공간구상, 02.캐릭터 구상)는 읽기 전용. 사본은 docs/reference/.
6. 실존 트레이너 이름·이력·의견을 지어내지 않는다. 로고·상표를 쓰지 않는다.
7. 체크포인트마다 docs/handoff/<agent>-progress.md 갱신.
8. 설계 대안이 필요하면 .agents/skills/brainstorming/SKILL.md 절차를 따른다.
9. 비용·외부 공개 행위(유료 플랜, 배포, 외부 계정, 실사용 알림)는 하지 않는다. 필요하면 코디네이터에게 요청.
10. UI·문서는 한국어, 코드·식별자는 영어.
```

# orca-bridge — 하니램봇 `bot_jobs` 대기열 ↔ Orca 작업자 브리지 (T11)

사용자 PC 에서 상주하며 T05 서버의 `bot_jobs` 대기열을 폴링하고, 작업마다 Orca 작업자(agy → Codex → Claude)를 띄워
답변 JSON 을 받아 서버에 제출한다. 결정 근거: `docs/decisions/ADR-005-honeyram-ai-auto-answer-d10.md`(D10), 마스터 §6.6.
**별도 LLM API 를 쓰지 않는다**(구독형 도구만, 사용자 승인). 게시 여부는 서버 게이트가 정한다(첫 주 전건 승인 모드).

## 동작

```
30초 폴링  GET /api/bot/jobs?max=≤2&engine=<agy|codex|claude>  (봇 토큰, 리스 10분, leaseToken 펜싱)
   └─ 작업마다 Orca Run 안에 Task → worker-start --agent <antigravity|codex|claude> --model … [--effort …]
        ├─ 작업자: 프롬프트 파일을 읽고 답변 JSON 을 지정 경로에 저장 → worker_done --report-path
        ├─ 브리지: 받은편지함(check --wait)에서 worker_done 수신 → 파일 읽고 즉시 삭제 → 1차 스키마 검증
        ├─ 성공  → POST /api/bot/jobs/:id/answer {leaseToken, engine, model, guideVersion, answer, risk}
        └─ 실패·시간 초과 → worker-stop → POST /api/bot/jobs/:id/fail {leaseToken, engine, reason, transient?}
60초 하트비트  POST /api/bot/heartbeat   (5분 끊기면 서버가 bridge=offline)
```

- 엔진 순서·동시 처리: agy `gemini-3.8-flash-high`(2) → codex `gpt-6-astra` medium(1) → claude `claude-sonnet-5-5` medium(1), 총 진행 ≤ 3, 1회 클레임 ≤ 2. 다음 단계는 **서버가** 정한다(agy→codex→claude→needs_human, 단계 15분·전체 45분).
- 실패 코드 매핑(서버 허용 목록, T05 `web/lib/server/bot/README.md`): 시간 초과 `timeout`, 작업자 실패 `engine_error`, JSON·스키마 불량 `invalid_output`, worker-start 실패 `dispatch_failed`+`transient:true`(같은 단계 1회 재시도), 브리지 종료·처리 대상 아님·stage/지침 불일치 `cancelled`. 실패 본문은 `{leaseToken, engine, reason, transient?}` 만 보낸다(model·detail 없음).
- 409(LEASE_CONFLICT: 리스 만료·토큰/stage/지침 버전 불일치)를 받으면 **재제출하지 않는다**. 서버 회수(cron)에 맡긴다.
- `worker-start` 가 `outcome_unknown`(입력은 수락됐지만 턴 시작 미관측)을 돌려주면 **작업자를 다시 띄우지 않고** 같은 Dispatch 의 완료를 기다린다. 실측(2026-11-04): 메모리 압박 시 Claude TUI 가 긴 붙여넣기를 제출하기까지 1~2분 걸려 Orca 의 관측 창(약 60초)을 넘긴다. 3분(`nudgeDelayMs`)이 지나도 `worker-show` 가 `turn_start_unobserved` 면 Enter 한 번을 보낸다. 리스 안에 답이 없으면 `worker-stop` → `timeout`.
- 사람 트레이너 NPC 문의·`통증/부상` 분류는 어떤 경우에도 처리하지 않는다(서버가 대기열에 넣지 않고, 브리지도 수신자·분류를 다시 검사해 `cancelled`).
- `AnswerEngine` 인터페이스(`src/engines/types.ts`)로 엔진을 교체할 수 있다. Orca 기반 3종(`OrcaAnswerEngine`) + 정식 API 슬롯(`ApiAnswerEngine`, 미구현·호출 코드 없음).

## 설치·실행

요구: Node 24(이 저장소의 `web/` 와 같은 런타임), Orca 데스크톱 실행 중, `orca` CLI(PATH). 의존성 설치 없음(표준 모듈만).

```powershell
# 1) 환경 변수 (.env.example 참고; 값은 셸이나 .env.local 에만 두고 절대 커밋하지 않는다)
$env:BRIDGE_API_BASE = "http://localhost:3000"
$env:BRIDGE_BOT_TOKEN = "<bot:jobs 스코프 토큰>"

# 2) 반드시 Orca 터미널 안에서 실행 (orchestration 명령이 stable pane identity 를 요구)
cd "C:\Users\dohwa\Desktop\MIND GYM\tools\orca-bridge"
node src/main.ts           # 상주
node src/main.ts --once    # 한 번 폴링하고 진행 중 작업이 끝나면 종료(점검용)
```

처음 뜨면 `run-create` 로 전용 Orca Run("하니램봇 자동 답변")을 만들고 그 터미널을 코디네이터로 바인딩한다.
`BRIDGE_RUN_ID` 를 주면 기존 Run 을 `run-use` 로 재사용한다. 작업자 터미널은 완료 후 `worker-release`, 시간 초과 시 `worker-stop` 으로 정리한다.

### 상주 방법
- **권장: Orca 터미널 상주** — `orca terminal create --worktree path:"C:\Users\dohwa\Desktop\MIND GYM" --title "orca-bridge" --command "node tools/orca-bridge/src/main.ts" --json`. 터미널이 Orca 안에 있어야 작업자 디스패치가 가능하다.
- **Orca 자동화**(`orca automations create … --workspace active --prompt "…" --provider …`)는 *에이전트 프롬프트*를 예약하는 기능이라 Node 프로세스 상주에는 맞지 않는다. 자동 재기동이 필요하면 자동화 프롬프트로 "브리지 터미널이 없으면 위 명령으로 만든다"를 매시간 시키는 식으로 쓸 수 있다(선택).
- **pm2 는 쓸 수 없다**: pm2 데몬은 Orca 터미널 밖이라 `run-create`/`worker-start` 가 `stable_pane_required` 로 거부된다.
- 재시작 안전: 상태를 메모리에만 두고 리스에 의존한다. 브리지가 죽으면 서버가 리스 만료(10분) 뒤 다음 단계로 회수한다. 시작 시 `.work/jobs` 잔여 파일을 삭제한다.

## 환경 변수

| 키 | 기본 | 설명 |
|---|---|---|
| `BRIDGE_API_BASE` | (필수) | T05 서버 주소 |
| `BRIDGE_BOT_TOKEN` | (필수) | `bot:jobs` 스코프 봇 토큰(Bearer). 로그에 남기지 않는다 |
| `BRIDGE_POLL_INTERVAL_MS` | 30000 | 폴링 간격 |
| `BRIDGE_HEARTBEAT_INTERVAL_MS` | 60000 | 하트비트 간격 |
| `BRIDGE_STAGE_LEASE_MS` | 600000 | 브리지 쪽 단계 리스(서버 `leaseUntil` 과 둘 중 이른 쪽) |
| `BRIDGE_LEASE_SAFETY_MARGIN_MS` | 30000 | 서버 리스 만료 전 여유 |
| `BRIDGE_MAX_IN_FLIGHT` / `BRIDGE_CLAIM_MAX` | 3 / 2 | 총 동시 처리 / 1회 클레임(서버 상한 2) |
| `BRIDGE_ENGINES` | D10 기본 | `name:agent:model[:effort[:concurrency]]` 쉼표 목록. agent 가 `api` 면 정식 API 슬롯 |
| `BRIDGE_WORKTREE` | `current` | `worker-start --worktree` 선택자 |
| `BRIDGE_WORK_DIR` | `tools/orca-bridge/.work` | 작업별 임시 파일(완료 즉시 삭제)·디버그 로그 |
| `BRIDGE_GUIDE_PATH` | `docs/bot/hanibot-answer-guide.md` | 답변 지침(버전 마커 필수) |
| `BRIDGE_SCHEMA_PATH` | `web/content/bot/answer-schema.json` | 없으면 `fixtures/answer-schema.json`(T05 사본) |
| `BRIDGE_EXERCISES_DIR` | `web/content/exercises` | 없으면 `research/out/exercises` |
| `BRIDGE_DEBUG_LOG` | 0 | 1 이면 `.work/logs/bridge-YYYY-MM-DD.log`(7일 순환, 본문 제외·연락처 마스킹) |
| `BRIDGE_RUN_ID` / `BRIDGE_RUN_OBJECTIVE` | — / 하니램봇 자동 답변 | Orca Run 재사용 / 새 Run 목표 문구 |
| `BRIDGE_ALLOWED_RECIPIENTS` / `BRIDGE_ALLOWED_CATEGORIES` | ai_honeyram,ai_honeyram_holo / diet,exercise,cardio,other | 안전 검사(`pain` 은 넣을 수 없다) |
| `ORCA_CLI_COMMAND` | `orca` | Orca CLI 실행 파일 |

## 프롬프트와 개인정보

작업자 프롬프트 = [지침 고정부(`docs/bot/hanibot-answer-guide.md`, 버전)] + [출력 스키마] + [exerciseId 색인(이름·구역·주근육만)] + [작업 페이로드(화이트리스트 필드만)].
"JSON 만 출력, 저장·재사용 금지, 지정 파일 외 수정 금지"를 명시한다.

- 페이로드는 **디스크 로그에 남기지 않는다**. 콘솔·디버그 로그에는 작업 id·카운트·분류만 쓰고 연락처 패턴은 추가로 마스킹한다.
- 프롬프트·답변 파일은 `.work/jobs/<job>-<engine>-…/` 에만 잠시 존재하고 결과와 무관하게 즉시 삭제된다(브리지 시작 시 잔여물도 삭제).
- Orca Task 사양(`--spec`)에는 페이로드를 넣지 않고 파일 경로만 넣는다(오케스트레이션 DB 에 본문이 남지 않게). 작업자 에이전트 자체의 대화 기록은 Orca·각 도구가 보관하며 브리지가 제어하지 못한다 — 운영 원장에 기록.
- 토큰은 환경 변수로만 전달한다.

## 테스트·검증

```powershell
node --test --test-concurrency=1 "test/**/*.test.ts"      # 단위 테스트(스케줄러·동시성·리스·스키마·게이트·엔진·받은편지함)
node scripts/e2e-mock.ts --report ../../docs/qa/T11/e2e-mock.md   # 모의 E2E(정상 제출·agy 시간 초과→Codex·전 엔진 실패→needs_human·리스 회수·autoPublish·오프라인·무로그)
node ../../web/node_modules/typescript/bin/tsc -p tsconfig.json   # 타입 검사(web 의 typescript 사용)
node mock/server.ts --port 8787 --seed                   # 모의 서버 단독 실행(수동 점검용, token=dev-token)
$env:SMOKE_ENGINES="claude:claude:claude-haiku-5-5:low:1"; node scripts/orca-smoke.ts --report ../../docs/qa/T11/orca-smoke.md   # 실제 Orca 작업자 1건(Orca 터미널 안에서)
```

모의 서버(`mock/server.ts`)는 T05 계약(`web/lib/server/bot/*`, `202611040003_bot.sql`)을 이식한 것이며 게이트(`mock/gate.ts`)는 `gateBotAnswer` 와 같은 규칙을 쓴다.
**실제 서비스 연결은 T05 배포와 공개 배포 승인(G3/G4) 뒤 코디네이터 지시로만** 한다.

## 구조

```
src/main.ts          진입점(--once)           src/bridge.ts        스케줄러·동시성·리스·제출/실패 보고
src/api-client.ts    T05 엔드포인트 클라이언트  src/run-inbox.ts     Orca Run 받은편지함 소비(worker_done/escalation/question)
src/engines/         AnswerEngine·Orca 엔진·API 슬롯   src/orca-cli.ts   orca --json 실행 래퍼
src/prompt.ts        프롬프트·Task 사양        src/guide.ts·exercise-index.ts   지침·스키마·색인 로드
src/validator.ts     의존성 없는 JSON Schema 1차 검증기   src/logger.ts   무본문 로거(디버그 파일 7일 순환)
mock/server.ts·gate.ts   T05 목 서버·게이트    fixtures/answer-schema.json   T05 스키마 사본
test/                node:test 단위 테스트     scripts/e2e-mock.ts·orca-smoke.ts   모의 E2E·실제 Orca 스모크
```

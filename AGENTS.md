# MIND GYM — 에이전트 공통 규칙

이 폴더(`C:\Users\dohwa\Desktop\MIND GYM`)는 Orca에서 Codex·Claude·Antigravity가 **함께 쓰는 작업 공간**이다.

1. **제품 명세**: `00.명령프롬프트/MIND_GYM_마스터_명령프롬프트.md` (우선순위: 사용자 > 마스터 > 런북 > 각자 기본값). 실행 절차는 `00.명령프롬프트/MIND_GYM_Orca_실행_런북.md`.
2. **내 작업 명세**: `docs/handoff/tasks/<Task ID>.md`. 막히면 Orca 프리앰블의 `ask` 명령으로 코디네이터에게 묻는다. 로컬 질문 창을 띄우지 않는다.
3. **공유 폴더 규칙**: 내 소유 경로만 수정한다. Git 인덱스도 모두가 공유하므로 **커밋은 반드시 경로를 지정한다**: `git add <내 경로>` 후 `git commit -m "<메시지>" -- <내 경로>` (경로 없는 `git commit`은 다른 에이전트가 stage해 둔 파일까지 섞어 커밋하므로 금지). `git add -A`, `git add .`, `git commit -a`, `git reset`, `git stash`, `git checkout -- <남의 경로>` 금지. 다른 에이전트의 미커밋 변경을 되돌리거나 포맷하지 않는다. `index.lock` 충돌이 나면 몇 초 뒤 재시도한다.
4. **개발 서버**: 공유 폴더에서 `next dev`는 한 에이전트만 실행한다(`.next` 충돌 방지). 별도 워크트리에서는 자유.
5. **커밋 메시지**: Conventional Commits + 끝에 태그 `[codex]` / `[claude]` / `[argon]`. 시크릿은 절대 커밋하지 않는다(`.env.local`만 사용, `.env.example`에는 키 이름만).
6. **레퍼런스**(저작권 이미지라 Git에 올리지 않음, 절대 경로로 읽기):
   - 도면 원본 `C:\Users\dohwa\Desktop\MIND GYM\01.공간구상\`
   - 캐릭터 원본 `C:\Users\dohwa\Desktop\MIND GYM\02.캐릭터 구상\` (.jfif)
   - ASCII 이름 사본(이미지 뷰어 호환) `C:\Users\dohwa\Desktop\MIND GYM\docs\reference\` — 매핑은 `docs/reference/README.md`
7. 실존 트레이너의 이름·이력·의견을 지어내지 않는다. Ganas·LA·CrossFit·ROGUE 등 로고와 상표를 쓰지 않는다. 레퍼런스 캐릭터를 복제하지 않는다.
8. **인계 원장**: 체크포인트마다 Task별 원장 `docs/handoff/progress/<Task ID>.md`(완료·진행 중·다음 할 일·파일·이슈)를 갱신한다. Argon은 `docs/handoff/argon-progress.md`를 쓴다. **자기 원장 파일은 Task 명세의 경로 제한과 관계없이 항상 소유 경로로 간주한다.**
9. 설계 대안이 필요하면 `.agents/skills/brainstorming/SKILL.md` 절차(없으면 목적 → 제약 → 대안 3개 → 선택 → 검증 기준)를 따른다.
10. 비용이 들거나 외부에 공개되는 행위(유료 플랜, 배포, 외부 계정 생성, 실사용 알림)는 하지 않는다. 필요하면 코디네이터에게 요청한다.
11. UI·문서는 한국어, 코드·식별자는 영어.
11-1. **Node 직접 실행 TS 규칙**: `web/scripts/**`와 콘텐츠 검증기가 끌어오는 모듈은 Node 24에서 그대로 실행돼야 한다 — 상대 경로 + `.ts` 확장자 import, `@/` 별칭 금지, 타입은 `import type`/`export type`만, enum·namespace·생성자 파라미터 프로퍼티 등 비소거 문법 금지. `web/tsconfig.json`에는 `allowImportingTsExtensions: true`(D4, Fable 결정).
12. Orca 작업자 의무: 프리앰블의 Task·Dispatch ID를 그대로 쓰고, 끝나면 3문장 요약과 증거(명령 출력·스크린샷 경로·커밋 해시)를 담아 `worker_done`을 **정확히 한 번** `--outcome succeeded|failed`로 보낸다. 그 뒤에는 새 작업을 시작하지 않고 대기한다.

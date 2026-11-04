# V-final — 최종 기기별 구동·UX/UI 점검

Task `task_aeda3b93ab2c` · Dispatch `ctx_d9eac6f078ee` · 검증자 Claude Fable 5.1 · 공유 폴더 `main`
사용자 지시: "인테리어 작업이 끝났다면 최종으로 PC/모바일/패드 구동에 문제가 없는지, UX/UI에 불필요한 요소와 카드 겹침은 없는지 확인해."
도구·실행 방법: `docs/qa/V-final/README.md` · 증거: `docs/qa/V-final/`(기기×화면 PNG, `results.json`, `summary.md`, `logs/`).

## 0. 상태

| 단계 | 상태 | 시각(KST) |
|---|---|---|
| A. 점검 도구 준비(기기 매트릭스·화면 흐름·자동 검사 ①~⑦·단계 B 러너) | 완료 | 2026-11-04 19:40 |
| B. main 최신 install·lint·typecheck·unit·build → production 전 기기 매트릭스 → 문제 수정·커밋 | 대기(코디네이터 "실행" 지시, T13·T14·T15 커밋 뒤) | – |

## 1. 결과 요약 (단계 B에서 채움)

| 항목 | 결과 | 증거 |
|---|---|---|
| install / lint / typecheck / unit / content:validate / build | – | `V-final/logs/*.txt` |
| 기기 매트릭스(7기기 × 화면 흐름) 단계 성공률 | – | `V-final/summary.md` §1 |
| ① UI 겹침·넘침·터치 타깃 | – | `summary.md` 기기별 ① |
| ② 3D 이름표·카드 겹침(dev 서버) | – | `V-final/dev-cards/summary.md` |
| ③ 콘솔 오류·네트워크 실패 | – | 기기별 ③ |
| ④ 로딩 시간·FPS(소프트웨어 렌더러) | – | `summary.md` §2·§3 |
| ⑤ axe 위반(serious/critical) | – | 기기별 ⑤ |
| ⑥ 회전·창 크기 변경 | – | `rotate*`·`resize*` PNG |
| ⑦ 불필요 요소 후보 → 판정 | – | §4 |

## 2. 환경과 한계

- 엔진: Playwright 1.64.1 Chromium(chromium-1248) 헤드리스 + SwiftShader. iOS/Android는 UA·뷰포트·DPR·터치 에뮬레이션이며 WebKit·Firefox는 미설치(설치 금지). FPS는 실기기 성능이 아니다(ADR-007 기준은 실기기 재측정 필요).
- 매트릭스 빌드는 `NEXT_PUBLIC_API_MODE=mock`(로컬 체험). `.env.local`은 live라 그대로 빌드하면 헤드리스에서 가입 불가·실계정 생성. 공개 배포 빌드는 Vercel이 별도 수행.
- 월드 이동·도착은 미니맵 마커·상태 문구로 판정(프로덕션에 개발 진단 객체 없음). ②는 dev 서버에서만 계산.
- 코드에서 미리 확인한 점검 포인트(단계 B에서 실제 화면으로 확정): 개발용 라우트(`/dev/ui`·`/dev/smoke`·`/dev/sim`·`/dev/npc`)가 NODE_ENV 가드 없이 프로덕션에 노출되고 랜딩 상단에 `/dev/ui` "디자인 둘러보기" 링크가 있음 · HUD 우하단 `.mg-hud-context`(right 24/bottom 120, 270px)와 월드 선택 기구 카드 `.mgw-equipmentCard`(right 20/bottom 108, 280px)가 같은 자리 · HUD 패널(left 92/top 100)과 월드 안내 문구 `.mgw-help`(left 90/top 86)·미니맵(left 90/top 160) 겹침 가능 · 설정(월드 "설정" vs HUD "설정 열기")·시점 전환(월드 "1인칭/근접 시점 V" vs HUD 시점 버튼)이 두 곳 · 터치 기기에도 "E 공간 안내 보기" 키 힌트 표시 · 소리 버튼("현재 미리보기에는 소리가 없어요")·이모트 바("캐릭터 연결 전 미리보기예요")는 동작 없는 미리보기 · 데모 배지 "12/30 · 예시".

## 3. 기기 매트릭스·화면 흐름·검사 방법

`docs/qa/V-final/README.md` 참조(기기 7종, 단계 23종, 검사 ①~⑦ 정의).

## 4. 문제 목록 (단계 B에서 채움)

| # | 심각도 | 재현 기기 | 화면(단계) | 문제 | 스크린샷 | 처리 |
|---|---|---|---|---|---|---|
| – | – | – | – | – | – | – |

심각도: **높음** = 구동 불가·진행 막힘·콘솔 오류·핵심 기능 실패, **중간** = 겹침·넘침·터치 타깃 미달·접근성 serious, **낮음** = 불필요 요소·문구·중복 버튼.

## 5. 수정 커밋 (단계 B)

| 커밋 | 경로 | 내용 |
|---|---|---|
| – | – | – |

## 6. 남은 문제·결정 요청 (단계 B)

- –

## 7. 증거 목록

- 도구: `docs/qa/V-final/vfinal-matrix.cjs`, `docs/qa/V-final/run-vfinal.ps1`, `docs/qa/V-final/README.md`
- 단계 B 산출물(예정): `docs/qa/V-final/<device>/NN-<step>.png`, `results.json`, `summary.md`, `logs/`, `dev-cards/`

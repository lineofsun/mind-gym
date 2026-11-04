# V-final 점검 도구 — 기기별 구동·UX/UI 자동 점검

Task `task_aeda3b93ab2c` · Dispatch `ctx_d9eac6f078ee` · 검증자 Claude Fable 5.1. 보고서는 `docs/qa/V-final.md`.

## 구성

| 파일 | 역할 |
|---|---|
| `vfinal-matrix.cjs` | Playwright(Chromium) 기기 매트릭스 실행기. 화면 흐름을 실제 UI 경로로 수행하고 ①~⑦ 자동 검사·스크린샷·`results.json`·`summary.md`를 쓴다. |
| `run-vfinal.ps1` | 단계 B 러너. install → lint → typecheck → unit → content:validate → build(mock) → production 서버(3808) 매트릭스 → dev 서버(3809) 3D 카드 점검 → 종료. 단계마다 heavy.lock을 독립 획득·반환. |
| `logs/` | 단계별 로그(`*.txt`), `final-checks.json`, 서버 stdout/stderr. (`.log`는 루트 .gitignore라 `.txt`로 보관) |
| `<device>/NN-<step>.png`, `<device>/manifest.json` | 기기 × 화면 스크린샷(CSS 픽셀 크기)과 기기별 원본 결과 |
| `results.json`, `summary.md` | 전체 결과와 자동 요약(기기별 표·겹침·넘침·터치 타깃·axe·콘솔·네트워크·FPS·로딩·불필요 요소 후보) |
| `dev-cards/` | dev 서버에서만 가능한 ② 3D 이름표·카드 겹침 결과(동일 구조) |

## 기기 매트릭스(코디네이터 지시)

| id | 화면 | 종류 | 비고 |
|---|---|---|---|
| `pc-1440` | 1440×900 @1x | PC | 창 크기 1280×720 · 1024×768로 변경 후 재검사 |
| `pc-1920` | 1920×1080 @1x | PC | 같음 |
| `ipad-768` | 768×1024 @2x | 패드 | 세로 → 가로 1024×768 회전 재검사(터치·coarse pointer) |
| `ipad-1024` | 1024×1366 @2x | 패드 | 세로 → 가로 1366×1024 |
| `iphone-390` | 390×844 @3x | 폰 | 세로 → 가로 |
| `galaxy-360` | 360×800 @3x | 폰 | 세로 → 가로 |
| `iphone-375` | 375×667 @2x | 폰 | 세로 → 가로 |

엔진은 Chromium 하나(Playwright 1.64.1 chromium-1248)이며 iOS/Android는 UA·뷰포트·DPR·터치 에뮬레이션이다. WebKit·Firefox는 미설치(설치 금지 규칙). 헤드리스 SwiftShader(소프트웨어 WebGL)라 FPS는 실기기 성능이 아니다.

## 화면 흐름(단계)

`landing` → `signup`(폼 입력, 폰은 캐릭터 여) → `enter`(입장 → HUD → 월드 준비, 기본 시점 기록) → `move`(PC W 키 0.8s / 폰·패드 조이스틱 CDP 터치, 미니맵 마커로 이동 거리 측정) → `look`(드래그, 마커 회전) → `infodesk`(입구 옆 하니램봇 근처 카드 → 프로필) → `honeyram`(HUD 하니램봇 안내 패널) → `zone-free`·`zone-yoga`·`zone-cardio`(월드 설정 "둘러볼 구역 → 이 구역으로 걸어가기", 도착 후 근처 NPC 프로필) → `zone-posing`(도착 → 거울 앞 포징 체험 → 포즈 선택) → `equipment`(메뉴 → 기구 살펴보기 → 정보·시연 보기·체험하기) → `panel-attendance/meals/workouts/inquiries` → `settings-hud` → `settings-world` → `minimap` → `dollhouse`(전체 지도 → 재입장) → `fps`(화면 품질 티어별 rAF 표본) → `rotate`/`resize`.

월드 이동·도착 판정은 프로덕션에서도 있는 미니맵 마커(`translate(x z) rotate(deg)`)와 상태 문구("도착했어요")로 한다. 개발 진단 객체(`window.__MIND_GYM__` 등)는 프로덕션 빌드에 없으므로 쓰지 않는다.

## 자동 검사

| # | 검사 | 방법 | 판정 메모 |
|---|---|---|---|
| ① | DOM UI 겹침 | 매 단계 HUD 카드·패널·토스트·버튼·월드 내장 UI·NPC·포징 블록(`UI_BLOCKS` 선택자)의 bounding box 쌍 교차(≥36px², 부모-자식·같은 다이얼로그 내부 제외). 종류: `ui`(일반 UI끼리 = 결함 후보), `panel`(HUD 패널과), `toast`, `dialog`(모달과 = 대체로 의도) | `ui`는 전부 검토, `panel`은 데스크톱 비모달 패널이 다른 UI를 가리면 결함 |
| ① | 화면 밖 넘침·가로 스크롤 | 블록 rect가 뷰포트를 1px 넘김, `scrollWidth > innerWidth` | |
| ① | 터치 타깃 ≥ 44px | 보이는 button/a/input/select/summary/role=button·tab·switch의 rect(체크박스·라디오는 label 크기) | 본문 링크·range는 표기만 |
| ② | 3D 이름표·카드 겹침 | dev 모드: `__MIND_GYM_NPC__` 액터 위치 + `__MIND_GYM__.project`로 TrainerCard(1.9×0.71×clamp(d/7)) · 방문자 이름표(0.65×0.11) 화면 rect 계산 → 카드끼리·카드-UI 교차 | 기하 계산 후보, 벽 가림은 스크린샷 확인 |
| ③ | 콘솔·네트워크 | console error/warning, pageerror, requestfailed(ERR_ABORTED 제외), 응답 ≥400 | 목표 0 |
| ④ | 로딩·FPS | 랜딩 DCL·월드 준비 ms, 입장 → HUD/월드 준비 ms, 리소스 수/KB; 월드 설정의 화면 품질 티어별 rAF 표본(PC low/medium/high, 터치 low/medium) | 소프트웨어 렌더러 수치 |
| ⑤ | axe | `@axe-core/playwright` wcag2a/2aa/21a/21aa, 랜딩·폼·HUD·각 패널·다이얼로그 | serious/critical 0 목표 |
| ⑥ | 회전·창 크기 | 터치 기기 가로 회전(메뉴 패널 열림 포함), PC 1280×720·1024×768 → ①·캔버스/HUD 맞춤 재검사 | |
| ⑦ | 불필요 요소 후보 | 같은 접근성 이름의 중복 버튼, `/dev` 링크, 개발용 표시(fps 오버레이), 의심 문구(예시·미리보기예요·연결 전·플레이스홀더·준비 중·응답 상태 미확인·소리가 없어요 등) | 사람이 판정 |
| – | 개발용 라우트 | 프로덕션 서버에서 `/dev/ui`·`/dev/smoke`·`/dev/sim`·`/dev/npc`·`/admin`·`/trainer` 응답 코드 | 200이면 공개 노출 |

## 실행

단계 B 전체(코디네이터 "실행" 뒤, T13·T14·T15 커밋 후 main 최신에서):

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File docs/qa/V-final/run-vfinal.ps1
```

매트릭스만(기존 production 빌드 재사용), 기기 일부만:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File docs/qa/V-final/run-vfinal.ps1 -SkipInstall -SkipLint -SkipTypecheck -SkipUnit -SkipContent -SkipBuild -Devices pc-1440,iphone-390 -SkipDevCards
```

서버가 이미 떠 있을 때 스크립트 직접:

```powershell
node docs/qa/V-final/vfinal-matrix.cjs --url http://127.0.0.1:3808 --mode prod --devices pc-1440 --steps landing,signup,enter,move
node docs/qa/V-final/vfinal-matrix.cjs --summary-only   # results.json에서 summary.md만 재생성
node docs/qa/V-final/vfinal-matrix.cjs --list
```

제약: 매트릭스 빌드는 `NEXT_PUBLIC_API_MODE=mock`(로컬 체험 모드)로 인라인한다. `web/.env.local`이 live라서 그대로 빌드하면 가입이 실제 Supabase·Turnstile을 거쳐 헤드리스에서 입장할 수 없고 실제 계정이 생긴다. 공개 배포 빌드는 Vercel이 자체 환경으로 따로 만든다. 한 번에 브라우저 하나·컨텍스트 하나(기기 순차), 끝나면 서버·브라우저 종료. 메모리 16GB PC라 다른 무거운 작업과 겹치지 않게 heavy.lock을 따른다.

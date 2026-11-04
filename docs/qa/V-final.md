# V-final — 최종 기기별 구동·UX/UI 점검

Task `task_aeda3b93ab2c` · Dispatch `ctx_d9eac6f078ee` · 검증자 Claude Fable 5.1 · 공유 폴더 `main` · 2026-11-04 19:40~21:05 KST · 최종 판정: **PC·패드·폰 구동 정상(콘솔 오류·네트워크 실패·axe 0), 겹침·불필요 요소 27건 중 23건 수정(커밋 `0b29088`)·4건 보류, T13 이후 캐릭터 단계 재실행은 후속**
사용자 지시: "인테리어 작업이 끝났다면 최종으로 PC/모바일/패드 구동에 문제가 없는지, UX/UI에 불필요한 요소와 카드 겹침은 없는지 확인해."
도구·실행 방법: `docs/qa/V-final/README.md` · 자동 요약: `docs/qa/V-final/summary.md`(HEAD) · `docs/qa/V-final/after-fix/summary.md`(수정 후) · `docs/qa/V-final/dev-cards/summary.md`(3D 카드) · 로그 `docs/qa/V-final/logs/`.

## 0. 상태

| 단계 | 상태 | 시각(KST) |
|---|---|---|
| A. 점검 도구 준비(기기 7종 × 화면 23단계, 자동 검사 ①~⑦, 단계 B 러너) | 완료, 커밋 `bac763d` | 19:40 |
| B-1. HEAD `c14bcdb`(T14·T15 포함, T13 미커밋 제외) mock 빌드 → production(3808) 7기기 매트릭스 → dev(3809) 3D 카드 3기기 | 완료(빌드 37.9s · 매트릭스 27분 · 카드 6분) | 19:44~20:19 |
| B-2. 코디네이터 결정 반영 + 작은 UI·조작 수정 → lint·typecheck·unit·build 통과 → 4기기 재실행 1 → 폰 2기기 재실행 2 → Galaxy 재실행 3 | 완료(§5), 커밋은 §5.5 | 20:19~20:55 |
| B-3. T13 커밋 `6942c77` 뒤 캐릭터 단계(NPC 프로필·Posing Room·시연·FPS·가로 포징 진입) 재실행 | **미실행(후속)** — HEAD `0b29088`로 4기기 재실행을 착수했으나 pc-1440 landing·signup 직후 세션 호스트의 시스템 메모리 부족 보호 조치로 강제 종료(산출물 없음). 코디네이터 결정(21:0x): B-3 생략·마감, 통합 빌드는 Vercel 프로덕션 빌드로 확인 | 21:00~21:05 |

코디네이터 지시(ask 답변 msg_95d0ce4daeb5): HEAD 기준 분리 워크트리에서 빌드, lint·typecheck·unit은 T14가 `c14bcdb`에서 통과했으므로 1차는 생략, heavy.lock 단계별 해제. 결정 선제 회신(msg_08daf839fa95): ①~⑪ 수정 방향 승인, `/dev/*` production 404, 소리 버튼·이모트 바 숨김, 설정은 월드 설정으로 통일(HUD 진입점 숨김), '12/30 · 예시'는 mock만, 터치 키 안내 숨김, '8 fps' → '재생 중'.
단계 B 시작 시점 공유 폴더 `git status --short`(T13 미커밋, 측정 대상에서 제외): ` M web/lib/characters/toon-material.ts`, ` M web/tests/unit/character-toon.test.ts`, `?? docs/handoff/progress/task_18e93d1887e1.md`, `?? docs/qa/T13/`. 측정은 `mg-verify` 워크트리(`…/orca/workspaces/MIND GYM/mg-verify`, `c14bcdb` detached, 작업 트리 clean, node_modules·lockfile 동일)에서 수행.

## 1. 결과 요약 (HEAD `c14bcdb`, production 빌드)

| 항목 | 결과 | 증거 |
|---|---|---|
| build(mock 인라인) | exit 0, 37.9s | `V-final/logs/build.txt`(1차) |
| 개발용 라우트 노출 | `/dev/ui`·`/dev/smoke`·`/dev/sim`·`/dev/npc` 모두 **200**(production) → 수정 #19 | `summary.md` 상단 |
| 단계 통과율(23~24단계) | PC1440 24/24 · PC1920 22/24 · iPad768 23/23 · iPad1024 23/23 · iPhone390 19/23 · Galaxy360 20/23 · iPhone375 19/23 — 실패는 전부 §4 #1(폰 설정 패널 가림 연쇄)·#4(iPhone 포징 탭)·#10(드래그→프로필 연쇄)·하네스 드래그 지점(수정됨) | `summary.md` §1, 기기별 단계표 |
| ③ 콘솔 오류 / pageerror / 네트워크 실패 | **0 / 0 / 0**(전 기기). 경고는 `THREE.Clock: deprecated` 4건/기기(three r187, 오류 아님) | 기기별 ③ |
| ⑤ axe(wcag2a/2aa/21a/21aa) | **serious·critical 0, 전체 0**(랜딩·폼·HUD·패널 6종·다이얼로그·포징) | 기기별 ⑤ |
| ④ 로딩 | 랜딩 DCL 135~160ms, 월드 준비 2.2~3.2s(첫 방문 리소스 83개·3.7MB: GLB/내비메시 fetch 1.1MB, 이미지 1.3MB, 스크립트 0.98MB) · 입장 → HUD 1.2~2.9s, 월드 준비 1.2~3.5s | `summary.md` §3 |
| ④ FPS(소프트웨어 렌더러, 참고만) | PC low 12~16 / medium 5~7 / high 3.5~4.5 · iPad low 17 / medium 7~8 · 폰 low 22~30 / medium 14~15 — 실기기 GPU 수치가 아님(ADR-007 기준은 실기기 재측정 필요) | `summary.md` §2 |
| ① UI 겹침(일반 UI끼리) | PC 1건 · iPad 0~2건 · 폰 12~22건 → §4 | 기기별 ① |
| ① 넘침·가로 스크롤 | 가로 스크롤 0. 세로 넘침: 랜딩 섹션(스크롤 페이지, 정상), 가로 폰에서 HUD 요소 6~8개 넘침 → §4 #5 | 기기별 ① |
| ① 터치 타깃 < 44px | 시연 카메라 버튼 6개(38px), 설정 체크박스 줄(20px)·슬라이더(16px), 포징 출처 summary(30px)·링크(38/15px) → §4 #15·#16 | 기기별 ① |
| ② 3D 이름표·카드 겹침(dev, 3기기) | 카드끼리: PC 포징룸에서 하니램봇 카드 × 내 이름표 1건(상황적). 카드-UI: 폰 미니맵이 내 이름표 상시 가림(#13), 근처 트레이너 목록·미니맵이 3D 카드를 가림(#14), 모달 뒤 카드(의도) | `dev-cards/summary.md` |
| ⑥ 회전·창 크기 | iPad 세로↔가로, PC 1280×720·1024×768: 깨짐 없음(캔버스·HUD 맞춤 불일치 0). 폰 가로: #5 | `*/rotate*.png`, `*/resize*.png` |
| ⑦ 불필요 요소 | §4 #17~#23 | 기기별 ⑦ |

## 2. 환경과 한계

- 엔진: Playwright 1.64.1 Chromium(chromium-1248) 헤드리스 + SwiftShader. iOS/Android는 UA·뷰포트·DPR·터치 에뮬레이션(WebKit·Firefox 미설치, 설치 금지). 한 기기씩 순차, 브라우저 하나.
- 매트릭스 빌드는 `NEXT_PUBLIC_API_MODE=mock`(로컬 체험). `.env.local`은 live라 그대로 빌드하면 헤드리스에서 가입 불가·실계정 생성. 공개 배포 빌드는 Vercel이 별도 수행.
- 월드 이동·도착은 미니맵 마커·상태 문구로 판정(프로덕션에 개발 진단 객체 없음). ②는 dev 서버(3809)에서만 계산.
- 포징 무대는 15분마다 트레이너 시연 이벤트가 있어 일부 실행(PC1440 1차)에서는 체험 버튼이 "트레이너 시연 중"이었다.

## 3. 기기 매트릭스·화면 흐름·검사 방법

`docs/qa/V-final/README.md`(기기 7종, 단계 23종, 검사 ①~⑦). 러너 `run-vfinal.ps1`, 하네스 `vfinal-matrix.cjs`. 1차 실행 명령: `run-vfinal.ps1 -SkipInstall -SkipLint -SkipTypecheck -SkipUnit -SkipContent`(워크트리).

## 4. 문제 목록 (HEAD `c14bcdb` 기준)

심각도: **높음** = 구동 불가·진행 막힘, **중간** = 겹침·가림·조작 오동작·터치 타깃 미달, **낮음** = 불필요 요소·문구·중복·소폭 겹침, **참고** = 결정 범위 밖 또는 라이브러리.

| # | 심각도 | 재현 기기 | 화면(단계) | 문제 | 스크린샷(`docs/qa/V-final/`) | 처리 |
|---|---|---|---|---|---|---|
| 1 | 높음 | iPhone 390·375, Galaxy 360 | 월드 설정 → 전체 지도·FPS | 월드 "설정" 패널(top 132px)이 월드 툴바(126~170px)와 자기 "설정" 토글·안내 문구·미니맵·조이스틱·포징 진입 버튼을 덮어 닫을 수 없음 → 이후 단계 연쇄 실패 | `evidence/iphone-390-24-settings-world.png`, `evidence/galaxy-360-25-settings-world.png` | 수정: 폰에서 top 178px·높이 제한, 패널 안 "닫기" 버튼 |
| 2 | 중간 | 폰 3종 | 입장·이동 | 이모트 바(인사·엄지척·화이팅·하이파이브)가 조이스틱 기본 위치 아래쪽을 덮음 | `evidence/iphone-390-03-enter.png` | 수정: 이모트 바 숨김(코디네이터 결정, 동작 없음) |
| 3 | 중간 | 폰 3종 | Posing Room | 이모트 바·조이스틱이 "거울 앞 포징 체험" 안내와 겹침 | `evidence/iphone-390-14-zone-posing-entry.png` | 수정: 이모트 바 숨김 + 진입 버튼 우측 정렬 |
| 4 | 중간 | iPhone 390·375 | Posing Room | 탭으로 포징 체험 다이얼로그가 열리지 않음(Galaxy·iPad·PC 정상; dev 재실행에서는 iPhone tap 정상) | `evidence/iphone-390-15-zone-posing.png` | 재실행 진단(tap→click 폴백 기록) → §5 |
| 5 | 중간 | 가로 폰(844×390·800×360) | 회전 | HUD `min-height: 500px`·월드 `min-height: 400px` 때문에 페이지가 스크롤되어 상단 바가 화면 위로 나가고 레일·이모트 바·배지·설정 패널이 아래로 넘침 | `evidence/galaxy-360-29-rotate-landscape.png` | 수정: min-height를 뷰포트로 제한, 높이 ≤520px에서 레일 압축·배지 숨김 |
| 6 | 중간 | PC 1440·1920 | 월드 설정 | 월드 설정 패널(132~678px)이 우하단 "어디부터 둘러볼까요?" 카드(611~780px)와 겹쳐 "이동 멈추기" 버튼 가림 | `evidence/pc-1440-25-settings-world.png` | 수정: 1280px 이상에서 패널 높이 제한 |
| 7 | 중간 | PC | 기구 정보 | 우측 기구 정보 패널(top 100px)이 월드 툴바(80~124px) 하단을 덮어 전체 지도·1인칭·지도·설정 버튼 일부 가림 | `evidence/pc-1440-19-equipment.png` | 수정: 우측 도킹 시 top 132px |
| 8 | 중간 | PC 1920 | 이동·둘러보기 | 월드 "선택한 기구" 카드(bottom 108px)와 HUD 우하단 안내 카드(bottom 120px)가 같은 자리 | `evidence/pc-1920-05-look.png` | 수정: 선택 기구 카드 bottom 300px |
| 9 | 중간 | PC | 출석·식단·운동·문의·하니램봇 | 좌측 패널(left 92px, 360px)이 월드 안내 문구·미니맵을 완전히 가리고 데모 배지와 18px 겹침 | `evidence/pc-1440-20-panel-attendance.png` | 수정: `data-panel`로 안내 문구·미니맵을 패널 옆(468px)으로, 패널 높이·배지 위치 조정 |
| 10 | 중간 | 전 기기(PC1920에서 재현) | 시점 드래그 | 드래그(시점 회전)가 NPC·포징 무대·기구 위에서 끝나면 클릭으로 처리돼 프로필·기구 패널이 열림(R3F onClick에 이동 임계 없음, 컨트롤러는 7px 임계) → 이후 단계 연쇄 실패 | `evidence/pc-1920-05-look.png` | 수정: 세 onClick에 `delta > 7` 가드 |
| 11 | 중간 | 전 기기 | 전체 지도 → 입장하기 | 재입장 뒤 1인칭으로 바뀜(기본 근접 시점과 불일치) | `evidence/pc-1440-28-dollhouse.png` | 수정: 전체 지도 전 시점 복원(`runtime.lastView`) |
| 12 | 낮음 | iPad 768 | 전체 지도·회전 복귀 | 안내 문구가 3줄일 때 미니맵과 7px 겹침 | `evidence/ipad-768-28-dollhouse.png` | 수정: HUD 미니맵 top 176px |
| 13 | 낮음 | 폰(dev 카드 검사) | 3인칭 전 구간 | 미니맵(252~377px)이 내 아바타 이름표를 상시 가림 | `dev-cards/iphone-390/` | 수정: 폰 미니맵 104px로 축소 |
| 14 | 낮음 | 전 기기 | 입장·설정 | 근처 트레이너 목록이 월드 설정 패널과 같은 우측 기둥(z 12 > 6)에 있고, 우측 3D 트레이너 카드를 가림 | `evidence/pc-1440-03-enter.png` | 수정: 설정 열림 동안 목록 숨김(`:has`). 3D 카드 가림은 보류(상황적) |
| 15 | 낮음 | 전 기기 | 기구 시연 | 카메라 버튼 6개(입체·정면·측면·단계별·0.5×·1×) 38px | `evidence/pc-1440-18-equipment-demo.png` | 수정: 44px |
| 16 | 낮음 | 전 기기 | 월드 설정·포징 출처 | 체크박스 줄 20px·슬라이더 16px, 포징 "설명 출처" 30px·링크 38px | – | 수정: 44px(히트 영역) |
| 17 | 낮음 | 터치 기기 | 입장 | "E 공간 안내 보기"(화면 중앙)·"Tab · Enter"·툴바 "M/V" 키 안내가 터치에 무의미 | `evidence/ipad-768-03-enter.png` | 수정: `pointer: coarse`에서 숨김(메뉴 탭·레일로 대체) |
| 18 | 낮음 | 전 기기 | 랜딩 | "디자인 둘러보기" → `/dev/ui` 링크가 production에 노출 | `evidence/pc-1440-01-landing.png` | 수정: 개발 모드에서만 |
| 19 | 낮음 | production | – | `/dev/ui`·`/dev/smoke`·`/dev/sim`·`/dev/npc` 200 | `summary.md` 상단 | 수정: `app/dev/layout.tsx`에서 production `notFound()` |
| 20 | 낮음 | 전 기기 | 기구 시연 | "8 fps" 수치 노출 | `evidence/pc-1440-18-equipment-demo.png` | 수정: production은 "재생 중" |
| 21 | 낮음 | 전 기기 | 입장 | 소리 버튼("소리가 없어요" 토스트만)·이모트 바("미리보기" 토스트만) 동작 없음 | `evidence/pc-1440-03-enter.png` | 수정: 숨김(코디네이터 결정) |
| 22 | 낮음 | 전 기기 | 설정 | HUD "설정 열기"(그래픽 품질·화면 방식)와 월드 "설정"(화면 품질·시야각·이동) 중복 | `evidence/pc-1440-24-settings-hud.png` | 수정: HUD 진입점(상단 아이콘·메뉴 "환경 설정") 숨김, 패널은 유지 |
| 23 | 낮음 | mock | 입장 | 상단 "12/30 · 예시" 배지 | `evidence/pc-1440-03-enter.png` | 수정: mock에서만 표시 |
| 24 | 참고 | 전 기기 | 전체 | console warning `THREE.Clock: deprecated` 4건/기기 | `logs/` | 보류(three r187·R3F 내부) |
| 25 | 참고 | 전 기기 | 랜딩 | 랜딩이 뷰포트보다 길어 스크롤(폼 1111px, 미리보기 열 1111px) | `evidence/pc-1440-01-landing.png` | 보류(T12 디자인) |
| 26 | 참고 | 전 기기 | Posing Room | 포징룸 안에서는 내 아바타가 상자 몸 전용 포징 아바타로 바뀜 | `evidence/pc-1440-16-zone-posing.png` | 보류(T07b·T14 설계, ADR-007) |
| 27 | 참고 | 전 기기 | 입장 | HUD 시점 토글과 월드 "1인칭 V" 버튼 중복 | – | 보류(결정 범위 밖, 월드 버튼 유지) |

## 5. 수정 내용과 검증 (단계 B-2)

수정 파일(제 경로만, `[claude]` 커밋): `web/app/dev/layout.tsx`(신규), `web/app/(marketing)/landing-client.tsx`, `web/components/hud/functional-hud.tsx`, `web/components/npc/npc-layer.tsx`, `web/components/npc/npc.css`, `web/components/posing/posing-room-layer.tsx`, `web/components/posing/posing.css`, `web/components/sim/MachineSim.tsx`, `web/components/sim/sim.css`, `web/components/world/equipment.tsx`, `web/components/world/player-controller.tsx`, `web/components/world/world-context.tsx`, `web/components/world/world-controls.tsx`, `web/components/world/world.css`, `web/styles/design-system.css`. T13 진행 파일(`web/lib/characters/**`, `npc/character-model.tsx`, `posing/posing-avatar.tsx`, `world/visitor-avatar.tsx`, `public/models/characters/**`)은 건드리지 않음.

### 5.1 수정 요약

| 범주 | 수정 | 파일 |
|---|---|---|
| 조작 | NPC·포징 무대·기구 R3F `onClick`에 드래그 임계(`event.delta > 7`) — 시점 드래그가 대상 위에서 끝나도 열리지 않음(#10) | npc-layer.tsx, posing-room-layer.tsx, equipment.tsx |
| 시점 | 전체 지도 → 입장하기 뒤 이전 시점 복원(`runtime.lastView`, #11) | world-context.tsx, world-controls.tsx, player-controller.tsx |
| 폰 설정 패널 | top 178px·높이 제한 + 패널 안 "닫기" 버튼(#1); 열린 동안 미니맵·안내 문구·조이스틱·포징 진입·기구 카드·근처 목록 숨김(`:has`) | world.css, world-controls.tsx |
| 가로 폰 | HUD `min-height: min(500px,100dvh)`·월드 `min(400px,100%)`, 높이 ≤520px에서 레일 압축·배지 숨김·조이스틱/미니맵/근처 목록 재배치(#5) | design-system.css, world.css |
| PC 패널 | 우측 기구 패널 top 132px(#7)·뒤에 가려지는 안내 카드 숨김; `data-panel`로 좌측 패널 열림 시 안내 문구·미니맵 468px로 이동, 패널 높이·배지 위치(#9); 월드 설정 높이 제한(#6); 선택 기구 카드 bottom 300px(#8); 미니맵 top 176px(#12) | functional-hud.tsx, world.css, design-system.css |
| 폰 레이아웃 | 포징 진입 버튼 우측 정렬(#3), 미니맵 104px(#13), 토스트 bottom 230px, NPC 토스트 top 238px | posing.css, world.css, design-system.css |
| 불필요 요소(코디네이터 결정) | 소리 버튼·이모트 바 숨김(#21), HUD 설정 진입점 숨김(#22, SettingsPanel 유지), "12/30 · 예시" mock만(#23), 랜딩 /dev/ui 링크 개발 모드만(#18), `app/dev/layout.tsx` production 404(#19), 시연 "N fps" → "재생 중"(#20), 터치 기기 키 안내(E·Tab·Enter·M·V) 숨김(#17) | functional-hud.tsx, landing-client.tsx, app/dev/layout.tsx, MachineSim.tsx, design-system.css, npc.css, world.css |
| 터치 타깃 | 시연 카메라 버튼 44×44(#15), 설정 체크박스 줄·슬라이더 44px, 포징 출처 summary·링크 44px(#16) | sim.css, world.css, posing.css |

### 5.2 검증 (워크트리 `c14bcdb` + 위 수정, mock 빌드)

| 단계 | 결과 | 로그 |
|---|---|---|
| lint (`eslint . --max-warnings=0`) | exit 0 | `logs/after-fix/lint.txt` |
| typecheck | exit 0 (1차 TS2367 1건 → 즉시 수정 후 통과) | `logs/after-fix/typecheck.txt` |
| unit (`vitest run --no-file-parallelism --maxWorkers=1`) | exit 0, 73.6s | `logs/after-fix/unit.txt` |
| build(mock) | exit 0 | `logs/after-fix/build.txt` |
| production 재실행 1(4기기: PC1440·iPad768·iPhone390·Galaxy360, 763s) | 아래 표 | `after-fix/summary.md`, `after-fix/results.json` |

| 기기(재실행 1) | 단계 | 일반 UI·토스트 겹침 | HUD 넘침 | 터치<44 | axe | 콘솔 오류 | 비고 |
|---|---|---|---|---|---|---|---|
| PC 1440×900 | 23/24 | **0**(1차 1) | 0 | 1("1×" 37px 폭 → 이후 min-width 44) | 0 | 0 | 월드 설정·좌측 패널·기구 패널 겹침 해소, 전체 지도 재입장 → third, 드래그 후 다이얼로그 없음 |
| iPad 768×1024 | 22/23 | **0**(1차 2) | 0 | 1 | 0 | 0 | 포징 tap 정상, 가로 회전 정상 |
| iPhone 390×844 | 22/23 | 9(1차 13) | **0**(1차 10) | 5(폭) | 0 | 0 | 설정 패널 가림 연쇄 해소(전체 지도·FPS 통과), **포징 tap 정상**, 잔여: 토스트×조이스틱, NPC 토스트×툴바, 설정 열림 중 좌측 UI, 가로 레일×조이스틱 → 재실행 2에서 확인 |
| Galaxy 360×800 | 22/23 | 8(1차 12) | **0**(1차 12) | 5(폭) | 0 | 0 | 동일 |

실패 1건은 전 기기 공통 `settings-hud`로, HUD 설정 진입점을 숨긴 결정에 따른 하네스 기대값 불일치(이후 조건부 단계로 변경). 폰 잔여 겹침은 토스트 위치·설정 열림 중 숨김·가로 배치 CSS로 추가 수정 후 재실행 2(폰 2기기)로 확인 — 아래.

### 5.3 재실행 2 (폰 2기기, 토스트·설정 열림 중 숨김·가로 배치 CSS 반영, build exit 0, 262s)

| 기기(재실행 2) | 단계 | 일반 UI·토스트 겹침 | HUD 넘침 | 터치<44 | axe | 콘솔 오류 | 비고 |
|---|---|---|---|---|---|---|---|
| iPhone 390×844 | **23/23** | **0**(1차 13) | **0**(1차 10) | **0**(1차 8) | 0 | 0 | 포징 tap 정상, 전체 지도 → third, 가로 844×390 정상(`evidence/after-fix-iphone-390-30-rotate-landscape.png`) |
| Galaxy 360×800 | **23/23** | 2종(조이스틱×포징 진입 72px² 모서리, 가로에서 미니맵×근처 목록 2418px²) | **0**(1차 12) | **0**(1차 15) | 0 | 0 | 두 잔여는 CSS 2줄로 추가 수정(진입 폭 64%, 가로 미니맵 110px·근처 목록 bottom 8px) → 재실행 3 |

### 5.4 재실행 3 (Galaxy 360, 포트 3818, 9단계 + 복귀)

| 기기(재실행 3) | 단계 | 일반 UI·토스트 겹침 | HUD 넘침 | 터치<44 | axe | 콘솔 오류 | 비고 |
|---|---|---|---|---|---|---|---|
| Galaxy 360×800 | **10/10** | 세로 **0** · 가로(800×360, 포징룸에서 회전) 3건: 미니맵×근처 목록 165px², 조이스틱×포징 진입 1222px², 근처 목록×포징 진입 688px² | 0 | 0 | 0 | 0 | 포징 진입 모서리 72px² 해소. 가로 3건은 CSS 2줄(가로 미니맵 100px, 가로 포징 진입 하단 중앙 44%)로 수정 — 기하 계산으로만 확인, T13 재실행에서 화면 검증 예정 |

재실행 3의 첫 시도는 이전 재실행의 `next start` 프로세스가 포트 3808에 남아(PID 0으로 보고돼 종료 누락) 그 위로 새 빌드가 덮이며 클라이언트가 멈춘 상태로 측정돼 무효 처리했고, 러너의 서버 종료 로직을 보강(명령줄로 next 프로세스 종료 + LISTENING 소멸 대기)한 뒤 3818로 재측정했다. 개발 라우트는 production에서 `/dev/ui`·`/dev/smoke`·`/dev/sim`·`/dev/npc` 모두 **404**로 확인(`/admin`·`/trainer`·`/privacy`·`/terms` 200).

### 5.5 커밋

(아래 §7 커밋 해시 참조)

## 6. 남은 문제·결정 요청

- **후속 1(미실행)**: T13 캐릭터 커밋 `6942c77` 이후 캐릭터 관련 단계 재실행 — 메모리 부족으로 중단, 코디네이터 결정으로 생략. 재실행 명령: `powershell -NoProfile -ExecutionPolicy Bypass -File docs/qa/V-final/run-vfinal.ps1 -SkipInstall -SkipLint -SkipTypecheck -SkipUnit -SkipContent -SkipDevCards -Devices pc-1440,ipad-768,iphone-390,galaxy-360 -OutDir docs/qa/V-final/after-t13 -ExtraArgs "--steps landing,signup,enter,infodesk,zone,equipment,fps,rotate"`(가용 메모리 2GB 이상에서, 분리 워크트리 권장). 이때 §5.4의 가로 폰 CSS 2줄(미니맵 100px·포징 진입 하단 중앙)도 화면으로 확인.
- 실기기 GPU 성능(ADR-007: PC Medium 60fps·폰 Low 30fps)은 헤드리스 소프트웨어 렌더러로 판정 불가 → 실기기 또는 headed GPU 측정 필요(V1 메모 동일).
- #4 iPhone 포징 탭은 수정 후 재실행 1·2에서 tap으로 정상 열림(HEAD 1차 실패 원인은 이모트 바·조이스틱 겹침 상황으로 추정, 재현 불가).
- 보류: #24 THREE.Clock 경고(라이브러리), #25 랜딩 스크롤 길이(T12 디자인), #26 포징룸 상자 몸 아바타(T07b·T14 설계), #27 HUD 시점 토글과 월드 "1인칭" 버튼 중복, 근처 트레이너 목록이 3D 카드를 가리는 상황적 겹침(#14 일부).
- 폰 화면 밀도: 상단에 HUD 상단 바·월드 툴바·안내 문구·근처 목록이 5단으로 쌓인다(이모트 바 제거로 하단은 완화). 툴바를 HUD로 통합하는 정리는 범위 밖(베타 이후 제안).

## 7. 증거 목록

- 도구: `docs/qa/V-final/vfinal-matrix.cjs`, `run-vfinal.ps1`, `README.md`
- 1차(HEAD): `docs/qa/V-final/summary.md`, `results.json`, `logs/{build,matrix-prod,matrix-dev-cards,runner,prod-3808.*,dev-3809.*}.txt`, 기기별 폴더 `pc-1440/ pc-1920/ ipad-768/ ipad-1024/ iphone-390/ galaxy-360/ iphone-375/`(227장, 디스크 보관 — 커밋은 `evidence/` 선별본), `dev-cards/`(3기기 3D 카드)
- 수정 후: `docs/qa/V-final/after-fix/`(4기기), `after-fix2/`(폰 2기기), `after-fix3/`(Galaxy), `evidence/after-fix-*.png`, `logs/after-fix*/`
- 커밋: 도구·뼈대 `bac763d`, 수정·보고서·증거 `0b29088`, 마감 문서(본 문서·원장) 후속 커밋

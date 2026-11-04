# V-final 자동 점검 요약 (prod) — 2026-11-04T10:45:23.289Z → 2026-11-04T11:12:27.863Z

- 대상: http://127.0.0.1:3808 · 모드 prod · 렌더러: 헤드리스 Chromium + SwiftShader(소프트웨어, 성능 수치는 실기기가 아님)
- 기기 7개 · 검사 all · FPS 표본 4s
- 개발용 라우트 응답(프로덕션 서버): /dev/ui 200 · /dev/smoke 200 · /dev/sim 200 · /dev/npc 200 · /admin 200 · /trainer 200 · /privacy 200 · /terms 200

## 1. 기기별 결과표

| 기기 | 단계 성공/전체 | 겹침(ui/panel/toast/dialog) | 넘침 | 터치<44 | axe(serious+/전체) | 콘솔 오류/경고 | pageerror | 네트워크 | 랜딩 월드 준비 | 입장→월드 |
|---|---|---|---|---|---|---|---|---|---|---|
| PC 1440×900 | 24/24 | 1/17/0/7 | 3 | 8 | 0/0 | 0/4 | 0 | 0 | 3191ms | 2659ms |
| PC 1920×1080 | 22/24 | 1/14/0/9 | 3 | 15 | 0/0 | 0/4 | 0 | 0 | 2497ms | 3487ms |
| iPad 768×1024 세로(+가로 회전) | 23/23 | 2/45/0/19 | 3 | 15 | 0/0 | 0/4 | 0 | 0 | 2288ms | 1592ms |
| iPad Pro 1024×1366 세로(+가로 회전) | 23/23 | 0/33/7/7 | 0 | 15 | 0/0 | 0/4 | 0 | 0 | 2236ms | 2661ms |
| iPhone 390×844 | 19/23 | 13/42/2/29 | 10 | 8 | 0/0 | 0/4 | 0 | 0 | 2364ms | 1826ms |
| Galaxy 360×800 | 20/23 | 12/42/2/32 | 12 | 15 | 0/0 | 0/4 | 0 | 0 | 2390ms | 1218ms |
| iPhone 375×667 | 19/23 | 22/49/2/31 | 13 | 8 | 0/0 | 0/4 | 0 | 0 | 2205ms | 1916ms |

## 2. FPS(티어별, 소프트웨어 렌더러 — 실기기 성능 아님)

| 기기 | 티어 | 평균 fps | p50 ms | p95 ms | 최대 ms | 프레임 |
|---|---|---|---|---|---|---|
| PC 1440×900 | low | 16.3 | 66.6 | 83.3 | 116.7 | 66 |
| PC 1440×900 | medium | 6.8 | 150 | 283.4 | 316.7 | 28 |
| PC 1440×900 | high | 4.5 | 183.3 | 633.4 | 633.4 | 20 |
| PC 1920×1080 | low | 11.6 | 83.3 | 116.7 | 166.7 | 47 |
| PC 1920×1080 | medium | 5 | 233.3 | 516.7 | 516.7 | 20 |
| PC 1920×1080 | high | 3.5 | 266.7 | 599.9 | 599.9 | 14 |
| iPad 768×1024 세로(+가로 회전) | low | 16.7 | 66.6 | 116.5 | 116.8 | 68 |
| iPad 768×1024 세로(+가로 회전) | medium | 8 | 100.1 | 283.4 | 316.6 | 32 |
| iPad Pro 1024×1366 세로(+가로 회전) | low | 16.9 | 66.6 | 100 | 116.7 | 68 |
| iPad Pro 1024×1366 세로(+가로 회전) | medium | 6.9 | 150 | 300 | 333.3 | 28 |
| iPhone 390×844 | low | 24.8 | 33.4 | 66.7 | 83.4 | 100 |
| iPhone 390×844 | medium | 13.6 | 66.7 | 133.3 | 150 | 55 |
| Galaxy 360×800 | low | 21.8 | 50 | 83.3 | 83.4 | 88 |
| Galaxy 360×800 | medium | 13.9 | 66.7 | 133.3 | 266.7 | 56 |
| iPhone 375×667 | low | 29.5 | 33.3 | 50 | 66.7 | 118 |
| iPhone 375×667 | medium | 15.4 | 66.6 | 116.6 | 166.7 | 62 |

## 3. 로딩 시간

| 기기 | 랜딩 DCL(측정) | 랜딩 DCL(nav) | load | 문서 KB | 리소스 수/KB | 랜딩 월드 준비 | 입장→HUD | 입장→월드 준비 | 입장 시점 | 그래픽 티어/모드 | GPU |
|---|---|---|---|---|---|---|---|---|---|---|---|
| PC 1440×900 | 140 | 135 | 788 | 5 | 83/3741 | 3191 | 2073 | 2659 | third | medium/3d | ANGLE (Google, Vulkan 1.3.0 (SwiftShader |
| PC 1920×1080 | 120 | 110 | 377 | 5 | 88/3754 | 2497 | 2894 | 3487 | third | medium/3d | ANGLE (Google, Vulkan 1.3.0 (SwiftShader |
| iPad 768×1024 세로(+가로 회전) | 505 | 477 | 561 | 5 | 87/3405 | 2288 | 1209 | 1592 | third | medium/3d | ANGLE (Google, Vulkan 1.3.0 (SwiftShader |
| iPad Pro 1024×1366 세로(+가로 회전) | 105 | 89 | 322 | 5 | 87/3405 | 2236 | 2216 | 2661 | third | medium/3d | ANGLE (Google, Vulkan 1.3.0 (SwiftShader |
| iPhone 390×844 | 66 | 58 | 202 | 5 | 82/3392 | 2364 | 1443 | 1826 | third | low/3d | ANGLE (Google, Vulkan 1.3.0 (SwiftShader |
| Galaxy 360×800 | 151 | 144 | 250 | 5 | 82/3392 | 2390 | 879 | 1218 | third | low/3d | ANGLE (Google, Vulkan 1.3.0 (SwiftShader |
| iPhone 375×667 | 213 | 202 | 342 | 5 | 82/3392 | 2205 | 1560 | 1916 | third | low/3d | ANGLE (Google, Vulkan 1.3.0 (SwiftShader |

## 기기: PC 1440×900 (pc-1440) · 1440×900 @1x

### 단계

| 단계 | 결과 | ms | 겹침 | 넘침 | 터치<44 | axe | 메모 | 스크린샷 |
|---|---|---|---|---|---|---|---|---|
| landing | ✅ | 4417 | 0 | 3 | 0 | 0 | 월드 준비 3191ms | `pc-1440/01-landing.png` |
| signup | ✅ | 2373 | 0 | 3 | 0 | 0 | 닉네임 vfpc144qh82 · male | `pc-1440/02-signup.png` |
| enter | ✅ | 4477 | 0 | 0 | 0 | 0 | 시점 third · HUD 2073ms · 월드 2659ms · 토스트「오늘 출석 완료 · +10 P」 | `pc-1440/03-enter.png` |
| move | ✅ | 4478 | 0 | 0 | 0 | - | W 키 0.8s → 1.39m | `pc-1440/04-move.png` |
| look | ✅ | 1304 | 0 | 0 | 0 | - | 드래그 90px → 12.9° | `pc-1440/05-look.png` |
| infodesk | ✅ | 9473 | 0 | 0 | 0 | - | NPC 프로필 프리웨이트 트레이너 | `pc-1440/07-infodesk.png` `pc-1440/06-infodesk-profile-프리웨이트트레이너.png` |
| honeyram | ✅ | 799 | 3 | 0 | 0 | 0 | 하니램봇 패널 | `pc-1440/08-honeyram.png` |
| zone-free | ✅ | 13578 | 0 | 0 | 0 | - | 프리웨이트 Zone 도착 3552ms(미니맵 프리웨이트 Zone) · NPC 프로필 프리웨이트 트레이너 | `pc-1440/10-zone-free.png` `pc-1440/09-zone-free-profile-프리웨이트트레이너.png` |
| zone-yoga | ✅ | 19790 | 0 | 0 | 0 | - | 요가·명상 Zone 도착 11673ms(미니맵 요가·명상 Zone) · NPC 프로필 헐크호건 | `pc-1440/12-zone-yoga.png` `pc-1440/11-zone-yoga-profile-헐크호건.png` |
| zone-cardio | ✅ | 11912 | 0 | 0 | 0 | - | 유산소 Zone 도착 3298ms(미니맵 유산소 Zone) · NPC 프로필 하니램봇 | `pc-1440/14-zone-cardio.png` `pc-1440/13-zone-cardio-profile-하니램봇.png` |
| zone-posing | ✅ | 21292 | 0 | 0 | 0 | - | 포징 무대 시연 중(체험 버튼 비활성) · 트레이너 시연 중 | `pc-1440/16-zone-posing.png` `pc-1440/15-zone-posing-entry.png` |
| equipment | ✅ | 13940 | 3 | 0 | 6 | 0 | 기구 정보 → 시연 → 체험 | `pc-1440/19-equipment.png` `pc-1440/17-equipment-info.png` `pc-1440/18-equipment-demo.png` |
| panel-attendance | ✅ | 695 | 3 | 0 | 0 | 0 | 패널「출석」 | `pc-1440/20-panel-attendance.png` |
| panel-meals | ✅ | 774 | 3 | 0 | 0 | 0 | 패널「식단」 | `pc-1440/21-panel-meals.png` |
| panel-workouts | ✅ | 728 | 3 | 0 | 0 | 0 | 패널「운동」 | `pc-1440/22-panel-workouts.png` |
| panel-inquiries | ✅ | 681 | 2 | 0 | 0 | 0 | 패널「문의」 | `pc-1440/23-panel-inquiries.png` |
| settings-hud | ✅ | 596 | 3 | 0 | 0 | 0 | HUD 설정 | `pc-1440/24-settings-hud.png` |
| settings-world | ✅ | 77 | 1 | 0 | 3 | - | 월드 설정(화면 품질·시야각·이동) | `pc-1440/25-settings-world.png` |
| minimap | ✅ | 4 | 0 | 0 | 0 | - | 미니맵 Posing Room · 포징 룸 (29.33, 18.63) | `pc-1440/26-minimap.png` |
| dollhouse | ✅ | 6781 | 0 | 0 | 0 | - | 전체 지도 → 재입장(first) | `pc-1440/28-dollhouse.png` `pc-1440/27-dollhouse-view.png` |
| fps | ✅ | 20462 | - | - | - | - | 자동=자동 (낮음) · low 16.3fps(p95 83.3ms) · medium 6.8fps(p95 283.4ms) · high 4.5fps(p95 633.4ms) | `pc-1440/29-fps.png` |
| resize-1280x720 | ✅ | 1523 | 0 | 0 | 0 | - | 창 1280×720 | `pc-1440/30-resize-1280x720.png` |
| resize-1024x768 | ✅ | 1557 | 0 | 0 | 0 | - | 창 1024×768 | `pc-1440/31-resize-1024x768.png` |
| resize-back | ✅ | 1241 | 0 | 0 | 0 | - | 원래 크기 1440×900 | `pc-1440/32-resize-back.png` |

### ① 겹침 (25쌍, 종류: ui=일반 UI끼리, panel=HUD 패널과, toast=토스트와, dialog=모달과)

| 종류 | A | B | 교차 px² | 작은 쪽 대비 | A rect | B rect | 단계 |
|---|---|---|---|---|---|---|---|
| ui | aside.mg-hud-context.mg-glass「주변 공간 안내」 | section.mgw-settings「화면과 이동 설정」 | 18001 | 0.39 | {"x":1146,"y":611,"w":270,"h":169} | {"x":1110,"y":132,"w":310,"h":546} | settings-world |
| panel | aside.mg-hud-context.mg-glass「주변 공간 안내」 | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | 45575 | 1 | {"x":1146,"y":611,"w":270,"h":169} | {"x":1056,"y":100,"w":360,"h":770} | equipment, equipment-info, equipment-demo |
| dialog | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 35200 | 1 | {"x":480,"y":45,"w":480,"h":810} | {"x":500,"y":720,"w":440,"h":80} | settings-hud |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | 30625 | 0.99 | {"x":92,"y":100,"w":360,"h":770} | {"x":90,"y":160,"w":198,"h":156} | honeyram |
| panel | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 30625 | 0.99 | {"x":92,"y":100,"w":360,"h":760} | {"x":90,"y":160,"w":198,"h":156} | panel-attendance |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 30625 | 0.99 | {"x":92,"y":100,"w":360,"h":770} | {"x":90,"y":160,"w":198,"h":156} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 30625 | 0.99 | {"x":92,"y":100,"w":360,"h":770} | {"x":90,"y":160,"w":198,"h":156} | panel-workouts |
| panel | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 30625 | 0.99 | {"x":92,"y":100,"w":360,"h":505} | {"x":90,"y":160,"w":198,"h":156} | panel-inquiries |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | aside.npc-nearby.npc-panel「근처 트레이너」 | 21154 | 0.98 | {"x":1056,"y":100,"w":360,"h":770} | {"x":1227,"y":140,"w":193,"h":112} | equipment, equipment-info, equipment-demo |
| dialog | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | 13538 | 0.71 | {"x":555,"y":814,"w":330,"h":58} | {"x":480,"y":45,"w":480,"h":810} | settings-hud |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | div.mgw-help「WASD 또는 방향키로 천천히 걸어 보세요.WASD」 | 11434 | 0.76 | {"x":92,"y":100,"w":360,"h":770} | {"x":90,"y":86,"w":245,"h":61} | honeyram |
| panel | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.WASD 이동」 | 11349 | 0.76 | {"x":92,"y":100,"w":360,"h":760} | {"x":90,"y":86,"w":243,"h":61} | panel-attendance |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.WASD 이동」 | 11349 | 0.76 | {"x":92,"y":100,"w":360,"h":770} | {"x":90,"y":86,"w":243,"h":61} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.WASD 이동」 | 11349 | 0.76 | {"x":92,"y":100,"w":360,"h":770} | {"x":90,"y":86,"w":243,"h":61} | panel-workouts |
| panel | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.WASD 이동」 | 11349 | 0.76 | {"x":92,"y":100,"w":360,"h":505} | {"x":90,"y":86,"w":243,"h":61} | panel-inquiries |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | 6672 | 0.54 | {"x":1056,"y":100,"w":360,"h":770} | {"x":1138,"y":80,"w":282,"h":44} | equipment, equipment-info, equipment-demo |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | 5954 | 1 | {"x":652,"y":470,"w":135,"h":44} | {"x":480,"y":71,"w":480,"h":759} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | 5954 | 1 | {"x":652,"y":470,"w":135,"h":44} | {"x":480,"y":147,"w":480,"h":607} | zone-yoga-profile-헐크호건 |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | 5954 | 1 | {"x":652,"y":470,"w":135,"h":44} | {"x":480,"y":87,"w":480,"h":727} | zone-cardio-profile-하니램봇 |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | 5954 | 1 | {"x":652,"y":470,"w":135,"h":44} | {"x":480,"y":45,"w":480,"h":810} | settings-hud |
| dialog | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | 5051 | 0.26 | {"x":555,"y":814,"w":330,"h":58} | {"x":480,"y":71,"w":480,"h":759} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| panel | p.mg-hud-demo-badge「로컬 체험 · 이 브라우저에만 저장」 | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | 1529 | 0.56 | {"x":24,"y":842,"w":153,"h":18} | {"x":92,"y":100,"w":360,"h":770} | honeyram |
| panel | p.mg-hud-demo-badge「로컬 체험 · 이 브라우저에만 저장」 | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 1529 | 0.56 | {"x":24,"y":842,"w":153,"h":18} | {"x":92,"y":100,"w":360,"h":760} | panel-attendance |
| panel | p.mg-hud-demo-badge「로컬 체험 · 이 브라우저에만 저장」 | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 1529 | 0.56 | {"x":24,"y":842,"w":153,"h":18} | {"x":92,"y":100,"w":360,"h":770} | panel-meals |
| panel | p.mg-hud-demo-badge「로컬 체험 · 이 브라우저에만 저장」 | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 1529 | 0.56 | {"x":24,"y":842,"w":153,"h":18} | {"x":92,"y":100,"w":360,"h":770} | panel-workouts |

### ① 화면 밖 넘침 (3) · 가로 스크롤: 없음

- section.mg-entry.mg-glass「당신의 속도로 시작해요처음이어도 괜찮아요.천천히 둘」 rect {"x":40,"y":104,"w":360,"h":1111} 넘침 {"left":0,"top":0,"right":0,"bottom":315} — landing, signup
- section.mg-landing-visual「가상 헬스장 미리보기」 rect {"x":436,"y":104,"w":964,"h":1111} 넘침 {"left":0,"top":0,"right":0,"bottom":315} — landing, signup
- footer.mg-landing-footer「잘하는 것보다, 시작하는 마음.아직은 체험 공간이에」 rect {"x":40,"y":1247,"w":1360,"h":18} 넘침 {"left":0,"top":0,"right":0,"bottom":365} — landing, signup

### ① 터치 타깃 < 44px (8)

- button「입체」 45×38 type=button — equipment, equipment-demo
- button「정면」 45×38 type=button — equipment, equipment-demo
- button「측면」 45×38 type=button — equipment, equipment-demo
- button「단계별」 55×38 type=button — equipment, equipment-demo
- button「0.5×」 48×38 type=button — equipment, equipment-demo
- button「1×」 37×38 type=button — equipment, equipment-demo
- input 272×16 type=range — settings-world
- input 272×20 type=checkbox — settings-world

### ⑥ 레이아웃 맞춤(캔버스·HUD) 불일치 (0)


### ⑤ axe 위반 (0)


### ③ 콘솔·pageerror·네트워크 (오류 0, 경고 4, pageerror 0, 네트워크 0)

- console.warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead. — landing, enter, equipment

### ⑦ 불필요 요소 후보 (중복 이름 0 · /dev 링크 1 · 의심 문구 7 · 개발 표시 0)

- /dev 링크 /dev/ui (a.mg-gallery-link「디자인 둘러보기」) — landing, signup
- 문구「아직은 체험 공간이에요. 함께 채워갈 준비 중입니다.」 footer.mg-landing-footer「잘하는 것보다, 시작하는 마음.아직은 체험 공간이에」 — landing, signup
- 문구「12/30 · 예시」 div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 — enter, move, look, infodesk, infodesk-profile-프리웨이트트레이너, honeyram, zone-free, zone-free-profile-프리웨이트트레이너, zone-yoga, zone-yoga-profile-헐크호건, zone-cardio, zone-cardio-profile-하니램봇, zone-posing, zone-posing-entry, equipment, equipment-info, equipment-demo, panel-attendance, panel-meals, panel-workouts, panel-inquiries, settings-hud, settings-world, minimap, dollhouse, dollhouse-view, resize-1280x720, resize-1024x768, resize-back
- 문구「답변 준비 중(대기열)」 p「답변 준비 중(대기열)」 — honeyram
- 문구「실서비스 안내 예시」 p「실서비스 안내 예시」 — honeyram
- 문구「이력 준비 중」 div.npc-profile「●TRAINER평소엔 장난기 만렙, 수업 시간엔 단」 — zone-yoga-profile-헐크호건
- 문구「8 fps」 span「fps」 — equipment-demo
- 문구「이 브라우저에 저장되는 체험이에요. 외부 AI 서비스나 실제 담당자에게 전송되지 않으니 예시 내용으로 이용해 주세요.」 p「이 브라우저에 저장되는 체험이에요. 외부 AI 서비」 — panel-inquiries

### 이동 기록

- move: 1.39m
- look: 12.9°
- zone-free: 프리웨이트 Zone 도착 3552ms 거리 0.04m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-yoga: 요가·명상 Zone 도착 11673ms 거리 0m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-cardio: 유산소 Zone 도착 3298ms 거리 0m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-posing: Posing Room · 포징 룸 도착 18276ms 거리 0.07m 상태「도착했어요. 주변 기구를 눌러 보세요.」

## 기기: PC 1920×1080 (pc-1920) · 1920×1080 @1x

### 단계

| 단계 | 결과 | ms | 겹침 | 넘침 | 터치<44 | axe | 메모 | 스크린샷 |
|---|---|---|---|---|---|---|---|---|
| landing | ✅ | 3716 | 0 | 3 | 0 | 0 | 월드 준비 2497ms | `pc-1920/01-landing.png` |
| signup | ✅ | 3479 | 0 | 3 | 0 | 0 | 닉네임 vfpc192vrbv · female | `pc-1920/02-signup.png` |
| enter | ✅ | 5304 | 0 | 0 | 0 | 0 | 시점 third · HUD 2894ms · 월드 3487ms · 토스트「오늘 출석 완료 · +10 P」 | `pc-1920/03-enter.png` |
| move | ✅ | 6862 | 0 | 0 | 0 | - | W 키 0.8s → 0.7m | `pc-1920/04-move.png` |
| look | ✅ | 1724 | 5 | 0 | 0 | - | 드래그 90px → 12.9° | `pc-1920/05-look.png` |
| infodesk | ❌ locator.click: Timeout 20000ms exceeded. | 20029 | 5 | 0 | 0 | - |  | `pc-1920/06-infodesk.png` |
| honeyram | ❌ locator.click: Timeout 20000ms exceeded. | 20022 | 5 | 0 | 0 | 0 |  | `pc-1920/07-honeyram.png` |
| zone-free | ✅ | 15312 | 1 | 0 | 0 | - | 프리웨이트 Zone 도착 4616ms(미니맵 프리웨이트 Zone) · NPC 프로필 프리웨이트 트레이너 | `pc-1920/09-zone-free.png` `pc-1920/08-zone-free-profile-프리웨이트트레이너.png` |
| zone-yoga | ✅ | 29579 | 1 | 0 | 0 | - | 요가·명상 Zone 도착 18902ms(미니맵 요가·명상 Zone) · NPC 프로필 헐크호건 | `pc-1920/11-zone-yoga.png` `pc-1920/10-zone-yoga-profile-헐크호건.png` |
| zone-cardio | ✅ | 16318 | 1 | 0 | 0 | - | 유산소 Zone 도착 4341ms(미니맵 유산소 Zone) · NPC 프로필 헐크호건 | `pc-1920/13-zone-cardio.png` `pc-1920/12-zone-cardio-profile-헐크호건.png` |
| zone-posing | ✅ | 39728 | 1 | 0 | 0 | - | Posing Room · 포징 룸 도착 27674ms · 포즈 선택·닫기 | `pc-1920/16-zone-posing.png` `pc-1920/14-zone-posing-entry.png` `pc-1920/15-zone-posing-dialog.png` |
| equipment | ✅ | 16854 | 4 | 0 | 6 | 0 | 기구 정보 → 시연 → 체험 | `pc-1920/19-equipment.png` `pc-1920/17-equipment-info.png` `pc-1920/18-equipment-demo.png` |
| panel-attendance | ✅ | 725 | 3 | 0 | 0 | 0 | 패널「출석」 | `pc-1920/20-panel-attendance.png` |
| panel-meals | ✅ | 726 | 4 | 0 | 0 | 0 | 패널「식단」 | `pc-1920/21-panel-meals.png` |
| panel-workouts | ✅ | 692 | 4 | 0 | 0 | 0 | 패널「운동」 | `pc-1920/22-panel-workouts.png` |
| panel-inquiries | ✅ | 679 | 3 | 0 | 0 | 0 | 패널「문의」 | `pc-1920/23-panel-inquiries.png` |
| settings-hud | ✅ | 608 | 4 | 0 | 0 | 0 | HUD 설정 | `pc-1920/24-settings-hud.png` |
| settings-world | ✅ | 67 | 1 | 0 | 3 | - | 월드 설정(화면 품질·시야각·이동) | `pc-1920/25-settings-world.png` |
| minimap | ✅ | 4 | 1 | 0 | 0 | - | 미니맵 Posing Room · 포징 룸 (29.4, 18.65) | `pc-1920/26-minimap.png` |
| dollhouse | ✅ | 7383 | 1 | 0 | 0 | - | 전체 지도 → 재입장(first) | `pc-1920/28-dollhouse.png` `pc-1920/27-dollhouse-view.png` |
| fps | ✅ | 20486 | - | - | - | - | 자동=자동 (낮음) · low 11.6fps(p95 116.7ms) · medium 5fps(p95 516.7ms) · high 3.5fps(p95 599.9ms) | `pc-1920/29-fps.png` |
| resize-1280x720 | ✅ | 1570 | 1 | 0 | 0 | - | 창 1280×720 | `pc-1920/30-resize-1280x720.png` |
| resize-1024x768 | ✅ | 1527 | 0 | 0 | 0 | - | 창 1024×768 | `pc-1920/31-resize-1024x768.png` |
| resize-back | ✅ | 1237 | 1 | 0 | 0 | - | 원래 크기 1920×1080 | `pc-1920/32-resize-back.png` |

### ① 겹침 (24쌍, 종류: ui=일반 UI끼리, panel=HUD 패널과, toast=토스트와, dialog=모달과)

| 종류 | A | B | 교차 px² | 작은 쪽 대비 | A rect | B rect | 단계 |
|---|---|---|---|---|---|---|---|
| ui | aside.mg-hud-context.mg-glass「주변 공간 안내」 | section.mgw-equipmentCard「선택한 기구」 | 33750 | 0.88 | {"x":1626,"y":791,"w":270,"h":169} | {"x":1620,"y":835,"w":280,"h":137} | look, infodesk, honeyram, zone-free, zone-free-profile-프리웨이트트레이너, zone-yoga, zone-yoga-profile-헐크호건, zone-cardio, zone-cardio-profile-헐크호건, zone-posing, zone-posing-entry, zone-posing-dialog, equipment, equipment-info, equipment-demo, panel-attendance, panel-meals, panel-workouts, panel-inquiries, settings-hud, settings-world, minimap, dollhouse, dollhouse-view, resize-1280x720, resize-back |
| panel | aside.mg-hud-context.mg-glass「주변 공간 안내」 | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | 45575 | 1 | {"x":1626,"y":791,"w":270,"h":169} | {"x":1536,"y":100,"w":360,"h":950} | look, infodesk, honeyram, equipment, equipment-info, equipment-demo |
| dialog | aside.mg-hud-context.mg-glass「주변 공간 안내」 | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 45575 | 1 | {"x":1626,"y":791,"w":270,"h":169} | {"x":1544,"y":16,"w":360,"h":1048} | zone-posing-dialog |
| dialog | section.mgw-equipmentCard「선택한 기구」 | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 38360 | 1 | {"x":1620,"y":835,"w":280,"h":137} | {"x":1544,"y":16,"w":360,"h":1048} | zone-posing-dialog |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | section.mgw-equipmentCard「선택한 기구」 | 37812 | 0.99 | {"x":1536,"y":100,"w":360,"h":950} | {"x":1620,"y":835,"w":280,"h":137} | look, infodesk, honeyram, equipment, equipment-info, equipment-demo |
| dialog | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 35200 | 1 | {"x":720,"y":54,"w":480,"h":972} | {"x":740,"y":900,"w":440,"h":80} | settings-hud |
| panel | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 30625 | 0.99 | {"x":92,"y":100,"w":360,"h":760} | {"x":90,"y":160,"w":198,"h":156} | panel-attendance |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 30625 | 0.99 | {"x":92,"y":100,"w":360,"h":950} | {"x":90,"y":160,"w":198,"h":156} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 30625 | 0.99 | {"x":92,"y":100,"w":360,"h":950} | {"x":90,"y":160,"w":198,"h":156} | panel-workouts |
| panel | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 30625 | 0.99 | {"x":92,"y":100,"w":360,"h":505} | {"x":90,"y":160,"w":198,"h":156} | panel-inquiries |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | aside.npc-nearby.npc-panel「근처 트레이너」 | 22217 | 0.98 | {"x":1536,"y":100,"w":360,"h":950} | {"x":1697,"y":140,"w":203,"h":112} | look, infodesk, honeyram |
| dialog | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 12408 | 1 | {"x":1618,"y":80,"w":282,"h":44} | {"x":1544,"y":16,"w":360,"h":1048} | zone-posing-dialog |
| panel | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.WASD 이동」 | 11349 | 0.76 | {"x":92,"y":100,"w":360,"h":760} | {"x":90,"y":86,"w":243,"h":61} | panel-attendance |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.WASD 이동」 | 11349 | 0.76 | {"x":92,"y":100,"w":360,"h":950} | {"x":90,"y":86,"w":243,"h":61} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.WASD 이동」 | 11349 | 0.76 | {"x":92,"y":100,"w":360,"h":950} | {"x":90,"y":86,"w":243,"h":61} | panel-workouts |
| panel | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.WASD 이동」 | 11349 | 0.76 | {"x":92,"y":100,"w":360,"h":505} | {"x":90,"y":86,"w":243,"h":61} | panel-inquiries |
| dialog | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | 10566 | 0.55 | {"x":795,"y":994,"w":330,"h":58} | {"x":720,"y":54,"w":480,"h":972} | settings-hud |
| dialog | div.mg-hud-tools.mg-glass「공간 설정」 | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 9568 | 1 | {"x":1712,"y":24,"w":184,"h":52} | {"x":1544,"y":16,"w":360,"h":1048} | zone-posing-dialog |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | 6672 | 0.54 | {"x":1536,"y":100,"w":360,"h":950} | {"x":1618,"y":80,"w":282,"h":44} | look, infodesk, honeyram, equipment, equipment-info, equipment-demo |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | 5954 | 1 | {"x":892,"y":560,"w":135,"h":44} | {"x":720,"y":161,"w":480,"h":759} | zone-free-profile-프리웨이트트레이너 |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | 5954 | 1 | {"x":892,"y":560,"w":135,"h":44} | {"x":720,"y":237,"w":480,"h":607} | zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건 |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | 5954 | 1 | {"x":892,"y":560,"w":135,"h":44} | {"x":720,"y":54,"w":480,"h":972} | settings-hud |
| panel | p.mg-hud-demo-badge「로컬 체험 · 이 브라우저에만 저장」 | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 1529 | 0.56 | {"x":24,"y":1022,"w":153,"h":18} | {"x":92,"y":100,"w":360,"h":950} | panel-meals |
| panel | p.mg-hud-demo-badge「로컬 체험 · 이 브라우저에만 저장」 | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 1529 | 0.56 | {"x":24,"y":1022,"w":153,"h":18} | {"x":92,"y":100,"w":360,"h":950} | panel-workouts |

### ① 화면 밖 넘침 (3) · 가로 스크롤: 없음

- section.mg-entry.mg-glass「당신의 속도로 시작해요처음이어도 괜찮아요.천천히 둘」 rect {"x":160,"y":104,"w":360,"h":1111} 넘침 {"left":0,"top":0,"right":0,"bottom":135} — landing, signup
- section.mg-landing-visual「가상 헬스장 미리보기」 rect {"x":556,"y":104,"w":1204,"h":1111} 넘침 {"left":0,"top":0,"right":0,"bottom":135} — landing, signup
- footer.mg-landing-footer「잘하는 것보다, 시작하는 마음.아직은 체험 공간이에」 rect {"x":160,"y":1247,"w":1600,"h":18} 넘침 {"left":0,"top":0,"right":0,"bottom":185} — landing, signup

### ① 터치 타깃 < 44px (15)

- summary「설명 출처」 314×30 — zone-posing-dialog
- a「IFBB Federation Rules — Sect」 242×38 (본문 링크) — zone-posing-dialog
- a「IFBB Rules — Section 16: Men」 283×38 (본문 링크) — zone-posing-dialog
- a「2026 World Natural Bodybuild」 258×38 (본문 링크) — zone-posing-dialog
- a「Official Bodybuilding Rules」 154×15 (본문 링크) — zone-posing-dialog
- a「보디빌딩 규정」 71×15 (본문 링크) — zone-posing-dialog
- a「보디빌딩 심사기준 [BODYBUILDING JUDG」 252×38 (본문 링크) — zone-posing-dialog
- button「입체」 45×38 type=button — equipment, equipment-demo
- button「정면」 45×38 type=button — equipment, equipment-demo
- button「측면」 45×38 type=button — equipment, equipment-demo
- button「단계별」 55×38 type=button — equipment, equipment-demo
- button「0.5×」 48×38 type=button — equipment, equipment-demo
- button「1×」 37×38 type=button — equipment, equipment-demo
- input 272×16 type=range — settings-world
- input 272×20 type=checkbox — settings-world

### ⑥ 레이아웃 맞춤(캔버스·HUD) 불일치 (0)


### ⑤ axe 위반 (0)


### ③ 콘솔·pageerror·네트워크 (오류 0, 경고 4, pageerror 0, 네트워크 0)

- console.warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead. — landing, enter, equipment

### ⑦ 불필요 요소 후보 (중복 이름 1 · /dev 링크 1 · 의심 문구 5 · 개발 표시 0)

- 같은 이름 버튼/링크 2개「기구 정보 닫기」 section.mgw-equipmentCard「선택한 기구」 / div.mg-hud-panel-header「기구 정보」 — look, infodesk, honeyram, equipment, equipment-info, equipment-demo
- /dev 링크 /dev/ui (a.mg-gallery-link「디자인 둘러보기」) — landing, signup
- 문구「아직은 체험 공간이에요. 함께 채워갈 준비 중입니다.」 footer.mg-landing-footer「잘하는 것보다, 시작하는 마음.아직은 체험 공간이에」 — landing, signup
- 문구「12/30 · 예시」 div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 — enter, move, look, infodesk, honeyram, zone-free, zone-free-profile-프리웨이트트레이너, zone-yoga, zone-yoga-profile-헐크호건, zone-cardio, zone-cardio-profile-헐크호건, zone-posing, zone-posing-entry, zone-posing-dialog, equipment, equipment-info, equipment-demo, panel-attendance, panel-meals, panel-workouts, panel-inquiries, settings-hud, settings-world, minimap, dollhouse, dollhouse-view, resize-1280x720, resize-1024x768, resize-back
- 문구「이력 준비 중」 div.npc-profile「●TRAINER평소엔 장난기 만렙, 수업 시간엔 단」 — zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건
- 문구「4 fps」 span「fps」 — equipment-demo
- 문구「이 브라우저에 저장되는 체험이에요. 외부 AI 서비스나 실제 담당자에게 전송되지 않으니 예시 내용으로 이용해 주세요.」 p「이 브라우저에 저장되는 체험이에요. 외부 AI 서비」 — panel-inquiries

### 이동 기록

- move: 0.7m
- look: 12.9°
- zone-free: 프리웨이트 Zone 도착 4616ms 거리 0.07m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-yoga: 요가·명상 Zone 도착 18902ms 거리 0.09m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-cardio: 유산소 Zone 도착 4341ms 거리 0.01m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-posing: Posing Room · 포징 룸 도착 27674ms 거리 0m 상태「도착했어요. 주변 기구를 눌러 보세요.」

## 기기: iPad 768×1024 세로(+가로 회전) (ipad-768) · 768×1024 @2x

### 단계

| 단계 | 결과 | ms | 겹침 | 넘침 | 터치<44 | axe | 메모 | 스크린샷 |
|---|---|---|---|---|---|---|---|---|
| landing | ✅ | 3494 | 0 | 3 | 0 | 0 | 월드 준비 2288ms | `ipad-768/01-landing.png` |
| signup | ✅ | 1110 | 0 | 3 | 0 | 0 | 닉네임 vfipad72zy5 · female | `ipad-768/02-signup.png` |
| enter | ✅ | 3421 | 0 | 0 | 0 | 0 | 시점 third · HUD 1209ms · 월드 1592ms · 토스트「오늘 출석 완료 · +10 P」 | `ipad-768/03-enter.png` |
| move | ✅ | 3131 | 0 | 0 | 0 | - | 조이스틱 0.8s → 1.77m | `ipad-768/04-move.png` |
| look | ✅ | 747 | 0 | 0 | 0 | - | 드래그 90px → 12.9° | `ipad-768/05-look.png` |
| infodesk | ✅ | 7552 | 0 | 0 | 0 | - | NPC 프로필 프리웨이트 트레이너 | `ipad-768/07-infodesk.png` `ipad-768/06-infodesk-profile-프리웨이트트레이너.png` |
| honeyram | ✅ | 1545 | 5 | 0 | 0 | 0 | 하니램봇 패널 | `ipad-768/08-honeyram.png` |
| zone-free | ✅ | 10528 | 0 | 0 | 0 | - | 프리웨이트 Zone 도착 3016ms(미니맵 프리웨이트 Zone) · NPC 프로필 프리웨이트 트레이너 | `ipad-768/10-zone-free.png` `ipad-768/09-zone-free-profile-프리웨이트트레이너.png` |
| zone-yoga | ✅ | 11732 | 0 | 0 | 0 | - | 요가·명상 Zone 도착 10540ms(미니맵 요가·명상 Zone) · 근처 트레이너 카드 없음 | `ipad-768/11-zone-yoga.png` |
| zone-cardio | ✅ | 9724 | 0 | 0 | 0 | - | 유산소 Zone 도착 3051ms(미니맵 유산소 Zone) · NPC 프로필 하니램봇 | `ipad-768/13-zone-cardio.png` `ipad-768/12-zone-cardio-profile-하니램봇.png` |
| zone-posing | ✅ | 22196 | 0 | 0 | 0 | - | Posing Room · 포징 룸 도착 14421ms · 포즈 선택·닫기 | `ipad-768/16-zone-posing.png` `ipad-768/14-zone-posing-entry.png` `ipad-768/15-zone-posing-dialog.png` |
| equipment | ✅ | 16704 | 8 | 0 | 6 | 0 | 기구 정보 → 시연 → 체험 | `ipad-768/19-equipment.png` `ipad-768/17-equipment-info.png` `ipad-768/18-equipment-demo.png` |
| panel-attendance | ✅ | 689 | 6 | 0 | 0 | 0 | 패널「출석」 | `ipad-768/20-panel-attendance.png` |
| panel-meals | ✅ | 723 | 8 | 0 | 0 | 0 | 패널「식단」 | `ipad-768/21-panel-meals.png` |
| panel-workouts | ✅ | 726 | 8 | 0 | 0 | 0 | 패널「운동」 | `ipad-768/22-panel-workouts.png` |
| panel-inquiries | ✅ | 706 | 4 | 0 | 0 | 0 | 패널「문의」 | `ipad-768/23-panel-inquiries.png` |
| settings-hud | ✅ | 588 | 9 | 0 | 0 | 0 | HUD 설정 | `ipad-768/24-settings-hud.png` |
| settings-world | ✅ | 60 | 1 | 0 | 3 | - | 월드 설정(화면 품질·시야각·이동) | `ipad-768/25-settings-world.png` |
| minimap | ✅ | 3 | 0 | 0 | 0 | - | 미니맵 Posing Room · 포징 룸 (29.36, 18.64) | `ipad-768/26-minimap.png` |
| dollhouse | ✅ | 6447 | 1 | 0 | 0 | - | 전체 지도 → 재입장(first) | `ipad-768/28-dollhouse.png` `ipad-768/27-dollhouse-view.png` |
| fps | ✅ | 12790 | - | - | - | - | 자동=자동 (낮음) · low 16.7fps(p95 116.5ms) · medium 8fps(p95 283.4ms) | `ipad-768/29-fps.png` |
| rotate | ✅ | 11362 | 0 | 0 | 0 | - | 가로 1024×768 | `ipad-768/32-rotate.png` `ipad-768/30-rotate-landscape.png` `ipad-768/31-rotate-landscape-menu.png` |
| rotate-back | ✅ | 1527 | 1 | 0 | 0 | - | 세로 복귀 768×1024 | `ipad-768/33-rotate-back.png` |

### ① 겹침 (66쌍, 종류: ui=일반 UI끼리, panel=HUD 패널과, toast=토스트와, dialog=모달과)

| 종류 | A | B | 교차 px² | 작은 쪽 대비 | A rect | B rect | 단계 |
|---|---|---|---|---|---|---|---|
| ui | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | div.mgw-help「어서 오세요. WASD 또는 조이스틱으로 걸어 보세」 | 1287 | 0.06 | {"x":90,"y":160,"w":198,"h":156} | {"x":90,"y":86,"w":278,"h":81} | dollhouse, rotate-back |
| ui | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | section.mgw-settings「화면과 이동 설정」 | 601 | 0.1 | {"x":316,"y":532,"w":135,"h":44} | {"x":438,"y":132,"w":310,"h":546} | settings-world |
| dialog | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 35200 | 1 | {"x":144,"y":51,"w":480,"h":922} | {"x":164,"y":844,"w":440,"h":80} | settings-hud |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | 30938 | 1 | {"x":20,"y":90,"w":360,"h":776} | {"x":90,"y":160,"w":198,"h":156} | honeyram |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 30938 | 1 | {"x":20,"y":90,"w":360,"h":894} | {"x":90,"y":160,"w":198,"h":156} | equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 30938 | 1 | {"x":20,"y":90,"w":360,"h":760} | {"x":90,"y":160,"w":198,"h":156} | panel-attendance |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 30938 | 1 | {"x":20,"y":90,"w":360,"h":894} | {"x":90,"y":160,"w":198,"h":156} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 30938 | 1 | {"x":20,"y":90,"w":360,"h":894} | {"x":90,"y":160,"w":198,"h":156} | panel-workouts |
| panel | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 30938 | 1 | {"x":20,"y":90,"w":360,"h":505} | {"x":90,"y":160,"w":198,"h":156} | panel-inquiries |
| panel | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | 30938 | 1 | {"x":20,"y":90,"w":360,"h":638} | {"x":90,"y":160,"w":198,"h":156} | rotate-landscape-menu |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | 22500 | 0.73 | {"x":144,"y":133,"w":480,"h":759} | {"x":90,"y":160,"w":198,"h":156} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| dialog | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | div.mgw-minimap「미니맵, 현재 유산소 Zone」 | 22500 | 0.73 | {"x":144,"y":149,"w":480,"h":727} | {"x":90,"y":160,"w":198,"h":156} | zone-cardio-profile-하니램봇 |
| dialog | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 22500 | 0.73 | {"x":144,"y":51,"w":480,"h":922} | {"x":90,"y":160,"w":198,"h":156} | settings-hud |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 17280 | 0.49 | {"x":20,"y":90,"w":360,"h":894} | {"x":164,"y":844,"w":440,"h":80} | equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 17280 | 0.49 | {"x":20,"y":90,"w":360,"h":894} | {"x":164,"y":844,"w":440,"h":80} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 17280 | 0.49 | {"x":20,"y":90,"w":360,"h":894} | {"x":164,"y":844,"w":440,"h":80} | panel-workouts |
| panel | nav.mg-hud-rail.mg-glass「내 활동」 | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | 17024 | 1 | {"x":24,"y":105,"w":56,"h":304} | {"x":20,"y":90,"w":360,"h":776} | honeyram |
| panel | nav.mg-hud-rail.mg-glass「내 활동」 | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | 17024 | 1 | {"x":24,"y":105,"w":56,"h":304} | {"x":20,"y":90,"w":360,"h":894} | equipment, equipment-info, equipment-demo |
| panel | nav.mg-hud-rail.mg-glass「내 활동」 | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 17024 | 1 | {"x":24,"y":105,"w":56,"h":304} | {"x":20,"y":90,"w":360,"h":760} | panel-attendance |
| panel | nav.mg-hud-rail.mg-glass「내 활동」 | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 17024 | 1 | {"x":24,"y":105,"w":56,"h":304} | {"x":20,"y":90,"w":360,"h":894} | panel-meals |
| panel | nav.mg-hud-rail.mg-glass「내 활동」 | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 17024 | 1 | {"x":24,"y":105,"w":56,"h":304} | {"x":20,"y":90,"w":360,"h":894} | panel-workouts |
| panel | nav.mg-hud-rail.mg-glass「내 활동」 | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 17024 | 1 | {"x":24,"y":105,"w":56,"h":304} | {"x":20,"y":90,"w":360,"h":505} | panel-inquiries |
| panel | nav.mg-hud-rail.mg-glass「내 활동」 | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 17024 | 1 | {"x":24,"y":105,"w":56,"h":304} | {"x":20,"y":90,"w":360,"h":638} | rotate-landscape-menu |
| panel | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-help「어서 오세요. WASD 또는 조이스틱으로 걸어 보세」 | 16530 | 0.91 | {"x":20,"y":90,"w":360,"h":638} | {"x":90,"y":86,"w":297,"h":61} | rotate-landscape-menu |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | div.mgw-help「조이스틱으로 천천히 걸어 보세요.조이스틱 이동 · 」 | 14833 | 0.93 | {"x":20,"y":90,"w":360,"h":776} | {"x":90,"y":86,"w":260,"h":61} | honeyram |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 14833 | 0.93 | {"x":20,"y":90,"w":360,"h":894} | {"x":90,"y":86,"w":260,"h":61} | equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 14833 | 0.93 | {"x":20,"y":90,"w":360,"h":760} | {"x":90,"y":86,"w":260,"h":61} | panel-attendance |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 14833 | 0.93 | {"x":20,"y":90,"w":360,"h":894} | {"x":90,"y":86,"w":260,"h":61} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 14833 | 0.93 | {"x":20,"y":90,"w":360,"h":894} | {"x":90,"y":86,"w":260,"h":61} | panel-workouts |
| panel | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 14833 | 0.93 | {"x":20,"y":90,"w":360,"h":505} | {"x":90,"y":86,"w":260,"h":61} | panel-inquiries |
| dialog | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 12580 | 0.79 | {"x":144,"y":51,"w":480,"h":922} | {"x":90,"y":86,"w":260,"h":61} | settings-hud |
| dialog | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 12408 | 1 | {"x":466,"y":80,"w":282,"h":44} | {"x":392,"y":16,"w":360,"h":992} | zone-posing-dialog |
| dialog | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | 11489 | 0.6 | {"x":219,"y":938,"w":330,"h":58} | {"x":144,"y":51,"w":480,"h":922} | settings-hud |
| dialog | div.mg-hud-tools.mg-glass「공간 설정」 | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 9568 | 1 | {"x":560,"y":24,"w":184,"h":52} | {"x":392,"y":16,"w":360,"h":992} | zone-posing-dialog |
| dialog | nav.mg-hud-actions.mg-glass「인사와 응원」 | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 9111 | 0.48 | {"x":219,"y":938,"w":330,"h":58} | {"x":392,"y":16,"w":360,"h":992} | zone-posing-dialog |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.mgw-joystickBase | 7744 | 1 | {"x":20,"y":90,"w":360,"h":894} | {"x":21,"y":785,"w":88,"h":88} | equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":20,"y":90,"w":360,"h":894} | {"x":21,"y":785,"w":88,"h":88} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":20,"y":90,"w":360,"h":894} | {"x":21,"y":785,"w":88,"h":88} | panel-workouts |
| panel | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":20,"y":90,"w":360,"h":638} | {"x":21,"y":558,"w":88,"h":88} | rotate-landscape-menu |
| panel | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | 7410 | 0.39 | {"x":219,"y":938,"w":330,"h":58} | {"x":20,"y":90,"w":360,"h":894} | equipment, equipment-info, equipment-demo |
| panel | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 7410 | 0.39 | {"x":219,"y":938,"w":330,"h":58} | {"x":20,"y":90,"w":360,"h":894} | panel-meals |
| panel | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 7410 | 0.39 | {"x":219,"y":938,"w":330,"h":58} | {"x":20,"y":90,"w":360,"h":894} | panel-workouts |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | div.mgw-joystickBase | 7057 | 0.91 | {"x":20,"y":90,"w":360,"h":776} | {"x":21,"y":785,"w":88,"h":88} | honeyram |
| dialog | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | 6952 | 0.56 | {"x":144,"y":51,"w":480,"h":922} | {"x":466,"y":80,"w":282,"h":44} | settings-hud |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | 5954 | 1 | {"x":316,"y":532,"w":135,"h":44} | {"x":144,"y":133,"w":480,"h":759} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | 5954 | 1 | {"x":316,"y":532,"w":135,"h":44} | {"x":144,"y":149,"w":480,"h":727} | zone-cardio-profile-하니램봇 |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | 5954 | 1 | {"x":316,"y":532,"w":135,"h":44} | {"x":144,"y":51,"w":480,"h":922} | settings-hud |
| panel | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 5693 | 0.74 | {"x":20,"y":90,"w":360,"h":760} | {"x":21,"y":785,"w":88,"h":88} | panel-attendance |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-help「조이스틱으로 천천히 걸어 보세요.조이스틱 이동 · 」 | 2949 | 0.19 | {"x":144,"y":133,"w":480,"h":759} | {"x":90,"y":86,"w":260,"h":61} | infodesk-profile-프리웨이트트레이너 |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 2949 | 0.19 | {"x":144,"y":133,"w":480,"h":759} | {"x":90,"y":86,"w":260,"h":61} | zone-free-profile-프리웨이트트레이너 |
| panel | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | 2801 | 0.47 | {"x":316,"y":532,"w":135,"h":44} | {"x":20,"y":90,"w":360,"h":776} | honeyram |
| panel | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | 2801 | 0.47 | {"x":316,"y":532,"w":135,"h":44} | {"x":20,"y":90,"w":360,"h":894} | equipment, equipment-info, equipment-demo |
| panel | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 2801 | 0.47 | {"x":316,"y":532,"w":135,"h":44} | {"x":20,"y":90,"w":360,"h":760} | panel-attendance |
| panel | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 2801 | 0.47 | {"x":316,"y":532,"w":135,"h":44} | {"x":20,"y":90,"w":360,"h":894} | panel-meals |
| panel | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 2801 | 0.47 | {"x":316,"y":532,"w":135,"h":44} | {"x":20,"y":90,"w":360,"h":894} | panel-workouts |
| panel | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 2801 | 0.47 | {"x":316,"y":532,"w":135,"h":44} | {"x":20,"y":90,"w":360,"h":505} | panel-inquiries |
| panel | p.mg-hud-demo-badge「로컬 체험 · 이 브라우저에만 저장」 | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | 2753 | 1 | {"x":24,"y":966,"w":153,"h":18} | {"x":20,"y":90,"w":360,"h":894} | equipment, equipment-info, equipment-demo |
| panel | p.mg-hud-demo-badge「로컬 체험 · 이 브라우저에만 저장」 | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 2753 | 1 | {"x":24,"y":966,"w":153,"h":18} | {"x":20,"y":90,"w":360,"h":894} | panel-meals |
| panel | p.mg-hud-demo-badge「로컬 체험 · 이 브라우저에만 저장」 | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 2753 | 1 | {"x":24,"y":966,"w":153,"h":18} | {"x":20,"y":90,"w":360,"h":894} | panel-workouts |
| panel | p.mg-hud-demo-badge「로컬 체험 · 이 브라우저에만 저장」 | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 2753 | 1 | {"x":24,"y":710,"w":153,"h":18} | {"x":20,"y":90,"w":360,"h":638} | rotate-landscape-menu |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 2625 | 0.44 | {"x":316,"y":532,"w":135,"h":44} | {"x":392,"y":16,"w":360,"h":992} | zone-posing-dialog |
| dialog | div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | 2359 | 0.23 | {"x":24,"y":28,"w":233,"h":44} | {"x":144,"y":51,"w":480,"h":922} | settings-hud |
| dialog | div.mg-hud-tools.mg-glass「공간 설정」 | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | 1587 | 0.17 | {"x":560,"y":24,"w":184,"h":52} | {"x":144,"y":51,"w":480,"h":922} | settings-hud |
| panel | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 1522 | 0.08 | {"x":347,"y":682,"w":330,"h":58} | {"x":20,"y":90,"w":360,"h":638} | rotate-landscape-menu |
| panel | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 1296 | 0.04 | {"x":20,"y":90,"w":360,"h":760} | {"x":164,"y":844,"w":440,"h":80} | panel-attendance |
| dialog | p.mg-hud-demo-badge「로컬 체험 · 이 브라우저에만 저장」 | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | 224 | 0.08 | {"x":24,"y":966,"w":153,"h":18} | {"x":144,"y":51,"w":480,"h":922} | settings-hud |

### ① 화면 밖 넘침 (3) · 가로 스크롤: 없음

- section.mg-entry.mg-glass「당신의 속도로 시작해요처음이어도 괜찮아요.천천히 둘」 rect {"x":24,"y":98,"w":340,"h":1103} 넘침 {"left":0,"top":0,"right":0,"bottom":177} — landing, signup
- section.mg-landing-visual「가상 헬스장 미리보기」 rect {"x":372,"y":98,"w":372,"h":1103} 넘침 {"left":0,"top":0,"right":0,"bottom":177} — landing, signup
- footer.mg-landing-footer「잘하는 것보다, 시작하는 마음.아직은 체험 공간이에」 rect {"x":24,"y":1233,"w":720,"h":18} 넘침 {"left":0,"top":0,"right":0,"bottom":227} — landing, signup

### ① 터치 타깃 < 44px (15)

- summary「설명 출처」 314×30 — zone-posing-dialog
- a「IFBB Federation Rules — Sect」 242×38 (본문 링크) — zone-posing-dialog
- a「IFBB Rules — Section 16: Men」 283×38 (본문 링크) — zone-posing-dialog
- a「2026 World Natural Bodybuild」 258×38 (본문 링크) — zone-posing-dialog
- a「Official Bodybuilding Rules」 154×15 (본문 링크) — zone-posing-dialog
- a「보디빌딩 규정」 71×15 (본문 링크) — zone-posing-dialog
- a「보디빌딩 심사기준 [BODYBUILDING JUDG」 252×38 (본문 링크) — zone-posing-dialog
- button「입체」 45×38 type=button — equipment, equipment-demo
- button「정면」 45×38 type=button — equipment, equipment-demo
- button「측면」 45×38 type=button — equipment, equipment-demo
- button「단계별」 55×38 type=button — equipment, equipment-demo
- button「0.5×」 48×38 type=button — equipment, equipment-demo
- button「1×」 37×38 type=button — equipment, equipment-demo
- input 272×16 type=range — settings-world
- input 272×20 type=checkbox — settings-world

### ⑥ 레이아웃 맞춤(캔버스·HUD) 불일치 (0)


### ⑤ axe 위반 (0)


### ③ 콘솔·pageerror·네트워크 (오류 0, 경고 4, pageerror 0, 네트워크 0)

- console.warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead. — landing, enter, equipment

### ⑦ 불필요 요소 후보 (중복 이름 0 · /dev 링크 1 · 의심 문구 7 · 개발 표시 0)

- /dev 링크 /dev/ui (a.mg-gallery-link「디자인 둘러보기」) — landing, signup
- 문구「아직은 체험 공간이에요. 함께 채워갈 준비 중입니다.」 footer.mg-landing-footer「잘하는 것보다, 시작하는 마음.아직은 체험 공간이에」 — landing, signup
- 문구「12/30 · 예시」 div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 — enter, move, look, infodesk, infodesk-profile-프리웨이트트레이너, honeyram, zone-free, zone-free-profile-프리웨이트트레이너, zone-yoga, zone-cardio, zone-cardio-profile-하니램봇, zone-posing, zone-posing-entry, zone-posing-dialog, equipment, equipment-info, equipment-demo, panel-attendance, panel-meals, panel-workouts, panel-inquiries, settings-hud, settings-world, minimap, dollhouse, dollhouse-view, rotate, rotate-landscape, rotate-landscape-menu, rotate-back
- 문구「답변 준비 중(대기열)」 p「답변 준비 중(대기열)」 — honeyram
- 문구「실서비스 안내 예시」 p「실서비스 안내 예시」 — honeyram
- 문구「7 fps」 span「fps」 — equipment-demo
- 문구「이 브라우저에 저장되는 체험이에요. 외부 AI 서비스나 실제 담당자에게 전송되지 않으니 예시 내용으로 이용해 주세요.」 p「이 브라우저에 저장되는 체험이에요. 외부 AI 서비」 — panel-inquiries
- 문구「이 브라우저에서 가입·출석·기록·문의 흐름을 체험해요. 실제 상담 전달은 연결 전이에요.」 p「이 브라우저에서 가입·출석·기록·문의 흐름을 체험해」 — rotate-landscape-menu

### 이동 기록

- move: 1.77m
- look: 12.9°
- zone-free: 프리웨이트 Zone 도착 3016ms 거리 0.04m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-yoga: 요가·명상 Zone 도착 10540ms 거리 0.04m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-cardio: 유산소 Zone 도착 3051ms 거리 0.08m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-posing: Posing Room · 포징 룸 도착 14421ms 거리 0.04m 상태「도착했어요. 주변 기구를 눌러 보세요.」

## 기기: iPad Pro 1024×1366 세로(+가로 회전) (ipad-1024) · 1024×1366 @2x

### 단계

| 단계 | 결과 | ms | 겹침 | 넘침 | 터치<44 | axe | 메모 | 스크린샷 |
|---|---|---|---|---|---|---|---|---|
| landing | ✅ | 3455 | 0 | 0 | 0 | 0 | 월드 준비 2236ms | `ipad-1024/01-landing.png` |
| signup | ✅ | 1205 | 0 | 0 | 0 | 0 | 닉네임 vfipad1796u · male | `ipad-1024/02-signup.png` |
| enter | ✅ | 4488 | 0 | 0 | 0 | 0 | 시점 third · HUD 2216ms · 월드 2661ms · 토스트「오늘 출석 완료 · +10 P」 | `ipad-1024/03-enter.png` |
| move | ✅ | 3181 | 0 | 0 | 0 | - | 조이스틱 0.8s → 1.59m | `ipad-1024/04-move.png` |
| look | ✅ | 820 | 0 | 0 | 0 | - | 드래그 90px → 12.9° | `ipad-1024/05-look.png` |
| infodesk | ✅ | 7641 | 0 | 0 | 0 | - | NPC 프로필 프리웨이트 트레이너 | `ipad-1024/07-infodesk.png` `ipad-1024/06-infodesk-profile-프리웨이트트레이너.png` |
| honeyram | ✅ | 1524 | 3 | 0 | 0 | 0 | 하니램봇 패널 | `ipad-1024/08-honeyram.png` |
| zone-free | ✅ | 13312 | 0 | 0 | 0 | - | 프리웨이트 Zone 도착 3555ms(미니맵 프리웨이트 Zone) · NPC 프로필 프리웨이트 트레이너 | `ipad-1024/10-zone-free.png` `ipad-1024/09-zone-free-profile-프리웨이트트레이너.png` |
| zone-yoga | ✅ | 21153 | 3 | 0 | 0 | - | 요가·명상 Zone 도착 12066ms(미니맵 요가·명상 Zone) · NPC 프로필 헐크호건 | `ipad-1024/12-zone-yoga.png` `ipad-1024/11-zone-yoga-profile-헐크호건.png` |
| zone-cardio | ✅ | 12467 | 3 | 0 | 0 | - | 유산소 Zone 도착 3305ms(미니맵 유산소 Zone) · NPC 프로필 헐크호건 | `ipad-1024/14-zone-cardio.png` `ipad-1024/13-zone-cardio-profile-헐크호건.png` |
| zone-posing | ✅ | 29444 | 0 | 0 | 0 | - | Posing Room · 포징 룸 도착 19584ms · 포즈 선택·닫기 | `ipad-1024/17-zone-posing.png` `ipad-1024/15-zone-posing-entry.png` `ipad-1024/16-zone-posing-dialog.png` |
| equipment | ✅ | 21723 | 7 | 0 | 6 | 0 | 기구 정보 → 시연 → 체험 | `ipad-1024/20-equipment.png` `ipad-1024/18-equipment-info.png` `ipad-1024/19-equipment-demo.png` |
| panel-attendance | ✅ | 692 | 3 | 0 | 0 | 0 | 패널「출석」 | `ipad-1024/21-panel-attendance.png` |
| panel-meals | ✅ | 752 | 7 | 0 | 0 | 0 | 패널「식단」 | `ipad-1024/22-panel-meals.png` |
| panel-workouts | ✅ | 694 | 7 | 0 | 0 | 0 | 패널「운동」 | `ipad-1024/23-panel-workouts.png` |
| panel-inquiries | ✅ | 697 | 3 | 0 | 0 | 0 | 패널「문의」 | `ipad-1024/24-panel-inquiries.png` |
| settings-hud | ✅ | 601 | 2 | 0 | 0 | 0 | HUD 설정 | `ipad-1024/25-settings-hud.png` |
| settings-world | ✅ | 64 | 0 | 0 | 3 | - | 월드 설정(화면 품질·시야각·이동) | `ipad-1024/26-settings-world.png` |
| minimap | ✅ | 3 | 0 | 0 | 0 | - | 미니맵 Posing Room · 포징 룸 (29.38, 18.64) | `ipad-1024/27-minimap.png` |
| dollhouse | ✅ | 6721 | 0 | 0 | 0 | - | 전체 지도 → 재입장(first) | `ipad-1024/29-dollhouse.png` `ipad-1024/28-dollhouse-view.png` |
| fps | ✅ | 12813 | - | - | - | - | 자동=자동 (낮음) · low 16.9fps(p95 100ms) · medium 6.9fps(p95 300ms) | `ipad-1024/30-fps.png` |
| rotate | ✅ | 8785 | 0 | 0 | 0 | - | 가로 1366×1024 | `ipad-1024/33-rotate.png` `ipad-1024/31-rotate-landscape.png` `ipad-1024/32-rotate-landscape-menu.png` |
| rotate-back | ✅ | 1515 | 0 | 0 | 0 | - | 세로 복귀 1024×1366 | `ipad-1024/34-rotate-back.png` |

### ① 겹침 (47쌍, 종류: ui=일반 UI끼리, panel=HUD 패널과, toast=토스트와, dialog=모달과)

| 종류 | A | B | 교차 px² | 작은 쪽 대비 | A rect | B rect | 단계 |
|---|---|---|---|---|---|---|---|
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | 30938 | 1 | {"x":20,"y":90,"w":360,"h":776} | {"x":90,"y":160,"w":198,"h":156} | honeyram |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 30938 | 1 | {"x":20,"y":90,"w":360,"h":1236} | {"x":90,"y":160,"w":198,"h":156} | equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 30938 | 1 | {"x":20,"y":90,"w":360,"h":760} | {"x":90,"y":160,"w":198,"h":156} | panel-attendance |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 30938 | 1 | {"x":20,"y":90,"w":360,"h":1236} | {"x":90,"y":160,"w":198,"h":156} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 30938 | 1 | {"x":20,"y":90,"w":360,"h":1236} | {"x":90,"y":160,"w":198,"h":156} | panel-workouts |
| panel | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 30938 | 1 | {"x":20,"y":90,"w":360,"h":505} | {"x":90,"y":160,"w":198,"h":156} | panel-inquiries |
| panel | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | 30625 | 0.99 | {"x":92,"y":100,"w":360,"h":758} | {"x":90,"y":160,"w":198,"h":156} | rotate-landscape-menu |
| panel | nav.mg-hud-rail.mg-glass「내 활동」 | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | 17024 | 1 | {"x":24,"y":105,"w":56,"h":304} | {"x":20,"y":90,"w":360,"h":776} | honeyram |
| panel | nav.mg-hud-rail.mg-glass「내 활동」 | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | 17024 | 1 | {"x":24,"y":105,"w":56,"h":304} | {"x":20,"y":90,"w":360,"h":1236} | equipment, equipment-info, equipment-demo |
| panel | nav.mg-hud-rail.mg-glass「내 활동」 | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 17024 | 1 | {"x":24,"y":105,"w":56,"h":304} | {"x":20,"y":90,"w":360,"h":760} | panel-attendance |
| panel | nav.mg-hud-rail.mg-glass「내 활동」 | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 17024 | 1 | {"x":24,"y":105,"w":56,"h":304} | {"x":20,"y":90,"w":360,"h":1236} | panel-meals |
| panel | nav.mg-hud-rail.mg-glass「내 활동」 | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 17024 | 1 | {"x":24,"y":105,"w":56,"h":304} | {"x":20,"y":90,"w":360,"h":1236} | panel-workouts |
| panel | nav.mg-hud-rail.mg-glass「내 활동」 | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 17024 | 1 | {"x":24,"y":105,"w":56,"h":304} | {"x":20,"y":90,"w":360,"h":505} | panel-inquiries |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | div.mgw-help「조이스틱으로 천천히 걸어 보세요.조이스틱 이동 · 」 | 14833 | 0.93 | {"x":20,"y":90,"w":360,"h":776} | {"x":90,"y":86,"w":260,"h":61} | honeyram |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 14833 | 0.93 | {"x":20,"y":90,"w":360,"h":1236} | {"x":90,"y":86,"w":260,"h":61} | equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 14833 | 0.93 | {"x":20,"y":90,"w":360,"h":760} | {"x":90,"y":86,"w":260,"h":61} | panel-attendance |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 14833 | 0.93 | {"x":20,"y":90,"w":360,"h":1236} | {"x":90,"y":86,"w":260,"h":61} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 14833 | 0.93 | {"x":20,"y":90,"w":360,"h":1236} | {"x":90,"y":86,"w":260,"h":61} | panel-workouts |
| panel | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 14833 | 0.93 | {"x":20,"y":90,"w":360,"h":505} | {"x":90,"y":86,"w":260,"h":61} | panel-inquiries |
| panel | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-help「어서 오세요. WASD 또는 조이스틱으로 걸어 보세」 | 13854 | 0.77 | {"x":92,"y":100,"w":360,"h":758} | {"x":90,"y":86,"w":297,"h":61} | rotate-landscape-menu |
| dialog | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 12408 | 1 | {"x":722,"y":80,"w":282,"h":44} | {"x":648,"y":16,"w":360,"h":1175} | zone-posing-dialog |
| dialog | div.mg-hud-tools.mg-glass「공간 설정」 | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 9568 | 1 | {"x":816,"y":24,"w":184,"h":52} | {"x":648,"y":16,"w":360,"h":1175} | zone-posing-dialog |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.mgw-joystickBase | 7744 | 1 | {"x":20,"y":90,"w":360,"h":1236} | {"x":21,"y":1089,"w":88,"h":88} | equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":20,"y":90,"w":360,"h":1236} | {"x":21,"y":1089,"w":88,"h":88} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":20,"y":90,"w":360,"h":1236} | {"x":21,"y":1089,"w":88,"h":88} | panel-workouts |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 7040 | 0.2 | {"x":20,"y":90,"w":360,"h":1236} | {"x":292,"y":1186,"w":440,"h":80} | equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 7040 | 0.2 | {"x":20,"y":90,"w":360,"h":1236} | {"x":292,"y":1186,"w":440,"h":80} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 7040 | 0.2 | {"x":20,"y":90,"w":360,"h":1236} | {"x":292,"y":1186,"w":440,"h":80} | panel-workouts |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | 5954 | 1 | {"x":444,"y":703,"w":135,"h":44} | {"x":272,"y":304,"w":480,"h":759} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | 5954 | 1 | {"x":444,"y":703,"w":135,"h":44} | {"x":272,"y":380,"w":480,"h":607} | zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건 |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | 5954 | 1 | {"x":444,"y":703,"w":135,"h":44} | {"x":272,"y":187,"w":480,"h":991} | settings-hud |
| toast | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | div.npc-toast「헐크호건의 3분 호흡 클래스가 곧 시작돼요참여하기」 | 3616 | 0.23 | {"x":90,"y":86,"w":260,"h":61} | {"x":282,"y":94,"w":460,"h":82} | zone-yoga, zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건 |
| toast | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | div.npc-toast「헐크호건의 3분 호흡 클래스 진행 중따라 하기」 | 3616 | 0.23 | {"x":90,"y":86,"w":260,"h":61} | {"x":282,"y":94,"w":460,"h":82} | zone-cardio |
| panel | p.mg-hud-demo-badge「로컬 체험 · 이 브라우저에만 저장」 | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | 2753 | 1 | {"x":24,"y":1308,"w":153,"h":18} | {"x":20,"y":90,"w":360,"h":1236} | equipment, equipment-info, equipment-demo |
| panel | p.mg-hud-demo-badge「로컬 체험 · 이 브라우저에만 저장」 | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 2753 | 1 | {"x":24,"y":1308,"w":153,"h":18} | {"x":20,"y":90,"w":360,"h":1236} | panel-meals |
| panel | p.mg-hud-demo-badge「로컬 체험 · 이 브라우저에만 저장」 | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 2753 | 1 | {"x":24,"y":1308,"w":153,"h":18} | {"x":20,"y":90,"w":360,"h":1236} | panel-workouts |
| dialog | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 2063 | 0.07 | {"x":272,"y":187,"w":480,"h":991} | {"x":90,"y":160,"w":198,"h":156} | settings-hud |
| panel | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | 1522 | 0.08 | {"x":347,"y":1280,"w":330,"h":58} | {"x":20,"y":90,"w":360,"h":1236} | equipment, equipment-info, equipment-demo |
| panel | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 1522 | 0.08 | {"x":347,"y":1280,"w":330,"h":58} | {"x":20,"y":90,"w":360,"h":1236} | panel-meals |
| panel | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 1522 | 0.08 | {"x":347,"y":1280,"w":330,"h":58} | {"x":20,"y":90,"w":360,"h":1236} | panel-workouts |
| panel | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 1236 | 0.16 | {"x":92,"y":100,"w":360,"h":758} | {"x":21,"y":785,"w":88,"h":88} | rotate-landscape-menu |
| toast | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | div.npc-toast「헐크호건의 3분 호흡 클래스가 곧 시작돼요참여하기」 | 600 | 0.05 | {"x":722,"y":80,"w":282,"h":44} | {"x":282,"y":94,"w":460,"h":82} | zone-yoga, zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건 |
| toast | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | div.npc-toast「헐크호건의 3분 호흡 클래스 진행 중따라 하기」 | 600 | 0.05 | {"x":722,"y":80,"w":282,"h":44} | {"x":282,"y":94,"w":460,"h":82} | zone-cardio |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | 201 | 0.01 | {"x":272,"y":304,"w":480,"h":759} | {"x":90,"y":160,"w":198,"h":156} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| toast | div.mgw-minimap「미니맵, 현재 요가·명상 Zone」 | div.npc-toast「헐크호건의 3분 호흡 클래스가 곧 시작돼요참여하기」 | 96 | 0 | {"x":90,"y":160,"w":198,"h":156} | {"x":282,"y":94,"w":460,"h":82} | zone-yoga, zone-yoga-profile-헐크호건 |
| toast | div.mgw-minimap「미니맵, 현재 유산소 Zone」 | div.npc-toast「헐크호건의 3분 호흡 클래스 진행 중따라 하기」 | 96 | 0 | {"x":90,"y":160,"w":198,"h":156} | {"x":282,"y":94,"w":460,"h":82} | zone-cardio |
| toast | div.mgw-minimap「미니맵, 현재 유산소 Zone」 | div.npc-toast「헐크호건의 3분 호흡 클래스가 곧 시작돼요참여하기」 | 96 | 0 | {"x":90,"y":160,"w":198,"h":156} | {"x":282,"y":94,"w":460,"h":82} | zone-cardio-profile-헐크호건 |

### ① 화면 밖 넘침 (0) · 가로 스크롤: 없음


### ① 터치 타깃 < 44px (15)

- summary「설명 출처」 314×30 — zone-posing-dialog
- a「IFBB Federation Rules — Sect」 242×38 (본문 링크) — zone-posing-dialog
- a「IFBB Rules — Section 16: Men」 283×38 (본문 링크) — zone-posing-dialog
- a「2026 World Natural Bodybuild」 258×38 (본문 링크) — zone-posing-dialog
- a「Official Bodybuilding Rules」 154×15 (본문 링크) — zone-posing-dialog
- a「보디빌딩 규정」 71×15 (본문 링크) — zone-posing-dialog
- a「보디빌딩 심사기준 [BODYBUILDING JUDG」 252×38 (본문 링크) — zone-posing-dialog
- button「입체」 45×38 type=button — equipment, equipment-demo
- button「정면」 45×38 type=button — equipment, equipment-demo
- button「측면」 45×38 type=button — equipment, equipment-demo
- button「단계별」 55×38 type=button — equipment, equipment-demo
- button「0.5×」 48×38 type=button — equipment, equipment-demo
- button「1×」 37×38 type=button — equipment, equipment-demo
- input 272×16 type=range — settings-world
- input 272×20 type=checkbox — settings-world

### ⑥ 레이아웃 맞춤(캔버스·HUD) 불일치 (0)


### ⑤ axe 위반 (0)


### ③ 콘솔·pageerror·네트워크 (오류 0, 경고 4, pageerror 0, 네트워크 0)

- console.warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead. — landing, enter, equipment

### ⑦ 불필요 요소 후보 (중복 이름 1 · /dev 링크 1 · 의심 문구 8 · 개발 표시 0)

- 같은 이름 버튼/링크 2개「하니램봇 안내」 aside.mg-hud-context.mg-glass「주변 공간 안내」 / div「vfipad1796u님의 MIND GYM나의 성장L」 — rotate-landscape-menu
- /dev 링크 /dev/ui (a.mg-gallery-link「디자인 둘러보기」) — landing, signup
- 문구「아직은 체험 공간이에요. 함께 채워갈 준비 중입니다.」 footer.mg-landing-footer「잘하는 것보다, 시작하는 마음.아직은 체험 공간이에」 — landing, signup
- 문구「12/30 · 예시」 div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 — enter, move, look, infodesk, infodesk-profile-프리웨이트트레이너, honeyram, zone-free, zone-free-profile-프리웨이트트레이너, zone-yoga, zone-yoga-profile-헐크호건, zone-cardio, zone-cardio-profile-헐크호건, zone-posing, zone-posing-entry, zone-posing-dialog, equipment, equipment-info, equipment-demo, panel-attendance, panel-meals, panel-workouts, panel-inquiries, settings-hud, settings-world, minimap, dollhouse, dollhouse-view, rotate, rotate-landscape, rotate-landscape-menu, rotate-back
- 문구「답변 준비 중(대기열)」 p「답변 준비 중(대기열)」 — honeyram
- 문구「실서비스 안내 예시」 p「실서비스 안내 예시」 — honeyram
- 문구「이력 준비 중」 div.npc-profile「●TRAINER평소엔 장난기 만렙, 수업 시간엔 단」 — zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건
- 문구「5 fps」 span「fps」 — equipment-demo
- 문구「이 브라우저에 저장되는 체험이에요. 외부 AI 서비스나 실제 담당자에게 전송되지 않으니 예시 내용으로 이용해 주세요.」 p「이 브라우저에 저장되는 체험이에요. 외부 AI 서비」 — panel-inquiries
- 문구「이 브라우저에서 가입·출석·기록·문의 흐름을 체험해요. 실제 상담 전달은 연결 전이에요.」 p「이 브라우저에서 가입·출석·기록·문의 흐름을 체험해」 — rotate-landscape-menu

### 이동 기록

- move: 1.59m
- look: 12.9°
- zone-free: 프리웨이트 Zone 도착 3555ms 거리 0.07m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-yoga: 요가·명상 Zone 도착 12066ms 거리 0.04m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-cardio: 유산소 Zone 도착 3305ms 거리 0.08m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-posing: Posing Room · 포징 룸 도착 19584ms 거리 0.02m 상태「도착했어요. 주변 기구를 눌러 보세요.」

## 기기: iPhone 390×844 (iphone-390) · 390×844 @3x

### 단계

| 단계 | 결과 | ms | 겹침 | 넘침 | 터치<44 | axe | 메모 | 스크린샷 |
|---|---|---|---|---|---|---|---|---|
| landing | ✅ | 3574 | 0 | 2 | 0 | 0 | 월드 준비 2364ms | `iphone-390/01-landing.png` |
| signup | ✅ | 885 | 0 | 4 | 0 | 0 | 닉네임 vfiphoncj2u · female | `iphone-390/02-signup.png` |
| enter | ✅ | 3647 | 3 | 0 | 0 | 0 | 시점 third · HUD 1443ms · 월드 1826ms · 토스트「오늘 출석 완료 · +10 P」 | `iphone-390/03-enter.png` |
| move | ✅ | 1989 | 2 | 0 | 0 | - | 조이스틱 0.8s → 2.06m | `iphone-390/04-move.png` |
| look | ❌ 시점 회전 0° (2° 미만) | 540 | 2 | 0 | 0 | - |  | `iphone-390/05-look.png` |
| infodesk | ✅ | 3921 | 2 | 0 | 0 | - | NPC 프로필 프리웨이트 트레이너 | `iphone-390/07-infodesk.png` `iphone-390/06-infodesk-profile-프리웨이트트레이너.png` |
| honeyram | ✅ | 1691 | 8 | 0 | 0 | 0 | 하니램봇 패널 | `iphone-390/08-honeyram.png` |
| zone-free | ✅ | 6728 | 1 | 0 | 0 | - | 프리웨이트 Zone 도착 2273ms(미니맵 프리웨이트 Zone) · NPC 프로필 프리웨이트 트레이너 | `iphone-390/10-zone-free.png` `iphone-390/09-zone-free-profile-프리웨이트트레이너.png` |
| zone-yoga | ✅ | 8452 | 1 | 0 | 0 | - | 요가·명상 Zone 도착 7418ms(미니맵 요가·명상 Zone) · 근처 트레이너 카드 없음 | `iphone-390/11-zone-yoga.png` |
| zone-cardio | ✅ | 7942 | 1 | 0 | 0 | - | 유산소 Zone 도착 2524ms(미니맵 유산소 Zone) · NPC 프로필 하니램봇 | `iphone-390/13-zone-cardio.png` `iphone-390/12-zone-cardio-profile-하니램봇.png` |
| zone-posing | ❌ locator.waitFor: Timeout 10000ms exceeded. | 22505 | 3 | 0 | 0 | - |  | `iphone-390/15-zone-posing.png` `iphone-390/14-zone-posing-entry.png` |
| equipment | ✅ | 12950 | 9 | 0 | 6 | 0 | 기구 정보 → 시연 → 체험 | `iphone-390/18-equipment.png` `iphone-390/16-equipment-info.png` `iphone-390/17-equipment-demo.png` |
| panel-attendance | ✅ | 708 | 9 | 0 | 0 | 0 | 패널「출석」 | `iphone-390/19-panel-attendance.png` |
| panel-meals | ✅ | 777 | 9 | 0 | 0 | 0 | 패널「식단」 | `iphone-390/20-panel-meals.png` |
| panel-workouts | ✅ | 759 | 9 | 0 | 0 | 0 | 패널「운동」 | `iphone-390/21-panel-workouts.png` |
| panel-inquiries | ✅ | 705 | 9 | 0 | 0 | 0 | 패널「문의」 | `iphone-390/22-panel-inquiries.png` |
| settings-hud | ✅ | 581 | 13 | 0 | 0 | 0 | HUD 설정 | `iphone-390/23-settings-hud.png` |
| settings-world | ✅ | 82 | 9 | 0 | 3 | - | 월드 설정(화면 품질·시야각·이동) | `iphone-390/24-settings-world.png` |
| minimap | ✅ | 4 | 10 | 0 | 3 | - | 미니맵 Posing Room · 포징 룸 (29.35, 18.63) | `iphone-390/25-minimap.png` |
| dollhouse | ❌ locator.click: Timeout 20000ms exceeded. | 20006 | 10 | 0 | 3 | - |  | `iphone-390/26-dollhouse.png` |
| fps | ❌ locator.click: Timeout 20000ms exceeded. | 32314 | - | - | - | - |  | `iphone-390/27-fps.png` |
| rotate | ✅ | 8090 | 4 | 5 | 3 | - | 가로 844×390 | `iphone-390/30-rotate.png` `iphone-390/28-rotate-landscape.png` `iphone-390/29-rotate-landscape-menu.png` |
| rotate-back | ✅ | 1537 | 10 | 0 | 3 | - | 세로 복귀 390×844 | `iphone-390/31-rotate-back.png` |

### ① 겹침 (86쌍, 종류: ui=일반 UI끼리, panel=HUD 패널과, toast=토스트와, dialog=모달과)

| 종류 | A | B | 교차 px² | 작은 쪽 대비 | A rect | B rect | 단계 |
|---|---|---|---|---|---|---|---|
| ui | section.mgw-settings「화면과 이동 설정」 | aside.npc-nearby.npc-panel「근처 트레이너」 | 20135 | 0.96 | {"x":60,"y":132,"w":310,"h":546} | {"x":198,"y":250,"w":180,"h":117} | minimap, dollhouse, rotate, rotate-landscape, rotate-landscape-menu, rotate-back |
| ui | section.mgw-settings「화면과 이동 설정」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 16856 | 0.6 | {"x":60,"y":132,"w":310,"h":546} | {"x":16,"y":624,"w":359,"h":79} | settings-world, minimap, dollhouse, rotate, rotate-landscape, rotate-landscape-menu, rotate-back |
| ui | section.mgw-settings「화면과 이동 설정」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 10051 | 0.79 | {"x":60,"y":132,"w":310,"h":546} | {"x":12,"y":178,"w":227,"h":56} | settings-world, minimap, dollhouse, rotate-back |
| ui | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | section.mgw-settings「화면과 이동 설정」 | 9491 | 0.61 | {"x":12,"y":252,"w":124,"h":125} | {"x":60,"y":132,"w":310,"h":546} | settings-world, minimap, dollhouse, rotate-back |
| ui | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | section.mgw-settings「화면과 이동 설정」 | 8564 | 0.83 | {"x":145,"y":126,"w":235,"h":44} | {"x":60,"y":132,"w":310,"h":546} | settings-world, minimap, dollhouse, rotate-back |
| ui | div.mgw-joystickBase | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 6735 | 0.87 | {"x":21,"y":625,"w":88,"h":88} | {"x":16,"y":624,"w":359,"h":79} | zone-posing, zone-posing-entry, equipment, equipment-info, equipment-demo, panel-attendance, panel-meals, panel-workouts, panel-inquiries, settings-hud, settings-world, minimap, dollhouse, rotate-back |
| ui | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | section.mgw-settings「화면과 이동 설정」 | 5679 | 1 | {"x":130,"y":415,"w":129,"h":44} | {"x":60,"y":132,"w":310,"h":546} | settings-world, minimap, dollhouse, rotate-back |
| ui | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 5012 | 0.21 | {"x":16,"y":688,"w":358,"h":66} | {"x":16,"y":624,"w":359,"h":79} | zone-posing, zone-posing-entry, equipment, equipment-info, equipment-demo, panel-attendance, panel-meals, panel-workouts, panel-inquiries, settings-hud, settings-world, minimap, dollhouse, rotate-back |
| ui | nav.mg-hud-rail.mg-glass「내 활동」 | div.mgw-joystickBase | 4928 | 0.64 | {"x":24,"y":92,"w":56,"h":304} | {"x":21,"y":307,"w":88,"h":88} | rotate, rotate-landscape, rotate-landscape-menu |
| ui | nav.mg-hud-actions.mg-glass「인사와 응원」 | section.mgw-settings「화면과 이동 설정」 | 4239 | 0.22 | {"x":257,"y":401,"w":330,"h":58} | {"x":514,"y":119,"w":310,"h":350} | rotate, rotate-landscape, rotate-landscape-menu |
| ui | section.mgw-settings「화면과 이동 설정」 | div.mgw-joystickBase | 2568 | 0.33 | {"x":60,"y":132,"w":310,"h":546} | {"x":21,"y":625,"w":88,"h":88} | settings-world, minimap, dollhouse, rotate-back |
| ui | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mgw-joystickBase | 2241 | 0.29 | {"x":16,"y":688,"w":358,"h":66} | {"x":21,"y":625,"w":88,"h":88} | enter, move, look, infodesk, infodesk-profile-프리웨이트트레이너, honeyram, zone-free, zone-free-profile-프리웨이트트레이너, zone-yoga, zone-cardio, zone-cardio-profile-하니램봇, zone-posing, zone-posing-entry, equipment, equipment-info, equipment-demo, panel-attendance, panel-meals, panel-workouts, panel-inquiries, settings-hud, settings-world, minimap, dollhouse, rotate-back |
| ui | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | aside.npc-nearby.npc-panel「근처 트레이너」 | 270 | 0.05 | {"x":130,"y":415,"w":129,"h":44} | {"x":198,"y":250,"w":180,"h":169} | move, look, infodesk, honeyram |
| panel | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 30938 | 1 | {"x":20,"y":90,"w":360,"h":260} | {"x":90,"y":147,"w":198,"h":156} | rotate-landscape-menu |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 28166 | 1 | {"x":0,"y":338,"w":390,"h":506} | {"x":16,"y":624,"w":359,"h":79} | equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 28166 | 1 | {"x":0,"y":338,"w":390,"h":506} | {"x":16,"y":624,"w":359,"h":79} | panel-attendance |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 28166 | 1 | {"x":0,"y":338,"w":390,"h":506} | {"x":16,"y":624,"w":359,"h":79} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 28166 | 1 | {"x":0,"y":338,"w":390,"h":506} | {"x":16,"y":624,"w":359,"h":79} | panel-workouts |
| panel | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 28166 | 1 | {"x":0,"y":338,"w":390,"h":506} | {"x":16,"y":624,"w":359,"h":79} | panel-inquiries |
| dialog | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 28103 | 1 | {"x":16,"y":42,"w":358,"h":760} | {"x":16,"y":624,"w":359,"h":79} | settings-hud |
| panel | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | 27300 | 1 | {"x":0,"y":774,"w":390,"h":70} | {"x":0,"y":338,"w":390,"h":506} | honeyram |
| panel | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | 27300 | 1 | {"x":0,"y":774,"w":390,"h":70} | {"x":0,"y":338,"w":390,"h":506} | equipment, equipment-info, equipment-demo |
| panel | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 27300 | 1 | {"x":0,"y":774,"w":390,"h":70} | {"x":0,"y":338,"w":390,"h":506} | panel-attendance |
| panel | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 27300 | 1 | {"x":0,"y":774,"w":390,"h":70} | {"x":0,"y":338,"w":390,"h":506} | panel-meals |
| panel | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 27300 | 1 | {"x":0,"y":774,"w":390,"h":70} | {"x":0,"y":338,"w":390,"h":506} | panel-workouts |
| panel | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 27300 | 1 | {"x":0,"y":774,"w":390,"h":70} | {"x":0,"y":338,"w":390,"h":506} | panel-inquiries |
| dialog | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | 23628 | 1 | {"x":16,"y":688,"w":358,"h":66} | {"x":16,"y":42,"w":358,"h":760} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| panel | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | 23628 | 1 | {"x":16,"y":688,"w":358,"h":66} | {"x":0,"y":338,"w":390,"h":506} | honeyram |
| dialog | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | 23628 | 1 | {"x":16,"y":688,"w":358,"h":66} | {"x":16,"y":51,"w":358,"h":743} | zone-cardio-profile-하니램봇 |
| panel | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | 23628 | 1 | {"x":16,"y":688,"w":358,"h":66} | {"x":0,"y":338,"w":390,"h":506} | equipment, equipment-info, equipment-demo |
| panel | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 23628 | 1 | {"x":16,"y":688,"w":358,"h":66} | {"x":0,"y":338,"w":390,"h":506} | panel-attendance |
| panel | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 23628 | 1 | {"x":16,"y":688,"w":358,"h":66} | {"x":0,"y":338,"w":390,"h":506} | panel-meals |
| panel | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 23628 | 1 | {"x":16,"y":688,"w":358,"h":66} | {"x":0,"y":338,"w":390,"h":506} | panel-workouts |
| panel | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 23628 | 1 | {"x":16,"y":688,"w":358,"h":66} | {"x":0,"y":338,"w":390,"h":506} | panel-inquiries |
| dialog | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | 23628 | 1 | {"x":16,"y":688,"w":358,"h":66} | {"x":16,"y":42,"w":358,"h":760} | settings-hud |
| dialog | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 14985 | 0.97 | {"x":16,"y":42,"w":358,"h":760} | {"x":12,"y":252,"w":124,"h":125} | settings-hud |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | aside.npc-nearby.npc-panel「근처 트레이너」 | 14662 | 0.48 | {"x":0,"y":338,"w":390,"h":506} | {"x":198,"y":250,"w":180,"h":169} | honeyram |
| panel | nav.mg-hud-rail.mg-glass「내 활동」 | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 14448 | 0.85 | {"x":24,"y":92,"w":56,"h":304} | {"x":20,"y":90,"w":360,"h":260} | rotate-landscape-menu |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | 13005 | 0.97 | {"x":16,"y":42,"w":358,"h":760} | {"x":12,"y":252,"w":124,"h":108} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| dialog | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | div.mgw-minimap「미니맵, 현재 유산소 Zone」 | 13005 | 0.97 | {"x":16,"y":51,"w":358,"h":743} | {"x":12,"y":252,"w":124,"h":108} | zone-cardio-profile-하니램봇 |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-help「조이스틱으로 천천히 걸어 보세요.조이스틱 이동 · 」 | 12515 | 0.98 | {"x":16,"y":42,"w":358,"h":760} | {"x":12,"y":178,"w":227,"h":56} | infodesk-profile-프리웨이트트레이너 |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 12515 | 0.98 | {"x":16,"y":42,"w":358,"h":760} | {"x":12,"y":178,"w":227,"h":56} | zone-free-profile-프리웨이트트레이너 |
| dialog | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 12515 | 0.98 | {"x":16,"y":51,"w":358,"h":743} | {"x":12,"y":178,"w":227,"h":56} | zone-cardio-profile-하니램봇 |
| dialog | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 12515 | 0.98 | {"x":16,"y":42,"w":358,"h":760} | {"x":12,"y":178,"w":227,"h":56} | settings-hud |
| panel | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 11450 | 0.72 | {"x":20,"y":90,"w":360,"h":260} | {"x":90,"y":73,"w":260,"h":61} | rotate-landscape-menu |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | 10092 | 0.97 | {"x":16,"y":42,"w":358,"h":760} | {"x":145,"y":126,"w":235,"h":44} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| dialog | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | 10092 | 0.97 | {"x":16,"y":51,"w":358,"h":743} | {"x":145,"y":126,"w":235,"h":44} | zone-cardio-profile-하니램봇 |
| dialog | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | 10092 | 0.97 | {"x":16,"y":42,"w":358,"h":760} | {"x":145,"y":126,"w":235,"h":44} | settings-hud |
| dialog | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | 9951 | 0.36 | {"x":0,"y":774,"w":390,"h":70} | {"x":16,"y":42,"w":358,"h":760} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| dialog | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | 9951 | 0.36 | {"x":0,"y":774,"w":390,"h":70} | {"x":16,"y":42,"w":358,"h":760} | settings-hud |
| dialog | div.mg-hud-tools.mg-glass「공간 설정」 | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | 9360 | 0.98 | {"x":194,"y":68,"w":184,"h":52} | {"x":16,"y":42,"w":358,"h":760} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| dialog | div.mg-hud-tools.mg-glass「공간 설정」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | 9360 | 0.98 | {"x":194,"y":68,"w":184,"h":52} | {"x":16,"y":51,"w":358,"h":743} | zone-cardio-profile-하니램봇 |
| dialog | div.mg-hud-tools.mg-glass「공간 설정」 | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | 9360 | 0.98 | {"x":194,"y":68,"w":184,"h":52} | {"x":16,"y":42,"w":358,"h":760} | settings-hud |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-joystickBase | 7744 | 1 | {"x":16,"y":42,"w":358,"h":760} | {"x":21,"y":625,"w":88,"h":88} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":338,"w":390,"h":506} | {"x":21,"y":625,"w":88,"h":88} | honeyram |
| dialog | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | div.mgw-joystickBase | 7744 | 1 | {"x":16,"y":51,"w":358,"h":743} | {"x":21,"y":625,"w":88,"h":88} | zone-cardio-profile-하니램봇 |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":338,"w":390,"h":506} | {"x":21,"y":625,"w":88,"h":88} | equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":338,"w":390,"h":506} | {"x":21,"y":625,"w":88,"h":88} | panel-attendance |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":338,"w":390,"h":506} | {"x":21,"y":625,"w":88,"h":88} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":338,"w":390,"h":506} | {"x":21,"y":625,"w":88,"h":88} | panel-workouts |
| panel | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":338,"w":390,"h":506} | {"x":21,"y":625,"w":88,"h":88} | panel-inquiries |
| dialog | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":16,"y":42,"w":358,"h":760} | {"x":21,"y":625,"w":88,"h":88} | settings-hud |
| panel | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 7654 | 0.22 | {"x":20,"y":90,"w":360,"h":260} | {"x":202,"y":307,"w":440,"h":80} | rotate-landscape-menu |
| dialog | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | 6908 | 0.25 | {"x":0,"y":774,"w":390,"h":70} | {"x":16,"y":51,"w":358,"h":743} | zone-cardio-profile-하니램봇 |
| toast | div.mg-toast.mg-glass「오늘 출석 완료 · +10 P」 | div.mgw-joystickBase | 6031 | 0.78 | {"x":16,"y":624,"w":358,"h":70} | {"x":21,"y":625,"w":88,"h":88} | enter |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | 5679 | 1 | {"x":130,"y":415,"w":129,"h":44} | {"x":16,"y":42,"w":358,"h":760} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| panel | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | 5679 | 1 | {"x":130,"y":415,"w":129,"h":44} | {"x":0,"y":338,"w":390,"h":506} | honeyram |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | 5679 | 1 | {"x":130,"y":415,"w":129,"h":44} | {"x":16,"y":51,"w":358,"h":743} | zone-cardio-profile-하니램봇 |
| panel | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | 5679 | 1 | {"x":130,"y":415,"w":129,"h":44} | {"x":0,"y":338,"w":390,"h":506} | equipment, equipment-info, equipment-demo |
| panel | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 5679 | 1 | {"x":130,"y":415,"w":129,"h":44} | {"x":0,"y":338,"w":390,"h":506} | panel-attendance |
| panel | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 5679 | 1 | {"x":130,"y":415,"w":129,"h":44} | {"x":0,"y":338,"w":390,"h":506} | panel-meals |
| panel | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 5679 | 1 | {"x":130,"y":415,"w":129,"h":44} | {"x":0,"y":338,"w":390,"h":506} | panel-workouts |
| panel | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 5679 | 1 | {"x":130,"y":415,"w":129,"h":44} | {"x":0,"y":338,"w":390,"h":506} | panel-inquiries |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | 5679 | 1 | {"x":130,"y":415,"w":129,"h":44} | {"x":16,"y":42,"w":358,"h":760} | settings-hud |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 4869 | 0.31 | {"x":0,"y":338,"w":390,"h":506} | {"x":12,"y":252,"w":124,"h":125} | equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 4869 | 0.31 | {"x":0,"y":338,"w":390,"h":506} | {"x":12,"y":252,"w":124,"h":125} | panel-attendance |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 4869 | 0.31 | {"x":0,"y":338,"w":390,"h":506} | {"x":12,"y":252,"w":124,"h":125} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 4869 | 0.31 | {"x":0,"y":338,"w":390,"h":506} | {"x":12,"y":252,"w":124,"h":125} | panel-workouts |
| panel | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 4869 | 0.31 | {"x":0,"y":338,"w":390,"h":506} | {"x":12,"y":252,"w":124,"h":125} | panel-inquiries |
| panel | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 3784 | 0.49 | {"x":20,"y":90,"w":360,"h":260} | {"x":21,"y":307,"w":88,"h":88} | rotate-landscape-menu |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | 2823 | 0.21 | {"x":0,"y":338,"w":390,"h":506} | {"x":12,"y":252,"w":124,"h":108} | honeyram |
| dialog | div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | 2618 | 0.31 | {"x":12,"y":12,"w":194,"h":44} | {"x":16,"y":42,"w":358,"h":760} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| dialog | div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | 2618 | 0.31 | {"x":12,"y":12,"w":194,"h":44} | {"x":16,"y":42,"w":358,"h":760} | settings-hud |
| toast | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-toast.mg-glass「오늘 출석 완료 · +10 P」 | 2148 | 0.09 | {"x":16,"y":688,"w":358,"h":66} | {"x":16,"y":624,"w":358,"h":70} | enter |
| panel | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 1129 | 0.19 | {"x":354,"y":257,"w":135,"h":44} | {"x":20,"y":90,"w":360,"h":260} | rotate-landscape-menu |
| dialog | div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | 1005 | 0.12 | {"x":12,"y":12,"w":194,"h":44} | {"x":16,"y":51,"w":358,"h":743} | zone-cardio-profile-하니램봇 |

### ① 화면 밖 넘침 (10) · 가로 스크롤: 없음

- section.mg-entry.mg-glass「당신의 속도로 시작해요처음이어도 괜찮아요.천천히 둘」 rect {"x":16,"y":468,"w":358,"h":1103} 넘침 {"left":0,"top":0,"right":0,"bottom":726} — landing, signup
- footer.mg-landing-footer「잘하는 것보다, 시작하는 마음.아직은 체험 공간이에」 rect {"x":16,"y":1594,"w":358,"h":44} 넘침 {"left":0,"top":0,"right":0,"bottom":794} — landing, signup
- header.mg-brandbar「MIND GYM운동을 시작하는, 가장 편한 방법디자」 rect {"x":16,"y":-777,"w":358,"h":44} 넘침 {"left":0,"top":777,"right":0,"bottom":0} — signup
- section.mg-landing-visual「가상 헬스장 미리보기」 rect {"x":16,"y":-717,"w":358,"h":380} 넘침 {"left":0,"top":717,"right":0,"bottom":0} — signup
- nav.mg-hud-rail.mg-glass「내 활동」 rect {"x":24,"y":92,"w":56,"h":304} 넘침 {"left":0,"top":0,"right":0,"bottom":6} — rotate, rotate-landscape, rotate-landscape-menu
- nav.mg-hud-actions.mg-glass「인사와 응원」 rect {"x":257,"y":401,"w":330,"h":58} 넘침 {"left":0,"top":0,"right":0,"bottom":69} — rotate, rotate-landscape, rotate-landscape-menu
- p.mg-hud-demo-badge「로컬 체험 · 이 브라우저에만 저장」 rect {"x":24,"y":429,"w":153,"h":18} 넘침 {"left":0,"top":0,"right":0,"bottom":57} — rotate, rotate-landscape, rotate-landscape-menu
- section.mgw-settings「화면과 이동 설정」 rect {"x":514,"y":119,"w":310,"h":350} 넘침 {"left":0,"top":0,"right":0,"bottom":79} — rotate, rotate-landscape, rotate-landscape-menu
- div.mgw-joystickBase rect {"x":21,"y":307,"w":88,"h":88} 넘침 {"left":0,"top":0,"right":0,"bottom":5} — rotate, rotate-landscape, rotate-landscape-menu
- div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 rect {"x":202,"y":320,"w":440,"h":80} 넘침 {"left":0,"top":0,"right":0,"bottom":10} — rotate-landscape

### ① 터치 타깃 < 44px (8)

- button「입체」 39×38 type=button — equipment, equipment-demo
- button「정면」 39×38 type=button — equipment, equipment-demo
- button「측면」 39×38 type=button — equipment, equipment-demo
- button「단계별」 49×38 type=button — equipment, equipment-demo
- button「0.5×」 42×38 type=button — equipment, equipment-demo
- button「1×」 31×38 type=button — equipment, equipment-demo
- input 272×16 type=range — settings-world, minimap, dollhouse, rotate, rotate-landscape, rotate-back
- input 272×20 type=checkbox — settings-world, minimap, dollhouse, rotate, rotate-landscape, rotate-back

### ⑥ 레이아웃 맞춤(캔버스·HUD) 불일치 (3)

- rotate: {"what":"hud≠viewport","hud":{"x":0,"y":-13,"w":844,"h":500},"viewport":{"w":844,"h":390},"step":"rotate"}
- rotate-landscape: {"what":"hud≠viewport","hud":{"x":0,"y":0,"w":844,"h":500},"viewport":{"w":844,"h":390},"step":"rotate-landscape"}
- rotate-landscape-menu: {"what":"hud≠viewport","hud":{"x":0,"y":-13,"w":844,"h":500},"viewport":{"w":844,"h":390},"step":"rotate-landscape-menu"}

### ⑤ axe 위반 (0)


### ③ 콘솔·pageerror·네트워크 (오류 0, 경고 4, pageerror 0, 네트워크 0)

- console.warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead. — landing, enter, equipment

### ⑦ 불필요 요소 후보 (중복 이름 0 · /dev 링크 1 · 의심 문구 7 · 개발 표시 0)

- /dev 링크 /dev/ui (a.mg-gallery-link「디자인 둘러보기」) — landing, signup
- 문구「아직은 체험 공간이에요. 함께 채워갈 준비 중입니다.」 footer.mg-landing-footer「잘하는 것보다, 시작하는 마음.아직은 체험 공간이에」 — landing, signup
- 문구「12/30 · 예시」 div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 — enter, move, look, infodesk, infodesk-profile-프리웨이트트레이너, honeyram, zone-free, zone-free-profile-프리웨이트트레이너, zone-yoga, zone-cardio, zone-cardio-profile-하니램봇, zone-posing, zone-posing-entry, equipment, equipment-info, equipment-demo, panel-attendance, panel-meals, panel-workouts, panel-inquiries, settings-hud, settings-world, minimap, dollhouse, rotate, rotate-landscape, rotate-landscape-menu, rotate-back
- 문구「답변 준비 중(대기열)」 p「답변 준비 중(대기열)」 — honeyram
- 문구「실서비스 안내 예시」 p「실서비스 안내 예시」 — honeyram
- 문구「11 fps」 span「fps」 — equipment-demo
- 문구「이 브라우저에 저장되는 체험이에요. 외부 AI 서비스나 실제 담당자에게 전송되지 않으니 예시 내용으로 이용해 주세요.」 p「이 브라우저에 저장되는 체험이에요. 외부 AI 서비」 — panel-inquiries
- 문구「이 브라우저에서 가입·출석·기록·문의 흐름을 체험해요. 실제 상담 전달은 연결 전이에요.」 p「이 브라우저에서 가입·출석·기록·문의 흐름을 체험해」 — rotate-landscape-menu

### 이동 기록

- move: 2.06m
- look: 0°
- zone-free: 프리웨이트 Zone 도착 2273ms 거리 0.02m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-yoga: 요가·명상 Zone 도착 7418ms 거리 0.08m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-cardio: 유산소 Zone 도착 2524ms 거리 0.05m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-posing: Posing Room · 포징 룸 도착 11306ms 거리 0.05m 상태「도착했어요. 주변 기구를 눌러 보세요.」

## 기기: Galaxy 360×800 (galaxy-360) · 360×800 @3x

### 단계

| 단계 | 결과 | ms | 겹침 | 넘침 | 터치<44 | axe | 메모 | 스크린샷 |
|---|---|---|---|---|---|---|---|---|
| landing | ✅ | 3608 | 0 | 2 | 0 | 0 | 월드 준비 2390ms | `galaxy-360/01-landing.png` |
| signup | ✅ | 508 | 0 | 4 | 0 | 0 | 닉네임 vfgalaxgw3l · male | `galaxy-360/02-signup.png` |
| enter | ✅ | 3034 | 3 | 0 | 0 | 0 | 시점 third · HUD 879ms · 월드 1218ms · 토스트「오늘 출석 완료 · +10 P」 | `galaxy-360/03-enter.png` |
| move | ✅ | 1942 | 1 | 0 | 0 | - | 조이스틱 0.8s → 2.14m | `galaxy-360/04-move.png` |
| look | ❌ 시점 회전 0° (2° 미만) | 720 | 1 | 0 | 0 | - |  | `galaxy-360/05-look.png` |
| infodesk | ✅ | 3498 | 1 | 0 | 0 | - | NPC 프로필 하니램봇 | `galaxy-360/07-infodesk.png` `galaxy-360/06-infodesk-profile-하니램봇.png` |
| honeyram | ✅ | 1503 | 7 | 0 | 0 | 0 | 하니램봇 패널 | `galaxy-360/08-honeyram.png` |
| zone-free | ✅ | 3521 | 1 | 0 | 0 | - | 프리웨이트 Zone 도착 2524ms(미니맵 프리웨이트 Zone) · 근처 트레이너 카드 없음 | `galaxy-360/09-zone-free.png` |
| zone-yoga | ✅ | 11999 | 1 | 0 | 0 | - | 요가·명상 Zone 도착 7642ms(미니맵 요가·명상 Zone) · NPC 프로필 헐크호건 | `galaxy-360/11-zone-yoga.png` `galaxy-360/10-zone-yoga-profile-헐크호건.png` |
| zone-cardio | ✅ | 6631 | 2 | 0 | 0 | - | 유산소 Zone 도착 2266ms(미니맵 유산소 Zone) · NPC 프로필 헐크호건 | `galaxy-360/13-zone-cardio.png` `galaxy-360/12-zone-cardio-profile-헐크호건.png` |
| zone-posing | ✅ | 16186 | 3 | 0 | 0 | - | Posing Room · 포징 룸 도착 11438ms · 포즈 선택·닫기 | `galaxy-360/16-zone-posing.png` `galaxy-360/14-zone-posing-entry.png` `galaxy-360/15-zone-posing-dialog.png` |
| equipment | ✅ | 10502 | 9 | 0 | 6 | 0 | 기구 정보 → 시연 → 체험 | `galaxy-360/19-equipment.png` `galaxy-360/17-equipment-info.png` `galaxy-360/18-equipment-demo.png` |
| panel-attendance | ✅ | 678 | 9 | 0 | 0 | 0 | 패널「출석」 | `galaxy-360/20-panel-attendance.png` |
| panel-meals | ✅ | 753 | 9 | 0 | 0 | 0 | 패널「식단」 | `galaxy-360/21-panel-meals.png` |
| panel-workouts | ✅ | 696 | 9 | 0 | 0 | 0 | 패널「운동」 | `galaxy-360/22-panel-workouts.png` |
| panel-inquiries | ✅ | 676 | 9 | 0 | 0 | 0 | 패널「문의」 | `galaxy-360/23-panel-inquiries.png` |
| settings-hud | ✅ | 568 | 13 | 0 | 0 | 0 | HUD 설정 | `galaxy-360/24-settings-hud.png` |
| settings-world | ✅ | 61 | 10 | 0 | 3 | - | 월드 설정(화면 품질·시야각·이동) | `galaxy-360/25-settings-world.png` |
| minimap | ✅ | 9 | 10 | 0 | 3 | - | 미니맵 Posing Room · 포징 룸 (29.36, 18.64) | `galaxy-360/26-minimap.png` |
| dollhouse | ❌ locator.click: Timeout 20000ms exceeded. | 20005 | 10 | 0 | 3 | - |  | `galaxy-360/27-dollhouse.png` |
| fps | ❌ locator.click: Timeout 20000ms exceeded. | 32363 | - | - | - | - |  | `galaxy-360/28-fps.png` |
| rotate | ✅ | 7639 | 3 | 7 | 3 | - | 가로 800×360 | `galaxy-360/31-rotate.png` `galaxy-360/29-rotate-landscape.png` `galaxy-360/30-rotate-landscape-menu.png` |
| rotate-back | ✅ | 1541 | 10 | 0 | 3 | - | 세로 복귀 360×800 | `galaxy-360/32-rotate-back.png` |

### ① 겹침 (88쌍, 종류: ui=일반 UI끼리, panel=HUD 패널과, toast=토스트와, dialog=모달과)

| 종류 | A | B | 교차 px² | 작은 쪽 대비 | A rect | B rect | 단계 |
|---|---|---|---|---|---|---|---|
| ui | section.mgw-settings「화면과 이동 설정」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 24335 | 0.94 | {"x":30,"y":132,"w":310,"h":546} | {"x":14,"y":580,"w":331,"h":79} | settings-world, minimap, dollhouse, rotate, rotate-landscape, rotate-landscape-menu, rotate-back |
| ui | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | section.mgw-settings「화면과 이동 설정」 | 13237 | 0.85 | {"x":12,"y":252,"w":124,"h":125} | {"x":30,"y":132,"w":310,"h":546} | settings-world, minimap, dollhouse, rotate-back |
| ui | section.mgw-settings「화면과 이동 설정」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 11731 | 0.92 | {"x":30,"y":132,"w":310,"h":546} | {"x":12,"y":178,"w":227,"h":56} | settings-world, minimap, dollhouse, rotate-back |
| ui | nav.mg-hud-actions.mg-glass「인사와 응원」 | section.mgw-settings「화면과 이동 설정」 | 10501 | 0.49 | {"x":16,"y":644,"w":328,"h":66} | {"x":30,"y":132,"w":310,"h":546} | settings-world, minimap, dollhouse, rotate, rotate-landscape, rotate-landscape-menu, rotate-back |
| ui | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | section.mgw-settings「화면과 이동 설정」 | 8564 | 0.83 | {"x":115,"y":126,"w":235,"h":44} | {"x":30,"y":132,"w":310,"h":546} | settings-world, minimap, dollhouse, rotate-back |
| ui | section.mgw-settings「화면과 이동 설정」 | div.mgw-joystickBase | 6952 | 0.9 | {"x":30,"y":132,"w":310,"h":546} | {"x":21,"y":586,"w":88,"h":88} | settings-world, minimap, dollhouse, rotate-back |
| ui | div.mgw-joystickBase | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 6302 | 0.81 | {"x":21,"y":586,"w":88,"h":88} | {"x":14,"y":580,"w":331,"h":79} | zone-posing, zone-posing-entry, equipment, equipment-info, equipment-demo, panel-attendance, panel-meals, panel-workouts, panel-inquiries, settings-hud, settings-world, minimap, dollhouse, rotate-back |
| ui | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | section.mgw-settings「화면과 이동 설정」 | 5679 | 1 | {"x":115,"y":394,"w":129,"h":44} | {"x":30,"y":132,"w":310,"h":546} | settings-world, minimap, dollhouse, rotate-back |
| ui | nav.mg-hud-rail.mg-glass「내 활동」 | div.mgw-joystickBase | 4928 | 0.64 | {"x":24,"y":62,"w":56,"h":304} | {"x":21,"y":277,"w":88,"h":88} | rotate, rotate-landscape, rotate-landscape-menu |
| ui | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 4592 | 0.21 | {"x":16,"y":644,"w":328,"h":66} | {"x":14,"y":580,"w":331,"h":79} | zone-posing, zone-posing-entry, equipment, equipment-info, equipment-demo, panel-attendance, panel-meals, panel-workouts, panel-inquiries, settings-hud, settings-world, minimap, dollhouse, rotate-back |
| ui | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mgw-joystickBase | 2674 | 0.35 | {"x":16,"y":644,"w":328,"h":66} | {"x":21,"y":586,"w":88,"h":88} | enter, move, look, infodesk, infodesk-profile-하니램봇, honeyram, zone-free, zone-yoga, zone-yoga-profile-헐크호건, zone-cardio, zone-cardio-profile-헐크호건, zone-posing, zone-posing-entry, zone-posing-dialog, equipment, equipment-info, equipment-demo, panel-attendance, panel-meals, panel-workouts, panel-inquiries, settings-hud, settings-world, minimap, dollhouse, rotate-back |
| ui | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | aside.npc-nearby.npc-panel「근처 트레이너」 | 273 | 0.05 | {"x":115,"y":394,"w":129,"h":44} | {"x":171,"y":250,"w":177,"h":148} | zone-cardio |
| panel | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 30938 | 1 | {"x":20,"y":90,"w":360,"h":230} | {"x":90,"y":117,"w":198,"h":156} | rotate-landscape-menu |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 25998 | 1 | {"x":0,"y":320,"w":360,"h":480} | {"x":14,"y":580,"w":331,"h":79} | equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 25998 | 1 | {"x":0,"y":320,"w":360,"h":480} | {"x":14,"y":580,"w":331,"h":79} | panel-attendance |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 25998 | 1 | {"x":0,"y":320,"w":360,"h":480} | {"x":14,"y":580,"w":331,"h":79} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 25998 | 1 | {"x":0,"y":320,"w":360,"h":480} | {"x":14,"y":580,"w":331,"h":79} | panel-workouts |
| panel | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 25998 | 1 | {"x":0,"y":320,"w":360,"h":480} | {"x":14,"y":580,"w":331,"h":79} | panel-inquiries |
| dialog | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 25748 | 0.99 | {"x":16,"y":40,"w":328,"h":720} | {"x":14,"y":580,"w":331,"h":79} | settings-hud |
| panel | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | 25200 | 1 | {"x":0,"y":730,"w":360,"h":70} | {"x":0,"y":320,"w":360,"h":480} | honeyram |
| panel | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | 25200 | 1 | {"x":0,"y":730,"w":360,"h":70} | {"x":0,"y":320,"w":360,"h":480} | equipment, equipment-info, equipment-demo |
| panel | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 25200 | 1 | {"x":0,"y":730,"w":360,"h":70} | {"x":0,"y":320,"w":360,"h":480} | panel-attendance |
| panel | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 25200 | 1 | {"x":0,"y":730,"w":360,"h":70} | {"x":0,"y":320,"w":360,"h":480} | panel-meals |
| panel | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 25200 | 1 | {"x":0,"y":730,"w":360,"h":70} | {"x":0,"y":320,"w":360,"h":480} | panel-workouts |
| panel | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 25200 | 1 | {"x":0,"y":730,"w":360,"h":70} | {"x":0,"y":320,"w":360,"h":480} | panel-inquiries |
| dialog | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇🤖AI GUIDE」 | 21648 | 1 | {"x":16,"y":644,"w":328,"h":66} | {"x":16,"y":40,"w":328,"h":720} | infodesk-profile-하니램봇 |
| panel | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | 21648 | 1 | {"x":16,"y":644,"w":328,"h":66} | {"x":0,"y":320,"w":360,"h":480} | honeyram |
| dialog | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | 21648 | 1 | {"x":16,"y":644,"w":328,"h":66} | {"x":16,"y":65,"w":328,"h":671} | zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건 |
| dialog | nav.mg-hud-actions.mg-glass「인사와 응원」 | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 21648 | 1 | {"x":16,"y":644,"w":328,"h":66} | {"x":8,"y":424,"w":344,"h":368} | zone-posing-dialog |
| panel | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | 21648 | 1 | {"x":16,"y":644,"w":328,"h":66} | {"x":0,"y":320,"w":360,"h":480} | equipment, equipment-info, equipment-demo |
| panel | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 21648 | 1 | {"x":16,"y":644,"w":328,"h":66} | {"x":0,"y":320,"w":360,"h":480} | panel-attendance |
| panel | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 21648 | 1 | {"x":16,"y":644,"w":328,"h":66} | {"x":0,"y":320,"w":360,"h":480} | panel-meals |
| panel | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 21648 | 1 | {"x":16,"y":644,"w":328,"h":66} | {"x":0,"y":320,"w":360,"h":480} | panel-workouts |
| panel | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 21648 | 1 | {"x":16,"y":644,"w":328,"h":66} | {"x":0,"y":320,"w":360,"h":480} | panel-inquiries |
| dialog | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | 21648 | 1 | {"x":16,"y":644,"w":328,"h":66} | {"x":16,"y":40,"w":328,"h":720} | settings-hud |
| dialog | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 21328 | 0.85 | {"x":0,"y":730,"w":360,"h":70} | {"x":8,"y":424,"w":344,"h":368} | zone-posing-dialog |
| dialog | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 14985 | 0.97 | {"x":16,"y":40,"w":328,"h":720} | {"x":12,"y":252,"w":124,"h":125} | settings-hud |
| dialog | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇🤖AI GUIDE」 | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | 13005 | 0.97 | {"x":16,"y":40,"w":328,"h":720} | {"x":12,"y":252,"w":124,"h":108} | infodesk-profile-하니램봇 |
| dialog | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | div.mgw-minimap「미니맵, 현재 요가·명상 Zone」 | 13005 | 0.97 | {"x":16,"y":65,"w":328,"h":671} | {"x":12,"y":252,"w":124,"h":108} | zone-yoga-profile-헐크호건 |
| dialog | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | div.mgw-minimap「미니맵, 현재 유산소 Zone」 | 13005 | 0.97 | {"x":16,"y":65,"w":328,"h":671} | {"x":12,"y":252,"w":124,"h":108} | zone-cardio-profile-헐크호건 |
| panel | nav.mg-hud-rail.mg-glass「내 활동」 | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 12880 | 0.76 | {"x":24,"y":62,"w":56,"h":304} | {"x":20,"y":90,"w":360,"h":230} | rotate-landscape-menu |
| dialog | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇🤖AI GUIDE」 | div.mgw-help「조이스틱으로 천천히 걸어 보세요.조이스틱 이동 · 」 | 12515 | 0.98 | {"x":16,"y":40,"w":328,"h":720} | {"x":12,"y":178,"w":227,"h":56} | infodesk-profile-하니램봇 |
| dialog | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 12515 | 0.98 | {"x":16,"y":65,"w":328,"h":671} | {"x":12,"y":178,"w":227,"h":56} | zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건 |
| dialog | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 12515 | 0.98 | {"x":16,"y":40,"w":328,"h":720} | {"x":12,"y":178,"w":227,"h":56} | settings-hud |
| dialog | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇🤖AI GUIDE」 | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | 10092 | 0.97 | {"x":16,"y":40,"w":328,"h":720} | {"x":115,"y":126,"w":235,"h":44} | infodesk-profile-하니램봇 |
| dialog | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | 10092 | 0.97 | {"x":16,"y":65,"w":328,"h":671} | {"x":115,"y":126,"w":235,"h":44} | zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건 |
| dialog | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | 10092 | 0.97 | {"x":16,"y":40,"w":328,"h":720} | {"x":115,"y":126,"w":235,"h":44} | settings-hud |
| dialog | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇🤖AI GUIDE」 | 9840 | 0.39 | {"x":0,"y":730,"w":360,"h":70} | {"x":16,"y":40,"w":328,"h":720} | infodesk-profile-하니램봇 |
| dialog | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | 9840 | 0.39 | {"x":0,"y":730,"w":360,"h":70} | {"x":16,"y":40,"w":328,"h":720} | settings-hud |
| dialog | div.mg-hud-tools.mg-glass「공간 설정」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇🤖AI GUIDE」 | 9360 | 0.98 | {"x":164,"y":68,"w":184,"h":52} | {"x":16,"y":40,"w":328,"h":720} | infodesk-profile-하니램봇 |
| dialog | div.mg-hud-tools.mg-glass「공간 설정」 | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | 9360 | 0.98 | {"x":164,"y":68,"w":184,"h":52} | {"x":16,"y":65,"w":328,"h":671} | zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건 |
| dialog | div.mg-hud-tools.mg-glass「공간 설정」 | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | 9360 | 0.98 | {"x":164,"y":68,"w":184,"h":52} | {"x":16,"y":40,"w":328,"h":720} | settings-hud |
| panel | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 8600 | 0.24 | {"x":20,"y":90,"w":360,"h":230} | {"x":180,"y":277,"w":440,"h":80} | rotate-landscape-menu |
| dialog | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇🤖AI GUIDE」 | div.mgw-joystickBase | 7744 | 1 | {"x":16,"y":40,"w":328,"h":720} | {"x":21,"y":586,"w":88,"h":88} | infodesk-profile-하니램봇 |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":320,"w":360,"h":480} | {"x":21,"y":586,"w":88,"h":88} | honeyram |
| dialog | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | div.mgw-joystickBase | 7744 | 1 | {"x":16,"y":65,"w":328,"h":671} | {"x":21,"y":586,"w":88,"h":88} | zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건 |
| dialog | div.mgw-joystickBase | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 7744 | 1 | {"x":21,"y":586,"w":88,"h":88} | {"x":8,"y":424,"w":344,"h":368} | zone-posing-dialog |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":320,"w":360,"h":480} | {"x":21,"y":586,"w":88,"h":88} | equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":320,"w":360,"h":480} | {"x":21,"y":586,"w":88,"h":88} | panel-attendance |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":320,"w":360,"h":480} | {"x":21,"y":586,"w":88,"h":88} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":320,"w":360,"h":480} | {"x":21,"y":586,"w":88,"h":88} | panel-workouts |
| panel | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":320,"w":360,"h":480} | {"x":21,"y":586,"w":88,"h":88} | panel-inquiries |
| dialog | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":16,"y":40,"w":328,"h":720} | {"x":21,"y":586,"w":88,"h":88} | settings-hud |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 7053 | 0.46 | {"x":0,"y":320,"w":360,"h":480} | {"x":12,"y":252,"w":124,"h":125} | equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 7053 | 0.46 | {"x":0,"y":320,"w":360,"h":480} | {"x":12,"y":252,"w":124,"h":125} | panel-attendance |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 7053 | 0.46 | {"x":0,"y":320,"w":360,"h":480} | {"x":12,"y":252,"w":124,"h":125} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 7053 | 0.46 | {"x":0,"y":320,"w":360,"h":480} | {"x":12,"y":252,"w":124,"h":125} | panel-workouts |
| panel | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 7053 | 0.46 | {"x":0,"y":320,"w":360,"h":480} | {"x":12,"y":252,"w":124,"h":125} | panel-inquiries |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇🤖AI GUIDE」 | 5679 | 1 | {"x":115,"y":394,"w":129,"h":44} | {"x":16,"y":40,"w":328,"h":720} | infodesk-profile-하니램봇 |
| panel | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | 5679 | 1 | {"x":115,"y":394,"w":129,"h":44} | {"x":0,"y":320,"w":360,"h":480} | honeyram |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | 5679 | 1 | {"x":115,"y":394,"w":129,"h":44} | {"x":16,"y":65,"w":328,"h":671} | zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건 |
| panel | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | 5679 | 1 | {"x":115,"y":394,"w":129,"h":44} | {"x":0,"y":320,"w":360,"h":480} | equipment, equipment-info, equipment-demo |
| panel | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 5679 | 1 | {"x":115,"y":394,"w":129,"h":44} | {"x":0,"y":320,"w":360,"h":480} | panel-attendance |
| panel | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 5679 | 1 | {"x":115,"y":394,"w":129,"h":44} | {"x":0,"y":320,"w":360,"h":480} | panel-meals |
| panel | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 5679 | 1 | {"x":115,"y":394,"w":129,"h":44} | {"x":0,"y":320,"w":360,"h":480} | panel-workouts |
| panel | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 5679 | 1 | {"x":115,"y":394,"w":129,"h":44} | {"x":0,"y":320,"w":360,"h":480} | panel-inquiries |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | 5679 | 1 | {"x":115,"y":394,"w":129,"h":44} | {"x":16,"y":40,"w":328,"h":720} | settings-hud |
| toast | div.mg-toast.mg-glass「오늘 출석 완료 · +10 P」 | div.mgw-joystickBase | 5598 | 0.72 | {"x":16,"y":580,"w":328,"h":70} | {"x":21,"y":586,"w":88,"h":88} | enter |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | 5007 | 0.37 | {"x":0,"y":320,"w":360,"h":480} | {"x":12,"y":252,"w":124,"h":108} | honeyram |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | aside.npc-nearby.npc-panel「근처 트레이너」 | 4557 | 0.27 | {"x":0,"y":320,"w":360,"h":480} | {"x":171,"y":250,"w":177,"h":96} | honeyram |
| panel | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 3784 | 0.49 | {"x":20,"y":90,"w":360,"h":230} | {"x":21,"y":277,"w":88,"h":88} | rotate-landscape-menu |
| panel | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 3643 | 0.23 | {"x":20,"y":90,"w":360,"h":230} | {"x":90,"y":43,"w":260,"h":61} | rotate-landscape-menu |
| dialog | div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇🤖AI GUIDE」 | 3036 | 0.36 | {"x":12,"y":12,"w":194,"h":44} | {"x":16,"y":40,"w":328,"h":720} | infodesk-profile-하니램봇 |
| dialog | div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | 3036 | 0.36 | {"x":12,"y":12,"w":194,"h":44} | {"x":16,"y":40,"w":328,"h":720} | settings-hud |
| panel | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 2097 | 0.35 | {"x":332,"y":227,"w":135,"h":44} | {"x":20,"y":90,"w":360,"h":230} | rotate-landscape-menu |
| toast | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-toast.mg-glass「오늘 출석 완료 · +10 P」 | 1968 | 0.09 | {"x":16,"y":644,"w":328,"h":66} | {"x":16,"y":580,"w":328,"h":70} | enter |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 1807 | 0.32 | {"x":115,"y":394,"w":129,"h":44} | {"x":8,"y":424,"w":344,"h":368} | zone-posing-dialog |
| dialog | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | 1737 | 0.07 | {"x":0,"y":730,"w":360,"h":70} | {"x":16,"y":65,"w":328,"h":671} | zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건 |

### ① 화면 밖 넘침 (12) · 가로 스크롤: 없음

- section.mg-entry.mg-glass「당신의 속도로 시작해요처음이어도 괜찮아요.천천히 둘」 rect {"x":16,"y":448,"w":328,"h":1103} 넘침 {"left":0,"top":0,"right":0,"bottom":751} — landing, signup
- footer.mg-landing-footer「잘하는 것보다, 시작하는 마음.아직은 체험 공간이에」 rect {"x":16,"y":1575,"w":328,"h":44} 넘침 {"left":0,"top":0,"right":0,"bottom":819} — landing, signup
- header.mg-brandbar「MIND GYM운동을 시작하는, 가장 편한 방법디자」 rect {"x":16,"y":-779,"w":328,"h":44} 넘침 {"left":0,"top":779,"right":0,"bottom":0} — signup
- section.mg-landing-visual「가상 헬스장 미리보기」 rect {"x":16,"y":-719,"w":328,"h":360} 넘침 {"left":0,"top":719,"right":0,"bottom":0} — signup
- div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 rect {"x":24,"y":-15,"w":233,"h":44} 넘침 {"left":0,"top":15,"right":0,"bottom":0} — rotate, rotate-landscape-menu
- div.mg-hud-tools.mg-glass「공간 설정」 rect {"x":592,"y":-19,"w":184,"h":52} 넘침 {"left":0,"top":19,"right":0,"bottom":0} — rotate, rotate-landscape-menu
- nav.mg-hud-rail.mg-glass「내 활동」 rect {"x":24,"y":62,"w":56,"h":304} 넘침 {"left":0,"top":0,"right":0,"bottom":6} — rotate, rotate-landscape, rotate-landscape-menu
- nav.mg-hud-actions.mg-glass「인사와 응원」 rect {"x":235,"y":371,"w":330,"h":58} 넘침 {"left":0,"top":0,"right":0,"bottom":69} — rotate, rotate-landscape, rotate-landscape-menu
- p.mg-hud-demo-badge「로컬 체험 · 이 브라우저에만 저장」 rect {"x":24,"y":399,"w":153,"h":18} 넘침 {"left":0,"top":0,"right":0,"bottom":57} — rotate, rotate-landscape, rotate-landscape-menu
- section.mgw-settings「화면과 이동 설정」 rect {"x":470,"y":89,"w":310,"h":350} 넘침 {"left":0,"top":0,"right":0,"bottom":79} — rotate, rotate-landscape, rotate-landscape-menu
- div.mgw-joystickBase rect {"x":21,"y":277,"w":88,"h":88} 넘침 {"left":0,"top":0,"right":0,"bottom":5} — rotate, rotate-landscape, rotate-landscape-menu
- div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 rect {"x":180,"y":320,"w":440,"h":80} 넘침 {"left":0,"top":0,"right":0,"bottom":40} — rotate-landscape

### ① 터치 타깃 < 44px (15)

- summary「설명 출처」 312×30 — zone-posing-dialog
- a「IFBB Federation Rules — Sect」 242×38 (본문 링크) — zone-posing-dialog
- a「IFBB Rules — Section 16: Men」 283×38 (본문 링크) — zone-posing-dialog
- a「2026 World Natural Bodybuild」 258×38 (본문 링크) — zone-posing-dialog
- a「Official Bodybuilding Rules」 154×15 (본문 링크) — zone-posing-dialog
- a「보디빌딩 규정」 71×15 (본문 링크) — zone-posing-dialog
- a「보디빌딩 심사기준 [BODYBUILDING JUDG」 252×38 (본문 링크) — zone-posing-dialog
- button「입체」 39×38 type=button — equipment, equipment-demo
- button「정면」 39×38 type=button — equipment, equipment-demo
- button「측면」 39×38 type=button — equipment, equipment-demo
- button「단계별」 49×38 type=button — equipment, equipment-demo
- button「0.5×」 42×38 type=button — equipment, equipment-demo
- button「1×」 31×38 type=button — equipment, equipment-demo
- input 272×16 type=range — settings-world, minimap, dollhouse, rotate, rotate-landscape, rotate-back
- input 272×20 type=checkbox — settings-world, minimap, dollhouse, rotate, rotate-landscape, rotate-back

### ⑥ 레이아웃 맞춤(캔버스·HUD) 불일치 (3)

- rotate: {"what":"hud≠viewport","hud":{"x":0,"y":-43,"w":800,"h":500},"viewport":{"w":800,"h":360},"step":"rotate"}
- rotate-landscape: {"what":"hud≠viewport","hud":{"x":0,"y":0,"w":800,"h":500},"viewport":{"w":800,"h":360},"step":"rotate-landscape"}
- rotate-landscape-menu: {"what":"hud≠viewport","hud":{"x":0,"y":-43,"w":800,"h":500},"viewport":{"w":800,"h":360},"step":"rotate-landscape-menu"}

### ⑤ axe 위반 (0)


### ③ 콘솔·pageerror·네트워크 (오류 0, 경고 4, pageerror 0, 네트워크 0)

- console.warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead. — landing, enter, equipment

### ⑦ 불필요 요소 후보 (중복 이름 0 · /dev 링크 1 · 의심 문구 8 · 개발 표시 0)

- /dev 링크 /dev/ui (a.mg-gallery-link「디자인 둘러보기」) — landing, signup
- 문구「아직은 체험 공간이에요. 함께 채워갈 준비 중입니다.」 footer.mg-landing-footer「잘하는 것보다, 시작하는 마음.아직은 체험 공간이에」 — landing, signup
- 문구「12/30 · 예시」 div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 — enter, move, look, infodesk, infodesk-profile-하니램봇, honeyram, zone-free, zone-yoga, zone-yoga-profile-헐크호건, zone-cardio, zone-cardio-profile-헐크호건, zone-posing, zone-posing-entry, zone-posing-dialog, equipment, equipment-info, equipment-demo, panel-attendance, panel-meals, panel-workouts, panel-inquiries, settings-hud, settings-world, minimap, dollhouse, rotate, rotate-landscape, rotate-landscape-menu, rotate-back
- 문구「답변 준비 중(대기열)」 p「답변 준비 중(대기열)」 — honeyram
- 문구「실서비스 안내 예시」 p「실서비스 안내 예시」 — honeyram
- 문구「이력 준비 중」 div.npc-profile「●TRAINER평소엔 장난기 만렙, 수업 시간엔 단」 — zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건
- 문구「14 fps」 span「fps」 — equipment-demo
- 문구「이 브라우저에 저장되는 체험이에요. 외부 AI 서비스나 실제 담당자에게 전송되지 않으니 예시 내용으로 이용해 주세요.」 p「이 브라우저에 저장되는 체험이에요. 외부 AI 서비」 — panel-inquiries
- 문구「이 브라우저에서 가입·출석·기록·문의 흐름을 체험해요. 실제 상담 전달은 연결 전이에요.」 p「이 브라우저에서 가입·출석·기록·문의 흐름을 체험해」 — rotate-landscape-menu

### 이동 기록

- move: 2.14m
- look: 0°
- zone-free: 프리웨이트 Zone 도착 2524ms 거리 0m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-yoga: 요가·명상 Zone 도착 7642ms 거리 0.09m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-cardio: 유산소 Zone 도착 2266ms 거리 0.03m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-posing: Posing Room · 포징 룸 도착 11438ms 거리 0.04m 상태「도착했어요. 주변 기구를 눌러 보세요.」

## 기기: iPhone 375×667 (iphone-375) · 375×667 @2x

### 단계

| 단계 | 결과 | ms | 겹침 | 넘침 | 터치<44 | axe | 메모 | 스크린샷 |
|---|---|---|---|---|---|---|---|---|
| landing | ✅ | 3427 | 0 | 2 | 0 | 0 | 월드 준비 2205ms | `iphone-375/01-landing.png` |
| signup | ✅ | 923 | 0 | 4 | 0 | 0 | 닉네임 vfiphonkw51 · female | `iphone-375/02-signup.png` |
| enter | ✅ | 3737 | 4 | 0 | 0 | 0 | 시점 third · HUD 1560ms · 월드 1916ms · 토스트「오늘 출석 완료 · +10 P」 | `iphone-375/03-enter.png` |
| move | ✅ | 1901 | 3 | 0 | 0 | - | 조이스틱 0.8s → 1.96m | `iphone-375/04-move.png` |
| look | ❌ 시점 회전 0° (2° 미만) | 531 | 3 | 0 | 0 | - |  | `iphone-375/05-look.png` |
| infodesk | ✅ | 3844 | 3 | 0 | 0 | - | NPC 프로필 프리웨이트 트레이너 | `iphone-375/07-infodesk.png` `iphone-375/06-infodesk-profile-프리웨이트트레이너.png` |
| honeyram | ✅ | 1518 | 9 | 0 | 0 | 0 | 하니램봇 패널 | `iphone-375/08-honeyram.png` |
| zone-free | ✅ | 6802 | 3 | 0 | 0 | - | 프리웨이트 Zone 도착 2239ms(미니맵 프리웨이트 Zone) · NPC 프로필 프리웨이트 트레이너 | `iphone-375/10-zone-free.png` `iphone-375/09-zone-free-profile-프리웨이트트레이너.png` |
| zone-yoga | ✅ | 12398 | 3 | 0 | 0 | - | 요가·명상 Zone 도착 7674ms(미니맵 요가·명상 Zone) · NPC 프로필 헐크호건 | `iphone-375/12-zone-yoga.png` `iphone-375/11-zone-yoga-profile-헐크호건.png` |
| zone-cardio | ✅ | 7155 | 3 | 0 | 0 | - | 유산소 Zone 도착 2266ms(미니맵 유산소 Zone) · NPC 프로필 헐크호건 | `iphone-375/14-zone-cardio.png` `iphone-375/13-zone-cardio-profile-헐크호건.png` |
| zone-posing | ❌ locator.waitFor: Timeout 10000ms exceeded. | 22413 | 5 | 0 | 0 | - |  | `iphone-375/16-zone-posing.png` `iphone-375/15-zone-posing-entry.png` |
| equipment | ✅ | 13500 | 12 | 0 | 6 | 0 | 기구 정보 → 시연 → 체험 | `iphone-375/19-equipment.png` `iphone-375/17-equipment-info.png` `iphone-375/18-equipment-demo.png` |
| panel-attendance | ✅ | 733 | 12 | 0 | 0 | 0 | 패널「출석」 | `iphone-375/20-panel-attendance.png` |
| panel-meals | ✅ | 700 | 12 | 0 | 0 | 0 | 패널「식단」 | `iphone-375/21-panel-meals.png` |
| panel-workouts | ✅ | 692 | 12 | 0 | 0 | 0 | 패널「운동」 | `iphone-375/22-panel-workouts.png` |
| panel-inquiries | ✅ | 693 | 12 | 0 | 0 | 0 | 패널「문의」 | `iphone-375/23-panel-inquiries.png` |
| settings-hud | ✅ | 598 | 16 | 0 | 0 | 0 | HUD 설정 | `iphone-375/24-settings-hud.png` |
| settings-world | ✅ | 64 | 14 | 0 | 3 | - | 월드 설정(화면 품질·시야각·이동) | `iphone-375/25-settings-world.png` |
| minimap | ✅ | 10 | 14 | 0 | 3 | - | 미니맵 Posing Room · 포징 룸 (29.34, 18.63) | `iphone-375/26-minimap.png` |
| dollhouse | ❌ locator.click: Timeout 20000ms exceeded. | 20021 | 14 | 0 | 3 | - |  | `iphone-375/27-dollhouse.png` |
| fps | ❌ locator.click: Timeout 20000ms exceeded. | 32269 | - | - | - | - |  | `iphone-375/28-fps.png` |
| rotate | ✅ | 6997 | 12 | 2 | 3 | - | 가로 667×375 | `iphone-375/31-rotate.png` `iphone-375/29-rotate-landscape.png` `iphone-375/30-rotate-landscape-menu.png` |
| rotate-back | ✅ | 1537 | 14 | 0 | 3 | - | 세로 복귀 375×667 | `iphone-375/32-rotate-back.png` |

### ① 겹침 (104쌍, 종류: ui=일반 UI끼리, panel=HUD 패널과, toast=토스트와, dialog=모달과)

| 종류 | A | B | 교차 px² | 작은 쪽 대비 | A rect | B rect | 단계 |
|---|---|---|---|---|---|---|---|
| ui | section.mgw-settings「화면과 이동 설정」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 24335 | 0.9 | {"x":45,"y":132,"w":310,"h":517} | {"x":15,"y":447,"w":345,"h":79} | settings-world, minimap, dollhouse, rotate, rotate-landscape, rotate-landscape-menu, rotate-back |
| ui | nav.mg-hud-actions.mg-glass「인사와 응원」 | section.mgw-settings「화면과 이동 설정」 | 20460 | 0.9 | {"x":16,"y":511,"w":343,"h":66} | {"x":45,"y":132,"w":310,"h":517} | settings-world, minimap, dollhouse, rotate, rotate-landscape, rotate-landscape-menu, rotate-back |
| ui | section.mgw-settings「화면과 이동 설정」 | aside.npc-nearby.npc-panel「근처 트레이너」 | 20135 | 0.96 | {"x":45,"y":132,"w":310,"h":517} | {"x":183,"y":250,"w":180,"h":117} | settings-world, minimap, dollhouse, rotate, rotate-landscape, rotate-landscape-menu, rotate-back |
| ui | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | section.mgw-settings「화면과 이동 설정」 | 16120 | 0.61 | {"x":0,"y":597,"w":375,"h":70} | {"x":45,"y":132,"w":310,"h":517} | settings-world, minimap, dollhouse, rotate, rotate-landscape, rotate-landscape-menu, rotate-back |
| ui | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | section.mgw-settings「화면과 이동 설정」 | 11364 | 0.73 | {"x":12,"y":252,"w":124,"h":125} | {"x":45,"y":132,"w":310,"h":517} | settings-world, minimap, dollhouse, rotate-back |
| ui | section.mgw-settings「화면과 이동 설정」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 10891 | 0.85 | {"x":45,"y":132,"w":310,"h":517} | {"x":12,"y":178,"w":227,"h":56} | settings-world, minimap, dollhouse, rotate-back |
| ui | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | section.mgw-settings「화면과 이동 설정」 | 8564 | 0.83 | {"x":130,"y":126,"w":235,"h":44} | {"x":45,"y":132,"w":310,"h":517} | settings-world, minimap, dollhouse, rotate, rotate-landscape, rotate-landscape-menu, rotate-back |
| ui | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | div.mgw-joystickBase | 7744 | 1 | {"x":12,"y":127,"w":198,"h":156} | {"x":21,"y":195,"w":88,"h":88} | rotate, rotate-landscape, rotate-landscape-menu |
| ui | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 7720 | 0.25 | {"x":12,"y":127,"w":198,"h":156} | {"x":114,"y":195,"w":440,"h":80} | rotate, rotate-landscape, rotate-landscape-menu |
| ui | aside.npc-nearby.npc-panel「근처 트레이너」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 6280 | 0.23 | {"x":475,"y":125,"w":180,"h":155} | {"x":114,"y":195,"w":440,"h":80} | rotate, rotate-landscape, rotate-landscape-menu |
| ui | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | section.mgw-settings「화면과 이동 설정」 | 5679 | 1 | {"x":123,"y":331,"w":129,"h":44} | {"x":45,"y":132,"w":310,"h":517} | settings-world, minimap, dollhouse, rotate, rotate-landscape, rotate-landscape-menu, rotate-back |
| ui | section.mgw-settings「화면과 이동 설정」 | div.mgw-joystickBase | 5632 | 0.73 | {"x":45,"y":132,"w":310,"h":517} | {"x":21,"y":468,"w":88,"h":88} | settings-world, minimap, dollhouse, rotate-back |
| ui | div.mgw-joystickBase | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 4990 | 0.64 | {"x":21,"y":468,"w":88,"h":88} | {"x":15,"y":447,"w":345,"h":79} | zone-posing, zone-posing-entry, equipment, equipment-info, equipment-demo, panel-attendance, panel-meals, panel-workouts, panel-inquiries, settings-hud, settings-world, minimap, dollhouse, rotate-back |
| ui | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 4802 | 0.21 | {"x":16,"y":511,"w":343,"h":66} | {"x":15,"y":447,"w":345,"h":79} | zone-posing, zone-posing-entry, equipment, equipment-info, equipment-demo, panel-attendance, panel-meals, panel-workouts, panel-inquiries, settings-hud, settings-world, minimap, dollhouse, rotate, rotate-landscape, rotate-landscape-menu, rotate-back |
| ui | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mgw-joystickBase | 3986 | 0.51 | {"x":16,"y":511,"w":343,"h":66} | {"x":21,"y":468,"w":88,"h":88} | enter, move, look, infodesk, infodesk-profile-프리웨이트트레이너, honeyram, zone-free, zone-free-profile-프리웨이트트레이너, zone-yoga, zone-yoga-profile-헐크호건, zone-cardio, zone-cardio-profile-헐크호건, zone-posing, zone-posing-entry, equipment, equipment-info, equipment-demo, panel-attendance, panel-meals, panel-workouts, panel-inquiries, settings-hud, settings-world, minimap, dollhouse, rotate-back |
| ui | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 3630 | 0.15 | {"x":154,"y":219,"w":360,"h":66} | {"x":12,"y":127,"w":198,"h":156} | rotate, rotate-landscape, rotate-landscape-menu |
| ui | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | aside.npc-nearby.npc-panel「근처 트레이너」 | 2456 | 0.43 | {"x":123,"y":331,"w":129,"h":44} | {"x":183,"y":250,"w":180,"h":117} | enter, move, look, infodesk, honeyram, zone-free, zone-yoga, zone-cardio, zone-posing, equipment, equipment-info, equipment-demo, panel-attendance, panel-meals, panel-workouts, panel-inquiries, settings-hud, settings-world, minimap, dollhouse, rotate-back |
| ui | nav.mg-hud-actions.mg-glass「인사와 응원」 | aside.npc-nearby.npc-panel「근처 트레이너」 | 2339 | 0.1 | {"x":154,"y":219,"w":360,"h":66} | {"x":475,"y":125,"w":180,"h":155} | rotate, rotate-landscape, rotate-landscape-menu |
| ui | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 573 | 0.1 | {"x":123,"y":331,"w":129,"h":44} | {"x":12,"y":252,"w":124,"h":125} | zone-posing, zone-posing-entry, equipment, equipment-info, equipment-demo, panel-attendance, panel-meals, panel-workouts, panel-inquiries, settings-hud, settings-world, minimap, dollhouse, rotate-back |
| ui | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | 376 | 0.07 | {"x":123,"y":331,"w":129,"h":44} | {"x":12,"y":252,"w":124,"h":108} | move, look, infodesk, infodesk-profile-프리웨이트트레이너, honeyram, zone-free, zone-free-profile-프리웨이트트레이너 |
| ui | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mgw-minimap「미니맵, 현재 요가·명상 Zone」 | 376 | 0.07 | {"x":123,"y":331,"w":129,"h":44} | {"x":12,"y":252,"w":124,"h":108} | zone-yoga, zone-yoga-profile-헐크호건 |
| ui | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mgw-minimap「미니맵, 현재 유산소 Zone」 | 376 | 0.07 | {"x":123,"y":331,"w":129,"h":44} | {"x":12,"y":252,"w":124,"h":108} | zone-cardio, zone-cardio-profile-헐크호건 |
| panel | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | section.mgw-settings「화면과 이동 설정」 | 64170 | 0.59 | {"x":0,"y":150,"w":667,"h":225} | {"x":337,"y":7,"w":310,"h":350} | rotate-landscape-menu |
| panel | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 46690 | 1 | {"x":0,"y":305,"w":667,"h":70} | {"x":0,"y":150,"w":667,"h":225} | rotate-landscape-menu |
| panel | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 35200 | 1 | {"x":0,"y":150,"w":667,"h":225} | {"x":114,"y":195,"w":440,"h":80} | rotate-landscape-menu |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | aside.npc-nearby.npc-panel「근처 트레이너」 | 27405 | 0.9 | {"x":0,"y":267,"w":375,"h":400} | {"x":183,"y":250,"w":180,"h":169} | honeyram |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 27083 | 1 | {"x":0,"y":267,"w":375,"h":400} | {"x":15,"y":447,"w":345,"h":79} | equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 27083 | 1 | {"x":0,"y":267,"w":375,"h":400} | {"x":15,"y":447,"w":345,"h":79} | panel-attendance |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 27083 | 1 | {"x":0,"y":267,"w":375,"h":400} | {"x":15,"y":447,"w":345,"h":79} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 27083 | 1 | {"x":0,"y":267,"w":375,"h":400} | {"x":15,"y":447,"w":345,"h":79} | panel-workouts |
| panel | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 27083 | 1 | {"x":0,"y":267,"w":375,"h":400} | {"x":15,"y":447,"w":345,"h":79} | panel-inquiries |
| dialog | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 26926 | 0.99 | {"x":16,"y":33,"w":343,"h":600} | {"x":15,"y":447,"w":345,"h":79} | settings-hud |
| panel | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 26384 | 0.85 | {"x":0,"y":150,"w":667,"h":225} | {"x":12,"y":127,"w":198,"h":156} | rotate-landscape-menu |
| panel | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | 26250 | 1 | {"x":0,"y":597,"w":375,"h":70} | {"x":0,"y":267,"w":375,"h":400} | honeyram |
| panel | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | 26250 | 1 | {"x":0,"y":597,"w":375,"h":70} | {"x":0,"y":267,"w":375,"h":400} | equipment, equipment-info, equipment-demo |
| panel | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 26250 | 1 | {"x":0,"y":597,"w":375,"h":70} | {"x":0,"y":267,"w":375,"h":400} | panel-attendance |
| panel | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 26250 | 1 | {"x":0,"y":597,"w":375,"h":70} | {"x":0,"y":267,"w":375,"h":400} | panel-meals |
| panel | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 26250 | 1 | {"x":0,"y":597,"w":375,"h":70} | {"x":0,"y":267,"w":375,"h":400} | panel-workouts |
| panel | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 26250 | 1 | {"x":0,"y":597,"w":375,"h":70} | {"x":0,"y":267,"w":375,"h":400} | panel-inquiries |
| panel | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 23760 | 1 | {"x":154,"y":219,"w":360,"h":66} | {"x":0,"y":150,"w":667,"h":225} | rotate-landscape-menu |
| panel | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | aside.npc-nearby.npc-panel「근처 트레이너」 | 23355 | 0.84 | {"x":0,"y":150,"w":667,"h":225} | {"x":475,"y":125,"w":180,"h":155} | rotate-landscape-menu |
| dialog | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | 22638 | 1 | {"x":16,"y":511,"w":343,"h":66} | {"x":16,"y":33,"w":343,"h":600} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| panel | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | 22638 | 1 | {"x":16,"y":511,"w":343,"h":66} | {"x":0,"y":267,"w":375,"h":400} | honeyram |
| dialog | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | 22638 | 1 | {"x":16,"y":511,"w":343,"h":66} | {"x":16,"y":33,"w":343,"h":600} | zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건 |
| panel | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | 22638 | 1 | {"x":16,"y":511,"w":343,"h":66} | {"x":0,"y":267,"w":375,"h":400} | equipment, equipment-info, equipment-demo |
| panel | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 22638 | 1 | {"x":16,"y":511,"w":343,"h":66} | {"x":0,"y":267,"w":375,"h":400} | panel-attendance |
| panel | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 22638 | 1 | {"x":16,"y":511,"w":343,"h":66} | {"x":0,"y":267,"w":375,"h":400} | panel-meals |
| panel | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 22638 | 1 | {"x":16,"y":511,"w":343,"h":66} | {"x":0,"y":267,"w":375,"h":400} | panel-workouts |
| panel | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 22638 | 1 | {"x":16,"y":511,"w":343,"h":66} | {"x":0,"y":267,"w":375,"h":400} | panel-inquiries |
| dialog | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | 22638 | 1 | {"x":16,"y":511,"w":343,"h":66} | {"x":16,"y":33,"w":343,"h":600} | settings-hud |
| dialog | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | aside.npc-nearby.npc-panel「근처 트레이너」 | 20603 | 0.98 | {"x":16,"y":33,"w":343,"h":600} | {"x":183,"y":250,"w":180,"h":117} | settings-hud |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | aside.npc-nearby.npc-panel「근처 트레이너」 | 18045 | 0.86 | {"x":0,"y":267,"w":375,"h":400} | {"x":183,"y":250,"w":180,"h":117} | equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | aside.npc-nearby.npc-panel「근처 트레이너」 | 18045 | 0.86 | {"x":0,"y":267,"w":375,"h":400} | {"x":183,"y":250,"w":180,"h":117} | panel-attendance |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | aside.npc-nearby.npc-panel「근처 트레이너」 | 18045 | 0.86 | {"x":0,"y":267,"w":375,"h":400} | {"x":183,"y":250,"w":180,"h":117} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | aside.npc-nearby.npc-panel「근처 트레이너」 | 18045 | 0.86 | {"x":0,"y":267,"w":375,"h":400} | {"x":183,"y":250,"w":180,"h":117} | panel-workouts |
| panel | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | aside.npc-nearby.npc-panel「근처 트레이너」 | 18045 | 0.86 | {"x":0,"y":267,"w":375,"h":400} | {"x":183,"y":250,"w":180,"h":117} | panel-inquiries |
| dialog | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 14985 | 0.97 | {"x":16,"y":33,"w":343,"h":600} | {"x":12,"y":252,"w":124,"h":125} | settings-hud |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 13648 | 0.88 | {"x":0,"y":267,"w":375,"h":400} | {"x":12,"y":252,"w":124,"h":125} | equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 13648 | 0.88 | {"x":0,"y":267,"w":375,"h":400} | {"x":12,"y":252,"w":124,"h":125} | panel-attendance |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 13648 | 0.88 | {"x":0,"y":267,"w":375,"h":400} | {"x":12,"y":252,"w":124,"h":125} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 13648 | 0.88 | {"x":0,"y":267,"w":375,"h":400} | {"x":12,"y":252,"w":124,"h":125} | panel-workouts |
| panel | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 13648 | 0.88 | {"x":0,"y":267,"w":375,"h":400} | {"x":12,"y":252,"w":124,"h":125} | panel-inquiries |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | 13005 | 0.97 | {"x":16,"y":33,"w":343,"h":600} | {"x":12,"y":252,"w":124,"h":108} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| dialog | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | div.mgw-minimap「미니맵, 현재 요가·명상 Zone」 | 13005 | 0.97 | {"x":16,"y":33,"w":343,"h":600} | {"x":12,"y":252,"w":124,"h":108} | zone-yoga-profile-헐크호건 |
| dialog | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | div.mgw-minimap「미니맵, 현재 유산소 Zone」 | 13005 | 0.97 | {"x":16,"y":33,"w":343,"h":600} | {"x":12,"y":252,"w":124,"h":108} | zone-cardio-profile-헐크호건 |
| dialog | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | 12570 | 0.48 | {"x":0,"y":597,"w":375,"h":70} | {"x":16,"y":33,"w":343,"h":600} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| dialog | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | 12570 | 0.48 | {"x":0,"y":597,"w":375,"h":70} | {"x":16,"y":33,"w":343,"h":600} | zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건 |
| dialog | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | 12570 | 0.48 | {"x":0,"y":597,"w":375,"h":70} | {"x":16,"y":33,"w":343,"h":600} | settings-hud |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-help「조이스틱으로 천천히 걸어 보세요.조이스틱 이동 · 」 | 12515 | 0.98 | {"x":16,"y":33,"w":343,"h":600} | {"x":12,"y":178,"w":227,"h":56} | infodesk-profile-프리웨이트트레이너 |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 12515 | 0.98 | {"x":16,"y":33,"w":343,"h":600} | {"x":12,"y":178,"w":227,"h":56} | zone-free-profile-프리웨이트트레이너 |
| dialog | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 12515 | 0.98 | {"x":16,"y":33,"w":343,"h":600} | {"x":12,"y":178,"w":227,"h":56} | zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건 |
| dialog | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 12515 | 0.98 | {"x":16,"y":33,"w":343,"h":600} | {"x":12,"y":178,"w":227,"h":56} | settings-hud |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | 11602 | 0.86 | {"x":0,"y":267,"w":375,"h":400} | {"x":12,"y":252,"w":124,"h":108} | honeyram |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | 10092 | 0.97 | {"x":16,"y":33,"w":343,"h":600} | {"x":130,"y":126,"w":235,"h":44} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| dialog | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | 10092 | 0.97 | {"x":16,"y":33,"w":343,"h":600} | {"x":130,"y":126,"w":235,"h":44} | zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건 |
| dialog | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | 10092 | 0.97 | {"x":16,"y":33,"w":343,"h":600} | {"x":130,"y":126,"w":235,"h":44} | settings-hud |
| dialog | div.mg-hud-tools.mg-glass「공간 설정」 | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | 9360 | 0.98 | {"x":179,"y":68,"w":184,"h":52} | {"x":16,"y":33,"w":343,"h":600} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| dialog | div.mg-hud-tools.mg-glass「공간 설정」 | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | 9360 | 0.98 | {"x":179,"y":68,"w":184,"h":52} | {"x":16,"y":33,"w":343,"h":600} | zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건 |
| dialog | div.mg-hud-tools.mg-glass「공간 설정」 | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | 9360 | 0.98 | {"x":179,"y":68,"w":184,"h":52} | {"x":16,"y":33,"w":343,"h":600} | settings-hud |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-joystickBase | 7744 | 1 | {"x":16,"y":33,"w":343,"h":600} | {"x":21,"y":468,"w":88,"h":88} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":267,"w":375,"h":400} | {"x":21,"y":468,"w":88,"h":88} | honeyram |
| dialog | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | div.mgw-joystickBase | 7744 | 1 | {"x":16,"y":33,"w":343,"h":600} | {"x":21,"y":468,"w":88,"h":88} | zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건 |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":267,"w":375,"h":400} | {"x":21,"y":468,"w":88,"h":88} | equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":267,"w":375,"h":400} | {"x":21,"y":468,"w":88,"h":88} | panel-attendance |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":267,"w":375,"h":400} | {"x":21,"y":468,"w":88,"h":88} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":267,"w":375,"h":400} | {"x":21,"y":468,"w":88,"h":88} | panel-workouts |
| panel | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":267,"w":375,"h":400} | {"x":21,"y":468,"w":88,"h":88} | panel-inquiries |
| dialog | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":16,"y":33,"w":343,"h":600} | {"x":21,"y":468,"w":88,"h":88} | settings-hud |
| panel | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":150,"w":667,"h":225} | {"x":21,"y":195,"w":88,"h":88} | rotate-landscape-menu |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | 5679 | 1 | {"x":123,"y":331,"w":129,"h":44} | {"x":16,"y":33,"w":343,"h":600} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| panel | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | 5679 | 1 | {"x":123,"y":331,"w":129,"h":44} | {"x":0,"y":267,"w":375,"h":400} | honeyram |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | 5679 | 1 | {"x":123,"y":331,"w":129,"h":44} | {"x":16,"y":33,"w":343,"h":600} | zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건 |
| panel | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | 5679 | 1 | {"x":123,"y":331,"w":129,"h":44} | {"x":0,"y":267,"w":375,"h":400} | equipment, equipment-info, equipment-demo |
| panel | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 5679 | 1 | {"x":123,"y":331,"w":129,"h":44} | {"x":0,"y":267,"w":375,"h":400} | panel-attendance |
| panel | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 5679 | 1 | {"x":123,"y":331,"w":129,"h":44} | {"x":0,"y":267,"w":375,"h":400} | panel-meals |
| panel | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 5679 | 1 | {"x":123,"y":331,"w":129,"h":44} | {"x":0,"y":267,"w":375,"h":400} | panel-workouts |
| panel | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 5679 | 1 | {"x":123,"y":331,"w":129,"h":44} | {"x":0,"y":267,"w":375,"h":400} | panel-inquiries |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | 5679 | 1 | {"x":123,"y":331,"w":129,"h":44} | {"x":16,"y":33,"w":343,"h":600} | settings-hud |
| dialog | div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | 4298 | 0.5 | {"x":12,"y":12,"w":194,"h":44} | {"x":16,"y":33,"w":343,"h":600} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| dialog | div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | 4298 | 0.5 | {"x":12,"y":12,"w":194,"h":44} | {"x":16,"y":33,"w":343,"h":600} | zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건 |
| dialog | div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 | div.mg-dialog.mg-glass「나에게 편한 환경그래픽과 화면 방식은 이 기기에 저」 | 4298 | 0.5 | {"x":12,"y":12,"w":194,"h":44} | {"x":16,"y":33,"w":343,"h":600} | settings-hud |
| toast | div.mg-toast.mg-glass「오늘 출석 완료 · +10 P」 | div.mgw-joystickBase | 4286 | 0.55 | {"x":16,"y":447,"w":343,"h":70} | {"x":21,"y":468,"w":88,"h":88} | enter |
| panel | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 2839 | 0.5 | {"x":269,"y":128,"w":129,"h":44} | {"x":0,"y":150,"w":667,"h":225} | rotate-landscape-menu |
| toast | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-toast.mg-glass「오늘 출석 완료 · +10 P」 | 2058 | 0.09 | {"x":16,"y":511,"w":343,"h":66} | {"x":16,"y":447,"w":343,"h":70} | enter |

### ① 화면 밖 넘침 (13) · 가로 스크롤: 없음

- section.mg-entry.mg-glass「당신의 속도로 시작해요처음이어도 괜찮아요.천천히 둘」 rect {"x":16,"y":388,"w":343,"h":1103} 넘침 {"left":0,"top":0,"right":0,"bottom":824} — landing, signup
- footer.mg-landing-footer「잘하는 것보다, 시작하는 마음.아직은 체험 공간이에」 rect {"x":16,"y":1515,"w":343,"h":44} 넘침 {"left":0,"top":0,"right":0,"bottom":892} — landing, signup
- header.mg-brandbar「MIND GYM운동을 시작하는, 가장 편한 방법디자」 rect {"x":16,"y":-786,"w":343,"h":44} 넘침 {"left":0,"top":786,"right":0,"bottom":0} — signup
- section.mg-landing-visual「가상 헬스장 미리보기」 rect {"x":16,"y":-726,"w":343,"h":300} 넘침 {"left":0,"top":726,"right":0,"bottom":0} — signup
- div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 rect {"x":12,"y":-109,"w":194,"h":44} 넘침 {"left":0,"top":109,"right":0,"bottom":0} — rotate, rotate-landscape-menu
- div.mg-hud-tools.mg-glass「공간 설정」 rect {"x":471,"y":-113,"w":184,"h":52} 넘침 {"left":0,"top":113,"right":0,"bottom":0} — rotate, rotate-landscape-menu
- nav.mg-hud-tabs.mg-glass「내 활동 모바일」 rect {"x":0,"y":430,"w":667,"h":70} 넘침 {"left":0,"top":0,"right":0,"bottom":125} — rotate-landscape
- nav.mg-hud-actions.mg-glass「인사와 응원」 rect {"x":154,"y":344,"w":360,"h":66} 넘침 {"left":0,"top":0,"right":0,"bottom":35} — rotate-landscape
- div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 rect {"x":12,"y":252,"w":198,"h":156} 넘침 {"left":0,"top":0,"right":0,"bottom":33} — rotate-landscape
- section.mgw-settings「화면과 이동 설정」 rect {"x":337,"y":132,"w":310,"h":350} 넘침 {"left":0,"top":0,"right":0,"bottom":107} — rotate-landscape
- div.mgw-joystickBase rect {"x":21,"y":320,"w":88,"h":88} 넘침 {"left":0,"top":0,"right":0,"bottom":33} — rotate-landscape
- aside.npc-nearby.npc-panel「근처 트레이너」 rect {"x":475,"y":250,"w":180,"h":155} 넘침 {"left":0,"top":0,"right":0,"bottom":30} — rotate-landscape
- div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 rect {"x":114,"y":320,"w":440,"h":80} 넘침 {"left":0,"top":0,"right":0,"bottom":25} — rotate-landscape

### ① 터치 타깃 < 44px (8)

- button「입체」 39×38 type=button — equipment, equipment-demo
- button「정면」 39×38 type=button — equipment, equipment-demo
- button「측면」 39×38 type=button — equipment, equipment-demo
- button「단계별」 49×38 type=button — equipment, equipment-demo
- button「0.5×」 42×38 type=button — equipment, equipment-demo
- button「1×」 31×38 type=button — equipment, equipment-demo
- input 272×16 type=range — settings-world, minimap, dollhouse, rotate, rotate-landscape, rotate-back
- input 272×20 type=checkbox — settings-world, minimap, dollhouse, rotate, rotate-landscape, rotate-back

### ⑥ 레이아웃 맞춤(캔버스·HUD) 불일치 (3)

- rotate: {"what":"hud≠viewport","hud":{"x":0,"y":-125,"w":667,"h":500},"viewport":{"w":667,"h":375},"step":"rotate"}
- rotate-landscape: {"what":"hud≠viewport","hud":{"x":0,"y":0,"w":667,"h":500},"viewport":{"w":667,"h":375},"step":"rotate-landscape"}
- rotate-landscape-menu: {"what":"hud≠viewport","hud":{"x":0,"y":-125,"w":667,"h":500},"viewport":{"w":667,"h":375},"step":"rotate-landscape-menu"}

### ⑤ axe 위반 (0)


### ③ 콘솔·pageerror·네트워크 (오류 0, 경고 4, pageerror 0, 네트워크 0)

- console.warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead. — landing, enter, equipment

### ⑦ 불필요 요소 후보 (중복 이름 0 · /dev 링크 1 · 의심 문구 8 · 개발 표시 0)

- /dev 링크 /dev/ui (a.mg-gallery-link「디자인 둘러보기」) — landing, signup
- 문구「아직은 체험 공간이에요. 함께 채워갈 준비 중입니다.」 footer.mg-landing-footer「잘하는 것보다, 시작하는 마음.아직은 체험 공간이에」 — landing, signup
- 문구「12/30 · 예시」 div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 — enter, move, look, infodesk, infodesk-profile-프리웨이트트레이너, honeyram, zone-free, zone-free-profile-프리웨이트트레이너, zone-yoga, zone-yoga-profile-헐크호건, zone-cardio, zone-cardio-profile-헐크호건, zone-posing, zone-posing-entry, equipment, equipment-info, equipment-demo, panel-attendance, panel-meals, panel-workouts, panel-inquiries, settings-hud, settings-world, minimap, dollhouse, rotate, rotate-landscape, rotate-landscape-menu, rotate-back
- 문구「답변 준비 중(대기열)」 p「답변 준비 중(대기열)」 — honeyram
- 문구「실서비스 안내 예시」 p「실서비스 안내 예시」 — honeyram
- 문구「이력 준비 중」 div.npc-profile「●TRAINER평소엔 장난기 만렙, 수업 시간엔 단」 — zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건
- 문구「12 fps」 span「fps」 — equipment-demo
- 문구「이 브라우저에 저장되는 체험이에요. 외부 AI 서비스나 실제 담당자에게 전송되지 않으니 예시 내용으로 이용해 주세요.」 p「이 브라우저에 저장되는 체험이에요. 외부 AI 서비」 — panel-inquiries
- 문구「이 브라우저에서 가입·출석·기록·문의 흐름을 체험해요. 실제 상담 전달은 연결 전이에요.」 p「이 브라우저에서 가입·출석·기록·문의 흐름을 체험해」 — rotate-landscape-menu

### 이동 기록

- move: 1.96m
- look: 0°
- zone-free: 프리웨이트 Zone 도착 2239ms 거리 0.03m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-yoga: 요가·명상 Zone 도착 7674ms 거리 0.06m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-cardio: 유산소 Zone 도착 2266ms 거리 0.04m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-posing: Posing Room · 포징 룸 도착 11160ms 거리 0.06m 상태「도착했어요. 주변 기구를 눌러 보세요.」

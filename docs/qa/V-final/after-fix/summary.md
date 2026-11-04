# V-final 자동 점검 요약 (prod) — 2026-11-04T11:23:05.739Z → 2026-11-04T11:35:47.337Z

- 대상: http://127.0.0.1:3808 · 모드 prod · 렌더러: 헤드리스 Chromium + SwiftShader(소프트웨어, 성능 수치는 실기기가 아님)
- 기기 4개 · 검사 all · FPS 표본 4s
- 개발용 라우트 응답(프로덕션 서버): /dev/ui 404 · /dev/smoke 404 · /dev/sim 404 · /dev/npc 404 · /admin 200 · /trainer 200 · /privacy 200 · /terms 200

## 1. 기기별 결과표

| 기기 | 단계 성공/전체 | 겹침(ui/panel/toast/dialog) | 넘침 | 터치<44 | axe(serious+/전체) | 콘솔 오류/경고 | pageerror | 네트워크 | 랜딩 월드 준비 | 입장→월드 |
|---|---|---|---|---|---|---|---|---|---|---|
| PC 1440×900 | 23/24 | 0/1/0/5 | 3 | 1 | 0/1 | 0/4 | 0 | 0 | 2530ms | 1711ms |
| iPad 768×1024 세로(+가로 회전) | 22/23 | 0/31/0/6 | 3 | 1 | 0/1 | 0/4 | 0 | 0 | 2299ms | 1499ms |
| iPhone 390×844 | 22/23 | 6/28/3/17 | 4 | 5 | 0/1 | 0/4 | 0 | 0 | 2233ms | 1250ms |
| Galaxy 360×800 | 22/23 | 7/30/1/23 | 4 | 5 | 0/1 | 0/4 | 0 | 0 | 2785ms | 1214ms |

## 2. FPS(티어별, 소프트웨어 렌더러 — 실기기 성능 아님)

| 기기 | 티어 | 평균 fps | p50 ms | p95 ms | 최대 ms | 프레임 |
|---|---|---|---|---|---|---|
| PC 1440×900 | low | 13.9 | 66.7 | 133.3 | 150 | 57 |
| PC 1440×900 | medium | 6 | 166.6 | 333.3 | 350 | 24 |
| PC 1440×900 | high | 4.1 | 216.6 | 650 | 650 | 19 |
| iPad 768×1024 세로(+가로 회전) | low | 22.3 | 50 | 83.3 | 83.4 | 90 |
| iPad 768×1024 세로(+가로 회전) | medium | 8.3 | 116.6 | 283.3 | 383.3 | 34 |
| iPhone 390×844 | low | 29.7 | 33.3 | 50 | 83.4 | 119 |
| iPhone 390×844 | medium | 13.5 | 66.7 | 133.4 | 166.7 | 54 |
| Galaxy 360×800 | low | 33.5 | 33.3 | 50 | 50.1 | 134 |
| Galaxy 360×800 | medium | 15.2 | 66.6 | 133.3 | 133.4 | 61 |

## 3. 로딩 시간

| 기기 | 랜딩 DCL(측정) | 랜딩 DCL(nav) | load | 문서 KB | 리소스 수/KB | 랜딩 월드 준비 | 입장→HUD | 입장→월드 준비 | 입장 시점 | 그래픽 티어/모드 | GPU |
|---|---|---|---|---|---|---|---|---|---|---|---|
| PC 1440×900 | 51 | 49 | 644 | 5 | 80/3731 | 2530 | 1207 | 1711 | third | medium/3d | ANGLE (Google, Vulkan 1.3.0 (SwiftShader |
| iPad 768×1024 세로(+가로 회전) | 67 | 63 | 298 | 5 | 84/3395 | 2299 | 993 | 1499 | third | medium/3d | ANGLE (Google, Vulkan 1.3.0 (SwiftShader |
| iPhone 390×844 | 70 | 62 | 222 | 5 | 79/3382 | 2233 | 823 | 1250 | third | low/3d | ANGLE (Google, Vulkan 1.3.0 (SwiftShader |
| Galaxy 360×800 | 87 | 85 | 219 | 5 | 79/3382 | 2785 | 830 | 1214 | third | low/3d | ANGLE (Google, Vulkan 1.3.0 (SwiftShader |

## 기기: PC 1440×900 (pc-1440) · 1440×900 @1x

### 단계

| 단계 | 결과 | ms | 겹침 | 넘침 | 터치<44 | axe | 메모 | 스크린샷 |
|---|---|---|---|---|---|---|---|---|
| landing | ✅ | 3780 | 0 | 3 | 0 | 0 | 월드 준비 2530ms | `pc-1440/01-landing.png` |
| signup | ✅ | 2171 | 0 | 3 | 0 | 0 | 닉네임 vfpc1442zi3 · male | `pc-1440/02-signup.png` |
| enter | ✅ | 4209 | 0 | 0 | 0 | 0 | 시점 third · HUD 1207ms · 월드 1711ms · 토스트「오늘 출석 완료 · +10 P」 | `pc-1440/03-enter.png` |
| move | ✅ | 4167 | 0 | 0 | 0 | - | W 키 0.8s → 1.27m | `pc-1440/04-move.png` |
| look | ✅ | 1226 | 0 | 0 | 0 | - | 드래그 90px → 12.9° | `pc-1440/05-look.png` |
| infodesk | ✅ | 6925 | 0 | 0 | 0 | - | NPC 프로필 프리웨이트 트레이너 | `pc-1440/07-infodesk.png` `pc-1440/06-infodesk-profile-프리웨이트트레이너.png` |
| honeyram | ✅ | 772 | 0 | 0 | 0 | 0 | 하니램봇 패널 | `pc-1440/08-honeyram.png` |
| zone-free | ✅ | 10195 | 0 | 0 | 0 | - | 프리웨이트 Zone 도착 2791ms(미니맵 프리웨이트 Zone) · NPC 프로필 프리웨이트 트레이너 | `pc-1440/10-zone-free.png` `pc-1440/09-zone-free-profile-프리웨이트트레이너.png` |
| zone-yoga | ✅ | 18721 | 0 | 0 | 0 | - | 요가·명상 Zone 도착 11561ms(미니맵 요가·명상 Zone) · NPC 프로필 헐크호건 | `pc-1440/12-zone-yoga.png` `pc-1440/11-zone-yoga-profile-헐크호건.png` |
| zone-cardio | ✅ | 10261 | 0 | 0 | 0 | - | 유산소 Zone 도착 3037ms(미니맵 유산소 Zone) · NPC 프로필 헐크호건 | `pc-1440/14-zone-cardio.png` `pc-1440/13-zone-cardio-profile-헐크호건.png` |
| zone-posing | ✅ | 28051 | 0 | 0 | 0 | - | Posing Room · 포징 룸 도착 19103ms · 포즈 선택·닫기 (click) | `pc-1440/17-zone-posing.png` `pc-1440/15-zone-posing-entry.png` `pc-1440/16-zone-posing-dialog.png` |
| equipment | ✅ | 12689 | 1 | 0 | 1 | 0 | 기구 정보 → 시연 → 체험 | `pc-1440/20-equipment.png` `pc-1440/18-equipment-info.png` `pc-1440/19-equipment-demo.png` |
| panel-attendance | ✅ | 710 | 0 | 0 | 0 | 0 | 패널「출석」 | `pc-1440/21-panel-attendance.png` |
| panel-meals | ✅ | 727 | 0 | 0 | 0 | 0 | 패널「식단」 | `pc-1440/22-panel-meals.png` |
| panel-workouts | ✅ | 695 | 0 | 0 | 0 | 0 | 패널「운동」 | `pc-1440/23-panel-workouts.png` |
| panel-inquiries | ✅ | 685 | 0 | 0 | 0 | 0 | 패널「문의」 | `pc-1440/24-panel-inquiries.png` |
| settings-hud | ❌ locator.click: Timeout 20000ms exceeded. | 20039 | 0 | 0 | 0 | 1 |  | `pc-1440/25-settings-hud.png` |
| settings-world | ✅ | 157 | 0 | 0 | 0 | - | 월드 설정(화면 품질·시야각·이동) | `pc-1440/26-settings-world.png` |
| minimap | ✅ | 13 | 0 | 0 | 0 | - | 미니맵 Posing Room · 포징 룸 (29.32, 18.62) | `pc-1440/27-minimap.png` |
| dollhouse | ✅ | 7138 | 0 | 0 | 0 | - | 전체 지도 → 재입장(third) | `pc-1440/29-dollhouse.png` `pc-1440/28-dollhouse-view.png` |
| fps | ✅ | 20607 | - | - | - | - | 자동=자동 (낮음) · low 13.9fps(p95 133.3ms) · medium 6fps(p95 333.3ms) · high 4.1fps(p95 650ms) | `pc-1440/30-fps.png` |
| resize-1280x720 | ✅ | 1541 | 0 | 0 | 0 | - | 창 1280×720 | `pc-1440/31-resize-1280x720.png` |
| resize-1024x768 | ✅ | 1577 | 0 | 0 | 0 | - | 창 1024×768 | `pc-1440/32-resize-1024x768.png` |
| resize-back | ✅ | 1366 | 0 | 0 | 0 | - | 원래 크기 1440×900 | `pc-1440/33-resize-back.png` |

### ① 겹침 (6쌍, 종류: ui=일반 UI끼리, panel=HUD 패널과, toast=토스트와, dialog=모달과)

| 종류 | A | B | 교차 px² | 작은 쪽 대비 | A rect | B rect | 단계 |
|---|---|---|---|---|---|---|---|
| dialog | aside.mg-hud-context.mg-glass「주변 공간 안내」 | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 45575 | 1 | {"x":1146,"y":611,"w":270,"h":169} | {"x":1064,"y":16,"w":360,"h":868} | zone-posing-dialog |
| panel | aside.mg-hud-context.mg-glass「주변 공간 안내」 | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | 45575 | 1 | {"x":1146,"y":611,"w":270,"h":169} | {"x":1056,"y":132,"w":360,"h":760} | equipment, equipment-info, equipment-demo |
| dialog | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 12408 | 1 | {"x":1138,"y":80,"w":282,"h":44} | {"x":1064,"y":16,"w":360,"h":868} | zone-posing-dialog |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | 5954 | 1 | {"x":652,"y":470,"w":135,"h":44} | {"x":480,"y":71,"w":480,"h":759} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | 5954 | 1 | {"x":652,"y":470,"w":135,"h":44} | {"x":480,"y":147,"w":480,"h":607} | zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건 |
| dialog | div.mg-hud-tools.mg-glass「공간 설정」 | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 4992 | 1 | {"x":1320,"y":24,"w":96,"h":52} | {"x":1064,"y":16,"w":360,"h":868} | zone-posing-dialog |

### ① 화면 밖 넘침 (3) · 가로 스크롤: 없음

- section.mg-entry.mg-glass「당신의 속도로 시작해요처음이어도 괜찮아요.천천히 둘」 rect {"x":40,"y":104,"w":360,"h":1111} 넘침 {"left":0,"top":0,"right":0,"bottom":315} — landing, signup
- section.mg-landing-visual「가상 헬스장 미리보기」 rect {"x":436,"y":104,"w":964,"h":1111} 넘침 {"left":0,"top":0,"right":0,"bottom":315} — landing, signup
- footer.mg-landing-footer「잘하는 것보다, 시작하는 마음.아직은 체험 공간이에」 rect {"x":40,"y":1247,"w":1360,"h":18} 넘침 {"left":0,"top":0,"right":0,"bottom":365} — landing, signup

### ① 터치 타깃 < 44px (1)

- button「1×」 37×44 type=button — equipment, equipment-demo

### ⑥ 레이아웃 맞춤(캔버스·HUD) 불일치 (0)


### ⑤ axe 위반 (1)

- [n/a] axe-error — frame.evaluate: Error: No elements found for include in page Context · 0개 ·  — settings-hud

### ③ 콘솔·pageerror·네트워크 (오류 0, 경고 4, pageerror 0, 네트워크 0)

- console.warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead. — landing, enter, equipment

### ⑦ 불필요 요소 후보 (중복 이름 0 · /dev 링크 0 · 의심 문구 6 · 개발 표시 0)

- 문구「아직은 체험 공간이에요. 함께 채워갈 준비 중입니다.」 footer.mg-landing-footer「잘하는 것보다, 시작하는 마음.아직은 체험 공간이에」 — landing, signup
- 문구「12/30 · 예시」 div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 — enter, move, look, infodesk, infodesk-profile-프리웨이트트레이너, honeyram, zone-free, zone-free-profile-프리웨이트트레이너, zone-yoga, zone-yoga-profile-헐크호건, zone-cardio, zone-cardio-profile-헐크호건, zone-posing, zone-posing-entry, zone-posing-dialog, equipment, equipment-info, equipment-demo, panel-attendance, panel-meals, panel-workouts, panel-inquiries, settings-hud, settings-world, minimap, dollhouse, dollhouse-view, resize-1280x720, resize-1024x768, resize-back
- 문구「답변 준비 중(대기열)」 p「답변 준비 중(대기열)」 — honeyram
- 문구「실서비스 안내 예시」 p「실서비스 안내 예시」 — honeyram
- 문구「이력 준비 중」 div.npc-profile「●TRAINER평소엔 장난기 만렙, 수업 시간엔 단」 — zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건
- 문구「이 브라우저에 저장되는 체험이에요. 외부 AI 서비스나 실제 담당자에게 전송되지 않으니 예시 내용으로 이용해 주세요.」 p「이 브라우저에 저장되는 체험이에요. 외부 AI 서비」 — panel-inquiries

### 이동 기록

- move: 1.27m
- look: 12.9°
- zone-free: 프리웨이트 Zone 도착 2791ms 거리 0.04m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-yoga: 요가·명상 Zone 도착 11561ms 거리 0m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-cardio: 유산소 Zone 도착 3037ms 거리 0.07m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-posing: Posing Room · 포징 룸 도착 19103ms 거리 0.09m 상태「도착했어요. 주변 기구를 눌러 보세요.」

## 기기: iPad 768×1024 세로(+가로 회전) (ipad-768) · 768×1024 @2x

### 단계

| 단계 | 결과 | ms | 겹침 | 넘침 | 터치<44 | axe | 메모 | 스크린샷 |
|---|---|---|---|---|---|---|---|---|
| landing | ✅ | 3532 | 0 | 3 | 0 | 0 | 월드 준비 2299ms | `ipad-768/01-landing.png` |
| signup | ✅ | 1006 | 0 | 3 | 0 | 0 | 닉네임 vfipad787a6 · female | `ipad-768/02-signup.png` |
| enter | ✅ | 3991 | 0 | 0 | 0 | 0 | 시점 third · HUD 993ms · 월드 1499ms · 토스트「오늘 출석 완료 · +10 P」 | `ipad-768/03-enter.png` |
| move | ✅ | 2929 | 0 | 0 | 0 | - | 조이스틱 0.8s → 1.85m | `ipad-768/04-move.png` |
| look | ✅ | 826 | 0 | 0 | 0 | - | 드래그 90px → 12.9° | `ipad-768/05-look.png` |
| infodesk | ✅ | 5576 | 0 | 0 | 0 | - | NPC 프로필 프리웨이트 트레이너 | `ipad-768/07-infodesk.png` `ipad-768/06-infodesk-profile-프리웨이트트레이너.png` |
| honeyram | ✅ | 1543 | 4 | 0 | 0 | 0 | 하니램봇 패널 | `ipad-768/08-honeyram.png` |
| zone-free | ✅ | 9116 | 0 | 0 | 0 | - | 프리웨이트 Zone 도착 3051ms(미니맵 프리웨이트 Zone) · NPC 프로필 프리웨이트 트레이너 | `ipad-768/10-zone-free.png` `ipad-768/09-zone-free-profile-프리웨이트트레이너.png` |
| zone-yoga | ✅ | 9947 | 0 | 0 | 0 | - | 요가·명상 Zone 도착 8963ms(미니맵 요가·명상 Zone) · 근처 트레이너 카드 없음 | `ipad-768/11-zone-yoga.png` |
| zone-cardio | ✅ | 8275 | 0 | 0 | 0 | - | 유산소 Zone 도착 2514ms(미니맵 유산소 Zone) · NPC 프로필 하니램봇 | `ipad-768/13-zone-cardio.png` `ipad-768/12-zone-cardio-profile-하니램봇.png` |
| zone-posing | ✅ | 20791 | 0 | 0 | 0 | - | Posing Room · 포징 룸 도착 13338ms · 포즈 선택·닫기 (tap) | `ipad-768/16-zone-posing.png` `ipad-768/14-zone-posing-entry.png` `ipad-768/15-zone-posing-dialog.png` |
| equipment | ✅ | 15220 | 5 | 0 | 1 | 0 | 기구 정보 → 시연 → 체험 | `ipad-768/19-equipment.png` `ipad-768/17-equipment-info.png` `ipad-768/18-equipment-demo.png` |
| panel-attendance | ✅ | 758 | 5 | 0 | 0 | 0 | 패널「출석」 | `ipad-768/20-panel-attendance.png` |
| panel-meals | ✅ | 724 | 5 | 0 | 0 | 0 | 패널「식단」 | `ipad-768/21-panel-meals.png` |
| panel-workouts | ✅ | 708 | 5 | 0 | 0 | 0 | 패널「운동」 | `ipad-768/22-panel-workouts.png` |
| panel-inquiries | ✅ | 698 | 3 | 0 | 0 | 0 | 패널「문의」 | `ipad-768/23-panel-inquiries.png` |
| settings-hud | ❌ locator.click: Timeout 20000ms exceeded. | 20016 | 0 | 0 | 0 | 1 |  | `ipad-768/24-settings-hud.png` |
| settings-world | ✅ | 126 | 0 | 0 | 0 | - | 월드 설정(화면 품질·시야각·이동) | `ipad-768/25-settings-world.png` |
| minimap | ✅ | 11 | 0 | 0 | 0 | - | 미니맵 Posing Room · 포징 룸 (29.34, 18.63) | `ipad-768/26-minimap.png` |
| dollhouse | ✅ | 6267 | 0 | 0 | 0 | - | 전체 지도 → 재입장(third) | `ipad-768/28-dollhouse.png` `ipad-768/27-dollhouse-view.png` |
| fps | ✅ | 12761 | - | - | - | - | 자동=자동 (낮음) · low 22.3fps(p95 83.3ms) · medium 8.3fps(p95 283.3ms) | `ipad-768/29-fps.png` |
| rotate | ✅ | 8924 | 0 | 0 | 0 | - | 가로 1024×768 | `ipad-768/32-rotate.png` `ipad-768/30-rotate-landscape.png` `ipad-768/31-rotate-landscape-menu.png` |
| rotate-back | ✅ | 1520 | 0 | 0 | 0 | - | 세로 복귀 768×1024 | `ipad-768/33-rotate-back.png` |

### ① 겹침 (37쌍, 종류: ui=일반 UI끼리, panel=HUD 패널과, toast=토스트와, dialog=모달과)

| 종류 | A | B | 교차 px² | 작은 쪽 대비 | A rect | B rect | 단계 |
|---|---|---|---|---|---|---|---|
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | 30938 | 1 | {"x":20,"y":90,"w":360,"h":776} | {"x":90,"y":176,"w":198,"h":156} | honeyram |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 30938 | 1 | {"x":20,"y":90,"w":360,"h":884} | {"x":90,"y":176,"w":198,"h":156} | equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 30938 | 1 | {"x":20,"y":90,"w":360,"h":760} | {"x":90,"y":176,"w":198,"h":156} | panel-attendance |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 30938 | 1 | {"x":20,"y":90,"w":360,"h":884} | {"x":90,"y":176,"w":198,"h":156} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 30938 | 1 | {"x":20,"y":90,"w":360,"h":884} | {"x":90,"y":176,"w":198,"h":156} | panel-workouts |
| panel | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 30938 | 1 | {"x":20,"y":90,"w":360,"h":505} | {"x":90,"y":176,"w":198,"h":156} | panel-inquiries |
| panel | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | 30938 | 1 | {"x":20,"y":90,"w":360,"h":628} | {"x":90,"y":176,"w":198,"h":156} | rotate-landscape-menu |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | 22500 | 0.73 | {"x":144,"y":133,"w":480,"h":759} | {"x":90,"y":176,"w":198,"h":156} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| dialog | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | div.mgw-minimap「미니맵, 현재 유산소 Zone」 | 22500 | 0.73 | {"x":144,"y":149,"w":480,"h":727} | {"x":90,"y":176,"w":198,"h":156} | zone-cardio-profile-하니램봇 |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 17280 | 0.49 | {"x":20,"y":90,"w":360,"h":884} | {"x":164,"y":844,"w":440,"h":80} | equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 17280 | 0.49 | {"x":20,"y":90,"w":360,"h":884} | {"x":164,"y":844,"w":440,"h":80} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 17280 | 0.49 | {"x":20,"y":90,"w":360,"h":884} | {"x":164,"y":844,"w":440,"h":80} | panel-workouts |
| panel | nav.mg-hud-rail.mg-glass「내 활동」 | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | 17024 | 1 | {"x":24,"y":105,"w":56,"h":304} | {"x":20,"y":90,"w":360,"h":776} | honeyram |
| panel | nav.mg-hud-rail.mg-glass「내 활동」 | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | 17024 | 1 | {"x":24,"y":105,"w":56,"h":304} | {"x":20,"y":90,"w":360,"h":884} | equipment, equipment-info, equipment-demo |
| panel | nav.mg-hud-rail.mg-glass「내 활동」 | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 17024 | 1 | {"x":24,"y":105,"w":56,"h":304} | {"x":20,"y":90,"w":360,"h":760} | panel-attendance |
| panel | nav.mg-hud-rail.mg-glass「내 활동」 | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 17024 | 1 | {"x":24,"y":105,"w":56,"h":304} | {"x":20,"y":90,"w":360,"h":884} | panel-meals |
| panel | nav.mg-hud-rail.mg-glass「내 활동」 | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 17024 | 1 | {"x":24,"y":105,"w":56,"h":304} | {"x":20,"y":90,"w":360,"h":884} | panel-workouts |
| panel | nav.mg-hud-rail.mg-glass「내 활동」 | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 17024 | 1 | {"x":24,"y":105,"w":56,"h":304} | {"x":20,"y":90,"w":360,"h":505} | panel-inquiries |
| panel | nav.mg-hud-rail.mg-glass「내 활동」 | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 17024 | 1 | {"x":24,"y":105,"w":56,"h":304} | {"x":20,"y":90,"w":360,"h":628} | rotate-landscape-menu |
| panel | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-help「어서 오세요. WASD 또는 조이스틱으로 걸어 보세」 | 16530 | 0.91 | {"x":20,"y":90,"w":360,"h":628} | {"x":90,"y":86,"w":297,"h":61} | rotate-landscape-menu |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | div.mgw-help「조이스틱으로 천천히 걸어 보세요.조이스틱 이동 · 」 | 14833 | 0.93 | {"x":20,"y":90,"w":360,"h":776} | {"x":90,"y":86,"w":260,"h":61} | honeyram |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 14833 | 0.93 | {"x":20,"y":90,"w":360,"h":884} | {"x":90,"y":86,"w":260,"h":61} | equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 14833 | 0.93 | {"x":20,"y":90,"w":360,"h":760} | {"x":90,"y":86,"w":260,"h":61} | panel-attendance |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 14833 | 0.93 | {"x":20,"y":90,"w":360,"h":884} | {"x":90,"y":86,"w":260,"h":61} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 14833 | 0.93 | {"x":20,"y":90,"w":360,"h":884} | {"x":90,"y":86,"w":260,"h":61} | panel-workouts |
| panel | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 14833 | 0.93 | {"x":20,"y":90,"w":360,"h":505} | {"x":90,"y":86,"w":260,"h":61} | panel-inquiries |
| dialog | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 11060 | 1 | {"x":497,"y":80,"w":251,"h":44} | {"x":392,"y":16,"w":360,"h":992} | zone-posing-dialog |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.mgw-joystickBase | 7744 | 1 | {"x":20,"y":90,"w":360,"h":884} | {"x":21,"y":785,"w":88,"h":88} | equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":20,"y":90,"w":360,"h":884} | {"x":21,"y":785,"w":88,"h":88} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":20,"y":90,"w":360,"h":884} | {"x":21,"y":785,"w":88,"h":88} | panel-workouts |
| panel | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":20,"y":90,"w":360,"h":628} | {"x":21,"y":558,"w":88,"h":88} | rotate-landscape-menu |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | div.mgw-joystickBase | 7057 | 0.91 | {"x":20,"y":90,"w":360,"h":776} | {"x":21,"y":785,"w":88,"h":88} | honeyram |
| panel | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 5693 | 0.74 | {"x":20,"y":90,"w":360,"h":760} | {"x":21,"y":785,"w":88,"h":88} | panel-attendance |
| dialog | div.mg-hud-tools.mg-glass「공간 설정」 | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 4992 | 1 | {"x":648,"y":24,"w":96,"h":52} | {"x":392,"y":16,"w":360,"h":992} | zone-posing-dialog |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-help「조이스틱으로 천천히 걸어 보세요.조이스틱 이동 · 」 | 2949 | 0.19 | {"x":144,"y":133,"w":480,"h":759} | {"x":90,"y":86,"w":260,"h":61} | infodesk-profile-프리웨이트트레이너 |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 2949 | 0.19 | {"x":144,"y":133,"w":480,"h":759} | {"x":90,"y":86,"w":260,"h":61} | zone-free-profile-프리웨이트트레이너 |
| panel | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 1296 | 0.04 | {"x":20,"y":90,"w":360,"h":760} | {"x":164,"y":844,"w":440,"h":80} | panel-attendance |

### ① 화면 밖 넘침 (3) · 가로 스크롤: 없음

- section.mg-entry.mg-glass「당신의 속도로 시작해요처음이어도 괜찮아요.천천히 둘」 rect {"x":24,"y":98,"w":340,"h":1103} 넘침 {"left":0,"top":0,"right":0,"bottom":177} — landing, signup
- section.mg-landing-visual「가상 헬스장 미리보기」 rect {"x":372,"y":98,"w":372,"h":1103} 넘침 {"left":0,"top":0,"right":0,"bottom":177} — landing, signup
- footer.mg-landing-footer「잘하는 것보다, 시작하는 마음.아직은 체험 공간이에」 rect {"x":24,"y":1233,"w":720,"h":18} 넘침 {"left":0,"top":0,"right":0,"bottom":227} — landing, signup

### ① 터치 타깃 < 44px (1)

- button「1×」 37×44 type=button — equipment, equipment-demo

### ⑥ 레이아웃 맞춤(캔버스·HUD) 불일치 (0)


### ⑤ axe 위반 (1)

- [n/a] axe-error — frame.evaluate: Error: No elements found for include in page Context · 0개 ·  — settings-hud

### ③ 콘솔·pageerror·네트워크 (오류 0, 경고 4, pageerror 0, 네트워크 0)

- console.warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead. — landing, enter, equipment

### ⑦ 불필요 요소 후보 (중복 이름 0 · /dev 링크 0 · 의심 문구 6 · 개발 표시 0)

- 문구「아직은 체험 공간이에요. 함께 채워갈 준비 중입니다.」 footer.mg-landing-footer「잘하는 것보다, 시작하는 마음.아직은 체험 공간이에」 — landing, signup
- 문구「12/30 · 예시」 div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 — enter, move, look, infodesk, infodesk-profile-프리웨이트트레이너, honeyram, zone-free, zone-free-profile-프리웨이트트레이너, zone-yoga, zone-cardio, zone-cardio-profile-하니램봇, zone-posing, zone-posing-entry, zone-posing-dialog, equipment, equipment-info, equipment-demo, panel-attendance, panel-meals, panel-workouts, panel-inquiries, settings-hud, settings-world, minimap, dollhouse, dollhouse-view, rotate, rotate-landscape, rotate-landscape-menu, rotate-back
- 문구「답변 준비 중(대기열)」 p「답변 준비 중(대기열)」 — honeyram
- 문구「실서비스 안내 예시」 p「실서비스 안내 예시」 — honeyram
- 문구「이 브라우저에 저장되는 체험이에요. 외부 AI 서비스나 실제 담당자에게 전송되지 않으니 예시 내용으로 이용해 주세요.」 p「이 브라우저에 저장되는 체험이에요. 외부 AI 서비」 — panel-inquiries
- 문구「이 브라우저에서 가입·출석·기록·문의 흐름을 체험해요. 실제 상담 전달은 연결 전이에요.」 p「이 브라우저에서 가입·출석·기록·문의 흐름을 체험해」 — rotate-landscape-menu

### 이동 기록

- move: 1.85m
- look: 12.9°
- zone-free: 프리웨이트 Zone 도착 3051ms 거리 0m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-yoga: 요가·명상 Zone 도착 8963ms 거리 0.04m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-cardio: 유산소 Zone 도착 2514ms 거리 0.1m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-posing: Posing Room · 포징 룸 도착 13338ms 거리 0.06m 상태「도착했어요. 주변 기구를 눌러 보세요.」

## 기기: iPhone 390×844 (iphone-390) · 390×844 @3x

### 단계

| 단계 | 결과 | ms | 겹침 | 넘침 | 터치<44 | axe | 메모 | 스크린샷 |
|---|---|---|---|---|---|---|---|---|
| landing | ✅ | 3466 | 0 | 2 | 0 | 0 | 월드 준비 2233ms | `iphone-390/01-landing.png` |
| signup | ✅ | 973 | 0 | 4 | 0 | 0 | 닉네임 vfiphonchqg · female | `iphone-390/02-signup.png` |
| enter | ✅ | 4412 | 1 | 0 | 0 | 0 | 시점 third · HUD 823ms · 월드 1250ms · 토스트「오늘 출석 완료 · +10 P」 | `iphone-390/03-enter.png` |
| move | ✅ | 2158 | 0 | 0 | 0 | - | 조이스틱 0.8s → 2.06m | `iphone-390/04-move.png` |
| look | ✅ | 719 | 0 | 0 | 0 | - | 드래그 90px → 12.9° | `iphone-390/05-look.png` |
| infodesk | ✅ | 5097 | 0 | 0 | 0 | - | NPC 프로필 프리웨이트 트레이너 | `iphone-390/07-infodesk.png` `iphone-390/06-infodesk-profile-프리웨이트트레이너.png` |
| honeyram | ✅ | 1699 | 4 | 0 | 0 | 0 | 하니램봇 패널 | `iphone-390/08-honeyram.png` |
| zone-free | ✅ | 7418 | 0 | 0 | 0 | - | 프리웨이트 Zone 도착 2544ms(미니맵 프리웨이트 Zone) · NPC 프로필 프리웨이트 트레이너 | `iphone-390/10-zone-free.png` `iphone-390/09-zone-free-profile-프리웨이트트레이너.png` |
| zone-yoga | ✅ | 12123 | 2 | 0 | 0 | - | 요가·명상 Zone 도착 7392ms(미니맵 요가·명상 Zone) · NPC 프로필 헐크호건 | `iphone-390/12-zone-yoga.png` `iphone-390/11-zone-yoga-profile-헐크호건.png` |
| zone-cardio | ✅ | 7031 | 2 | 0 | 0 | - | 유산소 Zone 도착 2253ms(미니맵 유산소 Zone) · NPC 프로필 헐크호건 | `iphone-390/14-zone-cardio.png` `iphone-390/13-zone-cardio-profile-헐크호건.png` |
| zone-posing | ✅ | 15756 | 0 | 0 | 0 | - | Posing Room · 포징 룸 도착 10809ms · 포즈 선택·닫기 (tap) | `iphone-390/17-zone-posing.png` `iphone-390/15-zone-posing-entry.png` `iphone-390/16-zone-posing-dialog.png` |
| equipment | ✅ | 12023 | 4 | 0 | 5 | 0 | 기구 정보 → 시연 → 체험 | `iphone-390/20-equipment.png` `iphone-390/18-equipment-info.png` `iphone-390/19-equipment-demo.png` |
| panel-attendance | ✅ | 692 | 4 | 0 | 0 | 0 | 패널「출석」 | `iphone-390/21-panel-attendance.png` |
| panel-meals | ✅ | 759 | 4 | 0 | 0 | 0 | 패널「식단」 | `iphone-390/22-panel-meals.png` |
| panel-workouts | ✅ | 712 | 4 | 0 | 0 | 0 | 패널「운동」 | `iphone-390/23-panel-workouts.png` |
| panel-inquiries | ✅ | 692 | 4 | 0 | 0 | 0 | 패널「문의」 | `iphone-390/24-panel-inquiries.png` |
| settings-hud | ❌ locator.click: Timeout 20000ms exceeded. | 20020 | 0 | 0 | 0 | 1 |  | `iphone-390/25-settings-hud.png` |
| settings-world | ✅ | 90 | 4 | 0 | 0 | - | 월드 설정(화면 품질·시야각·이동) | `iphone-390/26-settings-world.png` |
| minimap | ✅ | 5 | 0 | 0 | 0 | - | 미니맵 Posing Room · 포징 룸 (29.32, 18.62) | `iphone-390/27-minimap.png` |
| dollhouse | ✅ | 6110 | 0 | 0 | 0 | - | 전체 지도 → 재입장(third) | `iphone-390/29-dollhouse.png` `iphone-390/28-dollhouse-view.png` |
| fps | ✅ | 12478 | - | - | - | - | 자동=자동 (낮음) · low 29.7fps(p95 50ms) · medium 13.5fps(p95 133.4ms) | `iphone-390/30-fps.png` |
| rotate | ✅ | 6368 | 2 | 0 | 0 | - | 가로 844×390 | `iphone-390/33-rotate.png` `iphone-390/31-rotate-landscape.png` `iphone-390/32-rotate-landscape-menu.png` |
| rotate-back | ✅ | 1537 | 0 | 0 | 0 | - | 세로 복귀 390×844 | `iphone-390/34-rotate-back.png` |

### ① 겹침 (54쌍, 종류: ui=일반 UI끼리, panel=HUD 패널과, toast=토스트와, dialog=모달과)

| 종류 | A | B | 교차 px² | 작은 쪽 대비 | A rect | B rect | 단계 |
|---|---|---|---|---|---|---|---|
| ui | section.mgw-settings「화면과 이동 설정」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 13572 | 0.72 | {"x":60,"y":178,"w":310,"h":504} | {"x":138,"y":624,"w":240,"h":79} | settings-world |
| ui | section.mgw-settings「화면과 이동 설정」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 10051 | 0.79 | {"x":60,"y":178,"w":310,"h":504} | {"x":12,"y":178,"w":227,"h":56} | settings-world |
| ui | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | section.mgw-settings「화면과 이동 설정」 | 6269 | 0.54 | {"x":12,"y":252,"w":104,"h":112} | {"x":60,"y":178,"w":310,"h":504} | settings-world |
| ui | nav.mg-hud-rail.mg-glass「내 활동」 | div.mgw-joystickBase | 4351 | 0.56 | {"x":24,"y":64,"w":56,"h":236} | {"x":21,"y":222,"w":88,"h":88} | rotate, rotate-landscape, rotate-landscape-menu |
| ui | section.mgw-settings「화면과 이동 설정」 | div.mgw-joystickBase | 2770 | 0.36 | {"x":60,"y":178,"w":310,"h":504} | {"x":21,"y":625,"w":88,"h":88} | settings-world |
| ui | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | div.mgw-joystickBase | 1672 | 0.22 | {"x":90,"y":176,"w":198,"h":156} | {"x":21,"y":222,"w":88,"h":88} | rotate, rotate-landscape, rotate-landscape-menu |
| panel | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | 30938 | 1 | {"x":20,"y":90,"w":360,"h":250} | {"x":90,"y":176,"w":198,"h":156} | rotate-landscape-menu |
| dialog | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | div.npc-toast「헐크호건의 3분 호흡 클래스 진행 중따라 하기」 | 29356 | 1 | {"x":16,"y":111,"w":358,"h":623} | {"x":16,"y":150,"w":358,"h":82} | zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건 |
| panel | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | 27300 | 1 | {"x":0,"y":774,"w":390,"h":70} | {"x":0,"y":338,"w":390,"h":506} | honeyram |
| panel | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | 27300 | 1 | {"x":0,"y":774,"w":390,"h":70} | {"x":0,"y":338,"w":390,"h":506} | equipment, equipment-info, equipment-demo |
| panel | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 27300 | 1 | {"x":0,"y":774,"w":390,"h":70} | {"x":0,"y":338,"w":390,"h":506} | panel-attendance |
| panel | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 27300 | 1 | {"x":0,"y":774,"w":390,"h":70} | {"x":0,"y":338,"w":390,"h":506} | panel-meals |
| panel | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 27300 | 1 | {"x":0,"y":774,"w":390,"h":70} | {"x":0,"y":338,"w":390,"h":506} | panel-workouts |
| panel | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 27300 | 1 | {"x":0,"y":774,"w":390,"h":70} | {"x":0,"y":338,"w":390,"h":506} | panel-inquiries |
| dialog | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 23188 | 0.85 | {"x":0,"y":774,"w":390,"h":70} | {"x":8,"y":448,"w":374,"h":388} | zone-posing-dialog |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 18840 | 1 | {"x":0,"y":338,"w":390,"h":506} | {"x":138,"y":624,"w":240,"h":79} | equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 18840 | 1 | {"x":0,"y":338,"w":390,"h":506} | {"x":138,"y":624,"w":240,"h":79} | panel-attendance |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 18840 | 1 | {"x":0,"y":338,"w":390,"h":506} | {"x":138,"y":624,"w":240,"h":79} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 18840 | 1 | {"x":0,"y":338,"w":390,"h":506} | {"x":138,"y":624,"w":240,"h":79} | panel-workouts |
| panel | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 18840 | 1 | {"x":0,"y":338,"w":390,"h":506} | {"x":138,"y":624,"w":240,"h":79} | panel-inquiries |
| panel | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-help「어서 오세요. WASD 또는 조이스틱으로 걸어 보세」 | 16530 | 0.91 | {"x":20,"y":90,"w":360,"h":250} | {"x":90,"y":86,"w":297,"h":61} | rotate-landscape-menu |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | p.npc-gag「상체 트레이너: 하체는… 내일 할게요 😅」 | 15868 | 1 | {"x":16,"y":42,"w":358,"h":760} | {"x":98,"y":543,"w":195,"h":81} | infodesk-profile-프리웨이트트레이너 |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | aside.npc-nearby.npc-panel「근처 트레이너」 | 14662 | 0.48 | {"x":0,"y":338,"w":390,"h":506} | {"x":198,"y":250,"w":180,"h":169} | honeyram |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-help「조이스틱으로 천천히 걸어 보세요.조이스틱 이동 · 」 | 12515 | 0.98 | {"x":16,"y":42,"w":358,"h":760} | {"x":12,"y":178,"w":227,"h":56} | infodesk-profile-프리웨이트트레이너 |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 12515 | 0.98 | {"x":16,"y":42,"w":358,"h":760} | {"x":12,"y":178,"w":227,"h":56} | zone-free-profile-프리웨이트트레이너 |
| dialog | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 12515 | 0.98 | {"x":16,"y":111,"w":358,"h":623} | {"x":12,"y":178,"w":227,"h":56} | zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건 |
| toast | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | div.npc-toast「헐크호건의 3분 호흡 클래스 진행 중따라 하기」 | 12068 | 0.95 | {"x":12,"y":178,"w":227,"h":56} | {"x":16,"y":150,"w":358,"h":82} | zone-yoga, zone-yoga-profile-헐크호건, zone-cardio, zone-cardio-profile-헐크호건 |
| panel | nav.mg-hud-rail.mg-glass「내 활동」 | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 11760 | 0.89 | {"x":24,"y":64,"w":56,"h":236} | {"x":20,"y":90,"w":360,"h":250} | rotate-landscape-menu |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | 10092 | 0.97 | {"x":16,"y":42,"w":358,"h":760} | {"x":145,"y":126,"w":235,"h":44} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| dialog | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | 10092 | 0.97 | {"x":16,"y":111,"w":358,"h":623} | {"x":145,"y":126,"w":235,"h":44} | zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건 |
| dialog | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | 9951 | 0.36 | {"x":0,"y":774,"w":390,"h":70} | {"x":16,"y":42,"w":358,"h":760} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | 9544 | 0.96 | {"x":16,"y":42,"w":358,"h":760} | {"x":12,"y":252,"w":104,"h":95} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| dialog | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | div.mgw-minimap「미니맵, 현재 요가·명상 Zone」 | 9544 | 0.96 | {"x":16,"y":111,"w":358,"h":623} | {"x":12,"y":252,"w":104,"h":95} | zone-yoga-profile-헐크호건 |
| dialog | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | div.mgw-minimap「미니맵, 현재 유산소 Zone」 | 9544 | 0.96 | {"x":16,"y":111,"w":358,"h":623} | {"x":12,"y":252,"w":104,"h":95} | zone-cardio-profile-헐크호건 |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-joystickBase | 7744 | 1 | {"x":16,"y":42,"w":358,"h":760} | {"x":21,"y":625,"w":88,"h":88} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":338,"w":390,"h":506} | {"x":21,"y":625,"w":88,"h":88} | honeyram |
| dialog | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | div.mgw-joystickBase | 7744 | 1 | {"x":16,"y":111,"w":358,"h":623} | {"x":21,"y":625,"w":88,"h":88} | zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건 |
| dialog | div.mgw-joystickBase | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 7744 | 1 | {"x":21,"y":625,"w":88,"h":88} | {"x":8,"y":448,"w":374,"h":388} | zone-posing-dialog |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":338,"w":390,"h":506} | {"x":21,"y":625,"w":88,"h":88} | equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":338,"w":390,"h":506} | {"x":21,"y":625,"w":88,"h":88} | panel-attendance |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":338,"w":390,"h":506} | {"x":21,"y":625,"w":88,"h":88} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":338,"w":390,"h":506} | {"x":21,"y":625,"w":88,"h":88} | panel-workouts |
| panel | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":338,"w":390,"h":506} | {"x":21,"y":625,"w":88,"h":88} | panel-inquiries |
| panel | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":20,"y":90,"w":360,"h":250} | {"x":21,"y":222,"w":88,"h":88} | rotate-landscape-menu |
| toast | div.mg-toast.mg-glass「오늘 출석 완료 · +10 P」 | div.mgw-joystickBase | 6031 | 0.78 | {"x":16,"y":624,"w":358,"h":70} | {"x":21,"y":625,"w":88,"h":88} | enter |
| toast | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | div.npc-toast「헐크호건의 3분 호흡 클래스 진행 중따라 하기」 | 4587 | 0.44 | {"x":145,"y":126,"w":235,"h":44} | {"x":16,"y":150,"w":358,"h":82} | zone-yoga, zone-yoga-profile-헐크호건, zone-cardio, zone-cardio-profile-헐크호건 |
| dialog | div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | 3377 | 0.4 | {"x":12,"y":16,"w":194,"h":44} | {"x":16,"y":42,"w":358,"h":760} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 2738 | 0.24 | {"x":0,"y":338,"w":390,"h":506} | {"x":12,"y":252,"w":104,"h":112} | equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 2738 | 0.24 | {"x":0,"y":338,"w":390,"h":506} | {"x":12,"y":252,"w":104,"h":112} | panel-attendance |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 2738 | 0.24 | {"x":0,"y":338,"w":390,"h":506} | {"x":12,"y":252,"w":104,"h":112} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 2738 | 0.24 | {"x":0,"y":338,"w":390,"h":506} | {"x":12,"y":252,"w":104,"h":112} | panel-workouts |
| panel | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 2738 | 0.24 | {"x":0,"y":338,"w":390,"h":506} | {"x":12,"y":252,"w":104,"h":112} | panel-inquiries |
| dialog | div.mg-hud-tools.mg-glass「공간 설정」 | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | 2005 | 0.4 | {"x":282,"y":12,"w":96,"h":52} | {"x":16,"y":42,"w":358,"h":760} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | 1022 | 0.1 | {"x":0,"y":338,"w":390,"h":506} | {"x":12,"y":252,"w":104,"h":95} | honeyram |

### ① 화면 밖 넘침 (4) · 가로 스크롤: 없음

- section.mg-entry.mg-glass「당신의 속도로 시작해요처음이어도 괜찮아요.천천히 둘」 rect {"x":16,"y":468,"w":358,"h":1103} 넘침 {"left":0,"top":0,"right":0,"bottom":726} — landing, signup
- footer.mg-landing-footer「잘하는 것보다, 시작하는 마음.아직은 체험 공간이에」 rect {"x":16,"y":1594,"w":358,"h":44} 넘침 {"left":0,"top":0,"right":0,"bottom":794} — landing, signup
- header.mg-brandbar「MIND GYM운동을 시작하는, 가장 편한 방법」 rect {"x":16,"y":-777,"w":358,"h":44} 넘침 {"left":0,"top":777,"right":0,"bottom":0} — signup
- section.mg-landing-visual「가상 헬스장 미리보기」 rect {"x":16,"y":-717,"w":358,"h":380} 넘침 {"left":0,"top":717,"right":0,"bottom":0} — signup

### ① 터치 타깃 < 44px (5)

- button「입체」 39×44 type=button — equipment, equipment-demo
- button「정면」 39×44 type=button — equipment, equipment-demo
- button「측면」 39×44 type=button — equipment, equipment-demo
- button「0.5×」 42×44 type=button — equipment, equipment-demo
- button「1×」 31×44 type=button — equipment, equipment-demo

### ⑥ 레이아웃 맞춤(캔버스·HUD) 불일치 (0)


### ⑤ axe 위반 (1)

- [n/a] axe-error — frame.evaluate: Error: No elements found for include in page Context · 0개 ·  — settings-hud

### ③ 콘솔·pageerror·네트워크 (오류 0, 경고 4, pageerror 0, 네트워크 0)

- console.warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead. — landing, enter, equipment

### ⑦ 불필요 요소 후보 (중복 이름 0 · /dev 링크 0 · 의심 문구 7 · 개발 표시 0)

- 문구「아직은 체험 공간이에요. 함께 채워갈 준비 중입니다.」 footer.mg-landing-footer「잘하는 것보다, 시작하는 마음.아직은 체험 공간이에」 — landing, signup
- 문구「12/30 · 예시」 div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 — enter, move, look, infodesk, infodesk-profile-프리웨이트트레이너, honeyram, zone-free, zone-free-profile-프리웨이트트레이너, zone-yoga, zone-yoga-profile-헐크호건, zone-cardio, zone-cardio-profile-헐크호건, zone-posing, zone-posing-entry, zone-posing-dialog, equipment, equipment-info, equipment-demo, panel-attendance, panel-meals, panel-workouts, panel-inquiries, settings-hud, settings-world, minimap, dollhouse, dollhouse-view, rotate, rotate-landscape, rotate-landscape-menu, rotate-back
- 문구「답변 준비 중(대기열)」 p「답변 준비 중(대기열)」 — honeyram
- 문구「실서비스 안내 예시」 p「실서비스 안내 예시」 — honeyram
- 문구「이력 준비 중」 div.npc-profile「●TRAINER평소엔 장난기 만렙, 수업 시간엔 단」 — zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건
- 문구「이 브라우저에 저장되는 체험이에요. 외부 AI 서비스나 실제 담당자에게 전송되지 않으니 예시 내용으로 이용해 주세요.」 p「이 브라우저에 저장되는 체험이에요. 외부 AI 서비」 — panel-inquiries
- 문구「이 브라우저에서 가입·출석·기록·문의 흐름을 체험해요. 실제 상담 전달은 연결 전이에요.」 p「이 브라우저에서 가입·출석·기록·문의 흐름을 체험해」 — rotate-landscape-menu

### 이동 기록

- move: 2.06m
- look: 12.9°
- zone-free: 프리웨이트 Zone 도착 2544ms 거리 0m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-yoga: 요가·명상 Zone 도착 7392ms 거리 0.06m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-cardio: 유산소 Zone 도착 2253ms 거리 0.08m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-posing: Posing Room · 포징 룸 도착 10809ms 거리 0.09m 상태「도착했어요. 주변 기구를 눌러 보세요.」

## 기기: Galaxy 360×800 (galaxy-360) · 360×800 @3x

### 단계

| 단계 | 결과 | ms | 겹침 | 넘침 | 터치<44 | axe | 메모 | 스크린샷 |
|---|---|---|---|---|---|---|---|---|
| landing | ✅ | 4009 | 0 | 2 | 0 | 0 | 월드 준비 2785ms | `galaxy-360/01-landing.png` |
| signup | ✅ | 616 | 0 | 4 | 0 | 0 | 닉네임 vfgalaxfyty · male | `galaxy-360/02-signup.png` |
| enter | ✅ | 3030 | 1 | 0 | 0 | 0 | 시점 third · HUD 830ms · 월드 1214ms · 토스트「오늘 출석 완료 · +10 P」 | `galaxy-360/03-enter.png` |
| move | ✅ | 1954 | 0 | 0 | 0 | - | 조이스틱 0.8s → 2.3m | `galaxy-360/04-move.png` |
| look | ✅ | 585 | 0 | 0 | 0 | - | 드래그 90px → 12.9° | `galaxy-360/05-look.png` |
| infodesk | ✅ | 4219 | 0 | 0 | 0 | - | NPC 프로필 하니램봇 | `galaxy-360/07-infodesk.png` `galaxy-360/06-infodesk-profile-하니램봇.png` |
| honeyram | ✅ | 1675 | 5 | 0 | 0 | 0 | 하니램봇 패널 | `galaxy-360/08-honeyram.png` |
| zone-free | ✅ | 8405 | 0 | 0 | 0 | - | 프리웨이트 Zone 도착 2780ms(미니맵 프리웨이트 Zone) · NPC 프로필 프리웨이트 트레이너 | `galaxy-360/10-zone-free.png` `galaxy-360/09-zone-free-profile-프리웨이트트레이너.png` |
| zone-yoga | ✅ | 8700 | 0 | 0 | 0 | - | 요가·명상 Zone 도착 7672ms(미니맵 요가·명상 Zone) · 근처 트레이너 카드 없음 | `galaxy-360/11-zone-yoga.png` |
| zone-cardio | ✅ | 6507 | 0 | 0 | 0 | - | 유산소 Zone 도착 2250ms(미니맵 유산소 Zone) · NPC 프로필 하니램봇 | `galaxy-360/13-zone-cardio.png` `galaxy-360/12-zone-cardio-profile-하니램봇.png` |
| zone-posing | ✅ | 15037 | 1 | 0 | 0 | - | Posing Room · 포징 룸 도착 10698ms · 포즈 선택·닫기 (tap) | `galaxy-360/16-zone-posing.png` `galaxy-360/14-zone-posing-entry.png` `galaxy-360/15-zone-posing-dialog.png` |
| equipment | ✅ | 9971 | 5 | 0 | 5 | 0 | 기구 정보 → 시연 → 체험 | `galaxy-360/19-equipment.png` `galaxy-360/17-equipment-info.png` `galaxy-360/18-equipment-demo.png` |
| panel-attendance | ✅ | 692 | 5 | 0 | 0 | 0 | 패널「출석」 | `galaxy-360/20-panel-attendance.png` |
| panel-meals | ✅ | 725 | 5 | 0 | 0 | 0 | 패널「식단」 | `galaxy-360/21-panel-meals.png` |
| panel-workouts | ✅ | 709 | 5 | 0 | 0 | 0 | 패널「운동」 | `galaxy-360/22-panel-workouts.png` |
| panel-inquiries | ✅ | 708 | 6 | 0 | 0 | 0 | 패널「문의」 | `galaxy-360/23-panel-inquiries.png` |
| settings-hud | ❌ locator.click: Timeout 20000ms exceeded. | 20026 | 1 | 0 | 0 | 1 |  | `galaxy-360/24-settings-hud.png` |
| settings-world | ✅ | 83 | 5 | 0 | 0 | - | 월드 설정(화면 품질·시야각·이동) | `galaxy-360/25-settings-world.png` |
| minimap | ✅ | 9 | 1 | 0 | 0 | - | 미니맵 Posing Room · 포징 룸 (29.34, 18.63) | `galaxy-360/26-minimap.png` |
| dollhouse | ✅ | 5699 | 0 | 0 | 0 | - | 전체 지도 → 재입장(third) | `galaxy-360/28-dollhouse.png` `galaxy-360/27-dollhouse-view.png` |
| fps | ✅ | 12397 | - | - | - | - | 자동=자동 (낮음) · low 33.5fps(p95 50ms) · medium 15.2fps(p95 133.3ms) | `galaxy-360/29-fps.png` |
| rotate | ✅ | 5880 | 2 | 0 | 0 | - | 가로 800×360 | `galaxy-360/32-rotate.png` `galaxy-360/30-rotate-landscape.png` `galaxy-360/31-rotate-landscape-menu.png` |
| rotate-back | ✅ | 1527 | 0 | 0 | 0 | - | 세로 복귀 360×800 | `galaxy-360/33-rotate-back.png` |

### ① 겹침 (61쌍, 종류: ui=일반 UI끼리, panel=HUD 패널과, toast=토스트와, dialog=모달과)

| 종류 | A | B | 교차 px² | 작은 쪽 대비 | A rect | B rect | 단계 |
|---|---|---|---|---|---|---|---|
| ui | section.mgw-settings「화면과 이동 설정」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 13572 | 0.72 | {"x":30,"y":178,"w":310,"h":460} | {"x":108,"y":580,"w":240,"h":79} | settings-world |
| ui | section.mgw-settings「화면과 이동 설정」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 11731 | 0.92 | {"x":30,"y":178,"w":310,"h":460} | {"x":12,"y":178,"w":227,"h":56} | settings-world |
| ui | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | section.mgw-settings「화면과 이동 설정」 | 9627 | 0.83 | {"x":12,"y":252,"w":104,"h":112} | {"x":30,"y":178,"w":310,"h":460} | settings-world |
| ui | nav.mg-hud-rail.mg-glass「내 활동」 | div.mgw-joystickBase | 4928 | 0.64 | {"x":24,"y":64,"w":56,"h":236} | {"x":21,"y":196,"w":88,"h":88} | rotate, rotate-landscape, rotate-landscape-menu |
| ui | section.mgw-settings「화면과 이동 설정」 | div.mgw-joystickBase | 4077 | 0.53 | {"x":30,"y":178,"w":310,"h":460} | {"x":21,"y":586,"w":88,"h":88} | settings-world |
| ui | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | div.mgw-joystickBase | 1672 | 0.22 | {"x":90,"y":176,"w":198,"h":156} | {"x":21,"y":196,"w":88,"h":88} | rotate, rotate-landscape, rotate-landscape-menu |
| ui | div.mgw-joystickBase | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 72 | 0.01 | {"x":21,"y":586,"w":88,"h":88} | {"x":108,"y":580,"w":240,"h":79} | zone-posing, zone-posing-entry, equipment, equipment-info, equipment-demo, panel-attendance, panel-meals, panel-workouts, panel-inquiries, settings-hud, settings-world, minimap |
| panel | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | 26532 | 0.86 | {"x":20,"y":90,"w":360,"h":220} | {"x":90,"y":176,"w":198,"h":156} | rotate-landscape-menu |
| panel | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | 25200 | 1 | {"x":0,"y":730,"w":360,"h":70} | {"x":0,"y":320,"w":360,"h":480} | honeyram |
| panel | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | 25200 | 1 | {"x":0,"y":730,"w":360,"h":70} | {"x":0,"y":320,"w":360,"h":480} | equipment, equipment-info, equipment-demo |
| panel | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 25200 | 1 | {"x":0,"y":730,"w":360,"h":70} | {"x":0,"y":320,"w":360,"h":480} | panel-attendance |
| panel | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 25200 | 1 | {"x":0,"y":730,"w":360,"h":70} | {"x":0,"y":320,"w":360,"h":480} | panel-meals |
| panel | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 25200 | 1 | {"x":0,"y":730,"w":360,"h":70} | {"x":0,"y":320,"w":360,"h":480} | panel-workouts |
| panel | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 25200 | 1 | {"x":0,"y":730,"w":360,"h":70} | {"x":0,"y":320,"w":360,"h":480} | panel-inquiries |
| dialog | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 21328 | 0.85 | {"x":0,"y":730,"w":360,"h":70} | {"x":8,"y":424,"w":344,"h":368} | zone-posing-dialog |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 18840 | 1 | {"x":0,"y":320,"w":360,"h":480} | {"x":108,"y":580,"w":240,"h":79} | equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 18840 | 1 | {"x":0,"y":320,"w":360,"h":480} | {"x":108,"y":580,"w":240,"h":79} | panel-attendance |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 18840 | 1 | {"x":0,"y":320,"w":360,"h":480} | {"x":108,"y":580,"w":240,"h":79} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 18840 | 1 | {"x":0,"y":320,"w":360,"h":480} | {"x":108,"y":580,"w":240,"h":79} | panel-workouts |
| panel | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 18840 | 1 | {"x":0,"y":320,"w":360,"h":480} | {"x":108,"y":580,"w":240,"h":79} | panel-inquiries |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | aside.npc-nearby.npc-panel「근처 트레이너」 | 17831 | 0.59 | {"x":0,"y":320,"w":360,"h":480} | {"x":168,"y":250,"w":180,"h":169} | honeyram |
| panel | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-help「어서 오세요. WASD 또는 조이스틱으로 걸어 보세」 | 16530 | 0.91 | {"x":20,"y":90,"w":360,"h":220} | {"x":90,"y":86,"w":297,"h":61} | rotate-landscape-menu |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | p.npc-gag「상체 트레이너: 하체는… 내일 할게요 😅」 | 14648 | 1 | {"x":0,"y":320,"w":360,"h":480} | {"x":90,"y":499,"w":180,"h":81} | honeyram |
| dialog | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇🤖AI GUIDE」 | div.mgw-help「조이스틱으로 천천히 걸어 보세요.조이스틱 이동 · 」 | 12515 | 0.98 | {"x":16,"y":40,"w":328,"h":720} | {"x":12,"y":178,"w":227,"h":56} | infodesk-profile-하니램봇 |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 12515 | 0.98 | {"x":16,"y":40,"w":328,"h":720} | {"x":12,"y":178,"w":227,"h":56} | zone-free-profile-프리웨이트트레이너 |
| dialog | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 12515 | 0.98 | {"x":16,"y":40,"w":328,"h":720} | {"x":12,"y":178,"w":227,"h":56} | zone-cardio-profile-하니램봇 |
| panel | nav.mg-hud-rail.mg-glass「내 활동」 | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 11760 | 0.89 | {"x":24,"y":64,"w":56,"h":236} | {"x":20,"y":90,"w":360,"h":220} | rotate-landscape-menu |
| dialog | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇🤖AI GUIDE」 | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | 10092 | 0.97 | {"x":16,"y":40,"w":328,"h":720} | {"x":115,"y":126,"w":235,"h":44} | infodesk-profile-하니램봇 |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | 10092 | 0.97 | {"x":16,"y":40,"w":328,"h":720} | {"x":115,"y":126,"w":235,"h":44} | zone-free-profile-프리웨이트트레이너 |
| dialog | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | 10092 | 0.97 | {"x":16,"y":40,"w":328,"h":720} | {"x":115,"y":126,"w":235,"h":44} | zone-cardio-profile-하니램봇 |
| dialog | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇🤖AI GUIDE」 | 9840 | 0.39 | {"x":0,"y":730,"w":360,"h":70} | {"x":16,"y":40,"w":328,"h":720} | infodesk-profile-하니램봇 |
| dialog | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | 9840 | 0.39 | {"x":0,"y":730,"w":360,"h":70} | {"x":16,"y":40,"w":328,"h":720} | zone-free-profile-프리웨이트트레이너 |
| dialog | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | 9840 | 0.39 | {"x":0,"y":730,"w":360,"h":70} | {"x":16,"y":40,"w":328,"h":720} | zone-cardio-profile-하니램봇 |
| dialog | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇🤖AI GUIDE」 | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | 9544 | 0.96 | {"x":16,"y":40,"w":328,"h":720} | {"x":12,"y":252,"w":104,"h":95} | infodesk-profile-하니램봇 |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | 9544 | 0.96 | {"x":16,"y":40,"w":328,"h":720} | {"x":12,"y":252,"w":104,"h":95} | zone-free-profile-프리웨이트트레이너 |
| dialog | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | div.mgw-minimap「미니맵, 현재 유산소 Zone」 | 9544 | 0.96 | {"x":16,"y":40,"w":328,"h":720} | {"x":12,"y":252,"w":104,"h":95} | zone-cardio-profile-하니램봇 |
| panel | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | aside.npc-nearby.npc-panel「근처 트레이너」 | 8471 | 0.4 | {"x":0,"y":320,"w":360,"h":480} | {"x":168,"y":250,"w":180,"h":117} | panel-inquiries |
| dialog | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇🤖AI GUIDE」 | div.mgw-joystickBase | 7744 | 1 | {"x":16,"y":40,"w":328,"h":720} | {"x":21,"y":586,"w":88,"h":88} | infodesk-profile-하니램봇 |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":320,"w":360,"h":480} | {"x":21,"y":586,"w":88,"h":88} | honeyram |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-joystickBase | 7744 | 1 | {"x":16,"y":40,"w":328,"h":720} | {"x":21,"y":586,"w":88,"h":88} | zone-free-profile-프리웨이트트레이너 |
| dialog | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | div.mgw-joystickBase | 7744 | 1 | {"x":16,"y":40,"w":328,"h":720} | {"x":21,"y":586,"w":88,"h":88} | zone-cardio-profile-하니램봇 |
| dialog | div.mgw-joystickBase | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 7744 | 1 | {"x":21,"y":586,"w":88,"h":88} | {"x":8,"y":424,"w":344,"h":368} | zone-posing-dialog |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":320,"w":360,"h":480} | {"x":21,"y":586,"w":88,"h":88} | equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":320,"w":360,"h":480} | {"x":21,"y":586,"w":88,"h":88} | panel-attendance |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":320,"w":360,"h":480} | {"x":21,"y":586,"w":88,"h":88} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":320,"w":360,"h":480} | {"x":21,"y":586,"w":88,"h":88} | panel-workouts |
| panel | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":320,"w":360,"h":480} | {"x":21,"y":586,"w":88,"h":88} | panel-inquiries |
| panel | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":20,"y":90,"w":360,"h":220} | {"x":21,"y":196,"w":88,"h":88} | rotate-landscape-menu |
| toast | div.mg-toast.mg-glass「오늘 출석 완료 · +10 P」 | div.mgw-joystickBase | 5598 | 0.72 | {"x":16,"y":580,"w":328,"h":70} | {"x":21,"y":586,"w":88,"h":88} | enter |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 4570 | 0.39 | {"x":0,"y":320,"w":360,"h":480} | {"x":12,"y":252,"w":104,"h":112} | equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 4570 | 0.39 | {"x":0,"y":320,"w":360,"h":480} | {"x":12,"y":252,"w":104,"h":112} | panel-attendance |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 4570 | 0.39 | {"x":0,"y":320,"w":360,"h":480} | {"x":12,"y":252,"w":104,"h":112} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 4570 | 0.39 | {"x":0,"y":320,"w":360,"h":480} | {"x":12,"y":252,"w":104,"h":112} | panel-workouts |
| panel | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 4570 | 0.39 | {"x":0,"y":320,"w":360,"h":480} | {"x":12,"y":252,"w":104,"h":112} | panel-inquiries |
| dialog | div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇🤖AI GUIDE」 | 3795 | 0.45 | {"x":12,"y":16,"w":194,"h":44} | {"x":16,"y":40,"w":328,"h":720} | infodesk-profile-하니램봇 |
| dialog | div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | 3795 | 0.45 | {"x":12,"y":16,"w":194,"h":44} | {"x":16,"y":40,"w":328,"h":720} | zone-free-profile-프리웨이트트레이너 |
| dialog | div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | 3795 | 0.45 | {"x":12,"y":16,"w":194,"h":44} | {"x":16,"y":40,"w":328,"h":720} | zone-cardio-profile-하니램봇 |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | 2854 | 0.29 | {"x":0,"y":320,"w":360,"h":480} | {"x":12,"y":252,"w":104,"h":95} | honeyram |
| dialog | div.mg-hud-tools.mg-glass「공간 설정」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇🤖AI GUIDE」 | 2208 | 0.44 | {"x":252,"y":12,"w":96,"h":52} | {"x":16,"y":40,"w":328,"h":720} | infodesk-profile-하니램봇 |
| dialog | div.mg-hud-tools.mg-glass「공간 설정」 | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | 2208 | 0.44 | {"x":252,"y":12,"w":96,"h":52} | {"x":16,"y":40,"w":328,"h":720} | zone-free-profile-프리웨이트트레이너 |
| dialog | div.mg-hud-tools.mg-glass「공간 설정」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | 2208 | 0.44 | {"x":252,"y":12,"w":96,"h":52} | {"x":16,"y":40,"w":328,"h":720} | zone-cardio-profile-하니램봇 |

### ① 화면 밖 넘침 (4) · 가로 스크롤: 없음

- section.mg-entry.mg-glass「당신의 속도로 시작해요처음이어도 괜찮아요.천천히 둘」 rect {"x":16,"y":448,"w":328,"h":1103} 넘침 {"left":0,"top":0,"right":0,"bottom":751} — landing, signup
- footer.mg-landing-footer「잘하는 것보다, 시작하는 마음.아직은 체험 공간이에」 rect {"x":16,"y":1575,"w":328,"h":44} 넘침 {"left":0,"top":0,"right":0,"bottom":819} — landing, signup
- header.mg-brandbar「MIND GYM운동을 시작하는, 가장 편한 방법」 rect {"x":16,"y":-779,"w":328,"h":44} 넘침 {"left":0,"top":779,"right":0,"bottom":0} — signup
- section.mg-landing-visual「가상 헬스장 미리보기」 rect {"x":16,"y":-719,"w":328,"h":360} 넘침 {"left":0,"top":719,"right":0,"bottom":0} — signup

### ① 터치 타깃 < 44px (5)

- button「입체」 39×44 type=button — equipment, equipment-demo
- button「정면」 39×44 type=button — equipment, equipment-demo
- button「측면」 39×44 type=button — equipment, equipment-demo
- button「0.5×」 42×44 type=button — equipment, equipment-demo
- button「1×」 31×44 type=button — equipment, equipment-demo

### ⑥ 레이아웃 맞춤(캔버스·HUD) 불일치 (0)


### ⑤ axe 위반 (1)

- [n/a] axe-error — frame.evaluate: Error: No elements found for include in page Context · 0개 ·  — settings-hud

### ③ 콘솔·pageerror·네트워크 (오류 0, 경고 4, pageerror 0, 네트워크 0)

- console.warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead. — landing, enter, equipment

### ⑦ 불필요 요소 후보 (중복 이름 0 · /dev 링크 0 · 의심 문구 6 · 개발 표시 0)

- 문구「아직은 체험 공간이에요. 함께 채워갈 준비 중입니다.」 footer.mg-landing-footer「잘하는 것보다, 시작하는 마음.아직은 체험 공간이에」 — landing, signup
- 문구「12/30 · 예시」 div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 — enter, move, look, infodesk, infodesk-profile-하니램봇, honeyram, zone-free, zone-free-profile-프리웨이트트레이너, zone-yoga, zone-cardio, zone-cardio-profile-하니램봇, zone-posing, zone-posing-entry, zone-posing-dialog, equipment, equipment-info, equipment-demo, panel-attendance, panel-meals, panel-workouts, panel-inquiries, settings-hud, settings-world, minimap, dollhouse, dollhouse-view, rotate, rotate-landscape, rotate-landscape-menu, rotate-back
- 문구「답변 준비 중(대기열)」 p「답변 준비 중(대기열)」 — honeyram
- 문구「실서비스 안내 예시」 p「실서비스 안내 예시」 — honeyram
- 문구「이 브라우저에 저장되는 체험이에요. 외부 AI 서비스나 실제 담당자에게 전송되지 않으니 예시 내용으로 이용해 주세요.」 p「이 브라우저에 저장되는 체험이에요. 외부 AI 서비」 — panel-inquiries
- 문구「이 브라우저에서 가입·출석·기록·문의 흐름을 체험해요. 실제 상담 전달은 연결 전이에요.」 p「이 브라우저에서 가입·출석·기록·문의 흐름을 체험해」 — rotate-landscape-menu

### 이동 기록

- move: 2.3m
- look: 12.9°
- zone-free: 프리웨이트 Zone 도착 2780ms 거리 0.09m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-yoga: 요가·명상 Zone 도착 7672ms 거리 0.06m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-cardio: 유산소 Zone 도착 2250ms 거리 0.09m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-posing: Posing Room · 포징 룸 도착 10698ms 거리 0.06m 상태「도착했어요. 주변 기구를 눌러 보세요.」

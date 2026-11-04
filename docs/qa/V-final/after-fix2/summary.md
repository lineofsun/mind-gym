# V-final 자동 점검 요약 (prod) — 2026-11-04T11:36:20.765Z → 2026-11-04T11:40:41.176Z

- 대상: http://127.0.0.1:3808 · 모드 prod · 렌더러: 헤드리스 Chromium + SwiftShader(소프트웨어, 성능 수치는 실기기가 아님)
- 기기 2개 · 검사 all · FPS 표본 4s
- 개발용 라우트 응답(프로덕션 서버): /dev/ui 404 · /dev/smoke 404 · /dev/sim 404 · /dev/npc 404 · /admin 200 · /trainer 200 · /privacy 200 · /terms 200

## 1. 기기별 결과표

| 기기 | 단계 성공/전체 | 겹침(ui/panel/toast/dialog) | 넘침 | 터치<44 | axe(serious+/전체) | 콘솔 오류/경고 | pageerror | 네트워크 | 랜딩 월드 준비 | 입장→월드 |
|---|---|---|---|---|---|---|---|---|---|---|
| iPhone 390×844 | 23/23 | 0/27/0/17 | 4 | 0 | 0/0 | 0/4 | 0 | 0 | 2434ms | 1244ms |
| Galaxy 360×800 | 23/23 | 2/27/0/15 | 4 | 0 | 0/0 | 0/4 | 0 | 0 | 2418ms | 1396ms |

## 2. FPS(티어별, 소프트웨어 렌더러 — 실기기 성능 아님)

| 기기 | 티어 | 평균 fps | p50 ms | p95 ms | 최대 ms | 프레임 |
|---|---|---|---|---|---|---|
| iPhone 390×844 | low | 24.6 | 33.4 | 66.7 | 83.3 | 99 |
| iPhone 390×844 | medium | 14.7 | 66.7 | 133.4 | 200 | 59 |
| Galaxy 360×800 | low | 36.7 | 33.3 | 33.4 | 50.1 | 148 |
| Galaxy 360×800 | medium | 19.4 | 50 | 83.3 | 166.7 | 78 |

## 3. 로딩 시간

| 기기 | 랜딩 DCL(측정) | 랜딩 DCL(nav) | load | 문서 KB | 리소스 수/KB | 랜딩 월드 준비 | 입장→HUD | 입장→월드 준비 | 입장 시점 | 그래픽 티어/모드 | GPU |
|---|---|---|---|---|---|---|---|---|---|---|---|
| iPhone 390×844 | 195 | 191 | 743 | 5 | 79/3382 | 2434 | 866 | 1244 | third | low/3d | ANGLE (Google, Vulkan 1.3.0 (SwiftShader |
| Galaxy 360×800 | 61 | 56 | 262 | 5 | 79/3382 | 2418 | 970 | 1396 | third | low/3d | ANGLE (Google, Vulkan 1.3.0 (SwiftShader |

## 기기: iPhone 390×844 (iphone-390) · 390×844 @3x

### 단계

| 단계 | 결과 | ms | 겹침 | 넘침 | 터치<44 | axe | 메모 | 스크린샷 |
|---|---|---|---|---|---|---|---|---|
| landing | ✅ | 3688 | 0 | 2 | 0 | 0 | 월드 준비 2434ms | `iphone-390/01-landing.png` |
| signup | ✅ | 704 | 0 | 4 | 0 | 0 | 닉네임 vfiphonjxth · female | `iphone-390/02-signup.png` |
| enter | ✅ | 3374 | 0 | 0 | 0 | 0 | 시점 third · HUD 866ms · 월드 1244ms · 토스트「오늘 출석 완료 · +10 P」 | `iphone-390/03-enter.png` |
| move | ✅ | 1972 | 0 | 0 | 0 | - | 조이스틱 0.8s → 2.06m | `iphone-390/04-move.png` |
| look | ✅ | 676 | 0 | 0 | 0 | - | 드래그 90px → 12.9° | `iphone-390/05-look.png` |
| infodesk | ✅ | 3840 | 0 | 0 | 0 | - | NPC 프로필 프리웨이트 트레이너 | `iphone-390/07-infodesk.png` `iphone-390/06-infodesk-profile-프리웨이트트레이너.png` |
| honeyram | ✅ | 1559 | 4 | 0 | 0 | 0 | 하니램봇 패널 | `iphone-390/08-honeyram.png` |
| zone-free | ✅ | 6904 | 0 | 0 | 0 | - | 프리웨이트 Zone 도착 2523ms(미니맵 프리웨이트 Zone) · NPC 프로필 프리웨이트 트레이너 | `iphone-390/10-zone-free.png` `iphone-390/09-zone-free-profile-프리웨이트트레이너.png` |
| zone-yoga | ✅ | 8665 | 0 | 0 | 0 | - | 요가·명상 Zone 도착 7613ms(미니맵 요가·명상 Zone) · 근처 트레이너 카드 없음 | `iphone-390/11-zone-yoga.png` |
| zone-cardio | ✅ | 7075 | 0 | 0 | 0 | - | 유산소 Zone 도착 2271ms(미니맵 유산소 Zone) · NPC 프로필 하니램봇 | `iphone-390/13-zone-cardio.png` `iphone-390/12-zone-cardio-profile-하니램봇.png` |
| zone-posing | ✅ | 15606 | 0 | 0 | 0 | - | Posing Room · 포징 룸 도착 10713ms · 포즈 선택·닫기 (tap) | `iphone-390/16-zone-posing.png` `iphone-390/14-zone-posing-entry.png` `iphone-390/15-zone-posing-dialog.png` |
| equipment | ✅ | 11241 | 4 | 0 | 0 | 0 | 기구 정보 → 시연 → 체험 | `iphone-390/19-equipment.png` `iphone-390/17-equipment-info.png` `iphone-390/18-equipment-demo.png` |
| panel-attendance | ✅ | 693 | 4 | 0 | 0 | 0 | 패널「출석」 | `iphone-390/20-panel-attendance.png` |
| panel-meals | ✅ | 735 | 4 | 0 | 0 | 0 | 패널「식단」 | `iphone-390/21-panel-meals.png` |
| panel-workouts | ✅ | 727 | 4 | 0 | 0 | 0 | 패널「운동」 | `iphone-390/22-panel-workouts.png` |
| panel-inquiries | ✅ | 697 | 4 | 0 | 0 | 0 | 패널「문의」 | `iphone-390/23-panel-inquiries.png` |
| settings-hud | ✅ | 6 | 0 | 0 | 0 | - | HUD 설정 진입점 없음(월드 설정으로 통일) | `iphone-390/24-settings-hud.png` |
| settings-world | ✅ | 115 | 0 | 0 | 0 | - | 월드 설정(화면 품질·시야각·이동) | `iphone-390/25-settings-world.png` |
| minimap | ✅ | 5 | 0 | 0 | 0 | - | 미니맵 Posing Room · 포징 룸 (29.34, 18.63) | `iphone-390/26-minimap.png` |
| dollhouse | ✅ | 5662 | 0 | 0 | 0 | - | 전체 지도 → 재입장(third) | `iphone-390/28-dollhouse.png` `iphone-390/27-dollhouse-view.png` |
| fps | ✅ | 12397 | - | - | - | - | 자동=자동 (낮음) · low 24.6fps(p95 66.7ms) · medium 14.7fps(p95 133.4ms) | `iphone-390/29-fps.png` |
| rotate | ✅ | 6724 | 0 | 0 | 0 | - | 가로 844×390 | `iphone-390/32-rotate.png` `iphone-390/30-rotate-landscape.png` `iphone-390/31-rotate-landscape-menu.png` |
| rotate-back | ✅ | 1520 | 0 | 0 | 0 | - | 세로 복귀 390×844 | `iphone-390/33-rotate-back.png` |

### ① 겹침 (44쌍, 종류: ui=일반 UI끼리, panel=HUD 패널과, toast=토스트와, dialog=모달과)

| 종류 | A | B | 교차 px² | 작은 쪽 대비 | A rect | B rect | 단계 |
|---|---|---|---|---|---|---|---|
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
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | aside.npc-nearby.npc-panel「근처 트레이너」 | 14662 | 0.48 | {"x":0,"y":338,"w":390,"h":506} | {"x":198,"y":250,"w":180,"h":169} | honeyram |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-help「조이스틱으로 천천히 걸어 보세요.조이스틱 이동 · 」 | 12515 | 0.98 | {"x":16,"y":42,"w":358,"h":760} | {"x":12,"y":178,"w":227,"h":56} | infodesk-profile-프리웨이트트레이너 |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 12515 | 0.98 | {"x":16,"y":42,"w":358,"h":760} | {"x":12,"y":178,"w":227,"h":56} | zone-free-profile-프리웨이트트레이너 |
| dialog | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 12515 | 0.98 | {"x":16,"y":51,"w":358,"h":743} | {"x":12,"y":178,"w":227,"h":56} | zone-cardio-profile-하니램봇 |
| panel | nav.mg-hud-rail.mg-glass「내 활동」 | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 11760 | 0.89 | {"x":24,"y":64,"w":56,"h":236} | {"x":20,"y":90,"w":360,"h":250} | rotate-landscape-menu |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | 10092 | 0.97 | {"x":16,"y":42,"w":358,"h":760} | {"x":145,"y":126,"w":235,"h":44} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| dialog | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | 10092 | 0.97 | {"x":16,"y":51,"w":358,"h":743} | {"x":145,"y":126,"w":235,"h":44} | zone-cardio-profile-하니램봇 |
| dialog | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | 9951 | 0.36 | {"x":0,"y":774,"w":390,"h":70} | {"x":16,"y":42,"w":358,"h":760} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | 9544 | 0.96 | {"x":16,"y":42,"w":358,"h":760} | {"x":12,"y":252,"w":104,"h":95} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| dialog | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | div.mgw-minimap「미니맵, 현재 유산소 Zone」 | 9544 | 0.96 | {"x":16,"y":51,"w":358,"h":743} | {"x":12,"y":252,"w":104,"h":95} | zone-cardio-profile-하니램봇 |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-joystickBase | 7744 | 1 | {"x":16,"y":42,"w":358,"h":760} | {"x":21,"y":625,"w":88,"h":88} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":338,"w":390,"h":506} | {"x":21,"y":625,"w":88,"h":88} | honeyram |
| dialog | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | div.mgw-joystickBase | 7744 | 1 | {"x":16,"y":51,"w":358,"h":743} | {"x":21,"y":625,"w":88,"h":88} | zone-cardio-profile-하니램봇 |
| dialog | div.mgw-joystickBase | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 7744 | 1 | {"x":21,"y":625,"w":88,"h":88} | {"x":8,"y":448,"w":374,"h":388} | zone-posing-dialog |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":338,"w":390,"h":506} | {"x":21,"y":625,"w":88,"h":88} | equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":338,"w":390,"h":506} | {"x":21,"y":625,"w":88,"h":88} | panel-attendance |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":338,"w":390,"h":506} | {"x":21,"y":625,"w":88,"h":88} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":338,"w":390,"h":506} | {"x":21,"y":625,"w":88,"h":88} | panel-workouts |
| panel | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":338,"w":390,"h":506} | {"x":21,"y":625,"w":88,"h":88} | panel-inquiries |
| panel | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":20,"y":90,"w":360,"h":250} | {"x":111,"y":222,"w":88,"h":88} | rotate-landscape-menu |
| dialog | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | 6908 | 0.25 | {"x":0,"y":774,"w":390,"h":70} | {"x":16,"y":51,"w":358,"h":743} | zone-cardio-profile-하니램봇 |
| dialog | div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | 3377 | 0.4 | {"x":12,"y":16,"w":194,"h":44} | {"x":16,"y":42,"w":358,"h":760} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 2738 | 0.24 | {"x":0,"y":338,"w":390,"h":506} | {"x":12,"y":252,"w":104,"h":112} | equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 2738 | 0.24 | {"x":0,"y":338,"w":390,"h":506} | {"x":12,"y":252,"w":104,"h":112} | panel-attendance |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 2738 | 0.24 | {"x":0,"y":338,"w":390,"h":506} | {"x":12,"y":252,"w":104,"h":112} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 2738 | 0.24 | {"x":0,"y":338,"w":390,"h":506} | {"x":12,"y":252,"w":104,"h":112} | panel-workouts |
| panel | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 2738 | 0.24 | {"x":0,"y":338,"w":390,"h":506} | {"x":12,"y":252,"w":104,"h":112} | panel-inquiries |
| dialog | div.mg-hud-tools.mg-glass「공간 설정」 | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | 2005 | 0.4 | {"x":282,"y":12,"w":96,"h":52} | {"x":16,"y":42,"w":358,"h":760} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| dialog | div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | 1764 | 0.21 | {"x":12,"y":16,"w":194,"h":44} | {"x":16,"y":51,"w":358,"h":743} | zone-cardio-profile-하니램봇 |
| dialog | div.mg-hud-tools.mg-glass「공간 설정」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | 1223 | 0.25 | {"x":282,"y":12,"w":96,"h":52} | {"x":16,"y":51,"w":358,"h":743} | zone-cardio-profile-하니램봇 |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | 1022 | 0.1 | {"x":0,"y":338,"w":390,"h":506} | {"x":12,"y":252,"w":104,"h":95} | honeyram |

### ① 화면 밖 넘침 (4) · 가로 스크롤: 없음

- section.mg-entry.mg-glass「당신의 속도로 시작해요처음이어도 괜찮아요.천천히 둘」 rect {"x":16,"y":468,"w":358,"h":1103} 넘침 {"left":0,"top":0,"right":0,"bottom":726} — landing, signup
- footer.mg-landing-footer「잘하는 것보다, 시작하는 마음.아직은 체험 공간이에」 rect {"x":16,"y":1594,"w":358,"h":44} 넘침 {"left":0,"top":0,"right":0,"bottom":794} — landing, signup
- header.mg-brandbar「MIND GYM운동을 시작하는, 가장 편한 방법」 rect {"x":16,"y":-777,"w":358,"h":44} 넘침 {"left":0,"top":777,"right":0,"bottom":0} — signup
- section.mg-landing-visual「가상 헬스장 미리보기」 rect {"x":16,"y":-717,"w":358,"h":380} 넘침 {"left":0,"top":717,"right":0,"bottom":0} — signup

### ① 터치 타깃 < 44px (0)


### ⑥ 레이아웃 맞춤(캔버스·HUD) 불일치 (0)


### ⑤ axe 위반 (0)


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

- move: 2.06m
- look: 12.9°
- zone-free: 프리웨이트 Zone 도착 2523ms 거리 0.1m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-yoga: 요가·명상 Zone 도착 7613ms 거리 0.04m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-cardio: 유산소 Zone 도착 2271ms 거리 0.01m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-posing: Posing Room · 포징 룸 도착 10713ms 거리 0.06m 상태「도착했어요. 주변 기구를 눌러 보세요.」

## 기기: Galaxy 360×800 (galaxy-360) · 360×800 @3x

### 단계

| 단계 | 결과 | ms | 겹침 | 넘침 | 터치<44 | axe | 메모 | 스크린샷 |
|---|---|---|---|---|---|---|---|---|
| landing | ✅ | 3667 | 0 | 2 | 0 | 0 | 월드 준비 2418ms | `galaxy-360/01-landing.png` |
| signup | ✅ | 883 | 0 | 4 | 0 | 0 | 닉네임 vfgalaxmrvv · male | `galaxy-360/02-signup.png` |
| enter | ✅ | 3772 | 0 | 0 | 0 | 0 | 시점 third · HUD 970ms · 월드 1396ms · 토스트「오늘 출석 완료 · +10 P」 | `galaxy-360/03-enter.png` |
| move | ✅ | 1985 | 0 | 0 | 0 | - | 조이스틱 0.8s → 2.3m | `galaxy-360/04-move.png` |
| look | ✅ | 663 | 0 | 0 | 0 | - | 드래그 90px → 12.9° | `galaxy-360/05-look.png` |
| infodesk | ✅ | 3676 | 0 | 0 | 0 | - | NPC 프로필 하니램봇 | `galaxy-360/07-infodesk.png` `galaxy-360/06-infodesk-profile-하니램봇.png` |
| honeyram | ✅ | 1547 | 4 | 0 | 0 | 0 | 하니램봇 패널 | `galaxy-360/08-honeyram.png` |
| zone-free | ✅ | 3668 | 0 | 0 | 0 | - | 프리웨이트 Zone 도착 2509ms(미니맵 프리웨이트 Zone) · 근처 트레이너 카드 없음 | `galaxy-360/09-zone-free.png` |
| zone-yoga | ✅ | 11325 | 0 | 0 | 0 | - | 요가·명상 Zone 도착 7136ms(미니맵 요가·명상 Zone) · NPC 프로필 헐크호건 | `galaxy-360/11-zone-yoga.png` `galaxy-360/10-zone-yoga-profile-헐크호건.png` |
| zone-cardio | ✅ | 6717 | 0 | 0 | 0 | - | 유산소 Zone 도착 2261ms(미니맵 유산소 Zone) · NPC 프로필 헐크호건 | `galaxy-360/13-zone-cardio.png` `galaxy-360/12-zone-cardio-profile-헐크호건.png` |
| zone-posing | ✅ | 15486 | 1 | 0 | 0 | - | Posing Room · 포징 룸 도착 11204ms · 포즈 선택·닫기 (tap) | `galaxy-360/16-zone-posing.png` `galaxy-360/14-zone-posing-entry.png` `galaxy-360/15-zone-posing-dialog.png` |
| equipment | ✅ | 9784 | 5 | 0 | 0 | 0 | 기구 정보 → 시연 → 체험 | `galaxy-360/19-equipment.png` `galaxy-360/17-equipment-info.png` `galaxy-360/18-equipment-demo.png` |
| panel-attendance | ✅ | 706 | 5 | 0 | 0 | 0 | 패널「출석」 | `galaxy-360/20-panel-attendance.png` |
| panel-meals | ✅ | 709 | 5 | 0 | 0 | 0 | 패널「식단」 | `galaxy-360/21-panel-meals.png` |
| panel-workouts | ✅ | 713 | 5 | 0 | 0 | 0 | 패널「운동」 | `galaxy-360/22-panel-workouts.png` |
| panel-inquiries | ✅ | 694 | 5 | 0 | 0 | 0 | 패널「문의」 | `galaxy-360/23-panel-inquiries.png` |
| settings-hud | ✅ | 6 | 1 | 0 | 0 | - | HUD 설정 진입점 없음(월드 설정으로 통일) | `galaxy-360/24-settings-hud.png` |
| settings-world | ✅ | 101 | 0 | 0 | 0 | - | 월드 설정(화면 품질·시야각·이동) | `galaxy-360/25-settings-world.png` |
| minimap | ✅ | 6 | 1 | 0 | 0 | - | 미니맵 Posing Room · 포징 룸 (29.33, 18.63) | `galaxy-360/26-minimap.png` |
| dollhouse | ✅ | 5580 | 0 | 0 | 0 | - | 전체 지도 → 재입장(third) | `galaxy-360/28-dollhouse.png` `galaxy-360/27-dollhouse-view.png` |
| fps | ✅ | 12392 | - | - | - | - | 자동=자동 (낮음) · low 36.7fps(p95 33.4ms) · medium 19.4fps(p95 83.3ms) | `galaxy-360/29-fps.png` |
| rotate | ✅ | 6621 | 1 | 0 | 0 | - | 가로 800×360 | `galaxy-360/32-rotate.png` `galaxy-360/30-rotate-landscape.png` `galaxy-360/31-rotate-landscape-menu.png` |
| rotate-back | ✅ | 1528 | 0 | 0 | 0 | - | 세로 복귀 360×800 | `galaxy-360/33-rotate-back.png` |

### ① 겹침 (44쌍, 종류: ui=일반 UI끼리, panel=HUD 패널과, toast=토스트와, dialog=모달과)

| 종류 | A | B | 교차 px² | 작은 쪽 대비 | A rect | B rect | 단계 |
|---|---|---|---|---|---|---|---|
| ui | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | aside.npc-nearby.npc-panel「근처 트레이너」 | 2418 | 0.17 | {"x":638,"y":130,"w":150,"h":125} | {"x":660,"y":236,"w":128,"h":112} | rotate, rotate-landscape, rotate-landscape-menu |
| ui | div.mgw-joystickBase | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 72 | 0.01 | {"x":21,"y":586,"w":88,"h":88} | {"x":108,"y":580,"w":240,"h":79} | zone-posing, zone-posing-entry, equipment, equipment-info, equipment-demo, panel-attendance, panel-meals, panel-workouts, panel-inquiries, settings-hud, minimap |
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
| panel | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-help「어서 오세요. WASD 또는 조이스틱으로 걸어 보세」 | 16530 | 0.91 | {"x":20,"y":90,"w":360,"h":220} | {"x":90,"y":86,"w":297,"h":61} | rotate-landscape-menu |
| dialog | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇🤖AI GUIDE」 | div.mgw-help「조이스틱으로 천천히 걸어 보세요.조이스틱 이동 · 」 | 12515 | 0.98 | {"x":16,"y":40,"w":328,"h":720} | {"x":12,"y":178,"w":227,"h":56} | infodesk-profile-하니램봇 |
| dialog | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 12515 | 0.98 | {"x":16,"y":65,"w":328,"h":671} | {"x":12,"y":178,"w":227,"h":56} | zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건 |
| panel | nav.mg-hud-rail.mg-glass「내 활동」 | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 11760 | 0.89 | {"x":24,"y":64,"w":56,"h":236} | {"x":20,"y":90,"w":360,"h":220} | rotate-landscape-menu |
| dialog | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇🤖AI GUIDE」 | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | 10092 | 0.97 | {"x":16,"y":40,"w":328,"h":720} | {"x":115,"y":126,"w":235,"h":44} | infodesk-profile-하니램봇 |
| dialog | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | 10092 | 0.97 | {"x":16,"y":65,"w":328,"h":671} | {"x":115,"y":126,"w":235,"h":44} | zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건 |
| dialog | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇🤖AI GUIDE」 | 9840 | 0.39 | {"x":0,"y":730,"w":360,"h":70} | {"x":16,"y":40,"w":328,"h":720} | infodesk-profile-하니램봇 |
| dialog | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇🤖AI GUIDE」 | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | 9544 | 0.96 | {"x":16,"y":40,"w":328,"h":720} | {"x":12,"y":252,"w":104,"h":95} | infodesk-profile-하니램봇 |
| dialog | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | div.mgw-minimap「미니맵, 현재 요가·명상 Zone」 | 9544 | 0.96 | {"x":16,"y":65,"w":328,"h":671} | {"x":12,"y":252,"w":104,"h":95} | zone-yoga-profile-헐크호건 |
| dialog | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | div.mgw-minimap「미니맵, 현재 유산소 Zone」 | 9544 | 0.96 | {"x":16,"y":65,"w":328,"h":671} | {"x":12,"y":252,"w":104,"h":95} | zone-cardio-profile-헐크호건 |
| dialog | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇🤖AI GUIDE」 | div.mgw-joystickBase | 7744 | 1 | {"x":16,"y":40,"w":328,"h":720} | {"x":21,"y":586,"w":88,"h":88} | infodesk-profile-하니램봇 |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":320,"w":360,"h":480} | {"x":21,"y":586,"w":88,"h":88} | honeyram |
| dialog | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | div.mgw-joystickBase | 7744 | 1 | {"x":16,"y":65,"w":328,"h":671} | {"x":21,"y":586,"w":88,"h":88} | zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건 |
| dialog | div.mgw-joystickBase | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 7744 | 1 | {"x":21,"y":586,"w":88,"h":88} | {"x":8,"y":424,"w":344,"h":368} | zone-posing-dialog |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":320,"w":360,"h":480} | {"x":21,"y":586,"w":88,"h":88} | equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":320,"w":360,"h":480} | {"x":21,"y":586,"w":88,"h":88} | panel-attendance |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":320,"w":360,"h":480} | {"x":21,"y":586,"w":88,"h":88} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":320,"w":360,"h":480} | {"x":21,"y":586,"w":88,"h":88} | panel-workouts |
| panel | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":320,"w":360,"h":480} | {"x":21,"y":586,"w":88,"h":88} | panel-inquiries |
| panel | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":20,"y":90,"w":360,"h":220} | {"x":111,"y":196,"w":88,"h":88} | rotate-landscape-menu |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 4570 | 0.39 | {"x":0,"y":320,"w":360,"h":480} | {"x":12,"y":252,"w":104,"h":112} | equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「출석로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 4570 | 0.39 | {"x":0,"y":320,"w":360,"h":480} | {"x":12,"y":252,"w":104,"h":112} | panel-attendance |
| panel | div.mg-hud-panel.mg-hud-sheet「식단로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 4570 | 0.39 | {"x":0,"y":320,"w":360,"h":480} | {"x":12,"y":252,"w":104,"h":112} | panel-meals |
| panel | div.mg-hud-panel.mg-hud-sheet「운동로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 4570 | 0.39 | {"x":0,"y":320,"w":360,"h":480} | {"x":12,"y":252,"w":104,"h":112} | panel-workouts |
| panel | div.mg-hud-panel.mg-hud-sheet「문의로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 4570 | 0.39 | {"x":0,"y":320,"w":360,"h":480} | {"x":12,"y":252,"w":104,"h":112} | panel-inquiries |
| dialog | div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇🤖AI GUIDE」 | 3795 | 0.45 | {"x":12,"y":16,"w":194,"h":44} | {"x":16,"y":40,"w":328,"h":720} | infodesk-profile-하니램봇 |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | aside.npc-nearby.npc-panel「근처 트레이너」 | 2877 | 0.27 | {"x":0,"y":320,"w":360,"h":480} | {"x":236,"y":250,"w":112,"h":96} | honeyram |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | 2854 | 0.29 | {"x":0,"y":320,"w":360,"h":480} | {"x":12,"y":252,"w":104,"h":95} | honeyram |
| dialog | div.mg-hud-tools.mg-glass「공간 설정」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇🤖AI GUIDE」 | 2208 | 0.44 | {"x":252,"y":12,"w":96,"h":52} | {"x":16,"y":40,"w":328,"h":720} | infodesk-profile-하니램봇 |
| dialog | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | 1737 | 0.07 | {"x":0,"y":730,"w":360,"h":70} | {"x":16,"y":65,"w":328,"h":671} | zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건 |

### ① 화면 밖 넘침 (4) · 가로 스크롤: 없음

- section.mg-entry.mg-glass「당신의 속도로 시작해요처음이어도 괜찮아요.천천히 둘」 rect {"x":16,"y":448,"w":328,"h":1103} 넘침 {"left":0,"top":0,"right":0,"bottom":751} — landing, signup
- footer.mg-landing-footer「잘하는 것보다, 시작하는 마음.아직은 체험 공간이에」 rect {"x":16,"y":1575,"w":328,"h":44} 넘침 {"left":0,"top":0,"right":0,"bottom":819} — landing, signup
- header.mg-brandbar「MIND GYM운동을 시작하는, 가장 편한 방법」 rect {"x":16,"y":-779,"w":328,"h":44} 넘침 {"left":0,"top":779,"right":0,"bottom":0} — signup
- section.mg-landing-visual「가상 헬스장 미리보기」 rect {"x":16,"y":-719,"w":328,"h":360} 넘침 {"left":0,"top":719,"right":0,"bottom":0} — signup

### ① 터치 타깃 < 44px (0)


### ⑥ 레이아웃 맞춤(캔버스·HUD) 불일치 (0)


### ⑤ axe 위반 (0)


### ③ 콘솔·pageerror·네트워크 (오류 0, 경고 4, pageerror 0, 네트워크 0)

- console.warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead. — landing, enter, equipment

### ⑦ 불필요 요소 후보 (중복 이름 0 · /dev 링크 0 · 의심 문구 7 · 개발 표시 0)

- 문구「아직은 체험 공간이에요. 함께 채워갈 준비 중입니다.」 footer.mg-landing-footer「잘하는 것보다, 시작하는 마음.아직은 체험 공간이에」 — landing, signup
- 문구「12/30 · 예시」 div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 — enter, move, look, infodesk, infodesk-profile-하니램봇, honeyram, zone-free, zone-yoga, zone-yoga-profile-헐크호건, zone-cardio, zone-cardio-profile-헐크호건, zone-posing, zone-posing-entry, zone-posing-dialog, equipment, equipment-info, equipment-demo, panel-attendance, panel-meals, panel-workouts, panel-inquiries, settings-hud, settings-world, minimap, dollhouse, dollhouse-view, rotate, rotate-landscape, rotate-landscape-menu, rotate-back
- 문구「답변 준비 중(대기열)」 p「답변 준비 중(대기열)」 — honeyram
- 문구「실서비스 안내 예시」 p「실서비스 안내 예시」 — honeyram
- 문구「이력 준비 중」 div.npc-profile「●TRAINER평소엔 장난기 만렙, 수업 시간엔 단」 — zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건
- 문구「이 브라우저에 저장되는 체험이에요. 외부 AI 서비스나 실제 담당자에게 전송되지 않으니 예시 내용으로 이용해 주세요.」 p「이 브라우저에 저장되는 체험이에요. 외부 AI 서비」 — panel-inquiries
- 문구「이 브라우저에서 가입·출석·기록·문의 흐름을 체험해요. 실제 상담 전달은 연결 전이에요.」 p「이 브라우저에서 가입·출석·기록·문의 흐름을 체험해」 — rotate-landscape-menu

### 이동 기록

- move: 2.3m
- look: 12.9°
- zone-free: 프리웨이트 Zone 도착 2509ms 거리 0.08m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-yoga: 요가·명상 Zone 도착 7136ms 거리 0.1m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-cardio: 유산소 Zone 도착 2261ms 거리 0.05m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-posing: Posing Room · 포징 룸 도착 11204ms 거리 0.07m 상태「도착했어요. 주변 기구를 눌러 보세요.」

# V-final 자동 점검 요약 (dev) — 2026-11-04T11:12:43.400Z → 2026-11-04T11:18:37.661Z

- 대상: http://127.0.0.1:3809 · 모드 dev · 렌더러: 헤드리스 Chromium + SwiftShader(소프트웨어, 성능 수치는 실기기가 아님)
- 기기 3개 · 검사 dom,cards · FPS 표본 4s

## 1. 기기별 결과표

| 기기 | 단계 성공/전체 | 겹침(ui/panel/toast/dialog) | 넘침 | 터치<44 | axe(serious+/전체) | 콘솔 오류/경고 | pageerror | 네트워크 | 랜딩 월드 준비 | 입장→월드 |
|---|---|---|---|---|---|---|---|---|---|---|
| PC 1440×900 | 13/13 | 1/7/0/8 | 3 | 13 | 0/0 | 0/4 | 0 | 0 | 3299ms | 2647ms |
| iPad 768×1024 세로(+가로 회전) | 13/13 | 0/14/5/12 | 3 | 13 | 0/0 | 0/4 | 0 | 0 | 2880ms | 1614ms |
| iPhone 390×844 | 13/13 | 3/12/0/38 | 4 | 13 | 0/0 | 0/4 | 0 | 0 | 2804ms | 2867ms |

## 2. FPS(티어별, 소프트웨어 렌더러 — 실기기 성능 아님)

| 기기 | 티어 | 평균 fps | p50 ms | p95 ms | 최대 ms | 프레임 |
|---|---|---|---|---|---|---|

## 3. 로딩 시간

| 기기 | 랜딩 DCL(측정) | 랜딩 DCL(nav) | load | 문서 KB | 리소스 수/KB | 랜딩 월드 준비 | 입장→HUD | 입장→월드 준비 | 입장 시점 | 그래픽 티어/모드 | GPU |
|---|---|---|---|---|---|---|---|---|---|---|---|
| PC 1440×900 | 139 | 125 | 923 | 7 | 101/5202 | 3299 | 1647 | 2647 | third | medium/3d | ANGLE (Google, Vulkan 1.3.0 (SwiftShader |
| iPad 768×1024 세로(+가로 회전) | 451 | 448 | 787 | 7 | 101/4853 | 2880 | 979 | 1614 | third | medium/3d | ANGLE (Google, Vulkan 1.3.0 (SwiftShader |
| iPhone 390×844 | 408 | 401 | 582 | 7 | 101/4853 | 2804 | 2235 | 2867 | third | low/3d | ANGLE (Google, Vulkan 1.3.0 (SwiftShader |

## 기기: PC 1440×900 (pc-1440) · 1440×900 @1x

### 단계

| 단계 | 결과 | ms | 겹침 | 넘침 | 터치<44 | axe | 메모 | 스크린샷 |
|---|---|---|---|---|---|---|---|---|
| landing | ✅ | 5134 | 0 | 3 | 0 | - | 월드 준비 3299ms | `pc-1440/01-landing.png` |
| signup | ✅ | 1005 | 0 | 3 | 0 | - | 닉네임 vfpc144plyv · male | `pc-1440/02-signup.png` |
| enter | ✅ | 5374 | 0 | 0 | 0 | - | 시점 third · HUD 1647ms · 월드 2647ms | `pc-1440/03-enter.png` |
| move | ✅ | 2445 | 0 | 0 | 0 | - | W 키 0.8s → 0.82m | `pc-1440/04-move.png` |
| look | ✅ | 1509 | 5 | 0 | 0 | - | 드래그 90px → 12.9° | `pc-1440/05-look.png` |
| infodesk | ✅ | 5487 | 1 | 0 | 0 | - | NPC 프로필 프리웨이트 트레이너 | `pc-1440/07-infodesk.png` `pc-1440/06-infodesk-profile-프리웨이트트레이너.png` |
| honeyram | ✅ | 1184 | 4 | 0 | 0 | - | 하니램봇 패널 | `pc-1440/08-honeyram.png` |
| zone-free | ✅ | 8589 | 1 | 0 | 0 | - | 프리웨이트 Zone 도착 3166ms(미니맵 프리웨이트 Zone) · NPC 프로필 프리웨이트 트레이너 | `pc-1440/10-zone-free.png` `pc-1440/09-zone-free-profile-프리웨이트트레이너.png` |
| zone-yoga | ✅ | 18642 | 1 | 0 | 0 | - | 요가·명상 Zone 도착 12763ms(미니맵 요가·명상 Zone) · NPC 프로필 헐크호건 | `pc-1440/12-zone-yoga.png` `pc-1440/11-zone-yoga-profile-헐크호건.png` |
| zone-cardio | ✅ | 9285 | 1 | 0 | 0 | - | 유산소 Zone 도착 3915ms(미니맵 유산소 Zone) · NPC 프로필 하니램봇 | `pc-1440/14-zone-cardio.png` `pc-1440/13-zone-cardio-profile-하니램봇.png` |
| zone-posing | ✅ | 27971 | 1 | 0 | 0 | - | Posing Room · 포징 룸 도착 20297ms · 포즈 선택·닫기 (click) | `pc-1440/17-zone-posing.png` `pc-1440/15-zone-posing-entry.png` `pc-1440/16-zone-posing-dialog.png` |
| equipment | ✅ | 12655 | 4 | 0 | 6 | - | 기구 정보 → 시연 → 체험 | `pc-1440/20-equipment.png` `pc-1440/18-equipment-info.png` `pc-1440/19-equipment-demo.png` |
| minimap | ✅ | 5 | 1 | 0 | 0 | - | 미니맵 Posing Room · 포징 룸 (29.4, 18.65) | `pc-1440/21-minimap.png` |

### ① 겹침 (16쌍, 종류: ui=일반 UI끼리, panel=HUD 패널과, toast=토스트와, dialog=모달과)

| 종류 | A | B | 교차 px² | 작은 쪽 대비 | A rect | B rect | 단계 |
|---|---|---|---|---|---|---|---|
| ui | aside.mg-hud-context.mg-glass「주변 공간 안내」 | section.mgw-equipmentCard「선택한 기구」 | 33750 | 0.88 | {"x":1146,"y":611,"w":270,"h":169} | {"x":1140,"y":655,"w":280,"h":137} | look, infodesk, infodesk-profile-프리웨이트트레이너, honeyram, zone-free, zone-free-profile-프리웨이트트레이너, zone-yoga, zone-yoga-profile-헐크호건, zone-cardio, zone-cardio-profile-하니램봇, zone-posing, zone-posing-entry, zone-posing-dialog, equipment, equipment-info, equipment-demo, minimap |
| panel | aside.mg-hud-context.mg-glass「주변 공간 안내」 | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | 45575 | 1 | {"x":1146,"y":611,"w":270,"h":169} | {"x":1056,"y":100,"w":360,"h":770} | look, equipment, equipment-info, equipment-demo |
| dialog | aside.mg-hud-context.mg-glass「주변 공간 안내」 | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 45575 | 1 | {"x":1146,"y":611,"w":270,"h":169} | {"x":1064,"y":16,"w":360,"h":868} | zone-posing-dialog |
| dialog | section.mgw-equipmentCard「선택한 기구」 | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 38360 | 1 | {"x":1140,"y":655,"w":280,"h":137} | {"x":1064,"y":16,"w":360,"h":868} | zone-posing-dialog |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | section.mgw-equipmentCard「선택한 기구」 | 37812 | 0.99 | {"x":1056,"y":100,"w":360,"h":770} | {"x":1140,"y":655,"w":280,"h":137} | look, equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | aside.npc-nearby.npc-panel「근처 트레이너」 | 32561 | 0.98 | {"x":1056,"y":100,"w":360,"h":770} | {"x":1217,"y":140,"w":203,"h":164} | look |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | 30625 | 0.99 | {"x":92,"y":100,"w":360,"h":770} | {"x":90,"y":160,"w":198,"h":156} | honeyram |
| dialog | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 12408 | 1 | {"x":1138,"y":80,"w":282,"h":44} | {"x":1064,"y":16,"w":360,"h":868} | zone-posing-dialog |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | div.mgw-help「WASD 또는 방향키로 천천히 걸어 보세요.WASD」 | 11434 | 0.76 | {"x":92,"y":100,"w":360,"h":770} | {"x":90,"y":86,"w":245,"h":61} | honeyram |
| dialog | div.mg-hud-tools.mg-glass「공간 설정」 | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 9568 | 1 | {"x":1232,"y":24,"w":184,"h":52} | {"x":1064,"y":16,"w":360,"h":868} | zone-posing-dialog |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | 6672 | 0.54 | {"x":1056,"y":100,"w":360,"h":770} | {"x":1138,"y":80,"w":282,"h":44} | look, equipment, equipment-info, equipment-demo |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | 5954 | 1 | {"x":652,"y":470,"w":135,"h":44} | {"x":480,"y":71,"w":480,"h":759} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | 5954 | 1 | {"x":652,"y":470,"w":135,"h":44} | {"x":480,"y":147,"w":480,"h":607} | zone-yoga-profile-헐크호건 |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | 5954 | 1 | {"x":652,"y":470,"w":135,"h":44} | {"x":480,"y":87,"w":480,"h":727} | zone-cardio-profile-하니램봇 |
| dialog | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | 5051 | 0.26 | {"x":555,"y":814,"w":330,"h":58} | {"x":480,"y":71,"w":480,"h":759} | infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너 |
| panel | p.mg-hud-demo-badge「로컬 체험 · 이 브라우저에만 저장」 | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | 1529 | 0.56 | {"x":24,"y":842,"w":153,"h":18} | {"x":92,"y":100,"w":360,"h":770} | honeyram |

### ① 화면 밖 넘침 (3) · 가로 스크롤: 없음

- section.mg-entry.mg-glass「당신의 속도로 시작해요처음이어도 괜찮아요.천천히 둘」 rect {"x":40,"y":104,"w":360,"h":1111} 넘침 {"left":0,"top":0,"right":0,"bottom":315} — landing, signup
- section.mg-landing-visual「가상 헬스장 미리보기」 rect {"x":436,"y":104,"w":964,"h":1111} 넘침 {"left":0,"top":0,"right":0,"bottom":315} — landing, signup
- footer.mg-landing-footer「잘하는 것보다, 시작하는 마음.아직은 체험 공간이에」 rect {"x":40,"y":1247,"w":1360,"h":18} 넘침 {"left":0,"top":0,"right":0,"bottom":365} — landing, signup

### ① 터치 타깃 < 44px (13)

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

### ⑥ 레이아웃 맞춤(캔버스·HUD) 불일치 (0)


### ② 3D 이름표·카드 겹침 — 카드끼리 3건, 카드-UI 24건 (기하 계산 후보, 벽 가림은 스크린샷으로 확인)

- 카드 ai_honeyram × visitor-nametag 교차 247px² — zone-posing, zone-posing-entry, equipment-info
- 카드 ai_honeyram × UI section.mg-landing-visual 교차 8030px² — landing, signup
- 카드 visitor-nametag × UI section.mg-landing-visual 교차 4056px² — landing, signup
- 카드 trainer_upper × UI section.mg-landing-visual 교차 5768px² — signup
- 카드 trainer_free × UI aside.npc-nearby.npc-panel 교차 5791px² — enter
- 카드 ai_honeyram × UI div.mgw-minimap 교차 3353px² — look, infodesk, infodesk-profile-프리웨이트트레이너, honeyram
- 카드 visitor-nametag × UI div.mg-dialog.mg-glass 교차 2904px² — infodesk-profile-프리웨이트트레이너, zone-free-profile-프리웨이트트레이너, zone-yoga-profile-헐크호건, zone-cardio-profile-하니램봇
- 카드 ai_honeyram × UI div.mg-hud-panel.mg-hud-sheet 교차 10584px² — honeyram
- 카드 trainer_upper × UI div.mg-dialog.mg-glass 교차 4988px² — zone-free-profile-프리웨이트트레이너
- 카드 trainer_free × UI div.mg-dialog.mg-glass 교차 10584px² — zone-free-profile-프리웨이트트레이너
- 카드 trainer_yoga × UI div.mgw-minimap 교차 9828px² — zone-yoga, zone-yoga-profile-헐크호건
- 카드 ai_honeyram_holo × UI div.mg-dialog.mg-glass 교차 4788px² — zone-cardio-profile-하니램봇
- 카드 visitor-nametag × UI div.mgw-help 교차 2015px² — zone-posing-dialog
- 카드 trainer_free × UI div.mg-hud-panel.mg-hud-sheet 교차 4368px² — equipment, equipment-info, equipment-demo

### ⑤ axe 위반 (0)


### ③ 콘솔·pageerror·네트워크 (오류 0, 경고 4, pageerror 0, 네트워크 0)

- console.warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead. — landing, enter, equipment

### ⑦ 불필요 요소 후보 (중복 이름 1 · /dev 링크 1 · 의심 문구 6 · 개발 표시 0)

- 같은 이름 버튼/링크 2개「기구 정보 닫기」 section.mgw-equipmentCard「선택한 기구」 / div.mg-hud-panel-header「기구 정보」 — look, equipment, equipment-info, equipment-demo
- /dev 링크 /dev/ui (a.mg-gallery-link「디자인 둘러보기」) — landing, signup
- 문구「아직은 체험 공간이에요. 함께 채워갈 준비 중입니다.」 footer.mg-landing-footer「잘하는 것보다, 시작하는 마음.아직은 체험 공간이에」 — landing, signup
- 문구「12/30 · 예시」 div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 — enter, move, look, infodesk, infodesk-profile-프리웨이트트레이너, honeyram, zone-free, zone-free-profile-프리웨이트트레이너, zone-yoga, zone-yoga-profile-헐크호건, zone-cardio, zone-cardio-profile-하니램봇, zone-posing, zone-posing-entry, zone-posing-dialog, equipment, equipment-info, equipment-demo, minimap
- 문구「답변 준비 중(대기열)」 p「답변 준비 중(대기열)」 — honeyram
- 문구「실서비스 안내 예시」 p「실서비스 안내 예시」 — honeyram
- 문구「이력 준비 중」 div.npc-profile「●TRAINER평소엔 장난기 만렙, 수업 시간엔 단」 — zone-yoga-profile-헐크호건
- 문구「9 fps」 span「fps」 — equipment-demo

### 이동 기록

- move: 0.82m
- look: 12.9°
- zone-free: 프리웨이트 Zone 도착 3166ms 거리 0.05m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-yoga: 요가·명상 Zone 도착 12763ms 거리 0.07m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-cardio: 유산소 Zone 도착 3915ms 거리 0.09m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-posing: Posing Room · 포징 룸 도착 20297ms 거리 0m 상태「도착했어요. 주변 기구를 눌러 보세요.」

## 기기: iPad 768×1024 세로(+가로 회전) (ipad-768) · 768×1024 @2x

### 단계

| 단계 | 결과 | ms | 겹침 | 넘침 | 터치<44 | axe | 메모 | 스크린샷 |
|---|---|---|---|---|---|---|---|---|
| landing | ✅ | 4713 | 0 | 3 | 0 | - | 월드 준비 2880ms | `ipad-768/01-landing.png` |
| signup | ✅ | 392 | 0 | 3 | 0 | - | 닉네임 vfipad7soow · female | `ipad-768/02-signup.png` |
| enter | ✅ | 4338 | 3 | 0 | 0 | - | 시점 third · HUD 979ms · 월드 1614ms | `ipad-768/03-enter.png` |
| move | ✅ | 2396 | 4 | 0 | 0 | - | 조이스틱 0.8s → 2.43m | `ipad-768/04-move.png` |
| look | ✅ | 890 | 4 | 0 | 0 | - | 드래그 90px → 12.9° | `ipad-768/05-look.png` |
| infodesk | ✅ | 3212 | 4 | 0 | 0 | - | NPC 프로필 하니램봇 | `ipad-768/07-infodesk.png` `ipad-768/06-infodesk-profile-하니램봇.png` |
| honeyram | ✅ | 2165 | 10 | 0 | 0 | - | 하니램봇 패널 | `ipad-768/08-honeyram.png` |
| zone-free | ✅ | 8340 | 4 | 0 | 0 | - | 프리웨이트 Zone 도착 3401ms(미니맵 프리웨이트 Zone) · NPC 프로필 프리웨이트 트레이너 | `ipad-768/10-zone-free.png` `ipad-768/09-zone-free-profile-프리웨이트트레이너.png` |
| zone-yoga | ✅ | 15627 | 0 | 0 | 0 | - | 요가·명상 Zone 도착 10629ms(미니맵 요가·명상 Zone) · NPC 프로필 헐크호건 | `ipad-768/12-zone-yoga.png` `ipad-768/11-zone-yoga-profile-헐크호건.png` |
| zone-cardio | ✅ | 8861 | 0 | 0 | 0 | - | 유산소 Zone 도착 3669ms(미니맵 유산소 Zone) · NPC 프로필 헐크호건 | `ipad-768/14-zone-cardio.png` `ipad-768/13-zone-cardio-profile-헐크호건.png` |
| zone-posing | ✅ | 24397 | 0 | 0 | 0 | - | Posing Room · 포징 룸 도착 17158ms · 포즈 선택·닫기 (tap) | `ipad-768/17-zone-posing.png` `ipad-768/15-zone-posing-entry.png` `ipad-768/16-zone-posing-dialog.png` |
| equipment | ✅ | 13666 | 8 | 0 | 6 | - | 기구 정보 → 시연 → 체험 | `ipad-768/20-equipment.png` `ipad-768/18-equipment-info.png` `ipad-768/19-equipment-demo.png` |
| minimap | ✅ | 5 | 0 | 0 | 0 | - | 미니맵 Posing Room · 포징 룸 (29.31, 18.62) | `ipad-768/21-minimap.png` |

### ① 겹침 (31쌍, 종류: ui=일반 UI끼리, panel=HUD 패널과, toast=토스트와, dialog=모달과)

| 종류 | A | B | 교차 px² | 작은 쪽 대비 | A rect | B rect | 단계 |
|---|---|---|---|---|---|---|---|
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | 30938 | 1 | {"x":20,"y":90,"w":360,"h":776} | {"x":90,"y":160,"w":198,"h":156} | honeyram |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 30938 | 1 | {"x":20,"y":90,"w":360,"h":894} | {"x":90,"y":160,"w":198,"h":156} | equipment, equipment-info, equipment-demo |
| dialog | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇🤖AI GUIDE」 | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | 22500 | 0.73 | {"x":144,"y":149,"w":480,"h":727} | {"x":90,"y":160,"w":198,"h":156} | infodesk-profile-하니램봇 |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | 22500 | 0.73 | {"x":144,"y":133,"w":480,"h":759} | {"x":90,"y":160,"w":198,"h":156} | zone-free-profile-프리웨이트트레이너 |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | div.npc-posing-toast.npc-toast「포징 타임! 상체 트레이너가 Posing Room에」 | 18532 | 0.49 | {"x":20,"y":90,"w":360,"h":776} | {"x":154,"y":94,"w":460,"h":82} | honeyram |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 17280 | 0.49 | {"x":20,"y":90,"w":360,"h":894} | {"x":164,"y":844,"w":440,"h":80} | equipment, equipment-info, equipment-demo |
| panel | nav.mg-hud-rail.mg-glass「내 활동」 | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | 17024 | 1 | {"x":24,"y":105,"w":56,"h":304} | {"x":20,"y":90,"w":360,"h":776} | honeyram |
| panel | nav.mg-hud-rail.mg-glass「내 활동」 | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | 17024 | 1 | {"x":24,"y":105,"w":56,"h":304} | {"x":20,"y":90,"w":360,"h":894} | equipment, equipment-info, equipment-demo |
| dialog | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | div.mgw-minimap「미니맵, 현재 요가·명상 Zone」 | 15487 | 0.5 | {"x":144,"y":209,"w":480,"h":607} | {"x":90,"y":160,"w":198,"h":156} | zone-yoga-profile-헐크호건 |
| dialog | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | div.mgw-minimap「미니맵, 현재 유산소 Zone」 | 15487 | 0.5 | {"x":144,"y":209,"w":480,"h":607} | {"x":90,"y":160,"w":198,"h":156} | zone-cardio-profile-헐크호건 |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | div.mgw-help「조이스틱으로 천천히 걸어 보세요.조이스틱 이동 · 」 | 14833 | 0.93 | {"x":20,"y":90,"w":360,"h":776} | {"x":90,"y":86,"w":260,"h":61} | honeyram |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 14833 | 0.93 | {"x":20,"y":90,"w":360,"h":894} | {"x":90,"y":86,"w":260,"h":61} | equipment, equipment-info, equipment-demo |
| dialog | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 12408 | 1 | {"x":466,"y":80,"w":282,"h":44} | {"x":392,"y":16,"w":360,"h":992} | zone-posing-dialog |
| toast | div.mgw-help「조이스틱으로 천천히 걸어 보세요.조이스틱 이동 · 」 | div.npc-posing-toast.npc-toast「포징 타임! 상체 트레이너가 Posing Room에」 | 10400 | 0.66 | {"x":90,"y":86,"w":260,"h":61} | {"x":154,"y":94,"w":460,"h":82} | enter, move, look, infodesk, honeyram |
| toast | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | div.npc-posing-toast.npc-toast「포징 타임! 상체 트레이너가 Posing Room에」 | 10400 | 0.66 | {"x":90,"y":86,"w":260,"h":61} | {"x":154,"y":94,"w":460,"h":82} | zone-free |
| dialog | div.mg-hud-tools.mg-glass「공간 설정」 | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 9568 | 1 | {"x":560,"y":24,"w":184,"h":52} | {"x":392,"y":16,"w":360,"h":992} | zone-posing-dialog |
| dialog | nav.mg-hud-actions.mg-glass「인사와 응원」 | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 9111 | 0.48 | {"x":219,"y":938,"w":330,"h":58} | {"x":392,"y":16,"w":360,"h":992} | zone-posing-dialog |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.mgw-joystickBase | 7744 | 1 | {"x":20,"y":90,"w":360,"h":894} | {"x":21,"y":785,"w":88,"h":88} | equipment, equipment-info, equipment-demo |
| panel | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | 7410 | 0.39 | {"x":219,"y":938,"w":330,"h":58} | {"x":20,"y":90,"w":360,"h":894} | equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | div.mgw-joystickBase | 7057 | 0.91 | {"x":20,"y":90,"w":360,"h":776} | {"x":21,"y":785,"w":88,"h":88} | honeyram |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇🤖AI GUIDE」 | 5954 | 1 | {"x":316,"y":532,"w":135,"h":44} | {"x":144,"y":149,"w":480,"h":727} | infodesk-profile-하니램봇 |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | 5954 | 1 | {"x":316,"y":532,"w":135,"h":44} | {"x":144,"y":133,"w":480,"h":759} | zone-free-profile-프리웨이트트레이너 |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | 5954 | 1 | {"x":316,"y":532,"w":135,"h":44} | {"x":144,"y":209,"w":480,"h":607} | zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건 |
| toast | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | div.npc-posing-toast.npc-toast「포징 타임! 상체 트레이너가 Posing Room에」 | 4440 | 0.36 | {"x":466,"y":80,"w":282,"h":44} | {"x":154,"y":94,"w":460,"h":82} | enter, move, look, infodesk, honeyram, zone-free |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 2949 | 0.19 | {"x":144,"y":133,"w":480,"h":759} | {"x":90,"y":86,"w":260,"h":61} | zone-free-profile-프리웨이트트레이너 |
| panel | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | 2801 | 0.47 | {"x":316,"y":532,"w":135,"h":44} | {"x":20,"y":90,"w":360,"h":776} | honeyram |
| panel | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | 2801 | 0.47 | {"x":316,"y":532,"w":135,"h":44} | {"x":20,"y":90,"w":360,"h":894} | equipment, equipment-info, equipment-demo |
| panel | p.mg-hud-demo-badge「로컬 체험 · 이 브라우저에만 저장」 | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | 2753 | 1 | {"x":24,"y":966,"w":153,"h":18} | {"x":20,"y":90,"w":360,"h":894} | equipment, equipment-info, equipment-demo |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 2625 | 0.44 | {"x":316,"y":532,"w":135,"h":44} | {"x":392,"y":16,"w":360,"h":992} | zone-posing-dialog |
| toast | aside.npc-nearby.npc-panel「근처 트레이너」 | div.npc-posing-toast.npc-toast「포징 타임! 상체 트레이너가 Posing Room에」 | 2481 | 0.07 | {"x":545,"y":140,"w":203,"h":164} | {"x":154,"y":94,"w":460,"h":82} | enter, move, look, infodesk, honeyram, zone-free |
| toast | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | div.npc-posing-toast.npc-toast「포징 타임! 상체 트레이너가 Posing Room에」 | 2144 | 0.07 | {"x":90,"y":160,"w":198,"h":156} | {"x":154,"y":94,"w":460,"h":82} | move, look, infodesk, honeyram, zone-free |

### ① 화면 밖 넘침 (3) · 가로 스크롤: 없음

- section.mg-entry.mg-glass「당신의 속도로 시작해요처음이어도 괜찮아요.천천히 둘」 rect {"x":24,"y":98,"w":340,"h":1103} 넘침 {"left":0,"top":0,"right":0,"bottom":177} — landing, signup
- section.mg-landing-visual「가상 헬스장 미리보기」 rect {"x":372,"y":98,"w":372,"h":1103} 넘침 {"left":0,"top":0,"right":0,"bottom":177} — landing, signup
- footer.mg-landing-footer「잘하는 것보다, 시작하는 마음.아직은 체험 공간이에」 rect {"x":24,"y":1233,"w":720,"h":18} 넘침 {"left":0,"top":0,"right":0,"bottom":227} — landing, signup

### ① 터치 타깃 < 44px (13)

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

### ⑥ 레이아웃 맞춤(캔버스·HUD) 불일치 (0)


### ② 3D 이름표·카드 겹침 — 카드끼리 0건, 카드-UI 31건 (기하 계산 후보, 벽 가림은 스크린샷으로 확인)

- 카드 ai_honeyram × UI section.mg-entry.mg-glass 교차 5015px² — landing, signup
- 카드 visitor-nametag × UI section.mg-entry.mg-glass 교차 780px² — landing, signup
- 카드 ai_honeyram × UI section.mg-landing-visual 교차 3894px² — landing, signup
- 카드 visitor-nametag × UI section.mg-landing-visual 교차 3042px² — landing, signup
- 카드 ai_honeyram × UI nav.mg-hud-rail.mg-glass 교차 3976px² — move, look, infodesk, infodesk-profile-하니램봇, honeyram
- 카드 visitor-nametag × UI div.mg-dialog.mg-glass 교차 3750px² — infodesk-profile-하니램봇, zone-free-profile-프리웨이트트레이너, zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건
- 카드 ai_honeyram × UI div.mg-hud-panel.mg-hud-sheet 교차 5893px² — honeyram
- 카드 visitor-nametag × UI div.mg-hud-panel.mg-hud-sheet 교차 3750px² — honeyram, equipment, equipment-info, equipment-demo
- 카드 trainer_free × UI div.mg-dialog.mg-glass 교차 11928px² — zone-free-profile-프리웨이트트레이너
- 카드 trainer_yoga × UI div.mg-dialog.mg-glass 교차 13561px² — zone-yoga-profile-헐크호건
- 카드 ai_honeyram_holo × UI aside.npc-nearby.npc-panel 교차 10032px² — zone-cardio
- 카드 ai_honeyram_holo × UI div.mg-dialog.mg-glass 교차 4970px² — zone-cardio-profile-헐크호건
- 카드 visitor-nametag × UI nav.mg-hud-rail.mg-glass 교차 2688px² — zone-posing-dialog
- 카드 trainer_upper × UI div.mgw-minimap 교차 3597px² — zone-posing-dialog
- 카드 visitor-nametag × UI div.mgw-minimap 교차 1320px² — zone-posing-dialog
- 카드 visitor-nametag × UI div.mgw-help 교차 780px² — zone-posing-dialog
- 카드 trainer_free × UI dialog.posing-panel 교차 8140px² — zone-posing-dialog

### ⑤ axe 위반 (0)


### ③ 콘솔·pageerror·네트워크 (오류 0, 경고 4, pageerror 0, 네트워크 0)

- console.warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead. — landing, enter, equipment

### ⑦ 불필요 요소 후보 (중복 이름 0 · /dev 링크 1 · 의심 문구 6 · 개발 표시 0)

- /dev 링크 /dev/ui (a.mg-gallery-link「디자인 둘러보기」) — landing, signup
- 문구「아직은 체험 공간이에요. 함께 채워갈 준비 중입니다.」 footer.mg-landing-footer「잘하는 것보다, 시작하는 마음.아직은 체험 공간이에」 — landing, signup
- 문구「12/30 · 예시」 div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 — enter, move, look, infodesk, infodesk-profile-하니램봇, honeyram, zone-free, zone-free-profile-프리웨이트트레이너, zone-yoga, zone-yoga-profile-헐크호건, zone-cardio, zone-cardio-profile-헐크호건, zone-posing, zone-posing-entry, zone-posing-dialog, equipment, equipment-info, equipment-demo, minimap
- 문구「답변 준비 중(대기열)」 p「답변 준비 중(대기열)」 — honeyram
- 문구「실서비스 안내 예시」 p「실서비스 안내 예시」 — honeyram
- 문구「이력 준비 중」 div.npc-profile「●TRAINER평소엔 장난기 만렙, 수업 시간엔 단」 — zone-yoga-profile-헐크호건, zone-cardio-profile-헐크호건
- 문구「7 fps」 span「fps」 — equipment-demo

### 이동 기록

- move: 2.43m
- look: 12.9°
- zone-free: 프리웨이트 Zone 도착 3401ms 거리 0.05m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-yoga: 요가·명상 Zone 도착 10629ms 거리 0.01m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-cardio: 유산소 Zone 도착 3669ms 거리 0m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-posing: Posing Room · 포징 룸 도착 17158ms 거리 0.09m 상태「도착했어요. 주변 기구를 눌러 보세요.」

## 기기: iPhone 390×844 (iphone-390) · 390×844 @3x

### 단계

| 단계 | 결과 | ms | 겹침 | 넘침 | 터치<44 | axe | 메모 | 스크린샷 |
|---|---|---|---|---|---|---|---|---|
| landing | ✅ | 4649 | 0 | 2 | 0 | - | 월드 준비 2804ms | `iphone-390/01-landing.png` |
| signup | ✅ | 603 | 0 | 4 | 0 | - | 닉네임 vfiphonv8kd · female | `iphone-390/02-signup.png` |
| enter | ✅ | 5578 | 1 | 0 | 0 | - | 시점 third · HUD 2235ms · 월드 2867ms | `iphone-390/03-enter.png` |
| move | ✅ | 2140 | 1 | 0 | 0 | - | 조이스틱 0.8s → 3.21m | `iphone-390/04-move.png` |
| look | ✅ | 925 | 1 | 0 | 0 | - | 드래그 90px → 12.9° | `iphone-390/05-look.png` |
| infodesk | ✅ | 2933 | 1 | 0 | 0 | - | NPC 프로필 하니램봇 | `iphone-390/07-infodesk.png` `iphone-390/06-infodesk-profile-하니램봇.png` |
| honeyram | ✅ | 2220 | 7 | 0 | 0 | - | 하니램봇 패널 | `iphone-390/08-honeyram.png` |
| zone-free | ✅ | 7399 | 1 | 0 | 0 | - | 프리웨이트 Zone 도착 3407ms(미니맵 프리웨이트 Zone) · NPC 프로필 프리웨이트 트레이너 | `iphone-390/10-zone-free.png` `iphone-390/09-zone-free-profile-프리웨이트트레이너.png` |
| zone-yoga | ✅ | 11764 | 1 | 0 | 0 | - | 요가·명상 Zone 도착 8064ms(미니맵 요가·명상 Zone) · NPC 프로필 헐크호건 | `iphone-390/12-zone-yoga.png` `iphone-390/11-zone-yoga-profile-헐크호건.png` |
| zone-cardio | ✅ | 6335 | 1 | 0 | 0 | - | 유산소 Zone 도착 2607ms(미니맵 유산소 Zone) · NPC 프로필 하니램봇 | `iphone-390/14-zone-cardio.png` `iphone-390/13-zone-cardio-profile-하니램봇.png` |
| zone-posing | ✅ | 15164 | 3 | 0 | 0 | - | Posing Room · 포징 룸 도착 10868ms · 포즈 선택·닫기 (tap) | `iphone-390/17-zone-posing.png` `iphone-390/15-zone-posing-entry.png` `iphone-390/16-zone-posing-dialog.png` |
| equipment | ✅ | 10541 | 9 | 0 | 6 | - | 기구 정보 → 시연 → 체험 | `iphone-390/20-equipment.png` `iphone-390/18-equipment-info.png` `iphone-390/19-equipment-demo.png` |
| minimap | ✅ | 6 | 3 | 0 | 0 | - | 미니맵 Posing Room · 포징 룸 (29.37, 18.64) | `iphone-390/21-minimap.png` |

### ① 겹침 (53쌍, 종류: ui=일반 UI끼리, panel=HUD 패널과, toast=토스트와, dialog=모달과)

| 종류 | A | B | 교차 px² | 작은 쪽 대비 | A rect | B rect | 단계 |
|---|---|---|---|---|---|---|---|
| ui | div.mgw-joystickBase | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 6735 | 0.87 | {"x":21,"y":625,"w":88,"h":88} | {"x":16,"y":624,"w":359,"h":79} | zone-posing, zone-posing-entry, equipment, equipment-info, equipment-demo, minimap |
| ui | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 5012 | 0.21 | {"x":16,"y":688,"w":358,"h":66} | {"x":16,"y":624,"w":359,"h":79} | zone-posing, zone-posing-entry, equipment, equipment-info, equipment-demo, minimap |
| ui | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mgw-joystickBase | 2241 | 0.29 | {"x":16,"y":688,"w":358,"h":66} | {"x":21,"y":625,"w":88,"h":88} | enter, move, look, infodesk, infodesk-profile-하니램봇, honeyram, zone-free, zone-free-profile-프리웨이트트레이너, zone-yoga, zone-yoga-profile-헐크호건, zone-cardio, zone-cardio-profile-하니램봇, zone-posing, zone-posing-entry, zone-posing-dialog, equipment, equipment-info, equipment-demo, minimap |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 28166 | 1 | {"x":0,"y":338,"w":390,"h":506} | {"x":16,"y":624,"w":359,"h":79} | equipment, equipment-info, equipment-demo |
| panel | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | 27300 | 1 | {"x":0,"y":774,"w":390,"h":70} | {"x":0,"y":338,"w":390,"h":506} | honeyram |
| panel | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | 27300 | 1 | {"x":0,"y":774,"w":390,"h":70} | {"x":0,"y":338,"w":390,"h":506} | equipment, equipment-info, equipment-demo |
| dialog | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇🤖AI GUIDE」 | 23628 | 1 | {"x":16,"y":688,"w":358,"h":66} | {"x":16,"y":51,"w":358,"h":743} | infodesk-profile-하니램봇 |
| panel | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | 23628 | 1 | {"x":16,"y":688,"w":358,"h":66} | {"x":0,"y":338,"w":390,"h":506} | honeyram |
| dialog | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | 23628 | 1 | {"x":16,"y":688,"w":358,"h":66} | {"x":16,"y":42,"w":358,"h":760} | zone-free-profile-프리웨이트트레이너 |
| dialog | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | 23628 | 1 | {"x":16,"y":688,"w":358,"h":66} | {"x":16,"y":51,"w":358,"h":743} | zone-cardio-profile-하니램봇 |
| dialog | nav.mg-hud-actions.mg-glass「인사와 응원」 | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 23628 | 1 | {"x":16,"y":688,"w":358,"h":66} | {"x":8,"y":448,"w":374,"h":388} | zone-posing-dialog |
| panel | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | 23628 | 1 | {"x":16,"y":688,"w":358,"h":66} | {"x":0,"y":338,"w":390,"h":506} | equipment, equipment-info, equipment-demo |
| dialog | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 23188 | 0.85 | {"x":0,"y":774,"w":390,"h":70} | {"x":8,"y":448,"w":374,"h":388} | zone-posing-dialog |
| dialog | nav.mg-hud-actions.mg-glass「인사와 응원」 | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | 16216 | 0.69 | {"x":16,"y":688,"w":358,"h":66} | {"x":16,"y":111,"w":358,"h":623} | zone-yoga-profile-헐크호건 |
| dialog | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇🤖AI GUIDE」 | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | 13005 | 0.97 | {"x":16,"y":51,"w":358,"h":743} | {"x":12,"y":252,"w":124,"h":108} | infodesk-profile-하니램봇 |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | 13005 | 0.97 | {"x":16,"y":42,"w":358,"h":760} | {"x":12,"y":252,"w":124,"h":108} | zone-free-profile-프리웨이트트레이너 |
| dialog | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | div.mgw-minimap「미니맵, 현재 요가·명상 Zone」 | 13005 | 0.97 | {"x":16,"y":111,"w":358,"h":623} | {"x":12,"y":252,"w":124,"h":108} | zone-yoga-profile-헐크호건 |
| dialog | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | div.mgw-minimap「미니맵, 현재 유산소 Zone」 | 13005 | 0.97 | {"x":16,"y":51,"w":358,"h":743} | {"x":12,"y":252,"w":124,"h":108} | zone-cardio-profile-하니램봇 |
| dialog | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇🤖AI GUIDE」 | div.mgw-help「조이스틱으로 천천히 걸어 보세요.조이스틱 이동 · 」 | 12515 | 0.98 | {"x":16,"y":51,"w":358,"h":743} | {"x":12,"y":178,"w":227,"h":56} | infodesk-profile-하니램봇 |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 12515 | 0.98 | {"x":16,"y":42,"w":358,"h":760} | {"x":12,"y":178,"w":227,"h":56} | zone-free-profile-프리웨이트트레이너 |
| dialog | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 12515 | 0.98 | {"x":16,"y":111,"w":358,"h":623} | {"x":12,"y":178,"w":227,"h":56} | zone-yoga-profile-헐크호건 |
| dialog | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 12515 | 0.98 | {"x":16,"y":51,"w":358,"h":743} | {"x":12,"y":178,"w":227,"h":56} | zone-cardio-profile-하니램봇 |
| dialog | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇🤖AI GUIDE」 | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | 10092 | 0.97 | {"x":16,"y":51,"w":358,"h":743} | {"x":145,"y":126,"w":235,"h":44} | infodesk-profile-하니램봇 |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | 10092 | 0.97 | {"x":16,"y":42,"w":358,"h":760} | {"x":145,"y":126,"w":235,"h":44} | zone-free-profile-프리웨이트트레이너 |
| dialog | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | 10092 | 0.97 | {"x":16,"y":111,"w":358,"h":623} | {"x":145,"y":126,"w":235,"h":44} | zone-yoga-profile-헐크호건 |
| dialog | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | div.mgw-buttons「전체 지도 M1인칭 V지도설정」 | 10092 | 0.97 | {"x":16,"y":51,"w":358,"h":743} | {"x":145,"y":126,"w":235,"h":44} | zone-cardio-profile-하니램봇 |
| dialog | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | 9951 | 0.36 | {"x":0,"y":774,"w":390,"h":70} | {"x":16,"y":42,"w":358,"h":760} | zone-free-profile-프리웨이트트레이너 |
| dialog | div.mg-hud-tools.mg-glass「공간 설정」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇🤖AI GUIDE」 | 9360 | 0.98 | {"x":194,"y":68,"w":184,"h":52} | {"x":16,"y":51,"w":358,"h":743} | infodesk-profile-하니램봇 |
| dialog | div.mg-hud-tools.mg-glass「공간 설정」 | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | 9360 | 0.98 | {"x":194,"y":68,"w":184,"h":52} | {"x":16,"y":42,"w":358,"h":760} | zone-free-profile-프리웨이트트레이너 |
| dialog | div.mg-hud-tools.mg-glass「공간 설정」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | 9360 | 0.98 | {"x":194,"y":68,"w":184,"h":52} | {"x":16,"y":51,"w":358,"h":743} | zone-cardio-profile-하니램봇 |
| dialog | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇🤖AI GUIDE」 | div.mgw-joystickBase | 7744 | 1 | {"x":16,"y":51,"w":358,"h":743} | {"x":21,"y":625,"w":88,"h":88} | infodesk-profile-하니램봇 |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":338,"w":390,"h":506} | {"x":21,"y":625,"w":88,"h":88} | honeyram |
| dialog | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | div.mgw-joystickBase | 7744 | 1 | {"x":16,"y":42,"w":358,"h":760} | {"x":21,"y":625,"w":88,"h":88} | zone-free-profile-프리웨이트트레이너 |
| dialog | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | div.mgw-joystickBase | 7744 | 1 | {"x":16,"y":111,"w":358,"h":623} | {"x":21,"y":625,"w":88,"h":88} | zone-yoga-profile-헐크호건 |
| dialog | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | div.mgw-joystickBase | 7744 | 1 | {"x":16,"y":51,"w":358,"h":743} | {"x":21,"y":625,"w":88,"h":88} | zone-cardio-profile-하니램봇 |
| dialog | div.mgw-joystickBase | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 7744 | 1 | {"x":21,"y":625,"w":88,"h":88} | {"x":8,"y":448,"w":374,"h":388} | zone-posing-dialog |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.mgw-joystickBase | 7744 | 1 | {"x":0,"y":338,"w":390,"h":506} | {"x":21,"y":625,"w":88,"h":88} | equipment, equipment-info, equipment-demo |
| dialog | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇🤖AI GUIDE」 | 6908 | 0.25 | {"x":0,"y":774,"w":390,"h":70} | {"x":16,"y":51,"w":358,"h":743} | infodesk-profile-하니램봇 |
| dialog | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | 6908 | 0.25 | {"x":0,"y":774,"w":390,"h":70} | {"x":16,"y":51,"w":358,"h":743} | zone-cardio-profile-하니램봇 |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇🤖AI GUIDE」 | 5679 | 1 | {"x":130,"y":415,"w":129,"h":44} | {"x":16,"y":51,"w":358,"h":743} | infodesk-profile-하니램봇 |
| panel | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | 5679 | 1 | {"x":130,"y":415,"w":129,"h":44} | {"x":0,"y":338,"w":390,"h":506} | honeyram |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | 5679 | 1 | {"x":130,"y":415,"w":129,"h":44} | {"x":16,"y":42,"w":358,"h":760} | zone-free-profile-프리웨이트트레이너 |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | 5679 | 1 | {"x":130,"y":415,"w":129,"h":44} | {"x":16,"y":111,"w":358,"h":623} | zone-yoga-profile-헐크호건 |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | 5679 | 1 | {"x":130,"y":415,"w":129,"h":44} | {"x":16,"y":51,"w":358,"h":743} | zone-cardio-profile-하니램봇 |
| panel | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | 5679 | 1 | {"x":130,"y":415,"w":129,"h":44} | {"x":0,"y":338,"w":390,"h":506} | equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「기구 정보로컬 체험 · 기록과 문의는 이 브라우저에」 | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | 4869 | 0.31 | {"x":0,"y":338,"w":390,"h":506} | {"x":12,"y":252,"w":124,"h":125} | equipment, equipment-info, equipment-demo |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | div.mgw-minimap「미니맵, 현재 프리웨이트 Zone」 | 2823 | 0.21 | {"x":0,"y":338,"w":390,"h":506} | {"x":12,"y":252,"w":124,"h":108} | honeyram |
| dialog | div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 | div.mg-dialog.mg-glass「프리웨이트 트레이너프리웨이트 Zone 트레이너●TR」 | 2618 | 0.31 | {"x":12,"y":12,"w":194,"h":44} | {"x":16,"y":42,"w":358,"h":760} | zone-free-profile-프리웨이트트레이너 |
| dialog | div.mg-hud-tools.mg-glass「공간 설정」 | div.mg-dialog.mg-glass「헐크호건요가·명상 Zone 전담 트레이너●TRAIN」 | 1673 | 0.17 | {"x":194,"y":68,"w":184,"h":52} | {"x":16,"y":111,"w":358,"h":623} | zone-yoga-profile-헐크호건 |
| panel | div.mg-hud-panel.mg-hud-sheet「하니램봇로컬 체험 · 기록과 문의는 이 브라우저에만」 | aside.npc-nearby.npc-panel「근처 트레이너」 | 1433 | 0.08 | {"x":0,"y":338,"w":390,"h":506} | {"x":201,"y":250,"w":177,"h":96} | honeyram |
| dialog | button.mg-hud-hint.mg-pill「E 공간 안내 보기」 | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 1408 | 0.25 | {"x":130,"y":415,"w":129,"h":44} | {"x":8,"y":448,"w":374,"h":388} | zone-posing-dialog |
| dialog | div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇🤖AI GUIDE」 | 1005 | 0.12 | {"x":12,"y":12,"w":194,"h":44} | {"x":16,"y":51,"w":358,"h":743} | infodesk-profile-하니램봇 |
| dialog | div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 | div.mg-dialog.mg-glass「하니램봇인포데스크 AI 안내 로봇 · 유산소 홀로그」 | 1005 | 0.12 | {"x":12,"y":12,"w":194,"h":44} | {"x":16,"y":51,"w":358,"h":743} | zone-cardio-profile-하니램봇 |

### ① 화면 밖 넘침 (4) · 가로 스크롤: 없음

- section.mg-entry.mg-glass「당신의 속도로 시작해요처음이어도 괜찮아요.천천히 둘」 rect {"x":16,"y":468,"w":358,"h":1103} 넘침 {"left":0,"top":0,"right":0,"bottom":726} — landing, signup
- footer.mg-landing-footer「잘하는 것보다, 시작하는 마음.아직은 체험 공간이에」 rect {"x":16,"y":1594,"w":358,"h":44} 넘침 {"left":0,"top":0,"right":0,"bottom":794} — landing, signup
- header.mg-brandbar「MIND GYM운동을 시작하는, 가장 편한 방법디자」 rect {"x":16,"y":-777,"w":358,"h":44} 넘침 {"left":0,"top":777,"right":0,"bottom":0} — signup
- section.mg-landing-visual「가상 헬스장 미리보기」 rect {"x":16,"y":-717,"w":358,"h":380} 넘침 {"left":0,"top":717,"right":0,"bottom":0} — signup

### ① 터치 타깃 < 44px (13)

- summary「설명 출처」 342×30 — zone-posing-dialog
- a「IFBB Federation Rules — Sect」 321×38 (본문 링크) — zone-posing-dialog
- a「IFBB Rules — Section 16: Men」 320×38 (본문 링크) — zone-posing-dialog
- a「2026 World Natural Bodybuild」 307×38 (본문 링크) — zone-posing-dialog
- a「Official Bodybuilding Rules」 154×15 (본문 링크) — zone-posing-dialog
- a「보디빌딩 규정」 71×15 (본문 링크) — zone-posing-dialog
- a「보디빌딩 심사기준 [BODYBUILDING JUDG」 298×15 (본문 링크) — zone-posing-dialog
- button「입체」 39×38 type=button — equipment, equipment-demo
- button「정면」 39×38 type=button — equipment, equipment-demo
- button「측면」 39×38 type=button — equipment, equipment-demo
- button「단계별」 49×38 type=button — equipment, equipment-demo
- button「0.5×」 42×38 type=button — equipment, equipment-demo
- button「1×」 31×38 type=button — equipment, equipment-demo

### ⑥ 레이아웃 맞춤(캔버스·HUD) 불일치 (0)


### ② 3D 이름표·카드 겹침 — 카드끼리 0건, 카드-UI 38건 (기하 계산 후보, 벽 가림은 스크린샷으로 확인)

- 카드 trainer_free × UI section.mg-landing-visual 교차 27px² — landing, signup
- 카드 ai_honeyram × UI section.mg-landing-visual 교차 1197px² — landing, signup
- 카드 visitor-nametag × UI section.mg-landing-visual 교차 504px² — landing, signup
- 카드 trainer_upper × UI section.mg-landing-visual 교차 840px² — signup
- 카드 ai_honeyram × UI div.mgw-minimap 교차 118px² — move
- 카드 visitor-nametag × UI div.mgw-minimap 교차 878px² — move, look, infodesk, infodesk-profile-하니램봇, honeyram, zone-free, zone-free-profile-프리웨이트트레이너, zone-yoga, zone-yoga-profile-헐크호건, zone-cardio, zone-cardio-profile-하니램봇, zone-posing, zone-posing-entry, equipment, equipment-info, equipment-demo, minimap
- 카드 visitor-nametag × UI div.mg-dialog.mg-glass 교차 2583px² — infodesk-profile-하니램봇, zone-free-profile-프리웨이트트레이너, zone-yoga-profile-헐크호건, zone-cardio-profile-하니램봇
- 카드 visitor-nametag × UI div.mg-hud-panel.mg-hud-sheet 교차 2583px² — honeyram, equipment, equipment-info, equipment-demo
- 카드 trainer_upper × UI aside.npc-nearby.npc-panel 교차 4367px² — zone-free
- 카드 trainer_upper × UI div.mg-dialog.mg-glass 교차 2924px² — zone-free-profile-프리웨이트트레이너
- 카드 ai_honeyram_holo × UI aside.npc-nearby.npc-panel 교차 544px² — zone-cardio
- 카드 ai_honeyram_holo × UI div.mg-dialog.mg-glass 교차 1652px² — zone-cardio-profile-하니램봇
- 카드 trainer_free × UI div.mg-hud-panel.mg-hud-sheet 교차 3940px² — equipment-info

### ⑤ axe 위반 (0)


### ③ 콘솔·pageerror·네트워크 (오류 0, 경고 4, pageerror 0, 네트워크 0)

- console.warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead. — landing, enter, equipment

### ⑦ 불필요 요소 후보 (중복 이름 0 · /dev 링크 1 · 의심 문구 6 · 개발 표시 0)

- /dev 링크 /dev/ui (a.mg-gallery-link「디자인 둘러보기」) — landing, signup
- 문구「아직은 체험 공간이에요. 함께 채워갈 준비 중입니다.」 footer.mg-landing-footer「잘하는 것보다, 시작하는 마음.아직은 체험 공간이에」 — landing, signup
- 문구「12/30 · 예시」 div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 — enter, move, look, infodesk, infodesk-profile-하니램봇, honeyram, zone-free, zone-free-profile-프리웨이트트레이너, zone-yoga, zone-yoga-profile-헐크호건, zone-cardio, zone-cardio-profile-하니램봇, zone-posing, zone-posing-entry, zone-posing-dialog, equipment, equipment-info, equipment-demo, minimap
- 문구「답변 준비 중(대기열)」 p「답변 준비 중(대기열)」 — honeyram
- 문구「실서비스 안내 예시」 p「실서비스 안내 예시」 — honeyram
- 문구「이력 준비 중」 div.npc-profile「●TRAINER평소엔 장난기 만렙, 수업 시간엔 단」 — zone-yoga-profile-헐크호건
- 문구「12 fps」 span「fps」 — equipment-demo

### 이동 기록

- move: 3.21m
- look: 12.9°
- zone-free: 프리웨이트 Zone 도착 3407ms 거리 0.08m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-yoga: 요가·명상 Zone 도착 8064ms 거리 0.06m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-cardio: 유산소 Zone 도착 2607ms 거리 0.07m 상태「도착했어요. 주변 기구를 눌러 보세요.」
- zone-posing: Posing Room · 포징 룸 도착 10868ms 거리 0.03m 상태「도착했어요. 주변 기구를 눌러 보세요.」

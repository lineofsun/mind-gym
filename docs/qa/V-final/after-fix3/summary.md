# V-final 자동 점검 요약 (prod) — 2026-11-04T11:46:38.563Z → 2026-11-04T11:47:16.709Z

- 대상: http://127.0.0.1:3818 · 모드 prod · 렌더러: 헤드리스 Chromium + SwiftShader(소프트웨어, 성능 수치는 실기기가 아님)
- 기기 1개 · 검사 all · FPS 표본 4s
- 개발용 라우트 응답(프로덕션 서버): /dev/ui 404 · /dev/smoke 404 · /dev/sim 404 · /dev/npc 404 · /admin 200 · /trainer 200 · /privacy 200 · /terms 200

## 1. 기기별 결과표

| 기기 | 단계 성공/전체 | 겹침(ui/panel/toast/dialog) | 넘침 | 터치<44 | axe(serious+/전체) | 콘솔 오류/경고 | pageerror | 네트워크 | 랜딩 월드 준비 | 입장→월드 |
|---|---|---|---|---|---|---|---|---|---|---|
| Galaxy 360×800 | 10/10 | 3/4/0/2 | 4 | 0 | 0/0 | 0/2 | 0 | 0 | 2239ms | 1015ms |

## 2. FPS(티어별, 소프트웨어 렌더러 — 실기기 성능 아님)

| 기기 | 티어 | 평균 fps | p50 ms | p95 ms | 최대 ms | 프레임 |
|---|---|---|---|---|---|---|

## 3. 로딩 시간

| 기기 | 랜딩 DCL(측정) | 랜딩 DCL(nav) | load | 문서 KB | 리소스 수/KB | 랜딩 월드 준비 | 입장→HUD | 입장→월드 준비 | 입장 시점 | 그래픽 티어/모드 | GPU |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Galaxy 360×800 | 142 | 139 | 571 | 5 | 79/3382 | 2239 | 668 | 1015 | third | low/3d | ANGLE (Google, Vulkan 1.3.0 (SwiftShader |

## 기기: Galaxy 360×800 (galaxy-360) · 360×800 @3x

### 단계

| 단계 | 결과 | ms | 겹침 | 넘침 | 터치<44 | axe | 메모 | 스크린샷 |
|---|---|---|---|---|---|---|---|---|
| landing | ✅ | 3490 | 0 | 2 | 0 | 0 | 월드 준비 2239ms | `galaxy-360/01-landing.png` |
| signup | ✅ | 515 | 0 | 4 | 0 | 0 | 닉네임 vfgalaxx6c0 · male | `galaxy-360/02-signup.png` |
| enter | ✅ | 3038 | 0 | 0 | 0 | 0 | 시점 third · HUD 668ms · 월드 1015ms · 토스트「오늘 출석 완료 · +10 P」 | `galaxy-360/03-enter.png` |
| move | ✅ | 1992 | 0 | 0 | 0 | - | 조이스틱 0.8s → 2.25m | `galaxy-360/04-move.png` |
| look | ✅ | 654 | 0 | 0 | 0 | - | 드래그 90px → 12.9° | `galaxy-360/05-look.png` |
| zone-posing | ✅ | 9397 | 0 | 0 | 0 | - | Posing Room · 포징 룸 도착 4583ms · 포즈 선택·닫기 (tap) | `galaxy-360/08-zone-posing.png` `galaxy-360/06-zone-posing-entry.png` `galaxy-360/07-zone-posing-dialog.png` |
| settings-world | ✅ | 96 | 0 | 0 | 0 | - | 월드 설정(화면 품질·시야각·이동) | `galaxy-360/09-settings-world.png` |
| minimap | ✅ | 12 | 0 | 0 | 0 | - | 미니맵 Posing Room · 포징 룸 (29.32, 18.62) | `galaxy-360/10-minimap.png` |
| rotate | ✅ | 6156 | 3 | 0 | 0 | - | 가로 800×360 | `galaxy-360/13-rotate.png` `galaxy-360/11-rotate-landscape.png` `galaxy-360/12-rotate-landscape-menu.png` |
| rotate-back | ✅ | 1519 | 0 | 0 | 0 | - | 세로 복귀 360×800 | `galaxy-360/14-rotate-back.png` |

### ① 겹침 (9쌍, 종류: ui=일반 UI끼리, panel=HUD 패널과, toast=토스트와, dialog=모달과)

| 종류 | A | B | 교차 px² | 작은 쪽 대비 | A rect | B rect | 단계 |
|---|---|---|---|---|---|---|---|
| ui | div.mgw-joystickBase | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 1222 | 0.16 | {"x":111,"y":196,"w":88,"h":88} | {"x":180,"y":180,"w":440,"h":80} | rotate, rotate-landscape, rotate-landscape-menu |
| ui | aside.npc-nearby.npc-panel「근처 트레이너」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 688 | 0.03 | {"x":585,"y":240,"w":203,"h":112} | {"x":180,"y":180,"w":440,"h":80} | rotate, rotate-landscape, rotate-landscape-menu |
| ui | div.mgw-minimap「미니맵, 현재 Posing Room · 포징 룸」 | aside.npc-nearby.npc-panel「근처 트레이너」 | 165 | 0.01 | {"x":678,"y":126,"w":110,"h":116} | {"x":585,"y":240,"w":203,"h":112} | rotate, rotate-landscape, rotate-landscape-menu |
| dialog | nav.mg-hud-tabs.mg-glass「내 활동 모바일」 | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 21328 | 0.85 | {"x":0,"y":730,"w":360,"h":70} | {"x":8,"y":424,"w":344,"h":368} | zone-posing-dialog |
| panel | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.posing-entry「거울 앞 포징 체험 E6가지 기본 포즈를 가볍게 따」 | 16000 | 0.45 | {"x":20,"y":90,"w":360,"h":220} | {"x":180,"y":180,"w":440,"h":80} | rotate-landscape-menu |
| panel | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-help「도착했어요. 주변 기구를 눌러 보세요.조이스틱 이동」 | 14833 | 0.93 | {"x":20,"y":90,"w":360,"h":220} | {"x":90,"y":86,"w":260,"h":61} | rotate-landscape-menu |
| panel | nav.mg-hud-rail.mg-glass「내 활동」 | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | 11760 | 0.89 | {"x":24,"y":64,"w":56,"h":236} | {"x":20,"y":90,"w":360,"h":220} | rotate-landscape-menu |
| dialog | div.mgw-joystickBase | dialog.posing-panel「거울 앞에서 배우기포징 체험닫기 ×포즈를 고르면 거」 | 7744 | 1 | {"x":21,"y":586,"w":88,"h":88} | {"x":8,"y":424,"w":344,"h":368} | zone-posing-dialog |
| panel | div.mg-hud-panel.mg-hud-sheet「메뉴로컬 체험 · 기록과 문의는 이 브라우저에만 저」 | div.mgw-joystickBase | 7744 | 1 | {"x":20,"y":90,"w":360,"h":220} | {"x":111,"y":196,"w":88,"h":88} | rotate-landscape-menu |

### ① 화면 밖 넘침 (4) · 가로 스크롤: 없음

- section.mg-entry.mg-glass「당신의 속도로 시작해요처음이어도 괜찮아요.천천히 둘」 rect {"x":16,"y":448,"w":328,"h":1103} 넘침 {"left":0,"top":0,"right":0,"bottom":751} — landing, signup
- footer.mg-landing-footer「잘하는 것보다, 시작하는 마음.아직은 체험 공간이에」 rect {"x":16,"y":1575,"w":328,"h":44} 넘침 {"left":0,"top":0,"right":0,"bottom":819} — landing, signup
- header.mg-brandbar「MIND GYM운동을 시작하는, 가장 편한 방법」 rect {"x":16,"y":-779,"w":328,"h":44} 넘침 {"left":0,"top":779,"right":0,"bottom":0} — signup
- section.mg-landing-visual「가상 헬스장 미리보기」 rect {"x":16,"y":-719,"w":328,"h":360} 넘침 {"left":0,"top":719,"right":0,"bottom":0} — signup

### ① 터치 타깃 < 44px (0)


### ⑥ 레이아웃 맞춤(캔버스·HUD) 불일치 (0)


### ⑤ axe 위반 (0)


### ③ 콘솔·pageerror·네트워크 (오류 0, 경고 2, pageerror 0, 네트워크 0)

- console.warning: THREE.Clock: This module has been deprecated. Please use THREE.Timer instead. — landing, enter

### ⑦ 불필요 요소 후보 (중복 이름 0 · /dev 링크 0 · 의심 문구 3 · 개발 표시 0)

- 문구「아직은 체험 공간이에요. 함께 채워갈 준비 중입니다.」 footer.mg-landing-footer「잘하는 것보다, 시작하는 마음.아직은 체험 공간이에」 — landing, signup
- 문구「12/30 · 예시」 div.mg-pill.mg-glass「MIND GYM1관12/30 · 예시Lv. 1」 — enter, move, look, zone-posing, zone-posing-entry, zone-posing-dialog, settings-world, minimap, rotate, rotate-landscape, rotate-landscape-menu, rotate-back
- 문구「이 브라우저에서 가입·출석·기록·문의 흐름을 체험해요. 실제 상담 전달은 연결 전이에요.」 p「이 브라우저에서 가입·출석·기록·문의 흐름을 체험해」 — rotate-landscape-menu

### 이동 기록

- move: 2.25m
- look: 12.9°
- zone-posing: Posing Room · 포징 룸 도착 4583ms 거리 0.09m 상태「도착했어요. 주변 기구를 눌러 보세요.」

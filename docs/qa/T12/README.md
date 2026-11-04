# T12 / T12b — 실내 근접 추적 시점과 랜딩 확대

최신 사용자 정정에 따라 기본 시점은 아바타 뒤 근접 추적(`third`)이며, 순수 눈높이(`first`)와 전체 지도(`dollhouse`)는 사용자가 선택한다. 시점 구도 승인: 코디네이터 `msg_454d3bf80001`(2026-11-04 17:37 KST).

## 변경

- 시작점: 기존 `[26,0,19]`에서 입구와 연결된 `south-cross` 통로의 `[23,0,15.5]`로 이동. `spawn`과 `entrance` waypoint를 같이 변경했고 벽·장비·BVH 형상은 보존했다.
- 시작 방향: 아바타 rotY 265°, 카메라 yaw 85°(기존 서향에서 오른쪽 5°). 안내 로봇이 왼쪽에, 트레이너·기구가 오른쪽에 보인다. 초기 NPC 홈과 최단 거리는 약 2.33m이다.
- 카메라: 눈높이 1.65m, 기본 추적 거리 3m, 높이 약 1.9m, 통로 쪽 0.6m 어깨 오프셋. FOV 72°, near 0.05m / far 160m. 줌 1.5~6m, 벽·장비 레이 충돌 및 건물 안·천장 아래 0.3m 제한.
- PC WASD·방향키, 드래그, 휠 / 모바일 조이스틱·드래그·핀치. 바닥 클릭 이동은 기본 꺼짐이며 설정에서 보조 기능으로 켤 수 있다.
- 랜딩은 입력 비활성·정지 구도, 데스크톱 오른쪽 열 전체 높이, 모바일 45svh. 움직임 줄이기에서 카메라 자동 움직임 없음.
- 방문자 성별 GLB와 이름표를 연결하고, 실제 포징룸 밖에서 전용 포징 아바타가 겹치던 배선을 수정했다. 기존 포징룸 진입 시 교체 방식은 유지한다.
- T13의 공용 `applyCharacterToonMaterials`를 방문자에게 연결했다. 공용 모듈·원본 GLB는 T13 소유이며 T12 커밋에 포함하지 않는다.
- 인물·구역 카드는 12m 밖에서 숨기고 가까운 인물 카드 크기를 제한했다. 미니맵은 선택해서 열며 HUD 패널 위치를 정리했다.
- 기본 실내뷰에서 도시 배경은 숨긴다. 벽·천장 밝기 보정은 현재 값까지만 적용했고 이후 조명·인테리어는 T14 소유다. ADR-007 PC Medium / 폰 Low, 그림자·후처리 끔 유지.

## 검증과 증거

| 검사 | 결과 | 로그 |
|---|---|---|
| 전체 ESLint | 통과 | `lint.log` |
| TypeScript | 통과 | `typecheck-final.log` |
| 콘텐츠·layout | 통과 | `content-final.log` |
| 월드 unit | 4/4 통과: 벽 충돌·전 구역 Recast 경로·스폰 충돌 없음·인포데스크 시야 | `world-final.log` |
| ADR-007 그래픽 unit | 3/3 통과 | `graphics-final.log` |
| Chromium 1440×900 / 375×812 | 2/2 통과: 실제 가입·입장·이동·드래그·first/third 전환·줌 min/max·지도 | `e2e-final.log` |
| 모바일 실제 두 손가락 핀치 | 추가 1/1 통과, CDP touch 입력 | `mobile-pinch.log` |
| Production build | 통과 | `build-final.log` |
| T13 재질 연결 후 Chromium desktop/mobile | 2/2 통과, 모바일 핀치 포함 | `integration-e2e.log` |
| T13 재질 연결 후 production build | 통과 | `integration-build.log` |
| T12 최종 변경 TS/TSX ESLint | 통과 | `integration-lint.log` |

스크린샷: `1440-landing.png`, `375-landing.png`, `1440-entered.png`, `375-entered.png`, `avatar-back.png`, 각 크기의 `first-person`, `zoom-min`, `zoom-max` PNG. `*-room.png`는 픽셀 분석용 실제 Canvas 캡처이며 `edge-occlusion.json`에 좌우 15% 영역의 어두운 픽셀 비율을 기록한다. 이 값에는 배경 천장·안내 카드도 포함되므로 벽 충돌 증거는 BVH 검사 및 실제 화면과 함께 판단한다.

E2E는 개발 모드·Chromium SwiftShader에서 실행했다. 실제 휴대폰 GPU 성능을 보장하는 측정은 아니며, FPS 수치는 이번 수용 기준에 포함하지 않았다. 초기 실패 로그는 HTML 이름표 제거 오류(3D sprite로 해결), 숨겨진 radio 선택자(실제 label 클릭으로 수정), HUD 위 휠 테스트 좌표(빈 Canvas 영역으로 수정)의 경위를 보존한다.

최종 캡처에는 의복 표면이 고르지 않은 흔적이 남아 있다. 카메라·겹친 포징 아바타 배선 수정과 별개인 캐릭터 에셋 품질은 T13에서 확인하며, 실내 조명·인테리어 추가 보완은 T14에서 진행한다. 재질 연결 빌드는 T13의 공유 작업 파일을 포함한 상태에서 검증했으며, 독립 체크아웃에는 T13 공용 모듈 커밋도 필요하다.

공용 `heavy.lock`을 CreateNew + DeleteOnClose로 단계마다 획득·해제했고 Playwright가 개발 서버 3512를 시작·종료한다. 재현: `powershell -NoProfile -File docs/qa/T12/run-final.ps1`.

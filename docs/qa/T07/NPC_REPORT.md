# T07a WIP 검증 보고

2026-11-04 코디네이터의 max 세션 재시작 요청에 따른 중간 인계이며 완료 보고가 아닙니다.

- `unit.log`: 상태/구역/회피/개그/일정/요가 저장 재시도/이력/브리지 16개 통과.
- `typecheck-result.json`: 초기 코드 검사 통과. 이후 T06 로더 계약을 반영했으므로 최종 재검사가 필요합니다.
- `browser-results.json`, `e2e.log`: 최신 브라우저 결과 1 통과, 2 실패. 프로필 키보드·focus trap·브리지와 axe 0은 통과합니다.
- `npc-profile.png`, `npc-cards.png`, `npc-gag.png`, `npc-yoga-class.png`: 실제 Chromium 소프트웨어 WebGL 화면.
- `npc-path-diagnostic.json`: 포징 이동 중 정체 시점의 6개 NPC 좌표·남은 경로·Recast 전체 경로.
- 요가 단위 저장은 통과했으나 E2E는 incomplete입니다. 가상 시계 설치가 기존 타이머보다 늦어 참여 시간이 누락되는지 먼저 확인해야 합니다.
- 포징 경로는 반환되지만 다른 NPC 앞에서 정체할 가능성이 있습니다. 현재 회피가 정지 방식이므로 옆으로 비키는 동작 또는 경로 우회가 필요할 수 있습니다.
- 최종 빌드, 최종 lint/typecheck, 실제 기기 FPS는 아직 검증하지 않았습니다. 소프트웨어 WebGL 화면의 15~20 FPS를 실제 모바일 성능으로 해석하지 않습니다.

통합 계약은 `web/components/npc/README.md`, 재시작 원장은 `docs/handoff/progress/T07a.md`를 보세요. T02 수정 파일은 `web/components/world/world-scene.tsx` 하나로, NPC Provider/Layer/Overlay 및 포징 3개 컴포넌트 마운트, stencil 활성화, 그림자 비활성화, 포징 무대 일반 장비 선택 제외입니다.

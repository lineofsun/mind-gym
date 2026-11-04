# T12 / T12b 진행 원장

- Task: task_405a382e5dfc / Dispatch: ctx_61c6adac39a8
- 최신 사용자 정정: msg_0e219e1257ee·msg_c8ef50f24895 — 기본 근접 추적(third), 순수 1인칭 선택, WASD 기본·클릭 이동 보조 꺼짐, 줌 1.5~6m.
- 스폰 이동 승인 및 후속 벽 가림 0 지시: spawn·entrance [26,0,19] → 최종 [23,0,15.5], rotY 265°(+Z 전방 모델 기준 서쪽에서 오른쪽 5°). 입구 연결 south-cross 통로로 이동하고 벽·장비·BVH는 보존.
- 완료: 랜딩 전체 높이/모바일45svh CSS, 기본 시점·입구 바라보기 기준, 입장 플라이인 생략, 방문자 성별·닉네임 배선 및 GLB/마네킹 처리 구현.
- 완료 검증: lint·typecheck·content·world unit4·graphics unit3·Chromium desktop/mobile E2E2·production build 통과. 증거 `docs/qa/T12/README.md` 및 단계별 로그.
- 사용자 시점 승인: `msg_454d3bf80001`(17:37 KST). 추가 조명 수정은 T14 담당이므로 더 변경하지 않는다.
- 완료: 모바일 실제 두 손가락 핀치와 T13 공용 재질 연결 후 Chromium desktop/mobile 2/2·production build 재검증. 1440·375 랜딩/입장/first/줌 min·max 및 아바타 등 캡처 갱신.
- 최종 ESLint: 공용 잠금 해제 후 T12 변경 TS/TSX 전부 통과(`integration-lint.log`). 3512 리스너 없음 확인.
- 구현 커밋: `1b5417d` — T12 경로만 지정하여 커밋했고 T13·T14 작업 파일은 포함하지 않았다.
- 통합: 코디네이터가 visitor-avatar 연결 소유권을 T12에 이관하여 applyCharacterToonMaterials를 직접 연결했다. 공용 모듈은 T13 별도 커밋에 의존하며 T12 경로 커밋에는 포함하지 않는다.
- 남은 타 작업: 의복 표면 품질 T13, 추가 실내 조명·인테리어 T14. T12 시점/조작 검증은 완료했고 경로 지정 커밋·worker_done으로 인계한다.
- 소유 수정: marketing/landing-client, hud/functional-hud, world 카메라·컨트롤, lib/world/entry-camera, content/layout, styles/design-system, 관련 T12 QA.
- 제약: ADR-007·원본 보존, heavy.lock(CreateNew+DeleteOnClose), dev3512 종료, worker_done 정확히 1회.

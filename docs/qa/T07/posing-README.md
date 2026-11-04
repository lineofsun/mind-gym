# T07b Posing Room 베타

## 연결 계약

- 계약 첫 커밋: `50e6e06` (`web/lib/posing/types.ts`). 이후 무대 상면 높이 0.3m, 거울 가림을 줄인 측면 카메라 위치로 보정.
- `PosingShow({ npcId, routineId, onDone })`: Canvas 내부, 공연 1회마다 `key={eventId}`. 세 트레이너만 허용하고 C01의 인물별 60초 루틴을 그대로 읽음. 스케줄·이동·복귀는 T07a 담당. 공연 중 원래 NPC 모델을 숨겨 중복 방지.
- `PosingRoomLayer`: Canvas의 `PlayerController` 다음에 마운트. 체험 시 카메라·위치를 저장하고 종료 시 복원. 무대 E 키·탭·DOM 버튼을 지원.
- `PosingMirrors`: 기존 `Mirrors` 대신 마운트. `Canvas gl={{stencil:true}}` 필수. 마운트 순서는 PlayerController → PosingRoomLayer → PosingMirrors 권장.
- `PosingPanel({api?})`: Canvas 밖, WorldContext 안. 실제 ClientApi를 전달하면 가입 시 선택한 성별을 반영. 개발 목도 동일 계약 사용.
- NPC의 최상위 group에 `userData={{posingMirrorActor:true}}`를 설정하면 방 안 NPC를 복제. 포징 아바타·공연은 자체 설정. 빌보드 카드는 UI이므로 거울에 복제하지 않음.
- `posing_stage_01` 선택은 포징이 처리하므로 일반 기구 패널로 전달하지 않음.

## 구현과 범위

연구 결과를 복사·검증한 `web/content/poses/*.json`과 `_routines.json`을 읽는다. 설명·핵심 팁·출처는 원문 그대로이며 별도 운동 조언을 생성하지 않는다. 6종 기본 포즈만 체험 목록에 표시하고, 공연은 확장 포즈를 포함한 C01 원래 루틴을 사용한다.

세 거울은 각 평면에 대한 반사 행렬로 방·아바타·NPC를 대칭 복제한다. 스텐실은 거울 면 내부만 그리도록 제한하는 화면 마스크이며 렌더 타깃·추가 카메라·후처리를 사용하지 않는다. 실제 건물 벽 뒤 복제본도 보이도록 거울 복제 재질은 깊이 검사를 끄고 스텐실 검사로 제한한다. 주 화면 앞쪽 객체는 거울 마스크의 깊이 검사로 가림을 유지한다. 이 베타 방식은 여러 복제 객체가 겹칠 때 정확한 깊이 정렬을 보장하지 않으며 실시간 반사와 동일하지 않다.

플레이어가 방 밖이거나 전체 보기이면 복제 탐색·본·행렬 갱신을 멈춘다. 1인칭의 주 아바타 머리는 숨기고 거울 복제 머리는 표시한다. 공연 의상은 회색·흰색·검정 상의로 구분한다. GLB 경로가 실제로 존재하면 Meshopt 디코더로 로드하며, 없거나 실패하면 관절 마네킹을 사용한다. T06의 `Posing_Top`이 있으면 `Basic_Top`을 숨기고 포징 상의를 표시한다. 본의 로컬 축 차이는 자식 본을 향하는 방향으로 보정하며 C01의 `facing`·`mirror`·signature 포즈도 적용한다.

UI: 기존 Pretendard, 방의 금색 `#e8b84a`, 청회색 배경 `#192f3b`, 방문자 상의 청록 `#4bb9ca`. 세 대안(풀스크린 선택 / 하단 고정 목록 / 측면 안내)을 비교해 PC는 거울 시야를 남기는 측면 안내, 모바일은 하단 46dvh 이내 패널을 선택했다. native dialog의 포커스 가두기·Escape와 명시적 닫기 버튼을 사용한다. 급회전 애니메이션은 없으며 reduced-motion에서는 관절 전환도 즉시 적용한다.

## 재현 명령

PowerShell에서 저장소 루트 기준:

```powershell
./docs/qa/T07/posing-check.ps1 -Check unit
./docs/qa/T07/posing-check.ps1 -Check typecheck
./docs/qa/T07/posing-check.ps1 -Check lint
# 코디네이터가 지정한 T07a 공유 서버. 새 next dev를 시작하지 않음.
$env:POSING_BASE_URL = 'http://localhost:3407'
./docs/qa/T07/posing-check.ps1 -Check e2e
```

전체 타입 검사·E2E·빌드는 `%LOCALAPPDATA%/MIND_GYM/heavy.lock`을 CreateNew + DeleteOnClose로 한 단계만 점유한다. 기본은 잠금 사용 중이면 종료하며 `-WaitForLockSec 180`으로 제한된 대기를 요청할 수 있다. 타 작업자의 잠금을 지우지 않는다. 코디네이터 지시에 따라 파일 지정 단위·ESLint는 잠금 없이 실행한다. 공유 서버가 없을 때만 POSING_BASE_URL을 비우고 실행하면 Playwright가 3452 포트를 시작·종료한다. Next 개발 서버의 허용 origin 때문에 주소는 `localhost`를 사용한다.

실제 GLB의 원본을 수정하지 않고 본·의상 계약을 검사하려면 `POSING_CHARACTER_SOURCE`를 캐릭터 디렉터리로 지정하고 `node docs/qa/T07/posing-model-check.mjs`를 실행한다. 이 검사는 이미지 렌더 검증이 아니다.

## 검증 현황

- 14:57 단위 **36/36 통과**, 소유 경로 ESLint **경고 0 통과**. 최종 전체 타입·픽셀 E2E는 슬롯 대기 중.
- T06 실제 GLB 3종 × 기본 포즈 6종: Meshopt 디코딩, 6개 본 축, 기본/포징 상의 노드 확인 통과(`posing-models.json`). 원본은 mg-characters에서 읽기만 했다. 이 워크트리의 `web/public/models/characters`는 아직 없으므로 화면 검증은 마네킹으로 진행한다.
- E2E: 실제 월드 입장 → 무대 이동 → E/모바일 버튼 → 기본 포즈 선택 → 북쪽 거울의 반사 좌표를 투영하여 실제 PNG 픽셀 검사 → 유지 완료 → 닫기.
- 검증 이미지·픽셀 수·성능 표본은 `posing-posing-desktop.*`, `posing-posing-mobile.*`에 생성.
- 범위 밖: 포토 모드, 조명 토글, 렌더 타깃 반사, 근육 선명도, 그림자, 후처리.

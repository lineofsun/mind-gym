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

세 거울은 각 평면에 대한 반사 행렬로 방·아바타·NPC를 대칭 복제한다. 스텐실은 거울 면 내부만 그리도록 제한하는 화면 마스크이며 렌더 타깃·추가 카메라·후처리를 사용하지 않는다. 주 화면 앞쪽 객체는 거울 마스크의 깊이 검사로 가림을 유지한다. 거울이 보이는 픽셀만 화면 깊이를 비운 뒤 복제본을 정상 깊이 검사로 그려, 실제 벽 뒤의 복제본을 표시하면서 머리카락·팔다리의 앞뒤 관계도 유지한다. 복제하는 방 구성과 인물만 표시하므로 주변 전체를 비추는 실시간 반사와는 다르다.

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

15:10 코디네이터는 V1과 별도로 `heavy-npc.lock` 슬롯을 승인했다. 해당 슬롯을 배정받은 경우에만 `-LockName heavy-npc.lock`을 사용한다. T07a의 `3407 ready` 확인 후 타입 검사 → E2E 순으로 실행하고 잠금을 반환한다.

실제 GLB의 원본을 수정하지 않고 본·의상 계약을 검사하려면 `POSING_CHARACTER_SOURCE`를 캐릭터 디렉터리로 지정하고 `node docs/qa/T07/posing-model-check.mjs`를 실행한다. 이 검사는 이미지 렌더 검증이 아니다.

## 최종 검증 (2026-11-04 15:26 KST)

- 단위 **36/36 통과**: C01 원문 일치, 60초 구간 경계·전환·종료, 3~5초 카운트, 대칭 좌표, 실제 본 축 차이와 C01 우회전 회귀 검사. 마지막 단위 실행 15:01, 12.20초.
- 전체 `tsc --noEmit --incremental false` **통과**(깊이 처리 수정 후 15:22), 소유 경로 ESLint **경고 0 통과**.
- PC·모바일 픽셀 E2E **2/2 통과, 47.6초**. 실제 월드 이동 → E/탭 → 기본 6종 중 선택 → 설명·팁 → 청록 상의 픽셀 → 유지 완료 → 닫기/원래 시점 → 1인칭 주 머리 숨김과 거울 얼굴 픽셀 → 방 밖 복제 갱신 중단을 확인했다. `posing-e2e.log`와 `posing-results.json` 참조.
- T07a가 같은 작업 트리에서 실행한 `pnpm -C web build`도 **exit 0**(15:24, `build-result.json`). main 통합 후 회귀 검사는 코디네이터/V1 범위다.
- 실제 T06 GLB 3종 × 기본 포즈 6종: Meshopt 디코딩, 6개 본 축, 기본/포징 상의 노드 확인 통과(`posing-models.json`). 원본은 mg-characters에서 읽기만 했다. 이 워크트리에는 GLB가 아직 없어 화면 검증은 마네킹으로 수행했다.

| 픽셀 검사 | PC · Medium | 모바일 에뮬레이션 · Low |
|---|---:|---:|
| 거울 상의, 24×24 픽셀 | 576 | 576 |
| 1인칭 거울 얼굴, 20×20 픽셀 | 392 | 390 |
| 주 화면 머리 | 숨김 | 숨김 |
| 방 밖 거울 갱신 | 중단 | 중단 |

거울 복제의 깊이 검사를 끈 초기 구현은 뒤쪽 머리카락이 얼굴을 덮었다. 픽셀 검사에서 이 오류를 발견해 거울 영역의 깊이를 초기화하고 복제본끼리는 깊이 검사하도록 수정했다. 최종 PNG 4장을 직접 확인했으며 실패 임시 산출물은 최종 증거에 포함하지 않는다.

| 30프레임 성능 표본 | PC · 1440×900 · Medium | 모바일 에뮬레이션 · 390×844 · Low |
|---|---:|---:|
| 전체 화면 평균 FPS | 7.3 | 49.7 |
| 전체 프레임 p95, ms | 295.6 | 57.9 |
| 3면 복제 갱신 CPU 평균, ms | 0.67 | 0.82 |
| 3면 복제 갱신 CPU p95, ms | 1.60 | 2.00 |

성능 수치는 공유 개발 환경의 **Chromium SwiftShader 소프트웨어 WebGL** 표본이다. 실제 PC·스마트폰의 성능을 대표하지 않으며, PC 60 FPS 달성을 검증한 결과가 아니다. 실기기 GPU 성능과 실제 GLB가 통합된 브라우저 렌더는 후속 확인 항목이다.

최종 화면·원시 픽셀/성능 자료:

- `posing-posing-desktop.png`, `posing-posing-desktop-first-person.png`
- `posing-posing-mobile.png`, `posing-posing-mobile-first-person.png`
- 각각의 `-pixels.json`, `-first-person-pixels.json`

T07b가 시작한 개발 서버는 없으며 검증 프로세스와 잠금은 반환했다. 공유 3407 서버의 종료는 소유자 T07a가 관리한다. 베타 제외 항목은 포토 모드, 조명 토글, 렌더 타깃 반사, 근육 선명도, 그림자, 후처리다.

# NPC·요가 베타 연결

`world-scene.tsx`에서 `NpcProvider`로 화면을 감싸고 Canvas 안 `NpcLayer`, 밖 `NpcOverlay`를 마운트합니다. 공개 페이지의 기존 입력·길찾기·ClientApi를 재사용합니다. `/dev/npc`는 기존 localStorage를 건드리지 않는 메모리 계정과 주입 시계로 검증합니다.

## T08 연결

상위에서 `<NpcServicesProvider api={clientApi}><WorldCanvas ... /></NpcServicesProvider>`로 실제 로그인한 API 인스턴스를 넘기는 것을 권장합니다. 생략하면 같은 로컬 저장소의 mock 어댑터를 쓰며, 인증이 없을 때 기록은 정상적으로 거절되고 재시도 안내가 나옵니다. T07은 T08 패널을 import하거나 수정하지 않습니다.

`web/lib/npc/ui-bridge.ts`는 `dispatchNpcAction(action)`을 Zustand `useNpcUiBridge`와 `window`의 **`mindgym:npc-action`** CustomEvent 양쪽으로 보냅니다. 통합자는 둘 중 하나만 구독해 중복 동작을 피합니다.

```ts
const onNpcAction = (event: Event) => {
  const action = (event as CustomEvent<NpcUiAction>).detail;
  // inquiry: open inquiry form with npcId and category
  // honeyram: diet_plan | routine_plan | routines | tour | faq
  // talk: scripted NPC dialogue is already handled locally
  // classReminder: local reminder is already enabled
};
window.addEventListener("mindgym:npc-action", onNpcAction);
// cleanup: window.removeEventListener("mindgym:npc-action", onNpcAction)
```

요가 완료 시 `mindgym:workout-saved`의 `{source:"yoga", eventId}`를 받아 T08 기록·성장 패널을 새로 읽을 수 있습니다. `sourceEventId`와 성장 `id`는 `yoga:<정시 epoch milliseconds>`로 동일하며, 운동 저장 후 성장 저장만 실패해도 재시도가 중복 지급하지 않습니다. 아직 연결하지 않은 문의 버튼은 브리지 이벤트만 내보내므로 최종 통합에서 반드시 T08 소비자를 연결해야 합니다.

## 동작과 제한

- NPC 순수 로직은 `lib/npc/machine.ts`, 주입 인자는 시각·델타·난수·길찾기입니다. 근처 최대 10Hz/원거리 최대 2Hz로, 한 프레임에 최대 2명을 순환 갱신합니다. 이동은 T02 Recast 경로를 사용하고 평상시 경로 전체를 허용 구역 안에서 검사합니다. 사람과 0.75m 간격을 유지하며 막히면 Recast가 확인한 경유점으로 우회합니다. 우회가 불가능할 때는 멈추고 1.5초 후 다시 검사합니다.
- Demonstrate는 같은 허용 구역의 시연 기구 앞까지 걸어가서 5초 동작하고 쉬는 흐름입니다. 주입 시계를 과거로 옮기면 대기·개그·회피 타이머도 함께 보정해 NPC가 장시간 멈추지 않게 합니다. 개발 `logicMs`는 최근 250ms 동안의 프레임별 NPC 로직 소요시간 중 최대값이며 GPU·거울 비용은 포함하지 않습니다.
- 상체 개그는 하체 경계 약 1m 앞에서 멈추고 90초 쿨다운을 둡니다. 포징 이벤트의 왕복에만 구역 밖 이동을 허용합니다. 정시 이동을 시작해 실제 무대 도착 후 60초 시연하고 복귀합니다.
- KST 매시 :00/:30에 3분 요가, 1분 전 토스트입니다. 중간 참여는 따라 하기만 제공하고, 시작부터 약 3분을 화면이 보이는 상태로 참여해야 기록합니다. 숨겨진 탭·큰 시계 점프는 참여로 누적하지 않습니다. UI 호흡은 4카운트 들이마시기/4카운트 내쉬기의 가상 안내입니다.
- `trainer_lower/upper/free/yoga` GLB는 `/models/characters/<id>/lod0.glb`, Low는 `lod1.glb` 우선 후 lod0 폴백입니다. Meshopt 압축을 읽고 원색의 3단 툰 재질을 사용합니다. 없거나 잘못된 모델은 마네킹을 유지합니다. 로봇은 코드 메시입니다.
- T06 실제 클립에 있는 이름만 재생합니다. 미제작 클래스·기구 시연 클립은 해당 상태 동안 마네킹의 좌선·시연 동작으로 보여 줍니다. 기본 Mixamo 본 이름을 사용하며 기본복 `Basic_Top`은 표시하고 `Posing_Top`은 숨깁니다. 전용 클래스 클립을 사용할 때 `Zipup`을 숨깁니다. 포징 모델·의상·프리셋은 T07b `PosingShow`가 담당합니다.
- 모든 대사는 `draft`. 사람 이름을 만들지 않았고 이력은 마스터 §5.2를 복사했습니다. 요가 이력은 `이력 준비 중`, 로봇 이력은 빈 목록입니다. 검사: `node web/scripts/check-npc-careers.ts`.
- 사람 트레이너 응답 상태 계약은 현재 없으므로 `응답 상태 미확인`으로 표시합니다. AI 점은 `inquiries.availability()`로 표시하되 목 상태임을 명시합니다.
- 실제 의료 조언·실시간 LLM 응답·외부 알림·배포는 없습니다. 그래픽 품질 평가는 소프트웨어 WebGL 결과와 실제 기기 결과를 구분해야 합니다.

## 개발 검증

개발 모드에서만 `__MIND_GYM_NPC__`로 상태 조회·선택·검증 위치 이동을 제공하며, `/dev/npc`의 `__NPC_PREVIEW__`는 시계와 메모리 API를 제공합니다. 공개 빌드의 월드에는 NPC 디버그 조작이 없습니다. 일정·경계·기록은 단위 테스트, 프로필·키보드·axe·클래스 완료·포징 이동은 `tests/e2e/npc-beta.spec.ts`로 검사합니다.

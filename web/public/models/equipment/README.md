# 코드 생성 기구 프록시

T09V의 31종 기구는 `web/components/sim/equipment-rig.ts`에서 생성합니다. 외부 모델·캐릭터·텍스처를 다운로드하지 않으며 기구 GLB 요청 없이 동작합니다. `SimSpec.machineModel`은 향후 에셋 교체용 경로이고, 현재 렌더러는 명명된 코드 리그를 사용합니다.

- 리그: `OlympicBarbell`, `SmithBar`, `Sled`, `ExtensionArm`, `CurlArm`, `PulldownBar`, `RowHandle`, `PressArm_L/R`, `OverheadArm_L/R`, `FlyArm_L/R` 및 P1 기구별 노드
- 모든 `rig.movingParts` 이름과 `avatar.anchors` 이름을 노드로 보존
- 마네킹: Mixamo 명명 규칙의 22본 계층 + 세그먼트 메시, 손·발 2-bone IK
- 자세는 교육용 플레이스홀더이며 개인 신체 비율·실제 기구 모델·임상 자세 판정으로 사용하지 않음
- 운동 전환/언마운트 때 스켈레톤, 공유 geometry·material을 명시적으로 dispose

연결: `<MachineSim exerciseId="back_squat" mode="demo" />` 또는 `mode="experience" onComplete={...}`. 실제 운동기록 저장은 상위 화면의 책임입니다.

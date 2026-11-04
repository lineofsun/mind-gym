# 시뮬레이션 설계 메모: `chest_press` (체스트 프레스 머신)

- **목적**: 시트 높이(핸들-가슴 중앙 정렬), 견갑 등받이 고정, 수평 프레스 궤적 시연·체험 제공.
- **제약**: 좌우 프레스 암(`PressArm_L/R`)이 상단 피벗을 중심으로 전방 회전할 때 양손 IK와 팔꿈치 높이가 자연스럽게 추종해야 함.
- **대안 3개**:
  1. `PressArm_L/R` 피벗 회전(`0° → 38°`) + 양손 IK + 팔꿈치 외전 65° 폴 벡터 고정 (장점: 실제 머신 회전 암 기구학과 일치)
  2. 핸들 직선 전진(`translate` Z) (장점: 단순 / 단점: 피벗 암과 핸들이 분리되어 보임)
  3. 아바타 FK 애니메이션만 사용 (장점: 없음 / 단점: 핸들과 손 위치 오차 발생)
- **선택**: **대안 1** — `PressArm_L/R` 회전과 `WeightStackPlate` 상승을 `t∈[0,1]`로 묶고 양손 IK를 핸들 앵커에 고정.
- **움직이는 부품**: `PressArm_L`, `PressArm_R` (`rotate` X/Y 수렴 축 `0° → 38°`), `WeightStackPlate` (`translate` Y `0 → 0.30m`).
- **아바타 앵커**: `pelvis`/`spineUpper` → `BackrestAnchor`, `leftFoot`/`rightFoot` → `FloorFoot_L/R`, `leftHand`/`rightHand` → `Handle_L/R`.
- **핵심 관절 각도**: 어깨 수평 내전 `-15°(이완) → +75°(수축)`, 팔꿈치 굴곡 `95° → 10°`, 외전각 `65°`.
- **흔한 실수 2개**: `seat_too_low_elbow_flare` (시트 `-0.08m` 하강 및 팔꿈치 외전 `90°`), `shoulders_rolling_forward` (`t=1`에서 견갑 전인 및 등 상부 떨어짐 `+0.07m`).
- **검증 기준**: 핸들이 가슴 중앙 높이에서 출발해 전방으로 부드럽게 밀리고 등 상부가 시트에 밀착 유지됨을 확인.

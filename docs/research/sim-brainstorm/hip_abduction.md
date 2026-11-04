# 시뮬레이션 설계 메모: `hip_abduction` (힙 어브덕션 머신)

- **목적**: 무릎 바깥쪽 패드 밀착, 골반 시트 고정, 중둔근 외전 및 정점 수축(1초 유지) 시연·체험 제공.
- **제약**: 좌우 스윙 암(`AbductionArm_L/R`)이 고관절 수직축 중심으로 대칭 외전(`5° → 42°`)할 때 발판과 무릎이 함께 회전해야 함.
- **대안 3개**:
  1. `AbductionArm_L/R` Y축 대칭 회전 + 발판 종속 이동 + 양다리 FK/IK 하이브리드 (장점: 패드-무릎-발판이 일체형으로 정확히 회전)
  2. 발은 바닥에 고정하고 무릎만 벌림 (장점: 단순 / 단점: 실제 머신은 발판이 스윙 암에 붙어 함께 돌아감)
  3. 서서 하는 케이블 어브덕션으로 대체 (장점: 없음 / 단점: 인벤토리의 시티드 어브덕션/어덕션 머신과 상이)
- **선택**: **대안 1** — `AbductionArm_L/R` 하위에 `KneePad_L/R`와 `FootPeg_L/R`를 두고 `t∈[0,1]`로 `5° → 42°` 대칭 외전.
- **움직이는 부품**: `AbductionArm_L` (`rotate` Y `+5° → +42°`), `AbductionArm_R` (`rotate` Y `-5° → -42°`), `WeightStackPlate` (`translate` Y `0 → 0.22m`).
- **아바타 앵커**: `pelvis`/`spineLower` → `SeatAnchor`, `leftFoot`/`rightFoot` → `FootPeg_L/R`, `leftHand`/`rightHand` → `SideHandle_L/R`.
- **핵심 관절 각도**: 고관절 외전 `5°(시작) → 42°(최대 수축)`, 고관절 굴곡 `85°`, 무릎 굴곡 `90°`.
- **흔한 실수 2개**: `excessive_torso_lean_hip_lift` (상체 과숙임 `+35°` 및 골반 들림), `slamming_stack_on_return` (이완 구간 급가속 복귀).
- **검증 기준**: 무릎 바깥쪽이 패드에서 떨어지지 않고 발판과 함께 부드러운 수평 원호를 그림을 확인.

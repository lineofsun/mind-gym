# 시뮬레이션 설계 메모: `rowing_machine` (로잉 머신)

- **목적**: Catch→Drive(다리-몸통-팔)→Finish→Recovery(팔-몸통-다리) 4단계 분절 시퀀스 시연·체험 제공.
- **제약**: 슬라이딩 시트(`SlideSeat`) 이동과 핸들(`RowHandle`) 이동이 단순 동시 이동이 아니라 위상별로 분리되어야 핸들이 무릎에 걸리지 않음.
- **대안 3개**:
  1. 4구간 키프레임 커브(`Catch t=0 → LegDrive t=0.5 → Finish t=1.0 → ArmBodyRecovery → Catch`)로 `SlideSeat`와 `RowHandle` 독립 보간 + 4-IK (장점: 무릎 회피 및 정석 로잉 시퀀스 완벽 재현)
  2. 시트와 핸들 단일 선형 동기화 (장점: 단순 / 단점: 핸들과 무릎이 충돌하는 대표적 초보자 실수 자세가 됨)
  3. 시트 고정 (장점: 없음 / 단점: 로잉 머신 작동 불가)
- **선택**: **대안 1** — Drive(`t: 0→1`)에서는 시트가 먼저 후퇴(`0~0.6`)한 뒤 핸들이 당겨지고(`0.5~1.0`), Recovery에서는 핸들이 먼저 전진한 뒤 시트가 복귀하도록 커브 분리.
- **움직이는 부품**: `SlideSeat` (`translate` Z `0 → +0.52m`), `RowHandle` (`translate` Z `0 → +0.88m`), `ChainLine`.
- **아바타 앵커**: `pelvis` → `SlideSeatAnchor`, `leftFoot`/`rightFoot` → `FootStretcher_L/R`, `leftHand`/`rightHand` → `RowHandle_L/R`.
- **핵심 관절 각도**: 무릎 굴곡 `95°(Catch) → 5°(Finish)`, 몸통 경사 `+20°(1시) ↔ -18°(11시)`, 팔꿈치 굴곡 `0° → 95°`.
- **흔한 실수 2개**: `bending_knees_too_early_on_recovery` (Recovery 시 무릎 조기 굴곡으로 핸들이 무릎 위로 솟음), `pulling_with_arms_damper_10` (Catch에서 팔부터 당기며 요추 굴곡 `+25°`).
- **검증 기준**: 핸들과 체인이 무릎 위를 스치며 직선 수평 궤적을 유지하고 고스트 토글 시 무릎 간섭이 명확히 비교됨.

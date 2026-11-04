# 시뮬레이션 설계 메모: `glute_machine` (글루트 머신)

- **목적**: 복부 패드 지지, 지지발 안정화, 요추 중립 상태의 단측 고관절 신전(Kickback) 시연·체험 제공.
- **제약**: 왼발은 고정 발판에 서고 오른발만 `KickArm` 발판에 얹혀 후방 원호(`0° → -48°`)로 밀어내는 비대칭 포즈.
- **대안 3개**:
  1. 상체 전경사 패드 고정 + 왼발 지지 IK + `KickArm` 회전(`0° → -48°`) 연동 오른발 IK (장점: 리어 킥 머신 기구학 정확)
  2. 양발 동시 브릿지/쓰러스트 머신 (장점: 대칭 / 단점: 셀렉터라이즈드 글루트 머신 표준인 리어 킥 형태와 상이)
  3. 맨몸 돈키킥 모션만 재생 (장점: 단순 / 단점: 발판 저항 궤적 불일치)
- **선택**: **대안 1** — `KickArm` 회전과 오른발 IK를 연동하고 상체는 `TorsoPadAnchor`에 `35°` 전경사로 고정.
- **움직이는 부품**: `KickArm` (`rotate` X축 `0° → -48°`), `WeightStackPlate` (`translate` Y `0 → 0.26m`).
- **아바타 앵커**: `spineUpper`/`pelvis` → `TorsoPadAnchor`, `leftFoot` → `SupportFootPlate`, `rightFoot` → `KickFootPlate`, `leftHand`/`rightHand` → `FrontHandle_L/R`.
- **핵심 관절 각도**: 우측 고관절 굴곡 `60°(시작) → -15°(후방 신전)`, 우측 무릎 굴곡 `85° → 15°`, 요추 `0°` 고정.
- **흔한 실수 2개**: `lumbar_hyperextension` (`t=1`에서 요추 과신전 `-22°`), `pelvic_rotation_momentum` (골반 외회전 `+20°`).
- **검증 기준**: 오른발이 `KickFootPlate`에 밀착된 채 후방으로 뻗어지고 허리가 꺾이지 않음을 확인.

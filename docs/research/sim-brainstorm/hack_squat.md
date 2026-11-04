# 시뮬레이션 설계 메모: `hack_squat` (핵 스쿼트 머신)

- **목적**: 등받이·어깨 패드 밀착, 세이프티 레버 조작, 45도 레일 하강 및 발판 전체 접지 시연·체험 제공.
- **제약**: 아바타 몸통이 `HackSled`와 함께 45도 사선 레일을 따라 이동하며 양발은 하단 고정 `FootPlatform`에 붙어 있어야 함.
- **대안 3개**:
  1. `HackSled`+아바타 골반 사선 이동(`0 → -0.58m`) + 고정 발판 양발 IK (장점: 실제 핵 스쿼트(슬레드+몸통 이동, 발판 고정)와 100% 일치)
  2. 레그프레스처럼 발판이 움직이는 방식 (장점: 코드 공유 / 단점: 핵 스쿼트와 레그프레스의 기구적 차이가 사라짐)
  3. 수직 스쿼트 근사 (장점: 단순 / 단점: 45도 등받이 레일과 어긋남)
- **선택**: **대안 1** — `HackSled`에 `BackrestAnchor`와 `ShoulderPad`를 묶어 45도 레일로 이동시키고 양발 IK는 고정 발판에 유지.
- **움직이는 부품**: `HackSled` (`translate` axis `[0, -0.7, 0.7]`, range `[0, 0.58]`), `SafetyHandle_L/R` (`rotate` ±25°).
- **아바타 앵커**: `pelvis`/`spineUpper` → `HackSledAnchor`, `leftFoot`/`rightFoot` → `FixedPlatform_L/R`, `leftHand`/`rightHand` → `SafetyGrip_L/R`.
- **핵심 관절 각도**: 무릎 굴곡 `10°(상단) → 95°(하단)`, 고관절 굴곡 `25° → 100°`.
- **흔한 실수 2개**: `heels_lifting_feet_too_low` (발 하단 배치 및 뒤꿈치 들림 `+0.04m`), `hips_lifting_off_pad` (골반 등받이 이탈 `+0.07m`).
- **검증 기준**: 슬레드와 몸통이 함께 45도 레일을 타고 내려오며 양발이 고정 발판에 완전히 밀착됨을 확인.

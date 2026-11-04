# 시뮬레이션 설계 메모: `recumbent_bike` (리컴번트 바이크)

- **목적**: 시트 전후 거리(전방 사점 무릎 12° 굴곡), 등받이 밀착 및 전방 페달링 시연·체험 제공.
- **제약**: 업라이트 바이크와 달리 페달 크랭크가 아바타 전방(`+Z`)에 위치하고 상체가 등받이에 `-20°` 기대어 앉음.
- **대안 3개**:
  1. 전방 `CrankAxle` 회전 + `RecumbentSeat` 슬라이드 레일 + 양발 IK (장점: 리컴번트 특유의 반누운 페달링 각도 정확)
  2. 업라이트 바이크 포즈 회전만 변경 (장점: 단순 / 단점: 고관절 각도와 손잡이 위치(시트 옆) 불일치)
  3. 고정 루프 클립 (장점: 없음 / 단점: 시트 거리 실수 비교 불가)
- **선택**: **대안 1** — `RecumbentSeat`에 골반·등을 고정하고 양손은 시트 양옆 `SideHandle_L/R`, 양발은 전방 페달 IK에 연결.
- **움직이는 부품**: `FrontCrankAxle` (`rotate` X축 연속), `Pedal_L/R`, `SeatSlide` (`translate` Z 프리셋).
- **아바타 앵커**: `pelvis`/`spineLower` → `RecumbentSeatAnchor`, `leftFoot` → `Pedal_L`, `rightFoot` → `Pedal_R`, `leftHand`/`rightHand` → `SideHandle_L/R`.
- **핵심 관절 각도**: 무릎 굴곡 `12°(전방 사점) ↔ 95°(후방 사점)`, 고관절 굴곡 `65° ↔ 110°`, 상체 후경사 `20°`.
- **흔한 실수 2개**: `seat_too_far_knee_lock` (시트 후방 `-0.10m` 이동으로 무릎 `0°` 과신전), `hips_sliding_forward_slouch` (골반 전방 슬라이드 및 요추 후만).
- **검증 기준**: 전방 최대 신전 지점에서 무릎이 약 12° 구부러지고 등이 등받이에 밀착됨을 확인.

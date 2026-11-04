# 체형 제약 판정 (constraints 0.2.0-d5 · D5_CONFIRMED (2026-11-04) + D8 volume/IoU)

리포트 2개: `visitor_male`, `visitor_male:lv10`

## 지표 요약

| subject | 키 | 어깨 폭(삼각근 최대) | 허리 폭(최소) | 엉덩이 폭(대전자) | 허벅지 한쪽 최대폭 | 종아리 한쪽 최대폭 | 목 폭(C7) | 몸통 두께(측면 가슴) | 전완 최대폭 | 체적(m³) | 어깨/허리 | 어깨/엉덩이 | 허벅지/허리 | 랜드마크 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| visitor_male | 1.7400 | 0.5297 | 0.2960 | 0.3491 | 0.1746 | 0.1271 | 0.1474 | 0.2455 | 0.0839 | 0.0733 | 1.7894 | 1.5174 | 0.5900 | bones |
| visitor_male:lv10 | 1.7400 | 0.5250 | 0.2620 | 0.3279 | 0.1675 | 0.1164 | 0.1432 | 0.2250 | 0.0814 | 0.0632 | 2.0036 | 1.6010 | 0.6391 | bones |

## 대비 제약 (B1~B6)

| ID | 판정 | 대상 | 내용 | 상세 |
|---|---|---|---|---|
| B1a | SKIP | trainer_upper | 상체 어깨/허리 ≥ 1.60 | trainer_upper 리포트 없음 |
| B1b | SKIP | trainer_upper | 상체 어깨/허리 ≥ 1.05 × 하체 (순서) | trainer_upper 리포트 없음 |
| B1c | SKIP | trainer_lower | 하체 어깨/허리 1.55 ±10% | trainer_lower 리포트 없음 |
| B1d | SKIP | trainer_free | 프리(맨몸) 어깨/허리 1.45~1.60 | trainer_free 리포트 없음 |
| B1e | SKIP | trainer_yoga | 요가 어깨/허리 1.30~1.45 | trainer_yoga 리포트 없음 |
| B1f | SKIP | trainer_upper | 상체 어깨/엉덩이 ≥ 1.35 (V자) | trainer_upper 리포트 없음 |
| B1g | SKIP | trainer_lower | 하체 어깨/엉덩이 ≤ 1.20 (X자) | trainer_lower 리포트 없음 |
| B1h | SKIP | trainer_free | 프리 어깨/엉덩이 1.25~1.40 | trainer_free 리포트 없음 |
| B1i | SKIP | trainer_yoga | 요가 어깨/엉덩이 1.10~1.20 | trainer_yoga 리포트 없음 |
| B2a | SKIP | trainer_lower | 하체 허벅지/허리 0.72 (사용자 지정, 0.65~0.79) | trainer_lower 리포트 없음 |
| B2b | SKIP | trainer_free | 프리 허벅지/허리 ≤ 0.66 | trainer_free 리포트 없음 |
| B2c | SKIP | trainer_upper | 상체 허벅지/허리 ≤ 0.55 | trainer_upper 리포트 없음 |
| B2d | SKIP | trainer_yoga | 요가 허벅지/허리 0.50~0.60 | trainer_yoga 리포트 없음 |
| B2e | SKIP | trainer_lower | 하체 허벅지/허리 ≥ 1.10 × 프리 (순서) | trainer_lower 리포트 없음 |
| B2f | SKIP | trainer_lower | 하체 허벅지/허리 ≥ 1.30 × 상체 (순서) | trainer_lower 리포트 없음 |
| B2g | SKIP | trainer_lower | 하체 한쪽 허벅지 최대폭 ≥ 1.05 × 프리 (순서) | trainer_lower 리포트 없음 |
| B2h | SKIP | trainer_lower | 하체 한쪽 허벅지 최대폭 ≥ 1.20 × 상체 (순서) | trainer_lower 리포트 없음 |
| B2i | SKIP | trainer_lower | 하체의 다리는 7명 중 항상 가장 크다 (순서) | trainer_lower 리포트 없음 |
| B3a | SKIP | trainer_upper | 상체 종아리 최대폭 ≤ 0.80 × 하체 (순서) | trainer_upper 리포트 없음 |
| B3b | SKIP | trainer_free | 프리 종아리 최대폭 0.90~1.00 × 하체 (순서) | trainer_free 리포트 없음 |
| B3c | INFO | trainer_lower | 하체 종아리 다이아몬드형(비복근 내·외측 분리 노멀맵), 상체 종아리는 가늘고 밋밋하게 — render_closeup.py 로 육안 확인 | 수치 판정 없음(수동 확인) |
| B4a | SKIP | trainer_free | 프리 목 폭 ≥ 1.15 × 하체 | trainer_free 리포트 없음 |
| B4b | SKIP | trainer_free | 프리 삼각근 폭 ≥ 1.00 × 하체 | trainer_free 리포트 없음 |
| B4c | SKIP | trainer_free | 프리 측면 몸통 두께(가슴 높이) 7명 중 최대 | trainer_free 리포트 없음 |
| B4d | SKIP | trainer_free | 프리 측면 몸통 두께 ≥ 1.10 × 하체 | trainer_free 리포트 없음 |
| B4e | SKIP | trainer_free | 프리 전완 최대폭 ≥ 1.10 × 하체 | trainer_free 리포트 없음 |
| B4f | SKIP | trainer_free | 프리 허리 폭 1.05~1.15 × 하체 (사각 느낌) | trainer_free 리포트 없음 |
| B5a | INFO | trainer_yoga | 복직근·삼각근 분리선은 노멀맵으로 — render_closeup.py 3m/6m 렌더로 육안 확인 | 수치 판정 없음(수동 확인) |
| B5b | INFO | trainer_yoga | 체지방 17% 인상을 넘지 않게 (체적 VOL 판정 + 육안) | 수치 판정 없음(수동 확인) |
| B6a | FAIL | visitor_male | 방문자 남 Lv1 어깨/허리 1.35~1.50 | 어깨/허리 1.7894 in [1.35, 1.5] |
| B6b | FAIL | visitor_male | 방문자 남 Lv1 허벅지/허리 0.50~0.58 | 허벅지/허리 0.5900 in [0.5, 0.58] |
| B6c | SKIP | visitor_female | 방문자 여 Lv1 어깨/허리 1.25~1.40 | visitor_female 리포트 없음 |
| B6d | SKIP | visitor_female | 방문자 여 Lv1 허벅지/허리 0.52~0.60 | visitor_female 리포트 없음 |
| B6e | FAIL | visitor_male:lv10 | 방문자 남 Lv10 허벅지/허리 ≤ 0.62 | 허벅지/허리 0.6391 <= 0.6200 |
| B6f | INFO | visitor_male:lv10 | Lv10 남 = 하체 트레이너 근육 매크로의 85% 이하 (MPFB 매크로값: T06 checkpoint-qa.json macros.lv10.muscle ≤ 0.85 × 하체 muscle) | 수치 판정 없음(수동 확인) |
| B6g | SKIP | visitor_female:lv10 | Lv10 여 토닝 슬림 애슬레틱 — 요가를 넘지 않음 (대용 지표: 어깨/허리) (대용) | visitor_female:lv10 리포트 없음 |
| B6h | SKIP | visitor_female:lv10 | Lv10 여 — 요가를 넘지 않음 (대용 지표: 허벅지/허리) (대용) | visitor_female:lv10 리포트 없음 |
| B7a | SKIP | ai_honeyram | 하니램봇 어깨 폭은 상체 트레이너를 넘지 않는다 | ai_honeyram 리포트 없음 |
| B7b | INFO | ai_honeyram | 식별 요소: 둥근 사각 LED 헤드·안테나 2개·분절 관절·호버 링·넓은 어깨의 직선형 몸통·골반 패널 (실루엣 시트로 육안 확인) | 수치 판정 없음(수동 확인) |

요약: skip 31 · info 5 · fail 3 · 순서 제약 위반 0

## 캐릭터별 키·명목 비율·절대값 규칙

### visitor_male

| ID | 판정 | 내용 | 실측 | 기준 |
|---|---|---|---:|---|
| H | PASS | 키 1.74 m ±2% | 1.7400 | 1.7052~1.7748 |
| VOL | PASS | 체적 0.069 m³ ±10% (체중/1.05 g/cm³) | 0.0733 | 0.0621~0.0759 |
| B6a | FAIL | 방문자 남 Lv1 어깨/허리 1.35~1.50 | 1.7894 | 1.3500~1.5000 |
| B6b | FAIL | 방문자 남 Lv1 허벅지/허리 0.50~0.58 | 0.5900 | 0.5000~0.5800 |

### visitor_male:lv10

| ID | 판정 | 내용 | 실측 | 기준 |
|---|---|---|---:|---|
| H | PASS | 키 1.74 m ±2% | 1.7400 | 1.7052~1.7748 |
| VOL | PASS | 체적 0.069 m³ ±10% (체중/1.05 g/cm³) | 0.0632 | 0.0621~0.0759 |
| B6e | FAIL | 방문자 남 Lv10 허벅지/허리 ≤ 0.62 | 0.6391 | <= 0.6200 |


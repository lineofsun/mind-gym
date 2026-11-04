# 체형 제약 판정 (constraints 0.3.0-d11 · D11_RECALIBRATED (2026-11-04, ADR-006) + D8 volume/IoU)

리포트 2개: `trainer_free`, `visitor_male`

## 지표 요약

| subject | 키 | 어깨 폭(삼각근 최대) | 허리 폭(최소) | 엉덩이 폭(대전자) | 허벅지 한쪽 최대폭 | 종아리 한쪽 최대폭 | 목·승모 폭(C7 높이) | 목 최소폭(C7~+6cm) | 몸통 두께(측면 가슴) | 전완 최대폭 | 체적(m³) | 어깨/허리 | 어깨/엉덩이 | 허벅지/허리 | 랜드마크 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| trainer_free | 1.7631 | 0.6389 | 0.2933 | 0.3452 | 0.2231 | 0.1749 | 0.3658 | 0.1370 | 0.2659 | 0.1222 | 0.0899 | 2.1783 | 1.8509 | 0.7605 | bones |
| visitor_male | 1.7400 | 0.5297 | 0.2960 | 0.3491 | 0.1751 | 0.1271 | 0.1474 | 0.1152 | 0.2455 | 0.0839 | 0.0733 | 1.7894 | 1.5174 | 0.5915 | bones |

## 대비 제약 (B1~B6)

| ID | 판정 | 대상 | 내용 | 상세 |
|---|---|---|---|---|
| B1a | SKIP | trainer_upper | 상체 어깨/허리 ≥ 1.90 (D11) | trainer_upper 리포트 없음 |
| B1b | SKIP | trainer_upper | 상체 어깨/허리 ≥ 1.00 × 하체 (순서, D11) | trainer_upper 리포트 없음 |
| B1c | SKIP | trainer_lower | 하체 어깨/허리 2.00 ±10% (D11) | trainer_lower 리포트 없음 |
| B1d | FAIL | trainer_free | 프리(맨몸) 어깨/허리 1.75~2.05 (D11) | 어깨/허리 2.1783 in [1.75, 2.05] |
| B1e | SKIP | trainer_yoga | 요가 어깨/허리 1.50~1.75 (D11) | trainer_yoga 리포트 없음 |
| B1f | SKIP | trainer_upper | 상체 어깨/엉덩이 ≥ 1.78 (V자, D11) | trainer_upper 리포트 없음 |
| B1g | SKIP | trainer_lower | 하체 어깨/엉덩이 ≤ 1.58 (X자, D11) | trainer_lower 리포트 없음 |
| B1h | FAIL | trainer_free | 프리 어깨/엉덩이 1.58~1.78 (D11) | 어깨/엉덩이 1.8509 in [1.58, 1.78] |
| B1i | SKIP | trainer_yoga | 요가 어깨/엉덩이 1.15~1.35 (D11) | trainer_yoga 리포트 없음 |
| B2a | SKIP | trainer_lower | 하체 허벅지/허리 0.72 (사용자 지정, 0.65~0.79) | trainer_lower 리포트 없음 |
| B2b | FAIL | trainer_free | 프리 허벅지/허리 ≤ 0.66 | 허벅지/허리 0.7605 <= 0.6600 |
| B2c | SKIP | trainer_upper | 상체 허벅지/허리 ≤ 0.58 (D11) | trainer_upper 리포트 없음 |
| B2d | SKIP | trainer_yoga | 요가 허벅지/허리 0.55~0.65 (D11) | trainer_yoga 리포트 없음 |
| B2e | SKIP | trainer_lower | 하체 허벅지/허리 ≥ 1.10 × 프리 (순서) | trainer_lower 리포트 없음 |
| B2f | SKIP | trainer_lower | 하체 허벅지/허리 ≥ 1.20 × 상체 (순서, D11) | trainer_lower 리포트 없음 |
| B2g | SKIP | trainer_lower | 하체 한쪽 허벅지 최대폭 ≥ 1.05 × 프리 (순서) | trainer_lower 리포트 없음 |
| B2h | SKIP | trainer_lower | 하체 한쪽 허벅지 최대폭 ≥ 1.20 × 상체 (순서) | trainer_lower 리포트 없음 |
| B2i | SKIP | trainer_lower | 하체의 다리는 7명 중 항상 가장 크다 (순서) | trainer_lower 리포트 없음 |
| B3a | SKIP | trainer_upper | 상체 종아리 최대폭 ≤ 0.80 × 하체 (순서) | trainer_upper 리포트 없음 |
| B3b | SKIP | trainer_free | 프리 종아리 최대폭 0.90~1.00 × 하체 (순서) | 비교 대상 trainer_lower 리포트/값 없음 |
| B3c | INFO | trainer_lower | 하체 종아리 다이아몬드형(비복근 내·외측 분리 노멀맵), 상체 종아리는 가늘고 밋밋하게 — render_closeup.py 로 육안 확인 | 수치 판정 없음(수동 확인) |
| B4a | SKIP | trainer_free | 프리 목·승모 폭 ≥ 1.10 × 하체 (D11) | 비교 대상 trainer_lower 리포트 없음 |
| B4b | SKIP | trainer_free | 프리 삼각근 폭 ≥ 1.00 × 하체 | 비교 대상 trainer_lower 리포트 없음 |
| B4c | PARTIAL | trainer_free | 프리 측면 몸통 두께(가슴 높이) 7명 중 최대 | 몸통 두께(측면 가슴) 0.2659 vs 최대 visitor_male 0.2455 (미비교: ['trainer_lower', 'trainer_upper', 'trainer_yoga', 'ai_honeyram', 'visitor_female']) |
| B4d | SKIP | trainer_free | 프리 측면 몸통 두께 ≥ 1.08 × 하체 (D11) | 비교 대상 trainer_lower 리포트 없음 |
| B4e | SKIP | trainer_free | 프리 전완 최대폭 ≥ 1.10 × 하체 | 비교 대상 trainer_lower 리포트 없음 |
| B4f | SKIP | trainer_free | 프리 허리 폭 1.05~1.15 × 하체 (사각 느낌) | 비교 대상 trainer_lower 리포트/값 없음 |
| B5a | INFO | trainer_yoga | 복직근·삼각근 분리선은 노멀맵으로 — render_closeup.py 3m/6m 렌더로 육안 확인 | 수치 판정 없음(수동 확인) |
| B5b | INFO | trainer_yoga | 체지방 17% 인상을 넘지 않게 (체적 VOL 판정 + 육안) | 수치 판정 없음(수동 확인) |
| B6a | FAIL | visitor_male | 방문자 남 Lv1 어깨/허리 1.45~1.70 (D11) | 어깨/허리 1.7894 in [1.45, 1.7] |
| B6b | PASS | visitor_male | 방문자 남 Lv1 허벅지/허리 0.50~0.60 (D11) | 허벅지/허리 0.5915 in [0.5, 0.6] |
| B6c | SKIP | visitor_female | 방문자 여 Lv1 어깨/허리 1.35~1.60 (D11) | visitor_female 리포트 없음 |
| B6d | SKIP | visitor_female | 방문자 여 Lv1 허벅지/허리 0.55~0.65 (D11) | visitor_female 리포트 없음 |
| B6e | SKIP | visitor_male:lv10 | 방문자 남 Lv10 허벅지/허리 ≤ 0.62 | visitor_male:lv10 리포트 없음 |
| B6f | INFO | visitor_male:lv10 | Lv10 남 = 하체 트레이너 근육 매크로의 85% 이하 (MPFB 매크로값: T06 checkpoint-qa.json macros.lv10.muscle ≤ 0.85 × 하체 muscle) | 수치 판정 없음(수동 확인) |
| B6g | SKIP | visitor_female:lv10 | Lv10 여 토닝 슬림 애슬레틱 — 요가를 넘지 않음 (대용 지표: 어깨/허리) (대용) | visitor_female:lv10 리포트 없음 |
| B6h | SKIP | visitor_female:lv10 | Lv10 여 — 요가를 넘지 않음 (대용 지표: 허벅지/허리) (대용) | visitor_female:lv10 리포트 없음 |
| B7a | SKIP | ai_honeyram | 하니램봇 어깨 폭은 상체 트레이너를 넘지 않는다 | ai_honeyram 리포트 없음 |
| B7b | INFO | ai_honeyram | 식별 요소: 둥근 사각 LED 헤드·안테나 2개·분절 관절·호버 링·넓은 어깨의 직선형 몸통·골반 패널 (실루엣 시트로 육안 확인) | 수치 판정 없음(수동 확인) |
| VOLa | PARTIAL | trainer_free | 프리 체적이 7명 중 최대 (순서, D11) | 체적(m³) 0.0899 vs 최대 visitor_male 0.0733 (미비교: ['trainer_lower', 'trainer_upper', 'trainer_yoga', 'ai_honeyram', 'visitor_female']) |
| VOLb | SKIP | trainer_lower | 하체 체적 ≥ 0.95 × 프리 (순서, D11) | trainer_lower 리포트 없음 |

요약: skip 29 · fail 4 · info 5 · partial 2 · pass 1 · 순서 제약 위반 0

## 캐릭터별 키·명목 비율·절대값 규칙

### trainer_free

| ID | 판정 | 내용 | 실측 | 기준 |
|---|---|---|---:|---|
| H | PASS | 키 1.76 m ±2% | 1.7631 | 1.7248~1.7952 |
| VOL | PASS | 체적 0.090 m³ ±10% (체중/1.05 g/cm³) | 0.0899 | 0.0810~0.0990 |
| B1d | FAIL | 프리(맨몸) 어깨/허리 1.75~2.05 (D11) | 2.1783 | 1.7500~2.0500 |
| B1h | FAIL | 프리 어깨/엉덩이 1.58~1.78 (D11) | 1.8509 | 1.5800~1.7800 |
| B2b | FAIL | 프리 허벅지/허리 ≤ 0.66 | 0.7605 | <= 0.6600 |

### visitor_male

| ID | 판정 | 내용 | 실측 | 기준 |
|---|---|---|---:|---|
| H | PASS | 키 1.74 m ±2% | 1.7400 | 1.7052~1.7748 |
| VOL | PASS | 체적 0.069 m³ ±10% (체중/1.05 g/cm³) | 0.0733 | 0.0621~0.0759 |
| B6a | FAIL | 방문자 남 Lv1 어깨/허리 1.45~1.70 (D11) | 1.7894 | 1.4500~1.7000 |
| B6b | PASS | 방문자 남 Lv1 허벅지/허리 0.50~0.60 (D11) | 0.5915 | 0.5000~0.6000 |


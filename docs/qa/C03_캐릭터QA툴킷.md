# C03 — 캐릭터 QA 툴킷 리포트 (체형 계측·실루엣·근거리 렌더·GLB 검사)

- 작성: Claude Fable · 2026-11-04 · Task `task_9e08271f840f` · Dispatch `ctx_aa1611ab4445` · 공유 폴더 `main`
- 명세: `docs/handoff/tasks/C03.md` · 판정 근거: `docs/handoff/tasks/T06.md` "G1 판정 메모" A·B(D5 개정) · 마스터 §5.1 · 코디네이터 D8
- 도구 위치: `assets-src/scripts/measure/` (사용법은 그 안의 `README.md`) · 증거: `docs/qa/C03/`
- 커밋: 1차 `bd10fdb`(계측+제약+판정+자가검증), 2차(D5·D8 반영, 렌더 2종, GLB 검사) 해시는 `docs/handoff/progress/C03.md` 와 worker_done 에 기록

## 1. 수용 기준 대비 결과

| 수용 기준 | 결과 |
|---|---|
| 합성 메시 테스트 통과 출력 (폭 오차 ±2 %) | **통과 7/7 케이스, 최대 오차 0.03 %** — Blender 5.2.3 LTS, Blender 4.5.15 LTS(T06 툴체인), 시스템 Python 3.14+numpy 세 환경 (`docs/qa/C03/selftest/*.json`) |
| 스크립트 5종 + README | `measure_body.py`, `render_silhouettes.py`, `render_closeup.py`, `check_glb.py`, `selftest_synthetic.py` + 코어 `bodymetrics.py`·`mgqa_common.py`·`judge_constraints.py`·`run_blender.ps1`·`README.md` |
| `constraints.json` | D5 확정값(B1~B7, 39 규칙, 순서 제약 표시) + D8 체적 목표·실루엣 IoU + GLB 예산. 수치는 파일만 갱신하면 됨 |
| 1차 버전 먼저 커밋 + heartbeat | `bd10fdb` 커밋 후 heartbeat 전송(코디네이터 D5·D8 메시지 수신 → 2차에 반영) |
| 리포트·커밋 해시 | 이 문서 + 원장 |

## 2. 만든 것

| 파일 | 내용 |
|---|---|
| `measure_body.py` | Blender 헤드리스 계측. 의상 없는 베이스 메시·A포즈·정면 직교 기준으로 높이별 단면의 **중앙 연결 성분 X-폭**을 잰다: 어깨(견봉 ±5 cm 최대), 허리(최하위 늑골~장골능 최소), 엉덩이(대전자 최대), 허벅지(가랑이 아래 8~15 cm 한쪽 최대), 종아리(한쪽 최대), 목(C7), 몸통 두께(측면 가슴), 전완 최대폭·둘레(본 축 수직 단면), **체적**(D8). 본(Mixamo·MPFB 별칭) 랜드마크 → 없으면 키 비율 폴백, 사용 방식을 리포트에 기록. `constraints.json` 단일 캐릭터 판정(키·체적·절대값 규칙) 포함 |
| `bodymetrics.py` | 순수 numpy 코어: edge 기반 평면 교차(부동소수 매칭 없음) → union-find 로 닫힌 윤곽 → 겹치는 아일랜드 2D 병합 → 중앙/한쪽 성분 선택 → 창 탐색. 1 µm 정점 용접(GLB 분할 정점 대응), 아일랜드별 부호 부피, 합성 바디 생성기 |
| `constraints.json` | D5 B1~B7 그대로 + 체적 목표(체중/1.05 g/cm³: 프리 0.090, 하체 0.086, 상체 0.076, 요가 0.051, 방문자 남 0.069·여 0.053) + IoU ≥ 0.85 + GLB 예산·텍스처 포맷·본·블렌드셰이프 정규식 |
| `judge_constraints.py` | 리포트 여러 개 → B1~B7 표. op: `>=`/`<=`(절대·배수), `between`, `between_ref`, `between_refs`, `max_among`, `manual`. 순서 제약 위반은 **FAIL(순서)**, 리포트 없는 비교는 skip/partial |
| `render_silhouettes.py` | NPC 정면 직교 흑백 실루엣을 같은 px/m 로 나란히(라벨 A~E, 셔플 옵션). 팔 12° 정규화. `--iou`: 높이 정규화 단독 실루엣과 `concept/front-silhouette.png` 의 IoU, 제외 띠 옵션(프리 팔·목·다리), 빨강/파랑/회색 오버레이 |
| `render_closeup.py` | Posing Room 조명(탑라이트 + 측면 림라이트 2 + 약한 필, 어두운 월드) 3 m·6 m 나란히(라벨), 85 mm 포커스(torso/upper/legs/full), EEVEE/Cycles/Workbench, `--cavity` 스컬프 분리선 패스 |
| `check_glb.py` | GLB 바이너리 직접 파싱: 노드 인스턴스 기준 삼각형(LOD0/1/2 예산), KTX2 헤더·DFD 로 UASTC/ETC1S 판별(노멀 UASTC·컬러 ETC1S, ≤2048, 밉맵), skin joints 의 Mixamo 핵심 22+손가락 30, `targetNames` 의 눈 깜빡임·미소·놀람·A/I/U/E/O |
| `selftest_synthetic.py` | 7 케이스 자가 검증(아래 §4) |
| `run_blender.ps1` | blender.exe 탐색(T06 툴체인 4.5.15 → Program Files 5.2) + 헤드리스 실행 |

## 3. 계측 프로토콜 구현에서 확인한 사실 (T06 입력에 맞춘 보정)

T06 워크트리의 방문자 남 체크포인트(`visitor-male-growth.blend`, MPFB2 base + game 리그를 Mixamo 이름으로 변경, 읽기 전용 사본)로 창(window)을 실측 보정했다.

1. **MPFB game 리그의 `Hips.head` 는 고관절 높이(0.531H)** 다. 이를 허리 창 하한으로 쓰면 최소폭이 창 끝(1.094 m)에 걸려 허리를 놓친다 → 허리 창을 `Spine.head`(0.58H) ~ `Spine2.head + 3 cm`(0.67H) 로 바꿨다. 실측 최소폭 0.296 m @ z 1.118(0.64H)로 창 안쪽에서 잡힌다.
2. **어깨 관절(`Arm.head`)은 견봉보다 ~3 cm 아래**(0.790H vs 해부학 0.818H) → 견봉 = `Arm.head.z + 0.03`.
3. **MPFB 기본 A포즈는 팔이 41° 벌어져** 있어 견봉 −5 cm 슬라이스에서 윗팔이 삼각근 밖으로 나와 어깨 폭이 0.61 m(실제 삼각근 폭 ≈0.53~0.55)로 부푼다 → 계측 전 Arm 포즈 본을 정면 평면 **12°** 로 돌린다(D8 실루엣과 같은 A포즈; `--arm-angle none` 으로 끌 수 있음). 정규화 후 어깨 0.530 m.
4. **GLB/FBX 는 UV 심·하드 엣지에서 정점이 복제**돼 edge 연결이 끊기면 윤곽이 조각난다(첫 GLB 왕복 테스트에서 폭이 −93 % 로 나옴) → 1 µm 격자 용접을 코어에 넣어 해결(케이스 A3·D).
5. 엉덩이 창은 ±2 cm 로 좁혔다: 다리를 7° 벌린 포즈에서 창을 넓히면 가랑이 바로 위 윗허벅지 폭(0.377)이 섞인다. 다리 벌림 각도는 리포트에 기록하고 15° 를 넘으면 cos 보정값을 함께 적는다.
6. 가랑이는 기하로 찾는다(중앙 성분이 처음 생기는 높이): 방문자 0.827 m(0.475H), 폴백 비율 0.47H 와 일치.

## 4. 자가 검증 (합성 메시, ±2 %)

합성 바디: 타원 단면 로프트 토르소(엉덩이·허리·가슴·삼각근 플래토)·목·구 머리·다리 2(종아리·허벅지 플래토)·30° A포즈 팔 2, 키 1.80. 정답 어깨 0.50, 허리 0.29, 엉덩이 0.39, 허벅지 0.18, 종아리 0.13, 목 0.14, 가슴 두께 0.25, 가랑이 0.80, 전완 둘레 0.2513.

| 케이스 | 내용 | 5.2.3 | 4.5.15 | Py3.14 |
|---|---|---|---|---|
| A | 본 없음 → 키 비율 폴백 | PASS | PASS | PASS |
| B | Mixamo 본 랜드마크 + 전완 둘레 | PASS | PASS | PASS |
| A3 | 삼각형별 정점 복제 → 용접 | PASS | PASS | PASS |
| A4 | 닫힌 구 체적 = 4/3·π·r³, 워터타이트, 아일랜드 1 | PASS | PASS | PASS |
| A2 | 키 1.62 바디, 폴백 | PASS | PASS | PASS |
| C | Blender 객체 + 아마추어 모디파이어 + 이동·10배 스케일(`--scale 0.1`) | PASS | PASS | — |
| D | GLB 내보내기 → `--file` 임포트 + 팔 30°→12° 정규화 | PASS | PASS | — |

모든 폭 오차 ≤ 0.03 %(플래토 설계라 극값이 정확히 잡힘), 가랑이 +0.03 %, 전완 둘레 −0.02 %, 구 체적 −0.06 %. 출력 마지막 줄 `SELFTEST_RESULT PASS (7/7 cases)`, 종료 코드 0.
증거: `docs/qa/C03/selftest/selftest_blender_5.2.3.json`, `selftest_blender_4.5.15.json`, `selftest_python314_numpy.json`.

## 5. T06 체크포인트 실측 (도구 동작 확인용 — 최종 아트 아님)

`visitor-male-growth.blend` 의 `Body`(의상 없음) 를 Lv1(frame 1)·Lv10(frame 120, `Growth` 셰이프키)으로 계측. 본 52개 인식(`Root` 제외), 팔 41.1°→12° 정규화, 워터타이트.

| 지표 | Lv1 | Lv10 |
|---|---:|---:|
| 키 | 1.740 | 1.740 |
| 어깨 폭 | 0.530 | 0.525 |
| 허리 폭 | 0.296 | 0.262 |
| 엉덩이 폭 | 0.349 | 0.328 |
| 허벅지 한쪽 | 0.175 | 0.168 |
| 종아리 한쪽 | 0.127 | 0.116 |
| 목 폭 | 0.147 | 0.143 |
| 몸통 두께 | 0.246 | 0.225 |
| 전완 최대폭 / 둘레 | 0.084 / 0.256 | 0.081 / 0.250 |
| 체적 m³ | 0.0733 | 0.0632 |
| 어깨/허리 | 1.79 | 2.00 |
| 어깨/엉덩이 | 1.52 | 1.60 |
| 허벅지/허리 | 0.59 | 0.64 |

판정(D5): 키 PASS, 체적 PASS(목표 0.069 ±10 %), **B6a FAIL**(Lv1 어깨/허리 1.79 > 1.50), **B6b FAIL**(Lv1 허벅지/허리 0.59 > 0.58), **B6e FAIL**(Lv10 허벅지/허리 0.64 > 0.62).
이 체크포인트는 T06 이 "최종 아트 아님"으로 표시한 모프 데모라 FAIL 자체는 문제가 아니며, 도구가 수치를 내고 규칙을 적용한다는 증거다. 다만 MPFB 기본 매크로의 허리(0.296 m)가 가늘어 어깨/허리가 1.8 대로 나오는 점은 T06 이 방문자 Lv1 을 맞출 때 참고할 만하다.
증거: `docs/qa/C03/t06-visitor-checkpoint/visitor_male_lv1.measure.json`, `visitor_male_lv10.measure.json`, `judgment_visitor.md`.

## 6. 렌더·GLB 검사 스모크 테스트

- `render_closeup.py`: 방문자 Lv10 바디, EEVEE 32 샘플 1200², 3 m·6 m 나란히 + 캐비티 패스 — `docs/qa/C03/closeup/visitor_male_lv10_closeup.png`, `…_cavity_3m.png`. 탑라이트·림라이트로 삼각근·가슴·복직근 라인이 3 m 에서 보이고 6 m 에서 실루엣 수준으로 남는 비교가 한 장에 나온다.
- `render_silhouettes.py`: 세 입력(방문자 `Body` 만, 합성 바디 GLB, 방문자 전체 메시=의상·헤어·눈·신발) 을 같은 400 px/m 로 나란히 — `docs/qa/C03/silhouettes/sheet_smoke.png`. 리그와 무관한 메시(T06 파일의 200 m `QA_Ground`, glTF 임포터의 본 표시용 `Icosphere`)를 자동 제외한다(이 제외가 없을 때 바닥 때문에 해상도가 폭주해 "Failed to allocate GPU buffers" 가 났던 것을 수정).
  IoU 경로 확인: 방문자 바디를 하체 트레이너 컨셉과 비교하면 0.731(<0.85 FAIL, 다른 몸이므로 당연) — 오버레이 `iou_overlay_visitorbody_vs_lower_concept.png` 에서 빨강(컨셉이 더 넓은 삼각근·팔·허벅지)·파랑(3D 만) 이 의도대로 표시된다.
- `check_glb.py`: 합성 GLB → 손가락 본 30개 누락·블렌드셰이프 없음으로 FAIL(의도된 결과), T06 방문자 GLB → 삼각형 39,116 ≤ 45k PASS, Mixamo 본 52/53 PASS(`Root` 미인식만 정보), 블렌드셰이프 4 targets(`Growth`)만 있어 표정 8종 누락 FAIL(체크포인트 단계라 정상). 텍스처 없음(KTX2 검사는 T06 이 KTX2 를 넣은 뒤 유효) — `docs/qa/C03/t06-visitor-checkpoint/check_glb_smoke.json`.

## 7. D5·D8 반영

- D5(코디네이터 msg_9c8fb04d0354): `constraints.json` 을 T06.md B 1~7(2026-11-04 개정) 그대로 옮김. 순서 제약 10개(`ordering: true`)는 FAIL(순서) 로 표시. 점 목표(하체 어깨/허리 1.55)만 ±10 %, 범위·경계·배수는 그대로.
- D8(msg_9e4551cfad7f): 체적(m³, 아일랜드별 부호 부피 합 + 워터타이트 검사) 과 목표 ±10 % 판정 `VOL`, 실루엣 IoU(높이 정규화·팔 12°·제외 띠) ≥ 0.85, `render_closeup.py --distances 3,6` 나란히 출력. 계측 팔 각도 기본값도 실루엣과 같은 12° 로 통일.

## 8. 한계와 주의

- 어깨 폭은 팔 각도에 민감하다. 모든 캐릭터를 같은 정규화 각도(12°)로 재야 비교가 성립한다.
- 컨셉 실루엣은 래스터 시트에서 뽑은 것이라 팔 각도·의상 외곽이 3D 와 다르며, 그 차이만큼 IoU 가 깎인다. 프리웨이트처럼 오버핏 의상이 큰 캐릭터는 `--iou-exclude` 로 팔·목·다리 띠를 제외하고 본다(D8 옵션).
- 알파 텍스처 헤어 카드는 Workbench 알파 마스크에서 불투명 사각형으로 나온다(실루엣에 헤어가 과하게 잡히면 `--input id file Body …` 로 객체를 지정).
- 렌더 2종은 GPU 가 필요하다. 다른 Blender 렌더와 동시에 돌리면 GPU 버퍼 할당 실패가 날 수 있다.
- `max_among`(7명 중 최대) 은 7명 리포트가 모두 있어야 확정 판정이며, 일부만 있으면 `partial` 로 표시한다.
- 체적 목표는 바디 전체 부피(헬퍼·눈·치아 제외)이고, 비워터타이트 메시는 참고값(info)으로만 남긴다.

## 9. 증거 파일

```
docs/qa/C03/selftest/selftest_blender_5.2.3.json · selftest_blender_4.5.15.json · selftest_python314_numpy.json
docs/qa/C03/t06-visitor-checkpoint/visitor_male_lv1.measure.json · visitor_male_lv10.measure.json · judgment_visitor.md/.json · check_glb_smoke.json
docs/qa/C03/closeup/visitor_male_lv10_closeup.png · visitor_male_lv10_closeup_cavity_3m.png · visitor_male_lv10_closeup.json
docs/qa/C03/silhouettes/sheet_smoke.png · sheet_smoke.json · iou_overlay_visitorbody_vs_lower_concept.png
```

## 10. 남은 일

- T06 이 캐릭터 7종의 `Body`+리그를 내면 `measure_body.py` → `judge_constraints.py` 로 V2 증거표를 만든다(순서 제약은 하체·상체·프리가 모두 있어야 판정).
- KTX2 텍스처가 들어간 LOD GLB 가 나오면 `check_glb.py` 의 텍스처 판정을 실제 파일로 재확인한다.
- D5 이후 수치가 또 바뀌면 `constraints.json` 값만 갱신한다.

---

## C03b 추가 (2026-11-04 · Task `task_f0e6113f8f1d` · Dispatch `ctx_436d56273327`) — 계측 랜드마크 보정

**버그**: 가랑이 랜드마크("중앙 성분이 존재하는 가장 낮은 z")가 허벅지 안쪽이 맞닿는 근육형 체형에서 무릎 근처로 내려갔다
(T06 D8 CP1: hip_joint 0.933 · crotch 0.658 · knee 0.500 → 허벅지 창 0.508~0.578 = 무릎 바로 위 → thigh 0.157 무효).

**수정 (measure_body 0.3.0, Fable D11 정의)**
1. 가랑이: 고관절(`UpLeg.head`) 아래 0.05~0.15 m 띠 안에서만 기하 탐지하고, 띠 안에서 못 찾으면 고관절 − 0.09 m 폴백(`warnings: crotch_fallback`, `landmarks.crotch` 에 기하값·띠·추정값 기록). 허벅지 창 상한은 고관절 − 0.10 m 이하로 clamp. 기하 탐지에 **중심선 두께 조건**(중앙 성분의 중심선 chord ≥ 0.35 × 성분 두께)을 더해 맞닿은 허벅지(중심선에서 얇게 겹침)를 골반으로 오인하지 않게 했다.
2. 허벅지 좌우가 한 성분(맞닿음)이면 '한쪽' 폭 = 중심선 기준 반폭(`merged: true`, 경고). 옆에 손·전완 윤곽이 있어도 그것을 한쪽 성분으로 고르지 않는다.
3. 허리·엉덩이·가슴·목·다리 창은 중심선을 포함하는 윤곽끼리만 병합(`merge_mode="central"`)해 A포즈 12°의 손·전완이 몸통을 뚫어도 폭에 섞이지 않는다. `pose_check.arm_proximity` 에 몸통↔ForeArm/Hand 본 최소 거리 기록(CP1 허리 0.131 m, 엉덩이 0.149 m → 혼입 없음).
4. 종아리 창 위끝을 무릎 − 6 cm 로 내리고, 최대가 창 끝에 붙으면 `calf_at_window_top` 경고.
5. `neck_width` 설명을 "목·승모 폭(C7 높이)"로 고치고 `neck_min_width`(C7~+6 cm 최소)를 참고 지표로 추가. B4a 의 의미·구조는 유지(값만 D11).
6. `constraints.json` 0.3.0-d11: op 는 그대로, 값만 D11(B1a ≥1.90, B1b ×1.00, B1c 1.80~2.20, B1d 1.75~2.05, B1e 1.50~1.75, B1f ≥1.78, B1g ≤1.58, B1h 1.58~1.78, B1i 1.15~1.35, B2c ≤0.58, B2d 0.55~0.65, B2f ×1.20, B4a ×1.10, B4d ×1.08, B6a 1.45~1.70, B6b 0.50~0.60, B6c 1.35~1.60, B6d 0.55~0.65), 신규 VOLa(프리 체적 7명 중 최대, 순서)·VOLb(하체 체적 ≥ 0.95×프리, 순서), 하체 체적 0.089·명목 어깨/허리 2.00, notes "절대값은 A 프로토콜 재보정(D11), 2D 시트값·마스터 1.6 은 명목", IoU 메모 "팔 영역은 보고값, CP2 결합 ≥ 0.82".
7. 합성 자가검증에 '허벅지 맞닿음'(E 본 / E2 폴백: 다리 간격 0.087, 1 cm 겹침 → 가랑이 기하 0.860, 한쪽 폭 = 중심선 반폭 0.177)과 '가랑이 폴백'(E3: 띠 안에 가랑이 없음 → 고관절 − 0.09) 추가 → **10/10 통과**(Blender 4.5.15; numpy 8/8). Blender 5.2 재실행은 후속.
8. `with_heavy_lock.ps1`: 공용 잠금(`%LOCALAPPDATA%\MIND_GYM\heavy.lock`) 래퍼. 소유 pid 가 죽은 고아 잠금은 백업 후 제거(이번 작업 중 claude-V1 의 pnpm 잠금이 pid 종료 후 남아 있어 제거함).

**재계측 (읽기 전용 사본, 팔 12° 정규화, D11 코드)** — 표·JSON: `docs/qa/C03/c03b/C03b_before_after.md`, 판정 `judgment_cp1_lv1.md`

| 캐릭터 | 버전 | crotch | thigh (z) | calf (z) | hip | waist | shoulder | 어깨/허리 | 허벅지/허리 | 종아리/허벅지 |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| trainer_free CP1 | 이전 0.2.0 | 0.658 | 0.157 (0.578, 무릎 위) | 0.175 (0.342) | 0.345 | 0.293 | 0.639 | 2.178 | 0.534 (무효) | 1.117 |
| trainer_free CP1 | 이후 0.3.0 | **0.858** (기하, 띠 0.783~0.883) | **0.223** (0.738, 맞닿음→중심선 반폭) | 0.175 (0.342) | 0.345 | 0.293 | 0.639 | 2.178 | **0.761** | 0.784 |
| visitor_male Lv1 | 이전 0.2.0 | 0.827 | 0.175 (0.747) | 0.127 (0.349) | 0.349 | 0.296 | 0.530 | 1.789 | 0.590 | 0.728 |
| visitor_male Lv1 | 이후 0.3.0 | 0.833 (기하, 띠 0.769~0.869) | 0.175 (0.753) | 0.127 (0.349) | 0.349 | 0.296 | 0.530 | 1.789 | 0.592 | 0.726 |

- CP1 가랑이가 0.658 → 0.858 로 타당 범위에 들어왔고 허벅지는 상단 허벅지(0.738, 가랑이 아래 12 cm)에서 측정된다. 허벅지/허리 0.761 은 맞닿은 허벅지를 중심선 기준으로 잰 값이라 좌우 분리 체형(muscle-probe 0.653)보다 크다.
- 방문자 Lv1 은 수정 전후가 사실상 같다(가랑이 0.827 → 0.833, 허벅지 동일).
- D11 판정: CP1 — B1d 2.178 FAIL, B1h 1.851 FAIL, B2b 0.761 FAIL, VOL PASS. Lv1 — B6a 1.789 FAIL, B6b 0.592 PASS, VOL PASS. 계측은 베타에서 참고용(코디네이터 범위 축소).

**후속 과제(범위 축소로 보류)**: 손·전완 혼입을 본 근접 정점 제외 방식으로 더 깊게 점검 · 종아리 최대가 무릎 쪽으로 번지는 체형 실측 · neck_min_width 규칙화 여부(D12 이후) · fit·muscle-probe·Lv10 재계측(D11 코드) · Blender 5.2 자가검증 재실행.

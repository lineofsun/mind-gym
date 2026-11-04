# C03 캐릭터 QA 툴킷 — `assets-src/scripts/measure/`

T06(캐릭터 3D 제작)이 만드는 캐릭터를 **객관적으로 판정**하는 Blender 헤드리스 도구 모음이다.
근거: `docs/handoff/tasks/T06.md` "G1 판정 메모" A(계측 프로토콜)·B(대비 제약 6개), 마스터 §5.1 수용 테스트 4종,
`docs/handoff/tasks/C03.md`. 리포트: `docs/qa/C03_캐릭터QA툴킷.md`.

이 하위 폴더만 Claude 소유다. 나머지 `assets-src/scripts/` 는 T06(Codex) 소유.

## 구성

| 파일 | 역할 | 실행 환경 |
|---|---|---|
| `measure_body.py` | 체형 계측(A 프로토콜) + `constraints.json` 단일 캐릭터 판정 → JSON | Blender 4.5 / 5.2 헤드리스 |
| `bodymetrics.py` | 단면 슬라이서·연결 성분·창 탐색 코어, 합성 바디 생성 | 순수 numpy (bpy 불필요) |
| `mgqa_common.py` | 입력 로드, 바디/아마추어 탐지, Mixamo·MPFB 본 이름 정규화, 팔 각도 정규화, 렌더 공통 | Blender |
| `constraints.json` | B 대비 제약 6개 + 캐릭터별 명목값(키·어깨/허리·허벅지/허리) + GLB 예산. **D5 재확정 시 이 파일만 갱신** | 데이터 |
| `judge_constraints.py` | 여러 캐릭터 리포트를 모아 B1~B6(캐릭터 간 비교 포함) 판정 → Markdown/JSON | 순수 Python |
| `selftest_synthetic.py` | 치수를 아는 합성 바디로 폭 추출 오차 ±2% 자가 검증 | Python 또는 Blender |
| `render_silhouettes.py` | NPC 5명 정면 직교 흑백 실루엣을 같은 스케일로 나란히 렌더 (2차 커밋) | Blender |
| `render_closeup.py` | Posing Room 조명(탑라이트+측면 림라이트) 3m 클로즈업 렌더 (2차 커밋) | Blender |
| `check_glb.py` | LOD 삼각형 예산·KTX2 포맷·Mixamo 본·필수 블렌드셰이프 검사 (2차 커밋) | 순수 Python |
| `run_blender.ps1` | blender.exe 를 찾아 헤드리스로 실행하는 래퍼 | PowerShell |

## 요구사항

- Blender 4.5 LTS 또는 5.2 LTS (둘 다 자가 검증 통과). `blender` 가 PATH 에 없으면 `run_blender.ps1` 이
  `%LOCALAPPDATA%\MIND_GYM\tools\blender-*\blender.exe`(T06 툴체인) → `C:\Program Files\Blender Foundation\Blender *` 순으로 찾는다.
  `$env:MINDGYM_BLENDER` 로 고정할 수 있다.
- numpy (Blender 내장 Python 에 포함). 순수 Python 실행(판정기·자가 검증 numpy 모드)에는 시스템 Python 3.10+ 와 numpy.
- 외부 캐릭터 에셋을 쓰지 않는다. 테스트는 합성 메시로만 한다.

## 빠른 시작

```powershell
cd assets-src\scripts\measure
# 1) 자가 검증 (Blender 경로 포함, 6 케이스)
.\run_blender.ps1 selftest_synthetic.py -- --out ..\..\..\docs\qa\C03\selftest\selftest.json
# 2) 캐릭터 계측 + 단일 캐릭터 판정
.\run_blender.ps1 measure_body.py -File <캐릭터.blend> -- --object Body --character trainer_lower --out trainer_lower.measure.json
#    GLB 를 직접: .\run_blender.ps1 measure_body.py -- --file lod0.glb --character trainer_lower --out trainer_lower.measure.json
#    방문자 Lv10: ... --character visitor_male --variant lv10 --shape-key Growth=1   (또는 --frame 120)
# 3) 캐릭터 간 제약(B1~B6) 종합 판정
python judge_constraints.py --reports trainer_lower.measure.json trainer_upper.measure.json ... --md judgment.md --out judgment.json
```

`blender` 를 직접 부를 때:

```powershell
blender -b <file.blend> --factory-startup --python-exit-code 1 --python measure_body.py -- --object Body --character <id> --out <report.json>
```

## measure_body.py

### 입력 규약
- **계측 대상은 의상 없는 베이스 메시** 하나다. `--object` 생략 시 custom property `qa_role == "unclothed_base"` 인 메시 →
  이름 `Body`/`BodyMesh`/`Human` → 정점 최다 메시 순으로 고른다(T06 체크포인트는 `Body` + `qa_role` 로 자동 인식).
- 아마추어는 바디의 Armature 모디파이어 대상 → 부모 → 씬의 유일한 아마추어 순. `--no-bones` 로 끌 수 있다.
- 본 이름은 Mixamo 표준(`Hips, Spine, Spine1, Spine2, Neck, Head, LeftShoulder, LeftArm, LeftForeArm, LeftHand, LeftUpLeg, LeftLeg, LeftFoot …`)을
  `mixamorig:` 접두사 유무와 관계없이 인식하고, MPFB2 game_engine(UE 식: `pelvis, spine_01, upperarm_l, thigh_l …`)도 별칭으로 받는다.
  인식 못 하는 본은 **해당 랜드마크만** 키 비율 폴백으로 대체하며 리포트 `landmarks[*].source` 에 `bone:` / `ratio:` 로 남는다.
- 좌표: Blender Z-up, 캐릭터가 -Y 를 보고 +X 가 캐릭터의 왼쪽(glTF 임포트·Mixamo·MPFB 기본). 단위 미터. 다른 단위면 `--scale`.
- 포즈: A포즈. **계측 전에 Arm 본을 정면 평면에서 20° 로 정규화**한다(`--arm-angle 20`, `none` 이면 끔). 이유: MPFB 기본 A포즈는 팔이
  41° 벌어져 있어 어깨 창 아래쪽에서 윗팔이 삼각근 밖으로 나와 어깨 폭이 10% 이상 부푼다. 정규화는 포즈 본만 돌리고 파일은 저장하지 않는다.
  바디가 그 아마추어에 스킨되지 않았으면 건너뛰고 경고한다.
- 셰이프키/프레임: `--shape-key Growth=1`(반복 가능), `--frame N`. evaluated 메시(모디파이어·셰이프키·아마추어 적용)를 잰다.
- GLB/FBX 처럼 UV 심·하드 엣지에서 정점이 복제된 메시는 1 µm 격자로 **용접**한 뒤 자른다(용접 전후 정점 수를 리포트에 기록).

### 계측 정의 (T06.md A 프로토콜 구현)
높이별 수평 단면에서 **중앙 연결 성분**(X 범위가 몸 중심선을 포함하는 닫힌 윤곽 중 둘레가 가장 긴 것)의 X-폭을 잰다.
다리·팔처럼 중심선 한쪽에 있는 성분은 **한쪽 성분**(그쪽에서 둘레가 가장 긴 것)으로 잰다. 창 안은 2 mm 간격으로 훑는다(`--step`).

| 지표 | 정의 | 탐색 창 (본 있을 때) | 폴백 (키 H 비율) |
|---|---|---|---|
| `shoulder_width` | 삼각근 최대폭 = 중앙 성분 최대 X-폭 | 견봉 ±5 cm, 견봉 = `Arm.head.z + 3 cm` | 0.818H ±5 cm |
| `waist_width` | 최하위 늑골~장골능 최소폭 = 중앙 성분 최소 X-폭 | `Spine.head` ~ `Spine2.head + 3 cm` (0.50H~0.72H 로 클램프) | 0.56H~0.67H |
| `hip_width` | 대전자 높이 최대폭 | 고관절(`UpLeg.head`) ±2 cm | 0.53H ±2 cm |
| `thigh_width` | 가랑이 아래 8~15 cm 한쪽 최대폭 (좌·우 중 큰 값, 비대칭 % 기록) | 가랑이 = 중앙 성분이 처음 생기는 높이(기하 탐지) | 동일 (탐지 실패 시 0.47H) |
| `calf_width` | 한쪽 최대폭 | `Foot.head + 5 cm` ~ `Leg.head − 2 cm` | 0.08H~0.265H |
| `neck_width` | C7 높이 중앙 성분 X-폭 (+ 참고: C7~+6 cm 최소) | C7 = `Neck.head` | 0.854H |
| `chest_depth` | 측면 가슴 깊이 = 중앙 성분 최대 Y-범위 | `Spine1.head + 2 cm` ~ `Neck.head − 8 cm` | 0.66H~0.78H |
| `forearm_circumference` | ForeArm 본 축에 수직인 단면 둘레의 최대 (B4 전완) | 본 필요 | 없음(건너뜀) |

비율: `shoulder_to_waist`, `thigh_to_waist`, `hip_to_waist`, `calf_to_thigh`, `neck_to_waist`, `*_norm`(키로 나눈 값).
포즈 점검: 허리 높이에서 팔 성분이 분리됐는지, 본으로 잰 팔·다리 벌림 각도. 다리가 15° 넘게 벌어지면 `value_axis_corrected_m`(cos 보정)을 함께 적는다.

창 보정 근거(실측): MPFB2 game 리그의 `Hips.head` 는 고관절 높이(0.53H)라 허리 창 하한으로 쓰면 허리를 놓치고, 어깨 관절(`Arm.head`)은
견봉보다 ~3 cm 아래다(0.79H vs 0.818H). 폴백 비율은 Drillis & Contini(1966)·NASA-STD-3000 성인 남성 근사다.

### 출력 JSON (요약)
```
stature_m, z_floor, u_center, landmark_method(bones|proportions|mixed), bones_found[], landmarks{acromion,c7,hip_joint,knee,ankle,crotch:{z,source}},
windows{…:{lo,hi,source}}, measurements{<지표>:{value_m, z, window, component{umin,umax,vmin,vmax,perimeter,…}, left/right, asymmetry}},
ratios{…}, pose_check{n_components, arm_abduction_deg, …}, input{file, object, armature, shape_keys_applied, arm_angle_normalization},
checks[{id, level(nominal|constraint), status(pass|fail|skip|info), actual, target|range|value}], checks_summary, warnings[]
```
`--profile` 을 주면 1 cm 간격 전신 폭·두께 프로파일(`profile[]`)이 추가된다. stdout 에는 Markdown 표와 `MEASURE_BODY_DONE OK|FAIL`.

## constraints.json (D5 재확정 대기)
- `tolerance`: 명목 비율 ±10 %(§5.1), 키 ±2 %.
- `characters.<id>`: 키·체중·체지방, `nominal{shoulder_to_waist, thigh_to_waist}`(summary.md 명목값), `nominal_overridden_by`(B 규칙과 충돌하는 명목값은
  info 로만 보고), `variants.lv10`.
- `rules[]`: B1~B6. `op` 는 `>=`/`<=`(절대값 또는 `ref`+`factor` 로 다른 캐릭터 대비), `between`, `between_refs`, `max_among`, `manual`.
  `subject` 는 `<id>` 또는 `<id>:<variant>`. `proxy: true` 는 수치화한 대용 지표.
- `glb`: LOD 삼각형 예산, 텍스처 포맷(노멀 UASTC·컬러 ETC1S), 본 요구, 블렌드셰이프 이름 정규식.
- D5 확정값이 오면 **값만 바꾸고 `version`/`updated` 를 올린다**. 코드 변경 불필요.

## judge_constraints.py
리포트 여러 개를 받아 B1~B6 전부를 판정한다. 비교 대상 리포트가 없으면 `skip`, `max_among` 에서 일부가 없으면 `partial`.
`--md` 로 Markdown 표, `--out` 으로 JSON. fail 이 있으면 종료 코드 1(`--no-strict` 로 끔).

## 자가 검증 (selftest_synthetic.py)
치수를 아는 합성 바디(타원 단면 로프트 토르소·목·구 머리·다리 2·A포즈 팔 2, 키 1.80/1.62)로 다음을 확인한다.
정답: 어깨 0.50, 허리 0.29, 엉덩이 0.39, 허벅지 0.18, 종아리 0.13, 목 0.14, 가슴 두께 0.25, 가랑이 0.80, 전완 둘레 2π·0.04.

| 케이스 | 내용 |
|---|---|
| A | numpy, 본 없음 → 키 비율 폴백 |
| B | numpy, Mixamo 본 랜드마크 |
| A3 | 삼각형마다 정점을 복제한 메시(GLB 상황) → 용접 경로 |
| A2 | 키 1.62 바디, 폴백 |
| C | Blender 객체 + 아마추어 모디파이어 + 이동·10배 스케일(`--scale 0.1`) |
| D | GLB 내보내기 → `--file` 임포트(Y-up 변환·본 이름 보존) + 팔 각도 30°→20° 정규화 |

합격 기준 ±2 %. 실행: `python selftest_synthetic.py --numpy-only` 또는 `.\run_blender.ps1 selftest_synthetic.py -- --out <json> [--keep <dir>]`.
마지막 줄 `SELFTEST_RESULT PASS (n/n cases)`, 종료 코드 0/1. 결과 증거: `docs/qa/C03/selftest/`.

## T06 에게
- 캐릭터마다 `Body`(의상 없음, `qa_role=unclothed_base`)와 `<id>_Rig`(Mixamo 이름) 구조를 유지하면 옵션 없이 돌아간다.
- 리포트는 `assets-src/characters/<id>/qa/<id>[.lv10].measure.json` 처럼 캐릭터 폴더에 두고, 7개가 모이면 `judge_constraints.py` 로 종합 판정한다.
- 어깨 폭은 팔 각도에 민감하다. 기본 정규화(20°)를 끄지 말고, 끄려면 모든 캐릭터에서 같은 각도를 쓴다.
- 경고(`warnings[]`)가 있으면 먼저 읽는다: 가랑이 탐지 실패, 팔이 몸통에 붙음, 좌우 비대칭 >5 %, 단위 이상 등.

# C03 캐릭터 QA 툴킷 — `assets-src/scripts/measure/`

T06(캐릭터 3D 제작)이 만드는 캐릭터를 **객관적으로 판정**하는 Blender 헤드리스 도구 모음이다.
근거: `docs/handoff/tasks/T06.md` "G1 판정 메모" A(계측 프로토콜)·B(대비 제약, 2026-11-04 D5 개정 1~7), 마스터 §5.1 수용 테스트 4종,
코디네이터 D8(체적·실루엣 IoU·3 m/6 m 렌더), `docs/handoff/tasks/C03.md`. 리포트: `docs/qa/C03_캐릭터QA툴킷.md`.

이 하위 폴더만 Claude 소유다. 나머지 `assets-src/scripts/` 는 T06(Codex) 소유.

## 구성

| 파일 | 역할 | 실행 환경 |
|---|---|---|
| `measure_body.py` | 체형 계측(A 프로토콜) + 체적 + `constraints.json` 단일 캐릭터 판정 → JSON | Blender 4.5 / 5.2 헤드리스 |
| `bodymetrics.py` | 단면 슬라이서·연결 성분·창 탐색·정점 용접·체적 코어, 합성 바디 생성 | 순수 numpy (bpy 불필요) |
| `mgqa_common.py` | 입력 로드, 바디/아마추어 탐지, Mixamo·MPFB 본 이름 정규화, 팔 각도 정규화, 렌더 공통 | Blender |
| `constraints.json` | **D5 확정** 대비 제약 B1~B7(39 규칙) + 캐릭터별 키·체적 목표 + 실루엣 IoU + GLB 예산. 수치 변경은 이 파일만 | 데이터 |
| `judge_constraints.py` | 여러 캐릭터 리포트를 모아 B1~B7(캐릭터 간 비교·순서 제약 포함) 판정 → Markdown/JSON | 순수 Python |
| `selftest_synthetic.py` | 치수를 아는 합성 바디로 폭 추출 오차 ±2 %·체적·GLB 왕복 자가 검증 (7 케이스) | Python 또는 Blender |
| `render_silhouettes.py` | NPC 정면 직교 흑백 실루엣을 같은 스케일로 나란히 + 승인 컨셉 실루엣 IoU(D8) | Blender |
| `render_closeup.py` | Posing Room 조명(탑라이트+측면 림라이트) 3 m·6 m 클로즈업 나란히 + 캐비티 패스 | Blender |
| `check_glb.py` | LOD 삼각형 예산·KTX2 포맷(UASTC/ETC1S)·Mixamo 본·필수 블렌드셰이프 검사 | 순수 Python |
| `run_blender.ps1` | blender.exe 를 찾아 헤드리스로 실행하는 래퍼 | PowerShell |
| `with_heavy_lock.ps1` | 공용 잠금(`%LOCALAPPDATA%\MIND_GYM\heavy.lock`)을 잡고 무거운 명령을 하나씩 실행 | PowerShell |

## 요구사항

- Blender 4.5 LTS 또는 5.2 LTS (둘 다 자가 검증 7/7 통과). `blender` 가 PATH 에 없으면 `run_blender.ps1` 이
  `%LOCALAPPDATA%\MIND_GYM\tools\blender-*\blender.exe`(T06 툴체인) → `C:\Program Files\Blender Foundation\Blender *` 순으로 찾는다.
  `$env:MINDGYM_BLENDER` 로 고정할 수 있다.
- numpy (Blender 내장 Python 에 포함). 순수 Python 실행(판정기·GLB 검사·자가 검증 numpy 모드)에는 시스템 Python 3.10+ 와 numpy.
- 렌더(실루엣·클로즈업)는 GPU 가 필요하다(Workbench·EEVEE). GPU 메모리가 부족하면 "Failed to allocate GPU buffers" 가 난다 —
  다른 Blender 렌더와 동시에 돌리지 말 것.
- 외부 캐릭터 에셋을 쓰지 않는다. 테스트는 합성 메시로만 한다.

## 빠른 시작

```powershell
cd assets-src\scripts\measure
# 0) 자가 검증 (Blender 경로 포함, 7 케이스)
.\run_blender.ps1 selftest_synthetic.py -- --out ..\..\..\docs\qa\C03\selftest\selftest.json
# 1) 캐릭터 계측 + 단일 캐릭터 판정 (키·체적·절대값 규칙)
.\run_blender.ps1 measure_body.py -File <캐릭터.blend> -- --object Body --character trainer_lower --out trainer_lower.measure.json
#    GLB 를 직접: .\run_blender.ps1 measure_body.py -- --file lod0.glb --character trainer_lower --out trainer_lower.measure.json
#    방문자 Lv10: ... --character visitor_male --variant lv10 --shape-key Growth=1   (또는 --frame 120)
# 2) 캐릭터 간 제약(B1~B7, 순서 제약) 종합 판정
python judge_constraints.py --reports trainer_lower.measure.json trainer_upper.measure.json ... --md judgment.md --out judgment.json
# 3) 실루엣 시트 + 컨셉 IoU (NPC 5명, 같은 스케일, 팔 12°)
.\run_blender.ps1 render_silhouettes.py -- --input trainer_lower <lower.blend> --input trainer_upper <upper.blend> ... --out sil\sheet.png --iou --shuffle
#    프리웨이트 팔·목·다리 마스크 옵션: --iou-exclude y:0-0.45 y:0.84-1 x:0.24-1
# 4) 3 m / 6 m 클로즈업 (Posing Room 조명) + 캐비티 패스
.\run_blender.ps1 render_closeup.py -File <캐릭터.blend> -- --object Body --character trainer_free --out closeup\trainer_free.png --distances 3,6 --cavity
# 5) GLB 검사 (LOD 예산·KTX2·본·블렌드셰이프)
python check_glb.py web\public\models\characters\trainer_lower --out glb_report.json
```

`blender` 를 직접 부를 때:

```powershell
blender -b <file.blend> --factory-startup --python-exit-code 1 --python measure_body.py -- --object Body --character <id> --out <report.json>
```

## measure_body.py

### 입력 규약
- **계측 대상은 의상 없는 베이스 메시** 하나다. `--object` 생략 시 custom property `qa_role == "unclothed_base"` 인 메시 →
  이름 `Body`/`BodyMesh`/`Human` → 정점 최다 메시 순으로 고른다(T06 체크포인트는 `Body` + `qa_role` 로 자동 인식). 씬 밖 객체(glTF 임포터의
  본 표시용 Icosphere 등)는 후보에서 뺀다.
- 아마추어는 바디의 Armature 모디파이어 대상 → 부모 → 씬의 유일한 아마추어 순. `--no-bones` 로 끌 수 있다.
- 본 이름은 Mixamo 표준(`Hips, Spine, Spine1, Spine2, Neck, Head, LeftShoulder, LeftArm, LeftForeArm, LeftHand, LeftUpLeg, LeftLeg, LeftFoot …`)을
  `mixamorig:` 접두사 유무와 관계없이 인식하고, MPFB2 game_engine(UE 식: `pelvis, spine_01, upperarm_l, thigh_l …`)도 별칭으로 받는다.
  인식 못 하는 본은 **해당 랜드마크만** 키 비율 폴백으로 대체하며 리포트 `landmarks[*].source` 에 `bone:` / `ratio:` 로 남는다.
- 좌표: Blender Z-up, 캐릭터가 -Y 를 보고 +X 가 캐릭터의 왼쪽(glTF 임포트·Mixamo·MPFB 기본). 단위 미터. 다른 단위면 `--scale`.
- 포즈: A포즈. **계측 전에 Arm 본을 정면 평면에서 12° 로 정규화**한다(`--arm-angle 12`, D8 실루엣과 같은 A포즈. `none` 이면 끔). 이유: MPFB 기본
  A포즈는 팔이 41° 벌어져 있어 어깨 창 아래쪽에서 윗팔이 삼각근 밖으로 나와 어깨 폭이 10 % 이상 부푼다(실측 0.61 → 0.53 m).
  정규화는 포즈 본만 돌리고 파일은 저장하지 않는다. 바디가 그 아마추어에 스킨되지 않았으면 건너뛰고 경고한다.
- 셰이프키/프레임: `--shape-key Growth=1`(반복 가능), `--frame N`. evaluated 메시(모디파이어·셰이프키·아마추어 적용)를 잰다.
- GLB/FBX 처럼 UV 심·하드 엣지에서 정점이 복제된 메시는 1 µm 격자로 **용접**한 뒤 자른다(용접 정점 수를 리포트에 기록).

### 계측 정의 (T06.md A 프로토콜 구현)
높이별 수평 단면에서 **중앙 연결 성분**(X 범위가 몸 중심선을 포함하는 닫힌 윤곽 중 둘레가 가장 긴 것)의 X-폭을 잰다.
다리·팔처럼 중심선 한쪽에 있는 성분은 **한쪽 성분**(그쪽에서 둘레가 가장 긴 것)으로 잰다. 창 안은 2 mm 간격으로 훑는다(`--step`).
서로 다른 아일랜드가 겹치면(팔이 몸통에 박힌 합성 메시, 분절 로봇) 2D 포함·교차 검사로 윤곽을 합친다.

| 지표 | 정의 | 탐색 창 (본 있을 때) | 폴백 (키 H 비율) |
|---|---|---|---|
| `shoulder_width` | 삼각근 최대폭 = 중앙 성분 최대 X-폭 | 견봉 ±5 cm, 견봉 = `Arm.head.z + 3 cm` | 0.818H ±5 cm |
| `waist_width` | 최하위 늑골~장골능 최소폭 = 중앙 성분 최소 X-폭 | `Spine.head` ~ `Spine2.head + 3 cm` (0.50H~0.72H 로 클램프) | 0.56H~0.67H |
| `hip_width` | 대전자 높이 최대폭 | 고관절(`UpLeg.head`) ±2 cm | 0.53H ±2 cm |
| `thigh_width` | 가랑이 아래 8~15 cm 한쪽 최대폭 (좌·우 중 큰 값, 비대칭 % 기록). 좌우가 맞닿아 한 성분이면 **중심선 기준 반폭**(`merged: true`) | 가랑이 = 아래에서 위로 훑어 중앙 성분이 처음 생기고 중심선 두께가 성분 두께의 35 % 이상인 높이(기하) → **고관절 아래 [0.12, 0.30]×대퇴** 안이면 채택, 밖이면 `hip_joint − 0.21×대퇴`(C03b) | 동일(고관절·무릎을 비율로) |
| `calf_width` | 한쪽 최대폭 (창 위끝에 붙으면 `calf_at_window_top` 경고) | `Foot.head + 5 cm` ~ `Leg.head − 6 cm` | 0.08H~0.225H |
| `neck_width` | **목·승모 폭** = C7 높이 중앙 성분 X-폭(승모 경사 포함, B4a 규칙이 쓰는 값) | C7 = `Neck.head` | 0.854H |
| `neck_min_width` | 목 최소폭 = C7~C7+6 cm 창의 중앙 성분 최소 X-폭 (참고 지표) | 동일 | 동일 |
| `chest_depth` | 측면 가슴 깊이 = 중앙 성분 최대 Y-범위 | `Spine1.head + 2 cm` ~ `Neck.head − 8 cm` | 0.66H~0.78H |
| `forearm_width` / `forearm_circumference` | ForeArm 본 축에 수직인 단면의 최대 지름 / 최대 둘레 (B4 전완) | 본 필요 | 없음(건너뜀) |
| `volume_m3` | 바디 메시 부피 — edge 로 연결된 아일랜드별 \|부호 부피\| 합(발산 정리), 용접 후 | — | — |

비율: `shoulder_to_waist`, `shoulder_to_hip`(V자·X자 판별), `thigh_to_waist`, `hip_to_waist`, `calf_to_thigh`, `neck_to_waist`, `*_norm`(키로 나눈 값).
성분 병합(C03b): 허리·엉덩이·가슴·목·다리 창은 **중심선을 포함하는 윤곽끼리만** 병합(`merge_mode="central"`)하므로 A포즈 12°의 손·전완이 몸통을
뚫어도 폭에 섞이지 않는다. 어깨 창만 겹치는 모든 윤곽을 병합한다(삼각근+팔). `pose_check.arm_proximity` 에 허리·엉덩이 높이에서 몸통 윤곽과
ForeArm/Hand 본의 최소 거리를 적고 6 cm 안이면 `arm_merged_into_torso` 경고를 낸다.
포즈 점검: 허리 높이에서 팔 성분이 분리됐는지, 본으로 잰 팔·다리 벌림 각도. 다리가 15° 넘게 벌어지면 `value_axis_corrected_m`(cos 보정)을 함께 적는다.
체적은 워터타이트가 아니면(경계 edge > 0) 참고용으로만 표시하고 판정은 info 로 남긴다.

창 보정 근거(실측): MPFB2 game 리그의 `Hips.head` 는 고관절 높이(0.53H)라 허리 창 하한으로 쓰면 허리를 놓치고, 어깨 관절(`Arm.head`)은
견봉보다 ~3 cm 아래다(0.79H vs 0.818H). 폴백 비율은 Drillis & Contini(1966)·NASA-STD-3000 성인 남성 근사다.

### 출력 JSON (요약)
```
stature_m, z_floor, u_center, landmark_method(bones|proportions|mixed), bones_found[], landmarks{acromion,c7,hip_joint,knee,ankle,crotch:{z,source}},
windows{…:{lo,hi,source}}, measurements{<지표>:{value_m|value_m3, z, window, component{umin,umax,vmin,vmax,perimeter,…}, left/right, asymmetry}},
ratios{…}, pose_check{n_components, arm_abduction_deg, …}, input{file, object, armature, shape_keys_applied, arm_angle_normalization},
checks[{id(H|VOL|N:*|B*), level(nominal|constraint), status(pass|fail|skip|info), actual, target|range|value}], checks_summary, warnings[]
```
`--profile` 을 주면 1 cm 간격 전신 폭·두께 프로파일(`profile[]`)이 추가된다. stdout 에는 Markdown 표와 `MEASURE_BODY_DONE OK|FAIL`.

## constraints.json (D5 확정 2026-11-04 + D8)
- 원칙: 절대값 ±10 %, **순서 제약(`ordering: true`)이 우선**. 점 목표(하체 어깨/허리 1.55)는 ±10 % 범위로, 명시 범위·경계·배수는 그대로 판정.
- `characters.<id>`: 키(±2 %)·체중·체지방, `volume_m3` 목표(= 체중/1.05 g/cm³, ±10 %), `nominal`(점 목표), `variants.lv10`.
- `rules[]`: B1(어깨/허리·어깨/엉덩이) B2(허벅지/허리·절대폭·순서) B3(종아리) B4(프리웨이트 목·삼각근·몸통 두께·전완·허리) B5(요가) B6(방문자 Lv1/Lv10)
  B7(하니램봇). `op` 는 `>=`/`<=`(절대값 또는 `ref`+`factor`), `between`, `between_ref`(`lo_factor`~`hi_factor` × ref), `between_refs`, `max_among`, `manual`.
  `subject` 는 `<id>` 또는 `<id>:<variant>`. `proxy: true` 는 수치화한 대용 지표.
- `silhouette`: IoU 최소 0.85, 팔 12°, 컨셉 경로. `glb`: LOD 삼각형 예산, 텍스처 포맷(노멀 UASTC·컬러 ETC1S), 본 요구, 블렌드셰이프 이름 정규식.
- 수치가 바뀌면 **값만 바꾸고 `version`/`updated` 를 올린다**. 코드 변경 불필요.

## judge_constraints.py
리포트 여러 개를 받아 B1~B7 전부를 판정한다. 비교 대상 리포트가 없으면 `skip`, `max_among` 에서 일부가 없으면 `partial`,
순서 제약 위반은 **FAIL(순서)** 로 표시하고 요약에 "순서 제약 위반 n" 을 적는다. `--md` 로 Markdown 표, `--out` 으로 JSON.
fail 이 있으면 종료 코드 1(`--no-strict` 로 끔).

## render_silhouettes.py
- `--input <id> <file> [objects…]` 반복. `.blend` 는 객체 append, `.glb/.gltf/.obj/.fbx` 는 임포트. 객체 이름을 생략하면 **리그에 스킨됐거나 리그 아래에
  매달린 메시**(의상·헤어·눈 포함, 바닥·소품·`QA_*` 제외)를 쓴다. 바디만 원하면 `--input id file Body`.
- 모든 캐릭터의 Arm 본을 12° 로 정규화하고, 같은 `--px-per-m`(기본 400) 직교 카메라로 한 장에 나란히 그린다(라벨 A~E, `--shuffle --seed`).
  Workbench 플랫 + film transparent 의 **알파**로 흑백 마스크를 만들므로 색·조명 무관. 알파 텍스처 헤어 카드는 불투명 사각형으로 나온다.
- `--iou`: 캐릭터별 단독 실루엣(높이 1024 px)을 `assets-src/characters/<id>/concept/front-silhouette.png` 와 비교. 두 마스크를 bbox 로 자르고
  같은 높이로 맞춘 뒤 가로 중심·바닥을 정렬해 IoU 를 낸다. `--iou-exclude y:0-0.45 x:0.24-1` 식으로 띠(바닥 기준 높이 비율 y, 중심 거리/키 x)를 제외.
  오버레이 `<stem>_<id>_iou.png`: 빨강 = 컨셉만, 파랑 = 3D 만, 회색 = 겹침, 연한 영역 = 제외.
- 출력 `<out>.json`: 라벨→id, 키·폭, 팔 각도 정규화, IoU(status pass/fail/skip). 컨셉 시트의 팔 각도가 다르면 팔 영역에서 IoU 가 깎이므로 프리웨이트처럼
  의상 실루엣이 큰 캐릭터는 제외 띠 옵션을 쓴다.

## render_closeup.py
- Posing Room 조명: 머리 위 전방 탑라이트(따뜻한 키 700 W) + 뒤 좌우 측면 림라이트(차가운 스팟 900 W ×2) + 약한 필(60 W) + 어두운 월드·바닥.
- `--distances 3,6` (기본) → `<stem>_3m.png`, `<stem>_6m.png` 와 나란히 합친 `<out>`(왼쪽 3 m, 오른쪽 6 m, 좌상단 거리 라벨).
  `--focus torso|upper|legs|full`(85 mm, full 은 35 mm), `--engine eevee|cycles|workbench`, `--res`, `--samples`, `--all-meshes`(의상 포함).
- `--cavity`: Workbench 캐비티(릿지·밸리) 패스 `<stem>_cavity_3m.png` — 노멀맵 없이도 스컬프 분리선이 보이는지 확인.
- 분리 랜드마크 8개(D8): 삼각근-이두, 이두-삼두, 가슴-삼각근, 전거근·복사근, 복직근, 대퇴 3갈래, 내측광근, 비복근 2갈래 — 3 m 에서 보이고 6 m 에서도
  실루엣에 남는지 나란히 비교한다. 판정은 육안(B3c·B5a).

## check_glb.py
`python check_glb.py <file.glb|dir> … [--lod N] [--out report.json]`. 파일명의 `lod0/1/2` 로 예산(45k/18k/6k)을 고르고, 노드 인스턴스 기준 삼각형 수를 센다
(Draco·meshopt 압축이어도 accessor count 로 계산). 텍스처는 KTX2 헤더·DFD 로 UASTC/ETC1S 를 판별(노멀 UASTC, 베이스컬러·이미시브 ETC1S, ≤2048, 밉맵),
PNG/JPEG 면 FAIL. 본은 skin joints 의 이름을 Mixamo 로 정규화해 핵심 22 + 손가락 30 을 확인. 블렌드셰이프는 `meshes[].extras.targetNames`
(Blender 내보내기 `export_morph=True`)에서 눈 깜빡임·미소·놀람·A/I/U/E/O 를 정규식으로 찾는다.

## 자가 검증 (selftest_synthetic.py)
치수를 아는 합성 바디(타원 단면 로프트 토르소·목·구 머리·다리 2·A포즈 팔 2, 키 1.80/1.62)로 다음을 확인한다.
정답: 어깨 0.50, 허리 0.29, 엉덩이 0.39, 허벅지 0.18, 종아리 0.13, 목 0.14, 가슴 두께 0.25, 가랑이 0.80, 전완 둘레 2π·0.04.

| 케이스 | 내용 |
|---|---|
| A | numpy, 본 없음 → 키 비율 폴백 |
| B | numpy, Mixamo 본 랜드마크 (+ 전완 둘레) |
| A3 | 삼각형마다 정점을 복제한 메시(GLB 상황) → 용접 경로 |
| A4 | 닫힌 구(r 0.25, 128×64)의 체적 = 4/3·π·r³, 워터타이트·아일랜드 1 |
| A2 | 키 1.62 바디, 폴백 |
| E / E2 | **허벅지 맞닿음**(다리 간격 0.087, 플래토 반폭 0.09 → 1 cm 겹침): 가랑이가 무릎 쪽으로 내려가지 않고 기하로 잡히며, 한쪽 폭 = 중심선 반폭 0.177 (본 / 폴백) |
| E3 | 가랑이 폴백: 중심선 두께 조건을 꺼서 기하 가랑이를 무효(0.721)로 만들면 본 타당 범위 검사가 `hip_joint − 0.21×대퇴` = 0.861 로 대체하고 `crotch_fallback` 경고 |
| C | Blender 객체 + 아마추어 모디파이어 + 이동·10배 스케일(`--scale 0.1`) |
| D | GLB 내보내기 → `--file` 임포트(Y-up 변환·본 이름 보존) + 팔 각도 30°→12° 정규화 |

합격 기준 ±2 %. 실행: `python selftest_synthetic.py --numpy-only` 또는 `.\run_blender.ps1 selftest_synthetic.py -- --out <json> [--keep <dir>]`.
무거운 실행은 `.\with_heavy_lock.ps1 -Owner <id> <blender.exe> -b ... --python <script> -- ...` 로 감싸면 `%LOCALAPPDATA%\MIND_GYM\heavy.lock` 을 잡고
(있으면 10 초 간격으로 최대 20 분 대기) 끝나면 지운다.
마지막 줄 `SELFTEST_RESULT PASS (n/n cases)`, 종료 코드 0/1. 결과 증거: `docs/qa/C03/selftest/`.

## T06 에게
- 캐릭터마다 `Body`(의상 없음, `qa_role=unclothed_base`)와 `<id>_Rig`(Mixamo 이름) 구조를 유지하면 옵션 없이 돌아간다.
- 리포트는 `assets-src/characters/<id>/qa/<id>[.lv10].measure.json` 처럼 캐릭터 폴더에 두고, 7개가 모이면 `judge_constraints.py` 로 종합 판정한다.
  순서 제약(B1b, B2e~B2i, B3a/b, B4*)은 하체·상체·프리 리포트가 함께 있어야 판정된다.
- 어깨 폭은 팔 각도에 민감하다. 기본 정규화(12°)를 끄지 말고, 끄려면 모든 캐릭터에서 같은 각도를 쓴다.
- 경고(`warnings[]`)가 있으면 먼저 읽는다: 가랑이 탐지 실패, 팔이 몸통에 붙음, 좌우 비대칭 >5 %, 비워터타이트, 단위 이상 등.
- 체적 목표(체중/1.05)는 바디 메시 전체 부피다. 눈·치아 등 헬퍼가 섞이면 부피가 커지니 `Body` 서브셋으로 잰다.

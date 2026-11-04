# MIND GYM 에셋 출처·라이선스

T06 작업 기준일: 2026-11-04. 설치 도구의 소스 코드 라이선스와 출력 그래픽 데이터의 라이선스를 구분한다.

| 항목 | 출처·버전 | 라이선스·적용 범위 | 사용 상태 |
|---|---|---|---|
| 공통 사람 바디·UV·매크로 타깃·게임 리그·표정 타깃 | [MPFB v2.0.18](https://github.com/makehumancommunity/mpfb2/tree/v2.0.18/src/mpfb/data) | [공식 라이선스 C·D절](https://github.com/makehumancommunity/mpfb2/blob/v2.0.18/LICENSE.md), [CC0 원문](https://github.com/makehumancommunity/mpfb2/blob/v2.0.18/LICENSE.ASSETS.md). 그래픽 데이터 CC0-1.0 | 방문자 모프 체크포인트에 사용. 모든 사람 캐릭터의 공통 토폴로지 원천 |
| MPFB 프로그램 | 위 공식 저장소 v2.0.18 | GPL-3.0-or-later. 도구로만 설치하며 프로그램 소스는 웹 에셋에 포함하지 않음 | 로컬 도구 |
| Blender | [4.5.15 LTS 공식 배포](https://download.blender.org/release/Blender4.5/) | GPL 도구. 출력 캐릭터 라이선스와 구별 | 공식 SHA256 대조 후 별도 사용자 도구 폴더에 설치 |
| MakeHuman 시스템 의상·눈·헤어 | [공식 시스템 에셋 팩](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html) | CC0-1.0. 선택 에셋 헤더의 저자: Data Collection AB, Joel Palmius, Jonas Hauquier. 사용자 기여 에셋 저장소는 사용하지 않음 | 방문자에 `clothes/male_casualsuit06`, `clothes/shoes02`, `eyes/low-poly`, `eyebrows/eyebrow001`, `hair/short02` 사용. 의상은 분리·반바지 재단·성장 피팅하며 원본 의상 텍스처를 쓰지 않고 직접 만든 무상표 단색 재질 적용 |
| Quaternius Universal Animation Library Standard | [저자 공식 소개](https://quaternius.com/packs/universalanimationlibrary.html), [저자의 무료 배포](https://opengameart.org/content/universal-animation-library) | CC0-1.0, ZIP 내부 `License.txt`와 공식 페이지 교차 확인. 무료 Standard만 사용 | `Idle_Loop` → `idle`, `Walk_Loop` → `walk`. 원본 GLB의 애니메이션 채널을 MPFB 리그로 리타깃하며 외부 마네킹 메시를 포함하지 않음. `wave`는 프로젝트 키프레임 |
| 7종 컨셉 시트 | `assets-src/characters/*/concept/`, 각 `prompts.md` | 프로젝트에서 생성한 오리지널 컨셉. 제삼자 레퍼런스 이미지를 생성 입력으로 쓰지 않음 | T04 결과를 읽기 전용 기준으로 사용 |
| 프로젝트 셰이프 조합·피팅·애니메이션 스크립트 | `assets-src/scripts/` | 이 프로젝트에서 작성. MPFB 프로그램 소스를 복사하지 않고 공개 API와 그래픽 데이터 사용 | 진행 중 |

원천 `base.obj` SHA256: `8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c`.

Blender Windows ZIP SHA256: `52dd02fd74877fa08e74b67d7854cf32468a232c02aaa19b6844c91285574f8d`.

MPFB v2.0.18 소스 ZIP SHA256: `ada7c4ff11e79cf6ed9b441bccabc52c9359f2848b988f66e89c14c30b21fed7`.

MakeHuman 시스템 CC0 팩 ZIP SHA256: `b542127a8e25547c7c29c19f2d1d2adb9a664c80396ecd694095dbc8028a0107`.

프리웨이트 프로브의 근육 변형 필드, 노멀·AO 베이크와 QA 실루엣 마스크는 이 프로젝트에서 작성했다. 컨셉 실루엣은 프로젝트의 승인 그림을 수치 비교용으로만 사용하며 별도 캐릭터 원천으로 간주하지 않는다.

UAL Standard ZIP SHA256: `18ff1a7215f4852b320203e8aaf02a1578b5c8eef9027fbaedfcedc7b85a3ac2` (14,541,205 bytes). 다운로드 스크립트: `assets-src/scripts/fetch_beta_animations.py`.

베타 추가 피팅 대상은 시스템 CC0 팩의 `male_casualsuit02`, `male_casualsuit06`, `female_sportsuit01`, `shoes04`, `eyebrow001`, `short02`, `short03`, `short04`, `bob02`, `ponytail01`이다. 의상·헤어 원본 텍스처와 로고는 출력에 포함하지 않고 단색 재질을 쓴다. 눈·원형 안경·피팅 언더레이어는 프로젝트에서 생성한다.

외부의 완성 캐릭터, 유료 에셋, 타사 로고·상표·실존 인물 사진은 사용하지 않았다. Mixamo 클립은 가져오지 않았다. KTX-Software 설치는 자동 승인 검토에서 거부됐으며 ADR-007 베타 범위에서 KTX2 요구가 제외됐다.

## T13 공개 베이스 조사 (2026-11-04)

| 항목 | 출처·저작자 | 라이선스·표기 문구 | 사용 상태 |
|---|---|---|---|
| Human Base Meshes v1.4.1, Body Male / Female – Realistic | [Blender 공식](https://www.blender.org/download/demo-files/), [공식 ZIP](https://download.blender.org/demo/asset-bundles/human-base-meshes/human-base-meshes-bundle-v1.4.1.zip), Dan Ulrich | CC0. `.blend` 컬렉션 메타데이터에서도 확인. 권장 출처 표기: “Body Male/Female – Realistic by Dan Ulrich, Blender Human Base Meshes v1.4.1, CC0; modified for MIND GYM.” | 사용자 승인으로 로컬 다운로드·회색 비교 렌더까지 수행. **웹 GLB에는 아직 적용 안 함** |

ZIP SHA256: `811f43accbb31a88266d932f8f5563b2d13586fca0ba2693aad1f5fe582b3515` (50,643,039 bytes). 원본은 `%LOCALAPPDATA%/MIND_GYM/downloads/blender-human-base-v1.4.1-20261104-T13/`에 두며 저장소에 커밋하지 않는다. 세부 검증은 `docs/qa/T13/BASE_MESH_CANDIDATES.md`, `basemesh-download.json`, `official-base-inventory.json`, `official-base-credits.json` 참조.

### T13 TRELLIS 최종 캐릭터 (2026-11-04)

| 항목 | 출처·저작자 | 권리·라이선스 | 최종 사용 |
|---|---|---|---|
| 사용자 제공 TRELLIS 결과 lower/free/yoga/male/female | 사용자 제공 GLB 5개, SHA256는 `docs/qa/T13/trellis/input-archive.json` | 프로젝트 승인 컨셉을 바탕으로 사용자가 제공한 생성 결과. 외부 CC0 모델로 재표기하지 않음 | 사람 6종의 몸·얼굴·의상·헤어. 상체는 하체에서 다리 두께와 티 색만 파생. 원본은 별도 보존 |
| Hand – Realistic | [Blender 공식 Human Base Meshes v1.4.1](https://www.blender.org/download/demo-files/), Dan Ulrich | CC0, 개별 `.blend` 에셋 메타데이터 확인 | 남성 방문자의 손만 추출·크기/방향/손목 연결 수정, 기존 인물의 피부색 전사 |
| Body Female – Realistic의 손 부분 | [Blender 공식 번들](https://download.blender.org/demo/asset-bundles/human-base-meshes/human-base-meshes-bundle-v1.4.1.zip), Dan Ulrich | CC0, 컬렉션 메타데이터 확인 | 요가 트레이너·여성 방문자의 손만 추출. 여성 전신이나 남성 손으로 교체하지 않음 |
| 리깅·idle/walk/wave | 기존 T06 53본, 위 UAL Standard CC0 및 프로젝트 동작 | 원래 출처 유지 | 손가락 동작은 휴지 형태로 고정, 걷기 손목 방향 보정. 하니램봇은 기존 코드 로봇 유지 |

권장 출처 표기: “Hand – Realistic and hands derived from Body Female – Realistic by Dan Ulrich, Blender Human Base Meshes v1.4.1, CC0; modified for MIND GYM.” 위 공개 베이스 조사 표의 ‘웹 미적용’은 전신 교체를 중단했던 시점의 기록이며, 최종 부분 사용은 이 표가 우선한다. 원본 외부 `.blend`·입력 GLB는 저장소에 추가하지 않는다. 최종 런타임은 1K WebP 색상 맵과 vertex color, unlit 재질을 쓰며 노멀맵·표정/Growth 모프를 새로 합성하지 않았다.

## T14 실내 재질·그래픽 (2026-11-04)

| 항목 | 출처·저작자 | 라이선스·표기 문구 | 적용 |
|---|---|---|---|
| Rubber Tiles | [Poly Haven 원본](https://polyhaven.com/a/rubber_tiles), Amal Kumar | [CC0-1.0](https://polyhaven.com/license). 권장 표기: “Rubber Tiles by Amal Kumar / Poly Haven, CC0; modified for MIND GYM.” | 공식 1K Diffuse/Roughness/Normal(GL)을 MD5 대조 후 WebP 변환. 색상 맵 밝기 2.2배 조정, 고무 구역 바닥에 사용 |
| Wooden Floor 01 | [Poly Haven 원본](https://polyhaven.com/a/wooden_floor_01), Charlotte Baglioni(스캔), Rico Cilliers(처리) | [CC0-1.0](https://polyhaven.com/license). 권장 표기: “Wooden Floor 01 by Charlotte Baglioni and Rico Cilliers / Poly Haven, CC0; modified for MIND GYM.” | 공식 1K Diffuse/Roughness/Normal(GL)을 MD5 대조 후 WebP 변환. 채도 0.72배·밝기 1.12배 조정. 요가 바닥·프리웨이트 플랫폼·카운터 상판 |
| Beige Wall 001 | [Poly Haven 원본](https://polyhaven.com/a/beige_wall_001), Dimitrios Savva(촬영), Rico Cilliers(처리) | [CC0-1.0](https://polyhaven.com/license). 권장 표기: “Beige Wall 001 by Dimitrios Savva and Rico Cilliers / Poly Haven, CC0; modified for MIND GYM.” | 공식 1K Diffuse/Normal(GL)을 MD5 대조 후 WebP 변환. 색상 채도 0.15배·밝기 1.55배, 3m 타일링으로 도장 벽에 사용 |
| 인조잔디 타일·1차 고무/목재 타일 | `docs/qa/T14/generate-textures.py`, `generate-turf.py` | 프로젝트에서 직접 생성한 절차적 이미지 | 1K WebP. 1차 고무/목재는 비교용 기록이며 최종 런타임에는 위 CC0 재질 사용 |
| 구역 사인·아이콘·포인트 월·정적 안내 화면·창밖 풍경 | `web/components/world/interior/` | 프로젝트에서 직접 작성한 1K CanvasTexture 아틀라스·그래픽 | MIND GYM 전용 한글 표기와 직접 그린 기하 아이콘. 외부 레퍼런스 이미지·상표·로고 복사 없음 |

다운로드 원본은 `%LOCALAPPDATA%/MIND_GYM/downloads/polyhaven-T14-20261104-1850/`와 `polyhaven-T14-wall-20261104-1858/`에 격리 보관하며 커밋하지 않는다. 다운로드한 스크립트·실행파일·`.blend`는 사용하지 않았다. 처리 스크립트는 `docs/qa/T14/process-public-textures.py`, 원본·출력 SHA256/크기는 `docs/qa/T14/public-textures.json`에 기록했다. 최종 외부 재질은 1024×1024 WebP 8장, 합계 1,066,304바이트다. Low에서는 색상만 GPU에 적용하고 Medium부터 노멀·거칠기 맵을 쓴다.

## T15 공개 인테리어 모델 (2026-11-04)

| 항목 | 출처·저작자 | 라이선스·생성 방식 | 적용 |
|---|---|---|---|
| Gym and Fitness Studio 선택 31종 | [3DAssets 공식 팩](https://3dassets.dev/packs/gym-and-fitness-studio), 3D Assets | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). 공급자가 **AI 생성(Claude Opus 5)**이라고 명시. 코디네이터의 출처 채택 승인 후 사용 | 프리웨이트 13종, 머신 7종, 소품 11종. 일반형 무상표 모델을 단일 메시·재질로 합치고 흑연색·웜옐로·청록 팔레트, meshopt, 내장 WebP 적용 |
| Furniture Kit 선택 3종 | [Kenney 공식](https://kenney.nl/assets/furniture-kit), Kenney | CC0 1.0. 2018년 공개 팩으로 공식 페이지·ZIP License.txt 대조, AI 생성 표기 없음 | 화분·소파·천장 조명. 일반 실내 크기와 위 팔레트로 수정 |

최종 목록은 `web/public/models/interior/manifest.json`의 `models[]`다. 각 모델에 원본 URL·저작자·라이선스·권장 크레딧·AI 생성 여부·SHA256·치수·삼각형 수·수정 내역을 기록했다. 개별 공식 페이지 HTML과 API 메타데이터 JSON, 받은 시각·URL·원본 해시는 `docs/qa/T15/licenses/`에 보존한다. 상세 출처와 변환 규격은 `docs/qa/T15/SOURCES.md`를 참조한다.

원본은 `%LOCALAPPDATA%/MIND_GYM/downloads/3dassets/20261104-T15/`와 `kenney/20261104-T15/`에 격리하며 커밋하지 않았다. 외부에서 받은 실행 파일·스크립트·Blender 파일은 실행하지 않았다. Kenney ZIP SHA256: `e67652d0932cee41683f74711c03d3e192a2af9979ef8e6b237711f5482d46b0`. ND·NC·에디토리얼 에셋은 포함하지 않았다.

모델은 정적 인테리어용이다. 일부 길이·두께를 일반적인 치수로 보정하고 로잉머신의 레일 받침 간극에 12삼각형 지지대를 추가했다. 실제 제조사 실측 치수·운동 동작·충돌체는 제공하지 않는다. 최종 앞뒤 GLB 렌더에서 실존 브랜드 로고·상표 문자는 발견되지 않았다. 원본은 단색 재질이므로 1K 상한보다 작은 256×256 무손실 WebP 팔레트 두 장으로 색·금속·거칠기를 표현하며, 필수 저작자 표기 의무가 없는 CC0에도 출처 문구를 남긴다.


## T16 회원 단일 아기 캐릭터 (2026-11-04)

- 공개 기반: **Kenney Mini Characters 1 (1.0)**, Kenney, [공식 페이지](https://kenney.nl/assets/mini-characters), [저자 OpenGameArt 배포 페이지](https://opengameart.org/node/165679), [직접 ZIP](https://opengameart.org/sites/default/files/kenney_mini-characters.zip).
- 라이선스: **CC0 1.0**. 공식 페이지와 ZIP의 License.txt를 대조했으며 사본은 `docs/qa/T16/LICENSE-Kenney.txt`, 원본/출력 해시는 `docs/qa/T16/source-manifest.json`이다. 로그인·결제·계정 생성 없이 다운로드했다.
- 사용: `character-male-a.glb`의 7관절 리그와 원본 `idle`, `walk` 클립만 공통 회원 캐릭터에 사용. 파일의 원래 성별 이름은 회원 성별과 연결하지 않는다.
- 외형: 안경 있는 Kenney 초기 후보는 사용자 거절로 폐기. `docs/qa/T16/baby-mesh.cjs`가 밝은 피부, 둥근 머리, 짧은 팔다리, 민트색 옷의 오리지널 아기 메시를 생성하며 원본 외형 메시·안경은 사용하지 않는다. 참고 게임의 캐릭터나 로고를 복사하지 않았다.
- 변환: 미사용 클립 제거, 1.74m 기준 정규화, meshopt 압축. 최종 아기 후보는 단색 재질이라 이미지 텍스처가 없으며 WebP 변환할 이미지도 없다. 포징은 원본에 팔꿈치/무릎이 없는 구조를 유지한 4개 팔다리 방향 표현(사용자/코디네이터 승인 베타 단순화)이다.
- 원본 격리: `%LOCALAPPDATA%/MIND_GYM/downloads/T16-20261104-210336/`. ZIP의 실행파일·스크립트·Blender 파일은 실행하지 않았으며 원본은 커밋하지 않는다. 기존 회원 GLB 4개는 같은 폴더의 `previous-visitors/`에 백업했다.
- Quaternius Universal Animation Library(CC0) 회색 마네킹은 비교만 했으며 최종 배포에 포함하지 않는다. NPC 원본 GLB·재질은 변경하지 않는다.


## T17 아기 트레이너·회원 크기 수정 (2026-11-04)

- 리그와 동작: T16과 동일한 Kenney Mini Characters 1의 **CC0 1.0** 7관절 리그와 원본 idle/walk만 사용한다. 출처와 라이선스 증거는 위 T16 절 및 `docs/qa/T16/LICENSE-Kenney.txt`를 따른다.
- 몸·얼굴: T16 오리지널 아기 메시를 재사용한다. 머리·눈·코·입·귀·머리카락은 목 기준 0.8배로 함께 축소하고, 몸과 팔다리의 비율은 그대로다.
- 옷·머리: `docs/qa/T17/prepare-model.cjs`에서 작성한 단색 기하 형상이다. 회색/흰색/검정 티, 검정 반바지, 손목 밴드, 갈색 단발과 집업·레깅스를 표현한다. 타 작품 캐릭터·실존 인물 얼굴·로고를 복제하지 않는다.
- 크기: 기존 T16 원본 기준 회원 0.7배, 트레이너 4인 0.9배를 GLB 부모에 굽는다. 머리 추가 축소 후 키는 약 1.10m / 1.41m이며 런타임에서 이중 스케일하지 않는다.
- 배포 파일: visitor_base 및 trainer_lower/upper/free/yoga의 lod0/lod1, 총 10개. 이전 TRELLIS 트레이너 파일은 Git 이력에 남고 public 경로는 새 모델로 교체한다. 하니램봇 코드 로봇·크기·이름표는 유지한다.
- 증거: `docs/qa/T17/model-report.json`, `playback-report.json`, `honeyram-preservation.json`, `npc-baby-lineup.png`. 외부 다운로드나 유료 에셋 추가 없음.

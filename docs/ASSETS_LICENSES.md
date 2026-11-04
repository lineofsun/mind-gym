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

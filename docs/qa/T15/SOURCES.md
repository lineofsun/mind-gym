# T15 공개 인테리어 모델 출처

기준일: 2026-11-04. 모델 원본은 저장소 밖의 `%LOCALAPPDATA%/MIND_GYM/downloads/<출처>/20261104-T15/`에 보존한다. 원본 GLB와 ZIP은 커밋하지 않으며, 다운로드한 스크립트·실행 파일은 실행하지 않았다.

| 공급원 | 저작자·라이선스 | 사용 범위 | 증거 |
|---|---|---|---|
| [Gym and Fitness Studio](https://3dassets.dev/packs/gym-and-fitness-studio) | 3D Assets / [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | 프리웨이트 13종, 머신 7종, 소품 11종 | `licenses/<id>.json`에 개별 메타데이터·URL·받은 시각·원본 SHA256, 같은 이름의 HTML에 개별 공식 페이지 원문 |
| [Kenney Furniture Kit](https://kenney.nl/assets/furniture-kit) | Kenney / [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | `pottedPlant.glb`, `loungeSofa.glb`, `lampSquareCeiling.glb` | `licenses/kenney-furniture-kit.html`, `kenney-License.txt`, 개별 JSON·원본/ZIP SHA256 |

3DAssets 공급원은 코디네이터의 별도 채택 승인을 받았다. 이 팩은 공급자가 **AI 생성(Claude Opus 5)**이라고 명시했으며, 이 사실을 각 모델의 manifest에도 남긴다. 원저작자 본인의 CC0 표기를 보존했고, 제삼자의 권리까지 별도 조사·보증한 것은 아니다. Kenney ZIP SHA256은 `e67652d0932cee41683f74711c03d3e192a2af9979ef8e6b237711f5482d46b0`이며, 내부 `License.txt`의 CC0 선언과 공식 페이지를 대조했다.

권장 출처 표기는 각 모델의 `license.attribution`에 들어 있다. CC0는 필수 크레딧이 없지만 추적 가능성을 위해 이름·저작자·원본 링크를 유지한다. ND·NC·에디토리얼 에셋은 포함하지 않았다.

## 변경 내용

- 정적 기본 자세로 고정하고 애니메이션·외부 참조를 제거했다.
- 월드 변환을 정점에 적용하고 바닥 중심 원점, Y-up, 미터 단위로 통일했다. 공급자 표기의 사용자 정면은 +Z이며 앞뒤 콘택트 시트로 확인한다.
- 덤벨·바벨은 길이만 일반적인 크기로 보정하여 원판 지름을 유지한다. Kenney 소품은 일반 실내 크기로 균일 보정하고 요가 매트 두께는 12mm로 보정한다. 치수는 모델 경계에서 계산한 값이며 실제 제조사 실측값이 아니다.
- 단색 재질을 마스터의 흑연색·웜옐로·차분한 청록색 팔레트로 조정하고 원본의 금속·거칠기 값을 유지하여 **단일 메시·단일 재질**로 합쳤다. 원본에 사진 텍스처가 없어 256×256 무손실 WebP 두 장으로 충분하다(1K 상한 이하). 복제 시 `materialKey`가 같은 재질을 공유할 수 있다.
- 로잉머신 원본의 후단 레일과 바닥 받침 사이에 떠 있는 간극이 있어 일반형 지지대(12 triangles)를 추가했다. 인클라인 벤치는 패드가 보이는 쪽을 +Z로 맞추었다. 변경 내역은 모델별 `processing.geometryRepairs`에 기록한다.
- gltf-transform과 meshoptimizer로 정점 병합·단순화·meshopt 압축했다. 반복 소품 ≤3,000, 파워랙/벤치 ≤5,000, 머신 ≤8,000 삼각형 기준을 검사한다.
- 콘택트 시트는 변환 결과 GLB를 Three GLTFLoader+MeshoptDecoder로 실제 렌더한 것으로, 공급자의 홍보 이미지를 대신 사용하지 않는다.

## 통합 규격

`web/public/models/interior/manifest.json`의 `models[]`에서 `id`, `url`, `kind`, `bounds.width/depth/height`, `sizeMeters`(X/Y/Z), `triangles`, `materials`, `license`, `recommendedZones`를 읽는다. `recommendedZones`는 `web/content/layout.json`의 구역 ID와 일치한다. `mount: ceiling`인 조명은 바닥 중심 원점 기준이므로 천장에 붙일 때 `position.y = 천장 높이 - bounds.height`로 둔다.

압축 파일은 `GLTFLoader.setMeshoptDecoder(MeshoptDecoder)` 또는 drei의 meshopt 지원 로더로 읽는다. 정적 메시이므로 `InstancedMesh`로 반복 배치할 수 있다. 표면은 무상표의 일반형이며 제조사 특정 제품·운동 동작·충돌체를 제공하지 않는다. T15는 장면·layout을 수정하지 않고 T14가 배치와 충돌·성능 검증을 담당한다.

검증 결과는 `validation.json`, 출력 미리보기는 `contact-sheet.png`, 후면은 `contact-sheet-back.png`에 보존한다.

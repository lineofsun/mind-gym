# T15 공개 인테리어 에셋 검증

장면 배치 담당 T14에 공급하는 정적 GLB 묶음이다. `world` 컴포넌트와 `layout.json`은 수정하지 않았다.

## 결과

- 34종: 프리웨이트 13, 머신 7, 소품 14.
- GLB 합계 625,740바이트(0.626 MB), 합계 57,952삼각형. 8,000,000바이트 예산 이내.
- 모든 파일은 단일 메시·단일 재질·정적 기본 자세다. 256×256 WebP 두 장을 내장하고 meshopt로 압축했다.
- 반복 소품은 ≤3,000삼각형, 파워랙·벤치는 ≤5,000, 머신은 ≤8,000. 최댓값은 파워랙 4,760삼각형이다.
- 좌표는 미터/Y-up/바닥 중심 원점/+Z 정면. `bounds`는 width(X), depth(Z), height(Y), `sizeMeters`는 X/Y/Z 순서다.
- 31종은 3DAssets의 AI 생성 CC0 모델, 3종은 Kenney CC0 모델이다. [출처 기록](SOURCES.md)과 `licenses/`에 개별 근거가 있다.

## 검사와 증거

`capture.mjs`는 독립 로컬 정적 서버(127.0.0.1:3815)와 Chromium 브라우저 하나를 쓰고 `finally`에서 둘 다 닫는다. Next 개발 서버를 시작하지 않는다. 실제 Three.js GLTFLoader + MeshoptDecoder로 각 GLB를 불러와 WebP 디코딩, 유한한 정점 좌표, 삼각형 예산, 단일 메시·재질, 애니메이션 0개, SHA256, 원점 오차 ≤2mm, manifest 치수 오차 ≤3mm를 단언한다.

- `validation.json`: 최종 실행 시각, 통과 수, 개별 경계·텍스처 크기·삼각형 수·오류 목록.
- `capture.log`, `process.log`: 실제 검증·변환 출력.
- `contact-sheet.png`, `contact-sheet-back.png`: 실제 출력 GLB의 앞뒤 미리보기. 객체마다 화면에 맞춘 배율이므로 모델 간 실물 크기 비교용이 아니다.
- `renders/`: 콘택트 시트의 개별 렌더. 앞뒤 육안 검사에서 로고·실존 브랜드 문자 없음. 로잉머신 지지대 간극과 인클라인 벤치 정면은 보정했다.

원본형을 그대로 둔 초기 가공에서 단순화 후 바닥 원점이 변하는 것을 검사로 발견했다. 미사용 정점을 제거하고 단순화 후 다시 중심·바닥을 정렬한 다음 최종 출력 전체를 검사한다. 이 기록은 개별 에셋 검사이며, T14의 실제 장면 드로우콜·FPS·충돌·동선 검사와 구별한다.

## 재현

기존 Node 24와 저장소에 이미 설치된 gltf-transform·meshoptimizer·Three·sharp·Playwright, Python Pillow를 사용했다. 추가 패키지를 설치하거나 package.json/lockfile을 수정하지 않았다.

```powershell
# 이미 격리 보관한 원본과 sources.json으로 변환
powershell -NoProfile -File docs/qa/T15/run-stage.ps1 -Script docs/qa/T15/process-models.mjs
# 공용 잠금을 단계마다 별도로 잡고 놓는다.
powershell -NoProfile -File docs/qa/T15/run-stage.ps1 -Script docs/qa/T15/capture.mjs
python docs/qa/T15/contact-sheet.py
```

통합 경로: `web/public/models/interior/manifest.json`, 런타임 `/models/interior/manifest.json`. 개별 모델 URL은 manifest를 사용한다. `materialKey`가 같은 모델은 동일한 재질·텍스처를 공유해 GPU 메모리를 줄일 수 있고, 반복 배치는 `InstancedMesh`를 권장한다. 인스턴싱할 때에는 glTF 메시의 변환 행렬을 geometry에 반영해야 한다(meshopt 양자화 복원 변환이 있을 수 있음).

저작권 원본·레퍼런스 이미지·배포·유료 서비스·외부 계정은 추가하지 않았다. 출처와 가공 결과의 보존·검증까지 T15가 담당하고 장면 연결은 T14가 담당한다.

# TRELLIS 캐릭터 통합 파이프라인

2026-11-04 사용자 제공 TRELLIS 결과를 사람 6종·12개 런타임 GLB로 변환·검사·적용했다. 최종 수량·해시·검증 범위와 후속 항목은 [FINAL_REVIEW.md](FINAL_REVIEW.md) 및 `runtime-manifest.json`을 기준으로 한다. `manifest.runtime.json`은 최종 사람 6종, `manifest.active.json`은 로봇 비교 후보까지 포함한 작업 설정이다. 로봇 런타임은 교체하지 않았다.

## 입력과 설정

`manifest.example.json`을 작업용 JSON으로 복사해 `input`에 원본 GLB 절대 경로를 넣는다. 7종 슬롯이 있고 키는 T04/T06 목표를 사용한다. 기존 코드 로봇 `ai_honeyram`의 슬롯은 기본 비활성이다. 새 로봇 모델을 채택하면 `enabled`와 런타임 로더를 함께 검토해야 한다.

`sourceUp`/`sourceFront`는 원본 GLB 좌표축이며 기본 표시는 glTF 관례인 +Y/+Z다. AABB만으로 사람의 얼굴 방향을 알아낼 수 없으므로 실제 미리보기 후 `orientationReviewed`를 설정한다. `armDownDegrees`는 수평으로 뻗은 팔에서 아래로 내린 각도다. 입력이 T 자세면 0, A 자세 또는 차렷 자세면 실제 팔꿈치/손 위치에 맞춰 지정한다. 팔을 교차한 입력은 이 자동 바인딩 방식에 적합하지 않다.

선택적 `rigLandmarks` 파일은 바인딩 골격의 `{ "LeftArm": { "head": [x,y,z], "tail": [x,y,z] } }` 형태다. 좌표는 **정렬 후 Blender 좌표, 미터, Z 위, -Y 정면**이다. 손가락·얼굴 부위는 자동 골격 배치만으로 맞는다고 보장하지 않으며 `rig-report.json`의 의심 정점 수와 실제 포즈를 확인한다.

## 실행 단계

저장소 루트의 PowerShell에서 먼저 준비 모드를 확인한다. 이 명령은 Blender나 모델 변환을 실행하지 않는다.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File docs/qa/T13/trellis/run-pipeline.ps1 -Manifest <작업용JSON> -Character trainer_lower
node docs/qa/T13/trellis/glb-tools.cjs inspect <작업용JSON> trainer_lower
```

입력 파일·방향·자세를 확인한 뒤 실제 변환을 실행한다. `-Execute`가 없으면 무거운 처리는 시작되지 않는다. 실행기는 각 캐릭터를 순차 처리하며 `blender.lock`를 CreateNew+DeleteOnClose로 잡고 Blender 자동 스크립트 실행을 끈다. 빌드·전체 E2E는 별도 `heavy.lock` 대상이다. 다른 작업자의 잠금은 삭제하지 않는다.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File docs/qa/T13/trellis/run-pipeline.ps1 -Manifest <작업용JSON> -Character trainer_lower -Execute
```

입력 검사 → 키·발바닥 원점·정면 정렬 → 필요 시 LOD0 사전 감면 → 선택적 고해상도 노멀 베이크 → 임시 골격의 자동 웨이트 → 기존 53본 기준 자세로 역변환 → 원래 골격·클립 연결 → 30k/8k LOD와 2K/1K WebP 순서다. 원본 GLB와 기존 골격 `.blend`는 읽기만 한다. 모든 결과는 `candidateDirectory/<id>/`에 생성된다.

`normalBake: true`는 현재 **UV가 있는 단일 메시**만 지원한다. CPU 2스레드로 고해상도→감면 메시의 탄젠트 노멀을 굽는다. UV가 없거나 여러 메시의 UV가 겹치면 아틀라스 작업을 별도로 해야 한다. 기본값은 끔이며 unlit 모드에서는 노멀맵이 조명에 사용되지 않는다.

실제 브라우저에서 출력의 텍스처 로드·본 53개·idle/walk/wave·모든 내보낸 클립의 30fps 정점 유한성을 확인하고 정면/45도 PNG를 만든다. 이 단계도 무거운 검증이므로 공용 heavy.lock 실행기로 감싼다. 내부 3616 서버와 브라우저는 성공·실패 모두 종료한다.

```powershell
node docs/qa/T13/trellis/playback-check.mjs <작업용JSON> trainer_lower
```

렌더와 손·얼굴 웨이트, 포즈·요가 동작을 확인한 뒤 후보의 `output-report.json`에 `reviewed: true`, 매니페스트에 `rigFitReviewed: true`를 기록한다. 애니메이션 검증기는 통과 시에만 `animationPlaybackVerified`를 쓴다. 마지막 별도 명령만 `web/public/models/characters/<id>/lod0.glb·lod1.glb`를 갱신하며, 교체 전 GLB를 후보 폴더에 보존한다.

```powershell
node docs/qa/T13/trellis/glb-tools.cjs publish <작업용JSON> trainer_lower
```

## 재질과 검증 범위

`textureMode`는 `unlit` 또는 `soft-toon`을 사용한다. 공용 `applyCharacterToonMaterials(root, {mode})`는 기존 기본 툰, 약한 툰, unlit을 지원한다. 옵션을 생략하면 GLB의 `mindGymShading` 또는 KHR_materials_unlit로 로드된 재질을 존중한다. 그림자·후처리는 사용하지 않는다.

검사 리포트에는 SHA256, 삼각형 수, 파일 크기, 텍스처 크기·예상 RGBA+mipmap 메모리, 본 이름, 클립, 웨이트 합계를 기록한다. LOD0 30k·LOD1 8k 초과, 본 소실, 웨이트 오류, 원래 클립 소실은 실패 처리한다. 선택된 출력의 합계가 12MiB를 넘으면 publish를 막는다. 최종 6종 합계 검증은 모든 활성 인물을 포함해 수행해야 한다.

자동 웨이트만으로 관통 0, 손가락의 자연스러운 굽힘, 얼굴 표정, 모바일 30fps를 보장하지 않는다. 기존 53본 이름으로 구동되는 포즈·요가 코드는 연결 가능한 구조를 보존하지만 실제 동작 확인이 필요하다. TRELLIS가 제공하지 않는 얼굴 표정 셰이프키와 방문자 Growth 셰이프키는 이 스크립트에서 새로 만들지 않는다. 이 두 기능의 처리 방침은 입력 파일을 확인한 뒤 결정한다.

## 최종 확인

- `node --check glb-tools.cjs`, `node --check playback-check.mjs` 문법 검사
- `python -m py_compile prepare-character.py`
- PowerShell 준비 모드: 입력 없음과 방향 미확인 표시, Blender 미실행
- 공용 재질·텍스처 해제·포징 리그 단위 8건 및 typecheck 통과

실제 모델 변환과 12개 GLB의 브라우저 재생 검사를 수행했다. 최종 publish 예산은 `manifest.runtime.json`의 6,000,000 bytes다. 손 연결 영역·피부/의상 분류·휴지 손·걷기 손목 보정은 `prepare-character.py`, 공식 CC0 손 연결은 `repair-male-hands.py`에 있다. 20:30 마감 지시로 전체 build와 모바일 성능은 V-final에 인계했고, 노멀 베이크·표정/Growth 모프 합성은 수행하지 않았다. 짧은 브라우저 검사는 코디네이터가 허용한 2분 이내·브라우저 1개 예외로 실행했으며 서버를 종료했다.

# T02 월드 블록아웃 검증 보고서

검증일: 2026-11-04 · 작업 브랜치: `feat/world` · Task `task_f24ed9f531e5` · Dispatch `ctx_15b8be63d718`

## 결과와 남은 수용 항목

도면 기반 11개 구역, 177개 장비·가구 인스턴스, 건물 셸, BVH 캡슐 충돌, Recast 경로 이동, PC·터치 조작, 세 가지 카메라 뷰, 입장 전환, 미니맵과 품질 티어를 구현했다. 실제 브라우저에서 11개 구역의 폴리곤 내부 도착과 클릭·터치 이동을 확인했다. **데스크톱 하드웨어 GPU 60fps는 아직 검증되지 않았다.** 코디네이터 지시에 따라 실제 GPU 성능 판정은 V1 사용자 화면 환경의 Claude 검증으로 넘긴다. 아래 SwiftShader 수치를 데스크톱 60fps 합격으로 해석하면 안 된다.

최종 아트·NPC 외형·운동 시연·체험 UI는 후속 작업 범위다. 장비 치수는 제조사 모델이 정해지지 않은 근사치이며 시공·운동기구 서비스 여유 검토 자료가 아니다. 원본 도면이나 참조 이미지는 변경하거나 Git에 추가하지 않았다.

## 배치 기준

- 원본: `C:\Users\dohwa\Desktop\MIND GYM\docs\reference\space\layout-600m2.jpg`, 마스터 §4.
- 마스터의 32×20m, 층고 4.2m를 적용했다. 도면 표기 600㎡와 모델 총면적 640㎡의 차이를 `layout.basis`에 기록했다. 구역 총면적은 통로를 포함한다.
- 요가·명상은 원도면 Women's Zone 위치인 서측 중단, 담당 `trainer_yoga`의 표시 이름은 헐크호건이다. 포징 룸은 원도면 Private Room 위치인 남동 입구 옆이고 3면 거울과 높이 0.3m 원형 무대를 둔다.
- 마스터의 범위 수량은 원판 랙 4개, 원판 600kg 세트, 플라이오 박스 5개, 운동 매트 18개, 슬레드 1개, 스트레칭 매트 12개, 스트레칭 스테이션 2개로 정했다. 장착 바벨·벤치 등은 `mountedOn`으로 구분한다.
- 운동 매트 18개와 배틀로프는 보관 상태다. 이 배치는 동시 운동 수용인원이나 모든 장비의 안전 작동 범위를 보장하지 않는다.
- D2 반영: 유산소 입구 `ai_honeyram_holo` 고정 NPC 영역과 프로젝터 `[8.5, 0, 7.8]`.
- 장비 15,576쌍 비교, 목표 면적 ±15%, 최소 지정 통로 2.0m 검증. 겹침 예외는 높이가 분리되거나 명시적인 장착 부모 관계인 경우뿐이다.

| 구역 | 실제 총면적 ㎡ | 목표 ㎡ |
|---|---:|---:|
| 유산소 | 100 | 100 |
| 하체 | 75 | 75 |
| 상체 | 75 | 75 |
| 컨디셔닝 | 70 | 80 |
| 요가·명상 | 60 | 60 |
| 프리웨이트 | 90 | 80 |
| 리커버리 | 42 | 40 |
| 락커 | 50 | 50 |
| 인포·라운지 | 40 | 40 |
| 사무공간 | 8 | 8 |
| 포징 | 30 | 30 |

## 동작 검증

`browser-report.json`은 최종 전체 검사 결과, `input-report.json`은 추가 입력·복구 결과다. `qa-world.cjs`는 실제 마우스·키보드·CDP 터치 이벤트로 조작하며 개발 진단 객체는 도착 위치와 렌더 통계 확인에 사용한다. 경로 이동은 순간 이동으로 대체하지 않는다.

- 스폰 → 인포 → 유산소 → 하체 → 상체 → 컨디셔닝 → 리커버리 → 프리웨이트 → 요가·명상 → 락커 → 사무공간 → 포징 순회. 도착 거리뿐 아니라 실제 구역 ID도 모두 일치했다.
- 바닥 클릭 시 포인터락 진입과 경로 이동, Escape 잠금 해제, 캔버스 포커스 WASD, V 시점 전환을 확인했다.
- Pixel 7 에뮬레이션에서 동적 조이스틱 2.34m 이동, 오른쪽 드래그로 yaw −0.125rad 변화, 바닥 탭 후 경로 소진·목표 0.35m 이내 도착을 확인했다.
- 두 손가락 핀치로 3인칭 카메라 거리 3.4→3.1m 변화, 시야각 입력의 방향키는 이동을 발생시키지 않음, 움직임 줄이기 설정은 입장 애니메이션을 생략함을 확인했다.
- WebGL 컨텍스트 손실 안내와 복구 후 장면·조작 상태를 확인했다. 복구 직후 오버레이의 낮은 FPS는 손실 시간을 포함하므로 성능 측정으로 사용하지 않는다.
- 단위 검증은 잘못된 면적·수량·장비 겹침·통로 차단의 거부, 얇은 벽 관통 방지, 모든 구역의 실제 Recast 경로를 BVH 캡슐로 이동하는 세 가지 테스트다.
- 기존 홈 화면 테스트 3개도 유지한다. `smoke-canvas.tsx`의 전체 월드 프리뷰는 `/?world-preview=1`에서만 활성화한다.
- 프로덕션 로컬 실행에서도 입장 완료, 개발 진단 객체 부재, FPS 오버레이 0개를 확인한다(`production-report.json`). 기존 R3F의 `THREE.Clock` 사용 경고와 캡처 시 드라이버 ReadPixels 경고를 별도 기록하며 JavaScript/console error는 없었다.

반복 검사 중 고정 650ms 키 누름 검사가 한 번 실패했다(`browser-retry-timing-failure.json`). 실제 이동 거리가 0.5m를 넘는 시점을 8초 한도로 기다리도록 검사 코드를 바꾼 후 최종 전체 검사를 통과했다. 제품 이동 코드는 이 재시도 때문에 변경하지 않았다.

최초 정적 검사·홈/월드 테스트·빌드는 모두 통과했다. 천장 전환 보정 후 재검사에서는 홈 Vitest의 forks 작업자 시작이 61초 제한에 걸려 테스트 실행 전 실패했다. 당시 Win32_OperatingSystem의 가용 물리 메모리가 16,536KB/16,400,860KB였으며 코디네이터에게 부하 확인을 요청했다. 같은 재검사의 월드 테스트 3개와 최종 lint·typecheck·build는 통과했다. 홈 테스트는 설정 파일 변경 없이 `--pool=threads --maxWorkers=1`로 재검사하여 **3개 모두 통과, 종료 코드 0**을 확인했다. 원본 실패 로그와 별도 재시도 결과를 함께 보관한다(`home-tests.log`, `home-tests-retry.log`, `home-tests-retry.json`).

## 성능 측정과 판정 범위

Playwright Chromium headless shell, `ANGLE / SwiftShader Vulkan` 소프트웨어 렌더러, 개발 빌드. 준비 및 자동 품질 전환을 기다린 뒤 `requestAnimationFrame` 간격을 약 10초 수집했고, 평균 FPS는 전체 프레임 수 / 총 경과 시간이다. 포징 Medium은 7초 표본이다. 표본별 원본 값은 JSON에 있다.

| 조건 | 품질 / 버퍼 | 평균 FPS | p95 프레임 ms | draw calls | 삼각형 |
|---|---|---:|---:|---:|---:|
| PC 전체 뷰, 1920×1080 | Low / 1440×810 | 23.96 | 50.10 | 60 | 10,100 |
| PC 1인칭, 1920×1080 | Low / 1440×810 | 15.56 | 83.40 | 42 | 9,230 |
| PC 포징 거울 | Medium / 1920×1080 | 5.40 | 250.00 | 66 | 15,782 |
| 모바일 375×812 | Low / 281×609 | **59.22** | **16.80** | 31 | 8,654 |

모바일 에뮬레이션 30fps 수용 기준은 위 Low 조건에서 충족했다. 실제 휴대전화나 모든 시점의 성능을 뜻하지 않는다. 데스크톱은 소프트웨어 렌더링 한계 때문에 하드웨어 성능 판정 보류다. GPU 독립 지표로 병합 메시·InstancedMesh와 반사 패스를 포함한 draw calls 및 삼각형을 기록했다.

성능 표본 수집 뒤 입장 플라이인 중에만 천장과 외벽을 전체 뷰처럼 열어 내부를 보이게 하는 시각 보정을 했다. 정지 상태의 위 측정 조건은 그대로이며, 이 보정은 프로덕션 입장 캡처로 확인했다.

코디네이터 안내에 따라 headed Chromium/Edge에 `--use-angle=d3d11 --enable-gpu-rasterization --ignore-gpu-blocklist`를 시도했다. Chromium은 실행 오류, Edge 실제 월드는 준비/프레임 타임아웃이 났다. Orca 내장 브라우저에서 Intel D3D11 렌더러가 보였지만 rAF가 진행되지 않아 유효 성능 자료로 쓰지 않았다. 실패 증거는 `headed-chromium-launch-failure.json`, `headed-edge-frame-failure.json`이다.

## 통합·재현

`web/components/world/README.md`에 export와 props 사용법을 기록했다. T01b는 `LandingScene`의 `entered`·`onEntered`로 전체 뷰→입장을 연결하고 `onEquipmentSelect`로 후속 기구 패널을 연결하면 된다. `components/ui`, `app/(marketing)`을 수정하지 않았다.

품질 감지는 기존 `detect-gpu@5.0.70` 자료를 로컬 URL에서 읽는다. 라이선스를 포함했으며 외부 벤치마크 CDN 요청은 없다. R3F/Three API는 설치된 버전으로 확인했다. 현재 Next Tailwind 규칙에서 CSS 모듈 export가 비어 있어 `mgw-` 접두사의 일반 CSS를 사용한다.

코디네이터 D4 승인으로 `web/tsconfig.json`에 `allowImportingTsExtensions: true` 한 줄만 추가했다. `noEmit: true`이며 Node 24 직접 검증 그래프는 상대 경로 `.ts`와 소거 가능한 타입 문법만 사용한다. 직접 실행 시 기존 package의 `type` 미지정 경고는 남지만 종료 코드는 0이다.

```powershell
pnpm -C web dev --hostname 127.0.0.1 --port 3210
# 브라우저: http://127.0.0.1:3210/?world-preview=1
node docs/qa/T02/qa-world.cjs
node docs/qa/T02/qa-inputs.cjs
python docs/qa/T02/make-gif.py
# 개발 서버 종료 후 정적 검사와 빌드
powershell -NoProfile -ExecutionPolicy Bypass -File docs/qa/T02/qa-checks.ps1
# 빌드 후 로컬 프로덕션 확인과 GIF 캡처
pnpm -C web start --hostname 127.0.0.1 --port 3210
node docs/qa/T02/qa-production.cjs
python docs/qa/T02/make-gif.py
```

`checks.json`의 검사별 종료 코드와 각 `.log`가 정적 검사·단위 테스트·빌드의 명령 출력이다. 기존 Windows PowerShell에서 stderr를 오류 레코드 형식으로 표시한 항목이 있어도 실제 성공 여부는 종료 코드로 판단한다. 완료 시 개발 서버와 이 작업에서 연 브라우저를 종료한다.

## 화면 증거

- `desktop-dollhouse.png`: 전체 배치·구역 선·북서 유리.
- `desktop-first.png`, `desktop-third.png`, `floor-click.png`: 입장·시점 전환·바닥 클릭.
- `zone-cardio.png`, `zone-free.png`, `zone-yoga.png`, `zone-posing.png`: 주요 구역의 실제 도착 화면.
- `posing-medium.png`: 1인칭에서도 거울에 보이는 캡슐 아바타.
- `mobile-first.png`, `mobile-third.png`, `mobile-controls.png`, `context-lost.png`: 터치 UI 및 복구.
- `production-mobile.png`: 프로덕션 입장 화면, 개발 표시 없음.
- `world-flyin.gif`: 실제 화면 캡처 16장으로 만든 입장 전환 미리보기. GIF 재생 간격은 FPS 측정이 아니다.

## 기술 자료

- [Recast Navigation JS 공식 저장소](https://github.com/isaac-mason/recast-navigation-js): 경로 생성·질의.
- [three-mesh-bvh 공식 저장소](https://github.com/gkjohnson/three-mesh-bvh): BVH shapecast 캡슐 충돌.
- [Playwright 공식 브라우저 문서](https://playwright.dev/docs/browsers): headless/headed 실행 환경 구분.

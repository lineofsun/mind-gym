# T15 공개 인테리어 모델 파이프라인

- Task: `task_50a129d7cfca`, Dispatch: `ctx_3edb6ee24b15`
- 담당: Codex, 공유 main, 마감 2026-11-04 19:40 KST.
- 소유: `web/public/models/interior/**`, `docs/qa/T15/**`, 본 원장. `docs/ASSETS_LICENSES.md`는 T14의 기존 변경을 보존하며 T15 기록만 추가한다.
- 장면·world 컴포넌트·layout은 수정하지 않는다.
- 19:03 조사: Kenney Furniture Kit 공식 CC0 및 3DAssets.dev Gym and Fitness Studio 공식 CC0/저작자/AI 생성 표기를 확인했다. 후자는 지정 예시 밖의 출처라 코디네이터에게 채택 확인을 요청했다.
- 진행: 다운로드 격리, 변환·단일 메시/재질·meshopt·실측 파일 경계 측정, Three GLTFLoader 검사와 콘택트 시트 도구 준비.
- 다음: 모델 공급 묶음 커밋 → manifest 경로 status → 최종 QA·인계.
- 제약: 원본·다운로드 스크립트 실행 금지, 원본 미커밋, 모델 ≤5k tris(머신 ≤12k), 전체 ≤8MB, Y-up/m/+Z 정면/바닥 중심 원점.

## 19:21 공급 고정

- 완료: 34종(프리웨이트 13·머신 7·소품 14), 625,740 bytes, 57,952 triangles. 모든 파일 단일 메시·재질, 내장 256px 무손실 WebP(1K 상한 이하), meshopt, 미터·바닥 중심·+Z.
- 검증: 최종 `capture.log` **PASS 34/34**, `validation.json` errors 0. GLTFLoader+MeshoptDecoder 실제 로드·WebP 디코딩·삼각형/치수/원점/SHA256 단언 통과. 앞뒤 콘택트 시트 확인, 브랜드 로고·문자 발견 없음.
- 변환 보완: 단순화 후 미사용 정점 제거와 바닥 재정렬, 덤벨·바벨 길이 보정(지름 유지), 요가 매트 12mm, 인클라인 벤치 정면 회전, 로잉머신 레일 지지대 12 triangles 추가.
- 출처: 3DAssets 31종(CC0, AI 생성 명시) + Kenney 3종(CC0), 개별 공식 JSON/HTML/다운로드 시각/해시를 `docs/qa/T15/licenses/`에 보존. 원본은 LOCALAPPDATA 출처별 폴더에 보존하고 미커밋.
- `docs/ASSETS_LICENSES.md`의 T13/T14 선커밋 `1dffc0e` 확인 후 T15 13줄만 추가. world·layout·다른 에이전트 파일을 수정하지 않음.
- 공용 heavy.lock을 변환/브라우저 검사 단계마다 획득·반환했다. 정적 3815 서버와 브라우저 종료 확인. 추가 설치·외부 배포 없음.
- 코디네이터 19:20 지시: 첫 커밋 후 모델 ID·파일명·materialKey 고정. 이후 에셋 변경은 T14와 협의.
- 공급 커밋: `db882be039754d7a8f3d548db5be34d83000b3d9` (`feat(assets): supply 34 optimized CC0 gym interior models [codex]`). 코디네이터와 T14 Dispatch 양쪽에 manifest/해시를 status로 전달했다.
- 고정 재질 키: `interior-palette-ee89e18377fd`. 이후 모델·manifest는 수정하지 않았다. 단일 재질을 공유하는 병합/인스턴싱에서 양자화 복원용 mesh.matrixWorld 적용을 T14에 전달했다.
- 다음: 검증 로그·최종 원장 커밋 후 worker_done. 장면 통합·FPS·충돌 검증은 T14 소유.

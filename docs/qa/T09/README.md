# T09V 시연·체험 시각화 검증

2026-11-04, 공유 워크트리 `mg-sim`. Task `task_58e480f71116`, Dispatch `ctx_eb96c641b84b`.

## 구현 범위

`<MachineSim exerciseId mode onComplete />`를 `/dev/sim`에서 실행한다. 3대 운동 3종, 기초 대안 3종, P0 머신 10종, P1 머신 15종(총 31종)을 코드로 생성했으며 외부 캐릭터·로고·모델을 다운로드하지 않았다. T09L의 실스펙·실제 `useMachineSimulator` 엔진을 사용한다.

- 22개 Mixamo 이름의 본 계층과 팔·다리 2-bone IK, 이름 있는 손·발 접점과 움직이는 부품.
- 정면·측면·입체·단계별 카메라, 오빗, 0.5×/1× 재생, 자막, 주·보조 근육, 투명 실수 고스트.
- Space/Enter·터치 홀드·세로 슬라이더, 템포 링, 반복·세트·호흡, 무게 핀·바벨 원판, 유산소 강도/속도 선택.
- 3대 운동 6단계 레슨, 확인 항목과 호흡 게이트, 5회 체험, 실수 비교, 요약과 `onComplete`, 재시작.
- 모바일에서 동작 화면을 고정해 입력 중에도 볼 수 있게 하고, 움직임 줄이기 설정에서는 자동 재생·오빗을 멈춘다.
- R3F 장면은 매 입력 프레임에 React 트리를 재생성하지 않으며, 정지 중에는 필요한 변경에만 다시 그린다. 기구 교체 시 생성한 geometry/material/skeleton을 해제한다.

## 검증 결과

| 검사 | 결과 | 증거 |
| --- | --- | --- |
| 31종 × 101 자세: IK·접점·유한 좌표·노드/본 이름 | 통과, 손발 접점 허용치 5mm 이내 | [rig-audit.json](rig-audit.json) |
| 실수 고스트 68개의 본 좌표 변화·모든 기구 주동근 표시 | 통과 | [rig-audit.json](rig-audit.json) |
| 31종 모바일 시연·체험 입력·키보드 슬라이더·정지 중 고스트·속도 선택·가로 넘침 | 통과, 페이지 오류 0 | [integration-matrix.json](integration-matrix.json) |
| 3대 운동 각각 6단계·5회 반복·요약·완료 콜백·재시작 | 통과, 페이지 오류 0 | [integration-lessons.json](integration-lessons.json) |
| 모바일 FPS, 31종 각 2.5초 | 최소 45.2, 평균 57.0, 최대 60.5fps | [integration-matrix.json](integration-matrix.json) |
| 모바일 8초 별도 측정 | 평균 59.4fps, 프레임 간격 p95 16.8ms | [mobile-accessibility.json](mobile-accessibility.json) |
| axe WCAG A/AA 자동 검사·키보드 카메라·reduced-motion | 위반 0, 키보드·동작 줄이기 통과 | [mobile-accessibility.json](mobile-accessibility.json) |
| 실제 터치 홀드·pointercancel·blur 정지·키보드·카메라/근육/무게/고스트의 캔버스 변화 | 모두 통과 | [interactions.json](interactions.json) |
| lint·typecheck | 최종 변경에서 통과(종료 코드 0) | [lint.log](lint.log), [typecheck.log](typecheck.log) |
| production build | 단일 작업자 빌드 통과(종료 코드 0), `/dev/sim`·`/dev/sim/rig` 생성 | [build.log](build.log) |

FPS는 Chromium 156.0.8078.4, Pixel 7 입력 에뮬레이션, 390×844, DPR 2.625(31종 검사) / 1.25(8초 검사), canvas DPR 최대 1.25에서 측정했다. GPU는 ANGLE SwiftShader 소프트웨어 렌더러이며 CPU 제한은 적용하지 않았다. 실제 휴대폰 측정값은 아니다. 31종을 연속 교체하는 검사에서 장면별 GPU geometry 수는 4개로 유지됐다. 장시간 메모리 누수 검증을 대신하지 않는다.

axe의 이름 있는 그룹 역할은 보완 후 통과했다. WebGL 위 텍스트와 짧은 숫자의 `color-contrast` 일부 항목은 자동 판정 불가로 남았다. 화면과 본문·버튼 대비, 포커스, 자막, 모바일 가로 넘침을 별도로 확인했으며 WebGL 속 근육 색상은 주동근·보조근 텍스트 범례로 보완했다.

## 시각 자료

- [데스크톱 샌드박스](desktop-smoke.png), [390px 샌드박스](mobile-smoke.png)
- [벤치프레스 레슨 완료](integration/bench_press-summary.png), [스쿼트 레슨 완료](integration/back_squat-summary.png), [데드리프트 레슨 완료](integration/conventional_deadlift-summary.png)
- [31종 기구 PNG](rigs/), [촬영 결과](rig-screenshots.json)
- [스쿼트 GIF](rig-back_squat.gif), [벤치프레스 GIF](rig-bench_press.gif), [데드리프트 GIF](rig-conventional_deadlift.gif)
- [실제 레그프레스 시연 GIF](demo-leg_press.gif), [시연 프레임·시간 기록](demo-recording.json), [모바일 고스트](mobile-touch-ghost.png)
- [증거 파일 SHA-256](artifact-sha256.json)

기구 PNG와 `rig-*.gif`는 `/dev/sim/rig`의 개발용 격리 검사 화면에서 실스펙으로 생성한 그림이다. 이 GIF는 실제 렌더링한 21개 자세(0→1→0)를 240ms 간격으로 묶은 경로 검사 자료로, 실제 엔진의 템포 타이밍을 재현하는 녹화는 아니다. `demo-leg_press.gif`는 `/dev/sim` 실제 재생의 28개 프레임을 원래 촬영 간격으로 묶었다. 레슨 완료 PNG와 통합 JSON도 `/dev/sim`의 실제 엔진에서 생성했다.

## 재현 명령

공유 워크트리에서 개발 서버는 T09V만 실행했다.

```powershell
pnpm -C web dev --hostname 127.0.0.1 --port 3103
node docs/qa/T09/audit-rigs.cjs
node docs/qa/T09/integrate-sim.cjs matrix
node docs/qa/T09/integrate-sim.cjs lessons
node docs/qa/T09/audit-interactions.cjs
node docs/qa/T09/audit-browser.cjs
node docs/qa/T09/browser-smoke.cjs
node docs/qa/T09/capture-rigs.cjs
node docs/qa/T09/capture-gif-frames.cjs
node docs/qa/T09/capture-demo.cjs
python docs/qa/T09/encode-gifs.py
pnpm -C web lint
pnpm -C web typecheck
# 개발 서버 종료 후
$env:CIRCLE_NODE_TOTAL='2' # Next 설치 소스의 cpus = max(1, total-1), 따라서 작업자 1개
$env:RAYON_NUM_THREADS='1'
pnpm -C web build
```

`audit-rigs.cjs`의 Three CJS 폐기 예정 경고는 오프라인 감사용 TS 로더에서 발생한다. 앱은 ESM import를 사용한다. 브라우저 검사에는 워크스페이스에 이미 설치된 Playwright Chromium을 사용했다.

## 연결과 제한

시각화 소유 경로만 수정했고 T09L의 `web/lib/sim`, `web/content/sim`, `web/tests`는 수정하지 않았다. `onComplete`로 결과를 전달하며 샌드박스는 계정의 실제 운동기록에 저장하지 않는다. UI의 입력 연습 점수는 화면 입력에 대한 평가이고 실제 신체 자세 측정값이 아니다. 마네킹·기구는 경량 프록시이며 인체·기구의 실측 모델 또는 임상 검증 자료가 아니다.

초기 Zod 앵커 필수 키 문제는 T09L에서 해결했다. 실터치 후 pause 상태에서도 체험이 진행하는 문제를 `msg_e21c2f2235a2`로 전달했고, 코디네이터가 `fcec52f`에서 수정했다. 수정 후 실제 터치 취소·화면 이탈 정지와 누름/드래그 재개를 재검증했다. 레슨 2단계 호흡 드릴 타이머는 별도 로직으로 pause 대상에 포함되지 않는다는 코디네이터의 제한 사항을 유지한다. 실제 기기 성능·장시간 메모리·T08 기록 저장/월드 연결은 후속 범위다. 검증용 브라우저와 개발 서버는 종료했다.

## 구현 근거와 커밋

React Three Fiber의 [객체 생명주기](https://r3f.docs.pmnd.rs/api/objects) 및 [성능 가이드](https://r3f.docs.pmnd.rs/advanced/scaling-performance)를 참고했다. 프로젝트의 `docs/research/sim-brainstorm/*.md`와 `research/out/exercises/*.json`, T09L의 31종 실스펙을 동작 경로·앵커·근육 입력으로 사용했다.

- T09L 규약 스텁: `2c96448`, 실스펙 31종: `db93bb0`.
- T09L 실제 엔진: `a7095c1`, pause 수정: `fcec52f`.
- T09V 초기 리그·IK·HUD·샌드박스: `004323c`.
- T09V 최종 통합·QA 변경: `f3d4dd3`. 최신 인계 상태는 `docs/handoff/progress/T09V.md`에 기록했다.

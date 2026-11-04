# `web/lib/sim` — 시연·체험 엔진 (T09L)

렌더링과 무관한 순수 로직. Codex(T09V)는 `useMachineSimulator()`·`SimState`·`SimSummary`·`SimSpec`만 쓴다.

```ts
import { useMachineSimulator } from "@/lib/sim";
const { spec, state, input, controls, lesson, summary } = useMachineSimulator({
  exerciseId: "back_squat", mode: "experience", loadKg: 20, onComplete: (s) => …, logAdapter,
});
```

## 상태(`SimState`) 읽는 법
| 필드 | 의미 |
|---|---|
| `t` | 0..1 기구 리그·IK 구동값. `spec.rig.movingParts[].range`를 `range[0] + (range[1]-range[0])·t`로 보간한다. cyclic(유산소)은 한 주기 안의 위상(0→1 반복) |
| `phaseIndex` / `phaseName` | `spec.phases` 인덱스·이름. 엔진 의사 위상 `rest`(세트 사이 휴식)·`complete`(완료)는 `phaseIndex 0`으로 나온다 → 카메라는 `setup` 프리셋으로 대체 |
| `phaseProgress` | 현재 위상의 시간 진행률 0..1 (템포 링) |
| `captionKo` / `breath` | 자막과 호흡 큐(`in`·`out`·`hold`·null) |
| `set` / `rep` / `targetSets` / `targetReps` | 반복 카운터. cyclic은 `rep` = 탭(주기) 수, `set` = 스테이지 번호 |
| `tempoAccuracy` / `formScore` / `feedbackKo` | 판정 결과. 피드백은 2.5초 뒤 자동으로 null |
| `lessonStep` | 3대 운동 레슨 단계(1~6) 또는 null. 상세 뷰는 훅의 `lesson` |
| `activeMistake` | 고스트로 비교 중인 `spec.mistakes[].id` |
| `holding` / `completed` / `restRemainingSec` | 입력 상태·완료 여부·휴식 카운트다운 |

## 입력 규약
- **홀드**: `input.holdStart()` = 수축(concentric) 구간, `input.holdEnd()` = 이완(eccentric). 이완이 먼저인 운동(스쿼트·레그프레스)은 첫 누름이 "준비", 뗌이 시작이다(자막으로 안내).
- **드래그**: `input.drag(t)` 세로 슬라이더. 수축 방향 이동 = 누름으로 환산된다. `spec.experience.inputs`에 `drag`가 없으면(유산소) 무시.
- **유산소(cyclic)**: `holdStart()` 한 번 = 한 주기(걸음). 목표 케이던스 `spec.experience.cadencePerMin`.
- **일시정지**: `controls.pause()` 동안 체험 모드는 시간을 완전히 멈춘다(t·위상 경과·휴식 카운트다운·케이던스·`elapsedSec`). 일시정지 중의 `holdEnd()`는 재개(`play()`) 때 한 번 처리되고, `holdStart()`·`drag()`는 일시정지를 풀고 평소처럼 처리된다. 화면 이탈·touchCancel 처리는 `holdEnd()` → `pause()` 순서를 권장한다.

## 스펙(`web/content/sim/<id>.json`) 확장 필드
- `rig.adjustable[]`: t와 무관한 조절 노드(세이프티 핀·시트 높이). 리그에 만들되 애니메이션하지 않는다.
- `camera.demo[].target`이 `"AvatarPelvis"`이면 아바타 골반 본을 바라본다(리그 노드가 아님).
- `avatar.basePose` 값: `standing_bar_on_back` `standing_goblet` `standing_hinge` `supine_bench` `seated_upright` `seated_recline_45` `seated_lean_back` `seated_forward_lean` `seated_incline` `standing_hack_sled` `standing_torso_pad` `standing_shoulder_pad` `standing_split` `walking` `standing_stride` `cycling_upright` `cycling_recumbent` `stepping` `rowing_seated`
- `mistakes[].poseDelta` 키(단위): `kneeIn`(0..1) `lumbarFlexionDeg` `lumbarExtensionDeg` `thoracicFlexionDeg` `cervicalExtensionDeg` `torsoLeanDeg` `torsoLeanBackDeg` `elbowFlareDeg` `elbowFlexionDeg` `wristFlexionDeg` `wristExtensionDeg` `shoulderAbductionDeg` `kneeFlexionDeg` `kneeFirstDeg` `pelvisRotationDeg` `pelvisPosteriorTiltDeg` `ankleRollDeg` `anklePlantarflexionDeg` `handrailLeanDeg` `overStretchDeg` / `loadForwardM` `barToNeckM` `barUpM` `pelvisLiftM` `pelvisLeadM` `pelvisBounceM` `shoulderElevationM` `shoulderProtractionM` `elbowLiftM` `heelLiftM` `seatOffsetM` `footForwardM` `overReachM` `overstrideM` `handleRiseM` / 비율·플래그 `bounce` `speedFactor` `kneeLockout` `kneeOut` `elbowLockout` `thumblessGrip` `suddenStop` `intensity`
- `mistakes[].phase`: 고스트가 가장 잘 보이는 위상. 레슨 ⑤에서 토글하면 데모가 그 위상 끝에서 멈춘다.
- `lesson`: 3대 운동 6단계(①세팅 ②브레이싱 ③체크포인트 ④체험 ⑤실수 비교 ⑥요약). `research`: §7.2 리서치 필드(체크포인트·biomechanics·안전 수칙) 원문.

## 생성·검증
```sh
cd web
node scripts/build-sim-specs.ts            # research/out + sim-brainstorm → content/sim/*.json + lib/sim/spec-registry.generated.ts
node scripts/build-sim-specs.ts --check    # 기존 JSON만 zod 검증
pnpm exec vitest run tests/unit/sim        # 스키마·판정·상태 머신·레슨 단위 테스트
```

# T07a NPC·요가 베타 최종 검증

2026-11-04 · 작업 브랜치 `mg-npc` · Task `task_7a1a13606ec6` · Dispatch `ctx_743bfe785506`

NPC·요가·포징 이벤트 연결 기능의 자동 검증을 완료했다. 코디네이터는 ADR-007의 기능 우선 베타 기준으로 **succeeded 마감**을 결정했고, 실기기 1ms 성능 확인을 배포 후 휴대폰 실측 항목으로 이관했다. **미검증(실기기)**이며 전 구간 1ms와 실기기 GPU 성능을 완료로 판정하지 않는다.

## 구현 결과

- 6종 NPC의 Idle/Wander/Demonstrate/Attend/Talk/Class/PosingTime/Gag/Holo 상태, 구역·회피·정지 홀로그램 규칙을 순수 로직으로 구현했다. 기구 시연은 구역 내 기구 앞까지 이동한 다음 5초 동작한다.
- 배회 경로 전체를 npcAreas의 허용·회피 구역과 대조한다. 사람과 0.75m 간격을 지키며, 정지한 NPC 때문에 막히면 Recast 경유점으로 우회한다. 무대 왕복 중에만 구역 밖 이동을 허용한다.
- 상체 트레이너는 하체 경계 약 1m 앞에서 돌아서며 지정 대사를 표시한다. 쿨다운은 90초다.
- 캔버스 스프라이트 카드, CLASS/HOLO/AI GUIDE 표시, 프로필·키보드 선택·포커스 가두기·Esc 닫기, Zustand와 `mindgym:npc-action` 브리지를 연결했다. 사람 응답 상태 계약이 없으므로 ‘응답 상태 미확인’으로 표시한다.
- 6종 JSON의 상태는 모두 draft다. 이력은 마스터 §5.2와 일치하며 실명을 추가하지 않았다. 요가 이력은 ‘이력 준비 중’이다.
- KST 정각·30분에 3분 요가, 1분 전 알림, 좌선 카메라·호흡 카운트, 완료 기록과 포인트를 ClientApi로 연결했다. 중간 참여·숨겨진 탭·전체 보기·큰 시계 점프는 전체 참여로 처리하지 않는다. 재시도는 동일 이벤트 ID를 사용해 중복 기록을 막는다.
- KST 15·45분의 세 보디빌더 순환, 실제 무대 도착 후 60초 시연, 복귀를 T07b PosingShow와 연결했다. 무대 근처에서 시연이 시작되면 이동 예고 토스트를 숨겨 시연 안내와 겹치지 않게 했다. 포징 체험·거울·성별·상의·1인칭 머리 픽셀 검증의 상세 결과는 [T07b 보고서](posing-README.md)에 있다.
- T06의 Meshopt·LOD·본 이름·기본복 계약을 연결했다. 전용 클래스·시연 클립이 없으면 마네킹의 해당 동작을 표시한다. 이번 NPC 브라우저 검증은 마네킹 기준이며 실제 GLB 통합 렌더를 완료했다고 보지 않는다.

## 검증 결과와 재현

| 검사 | 결과 | 증거 |
|---|---|---|
| NPC 단위 테스트 | 22/22 통과 | `unit.log`, `unit-result.json` |
| 프로필·키보드·이력·브리지 E2E | 통과, 프로필 axe 위반 0 | `browser-full-results.json` |
| 정시 알림 → 요가 참여 → 기록·포인트 E2E | 통과, 요가 기록 1건 | `npc-yoga-class.png`, `npc-yoga-complete.png` |
| 경계 개그 → 실제 포징 무대 도착 E2E | 통과 | `npc-gag.png`, `npc-posing-time.png`, `npc-path-diagnostic.json` |
| Low·Medium 표본 수집 E2E | 통과, 성능 기준 통과 판정과 구별 | `npc-performance.json` |
| NPC E2E 전체 | 4/4 통과, 단일 Chromium 워커 | `e2e-full.log`, `e2e-full-result.json` |
| 최종 포징 안내 겹침 회귀 | 1/1 통과, 스크린샷 재확인 | `e2e.log`, `e2e-result.json`, `browser-results.json` |
| 소유 경로 ESLint | 오류·경고 0 | `lint-result.json` |
| 전체 TypeScript | 통과 | `typecheck-result.json`, `build.log` |
| 프로덕션 빌드 | 통과, 페이지 생성 워커 1개 | `build.log`, `build-result.json` |
| Node 24 이력·draft 검사 | 6종 통과 | `careers.log`, `careers-result.json` |
| 개발 서버 종료 | 3407 리스너 없음 | `runtime-cleanup.json` |

`feat/world`와 ClientApi 계약 `e1f5c30`의 조상 포함 여부를 실제 Git에서 확인했다. 원본 체크포인트는 NPC `4767878`, 포징 `68712c1`이며, 이 작업은 해당 코드에서 이어서 수행했다.

```powershell
./docs/qa/T07/run-check.ps1 -Stage unit
./docs/qa/T07/run-check.ps1 -Stage lint
./docs/qa/T07/run-check.ps1 -Stage typecheck
# 같은 워크트리의 개발 서버가 localhost:3407에서 실행 중일 때
./docs/qa/T07/run-check.ps1 -Stage boot
./docs/qa/T07/run-check.ps1 -Stage e2e
./docs/qa/T07/run-check.ps1 -Stage e2e -Grep 'upper trainer gag'
./docs/qa/T07/run-check.ps1 -Stage build
node web/scripts/check-npc-careers.ts
```

코디네이터의 15:10 지시에 따라 `%LOCALAPPDATA%/MIND_GYM/heavy-npc.lock`을 CreateNew + DeleteOnClose로 사용했다. T07a·T07b가 이 잠금을 공유한다. 최초 빌드는 Next 기본값의 페이지 워커 10개였고, 최종 빌드는 설치된 Next 소스에서 지원을 확인한 `CIRCLE_NODE_TOTAL=1`을 설정하여 워커 1개로 다시 통과했다.

개발 서버의 `127.0.0.1` HMR origin 차단 때문에 SSR 로딩에 멈춘 실패를 확인했다. QA 접속을 `localhost:3407`로 바꾼 뒤 실제 월드·계정 초기화를 확인했다(`npc-boot.json`, `npc-boot.png`). Next 설정 파일의 범위를 넓혀 수정하지 않았다. 없는 캐릭터 GLB의 HEAD 404는 마네킹 폴백 확인 과정에서 발생한다.

최종 화면 수정 뒤 포징 회귀와 ESLint·전체 TypeScript·프로덕션 빌드를 다시 통과했다. T07a 소유 개발 서버는 15:54 KST에 종료하고 3407 리스너가 없음을 확인했다. 무출력 성공 명령의 오래된 로그가 남지 않도록 QA 실행기는 매 실행 전 해당 로그를 비운다.

## 성능 표본과 남은 기준

측정 환경은 Windows, Intel i7-12700H, Chromium SwiftShader 소프트웨어 WebGL, 개발 빌드, 1440×900 화면이다. 동일 PC에서 다른 검증 작업도 진행했다. 표의 CPU p95는 250ms 구간별 NPC 로직 최대값 24개 중 95백분위 값이다. GPU·거울 비용은 이 NPC 로직 값에 포함하지 않는다.

| 최종 표본 | Low | Medium |
|---|---:|---:|
| 표본 평균 FPS | 17.9 | 10.6 |
| NPC 로직 p95 | 0.4ms | 1.4ms |
| NPC 로직 최대 | 2.3ms | 2.3ms |

한 프레임에 최대 2명을 순환 갱신하고, 배회 후보 탐색을 3회로 제한했다. 순환 갱신의 누락 방지는 단위 테스트로, 실제 이동·클래스·포징은 다시 E2E로 확인했다. 변경 전 원시 표본도 `npc-performance-before-budget.json`에 보존했다(Low p95 1.8ms, Medium 0.3ms). 두 표본의 작업 부하가 같다고 가정할 수 없으므로 일관된 성능 개선이나 실기기 30/60 FPS 달성을 주장하지 않는다. **전 구간 1ms 이하 및 실제 중급 모바일 성능은 아직 입증하지 못했다.**

## 인계 사항

- T08 통합자는 [NPC 연결 계약](../../../web/components/npc/README.md)의 NpcServicesProvider에 로그인한 ClientApi를 전달하고, 브리지의 Zustand 또는 CustomEvent 중 한 경로만 소비해야 한다. 운동 저장 후에는 `mindgym:workout-saved`를 받아 기록·성장 UI를 갱신한다. T07a에서 T08 패널 소비자를 직접 작성하지 않았다.
- draft 대사는 G2 검토 대상이다. 실존 트레이너 확인·이름·이력 추가는 이 작업의 완료 증거에 포함하지 않는다.
- 실제 T06 GLB가 병합된 페이지에서의 렌더 검수와 실기기 GPU·NPC 1ms 성능은 후속 확인 대상이다.
- T07b의 거울·체험은 별도 소유 경로이며 [posing-README.md](posing-README.md)에 검증 근거가 있다.

## T02 변경 줄

수정 파일은 `web/components/world/world-scene.tsx` 한 개다. 기존 Mirrors import/마운트를 PosingMirrors로 교체하고, NpcProvider·NpcLayer·NpcOverlay·PosingRoomLayer·PosingPanel을 마운트했다. Canvas stencil 활성화, 그림자 비활성화, ClientApi 전달, 포징 무대의 일반 기구 패널 선택 제외가 포함된다.

최종 파일 기준 변경 지점은 import 11·12·13·24·25·26행, Canvas 36·40·41·42·43·44행, 광원 61행, 레이어 73·74·75행, API 97행, 선택 118행, 패널 131·132행, Provider 149·150·151행이다. 삭제된 줄을 포함한 전체 대조는 아래 패치와 `world-scene.patch`에 기록했다.

```diff
diff --git a/web/components/world/world-scene.tsx b/web/components/world/world-scene.tsx
index 588f204..dcb0829 100644
--- a/web/components/world/world-scene.tsx
+++ b/web/components/world/world-scene.tsx
@@ -8,7 +8,9 @@ import { useReducedMotion } from "@/lib/world/use-reduced-motion";
 import type { WorldCanvasProps } from "@/lib/world/types";
 import { Building, CityBackdrop } from "./building";
 import { EquipmentProxies } from "./equipment";
-import { Mirrors } from "./mirrors";
+import { PosingMirrors } from "../posing/posing-mirrors";
+import { PosingRoomLayer } from "../posing/posing-room-layer";
+import { PosingPanel } from "../posing/posing-panel";
 import { PlayerController } from "./player-controller";
 import {
   WorldContext,
@@ -19,6 +21,9 @@ import {
 } from "./world-context";
 import { WorldControls } from "./world-controls";
 import styles from "./world-styles";
+import { NpcProvider, useNpc } from "../npc/npc-context";
+import { NpcLayer } from "../npc/npc-layer";
+import { NpcOverlay } from "../npc/npc-overlay";
 
 function SceneCanvas() {
   const quality = useWorldValue((s) => s.quality),
@@ -28,11 +33,15 @@ function SceneCanvas() {
     <Canvas
       camera={{ position: [40, 32, 40], fov: 48, near: 0.08, far: 160 }}
       dpr={preset.dpr}
-      shadows={preset.shadows ? "percentage" : false}
+      shadows={false}
       onCreated={({ gl }) => {
         gl.info.autoReset = false;
       }}
-      gl={{ antialias: false, powerPreference: "high-performance" }}
+      gl={{
+        antialias: false,
+        stencil: true,
+        powerPreference: "high-performance",
+      }}
       fallback={
         <div className={styles.fallback}>
           <p>
@@ -49,7 +58,7 @@ function SceneCanvas() {
       <directionalLight
         position={[-8, 20, -6]}
         intensity={2.5}
-        castShadow={preset.shadows}
+        castShadow={false}
         shadow-mapSize={[1024, 1024]}
         shadow-camera-left={-32}
         shadow-camera-right={32}
@@ -60,8 +69,10 @@ function SceneCanvas() {
       <CityBackdrop />
       <Building />
       <EquipmentProxies />
-      <Mirrors />
       <PlayerController />
+      <NpcLayer />
+      <PosingRoomLayer />
+      <PosingMirrors />
       {view !== "dollhouse" && (
         <mesh
           rotation={[-Math.PI / 2, 0, 0]}
@@ -83,6 +94,7 @@ function SceneSurface({
   interactive = true,
 }: WorldCanvasProps) {
   const { store, runtime } = useWorld();
+  const { api } = useNpc();
   const entryHandled = useRef(false);
   const reducedMotion = useReducedMotion();
   const selected = useWorldValue((s) => s.selected),
@@ -103,7 +115,7 @@ function SceneSurface({
     }
   }, [entered, ready, runtime]);
   useEffect(() => {
-    if (selected)
+    if (selected && selected !== "posing_stage_01")
       onEquipmentSelect?.(layout.equipment.find((e) => e.id === selected)!);
   }, [onEquipmentSelect, selected]);
   return (
@@ -116,6 +128,8 @@ function SceneSurface({
     >
       <SceneCanvas />
       {showControls && <WorldControls />}
+      {interactive && <NpcOverlay />}
+      {interactive && <PosingPanel api={api} />}
       {contextLost && (
         <div className={styles.fallback} role="status">
           <p>
@@ -132,7 +146,9 @@ export default function WorldScene(props: WorldCanvasProps) {
   const [runtime] = useState(() => new WorldRuntime());
   return (
     <WorldContext.Provider value={{ store, runtime }}>
-      <SceneSurface {...props} />
+      <NpcProvider>
+        <SceneSurface {...props} />
+      </NpcProvider>
     </WorldContext.Provider>
   );
 }
```

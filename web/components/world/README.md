# 월드 연결

클라이언트 컴포넌트에서 다음 export를 사용합니다. 부모 컨테이너에 높이를 지정하면 `className`과 함께 그 공간을 채웁니다.

```tsx
import { LandingScene, WorldCanvas } from "@/components/world";

<LandingScene
  entered={hasEntered}
  onEntered={finishEntry}
  onEquipmentSelect={openEquipmentPanel}
  showControls
/>

<WorldCanvas initialView="first" onEquipmentSelect={openEquipmentPanel} />
```

`LandingScene`은 전체 뷰로 시작하며 `entered`가 true가 되면 약 2.2초 동안 입구로 이동합니다. 기기의 움직임 줄이기 설정이 켜져 있으면 즉시 전환합니다. `onEntered`는 전환 완료 시 호출합니다. `WorldCanvas`는 기본 눈높이 뷰이며 `initialView="third" | "dollhouse"`도 받습니다. `interactive={false}`는 장면의 포인터 입력을 차단합니다. 각 인스턴스는 독립적인 상태·자원 수명을 가지며 동시에 여러 캔버스를 만들 필요는 없습니다.

`showControls={false}`는 월드의 내장 조작 UI를 숨깁니다. 호스트 HUD가 대체 버튼을 제공할 경우 후속 공개 제어 API를 합의해 추가하세요. 기본 입력은 캔버스 포커스에서만 활성화되어 호스트 입력 필드의 WASD·방향키를 가로채지 않습니다. CSS 선택자는 모두 `mgw-` 접두사라 호스트 UI와 겹치지 않습니다. Next의 현재 Tailwind `*.css → *.css` 규칙이 CSS 모듈 export를 비우므로 모듈 스타일 대신 이름을 제한한 전역 CSS를 사용합니다.

- PC: 클릭으로 포인터락, Escape로 해제, WASD/방향키 이동, Shift 빠르게, V 시점, M 전체 뷰, E/기구 클릭 선택, 바닥 클릭 자동 이동, 드래그 시점, 3인칭 휠 줌.
- 터치: 왼쪽 동적 조이스틱, 오른쪽 드래그, 바닥 탭 이동, 두 손가락 핀치로 3인칭 줌.
- 설정: 시야각 60~90°, 이동 비네트, 자동/수동 품질, 구역별 걸어가기, 전체 순회.
- 데이터: `lib/world/layout.ts`와 `content/layout.json`; NPC 영역·투어·기구 ID를 후속 T07/T08/T09에서 그대로 사용할 수 있습니다.
- 렌더: 반복 기구는 InstancedMesh, 정적 건축 부재는 합친 메시, 거울 재귀 렌더 방지, 1인칭 아바타는 거울 전용 레이어에 유지합니다.
- 품질: `detect-gpu`와 패키지에 포함된 로컬 벤치마크 자료로 초기 티어를 정하고 3초 프레임 표본으로 보정합니다. 벤치마크 자료와 라이선스는 `public/models/env/gpu-benchmarks`에 있으며 외부 CDN 요청은 없습니다. 실제 프레임이 예산을 초과할 때 자동으로 한 단계 낮춥니다. High DPR 1.5/512px 거울, Medium DPR 1/256px 한 면 거울, Low DPR 0.75/정적 반사/가벼운 조명 재질.
- 개발 전용: FPS 오버레이와 `window.__MIND_GYM__` 진단 객체. 프로덕션에서는 둘 다 제거됩니다.

`smoke-canvas.tsx`는 T01a의 기본 홈 화면을 유지하면서 `/?world-preview=1`에서 전체 화면 프리뷰를 여는 어댑터입니다. T01b는 이 어댑터 대신 `LandingScene`을 직접 연결하면 됩니다. 배포·계정·외부 알림은 이 모듈에서 수행하지 않습니다.

검증: `pnpm -C web content:validate`, `pnpm -C web exec vitest run --config lib/world/vitest.config.mts`, `node docs/qa/T02/qa-world.cjs`(3210 개발 서버). 환경·모델 치수는 개략 블록아웃이며 시공·기구 서비스 여유 검토 자료가 아닙니다.

# T01a 앱 골격 검증 기록

검증일: 2026-11-04 · Windows · Node.js 24.22.1 · pnpm 11.25.0

## 결과

`docs/handoff/tasks/T01a.md`의 앱 생성·의존성·폴더·스크립트·R3F 캔버스·환경 변수 예시·README·테스트·스크린샷을 구현했습니다.
수정 범위는 `web/**`와 허용된 `docs/qa/T01a.png`입니다.

| 명령                                        | 종료 코드 | 최종 결과                                                             |
| ------------------------------------------- | --------: | --------------------------------------------------------------------- |
| `pnpm -C web lint`                          |         0 | `eslint . --max-warnings=0`, 오류·경고 없음                           |
| `pnpm -C web typecheck`                     |         0 | `tsc --noEmit`, 진단 없음                                             |
| `pnpm -C web test`                          |         0 | 1개 파일, **3개 테스트 통과**, 9.14초                                 |
| `pnpm -C web build`                         |         0 | Next.js 16.4.5 Turbopack 빌드, TypeScript 검사, 정적 페이지 생성 통과 |
| `pnpm -C web test:e2e`                      |         0 | **2개 테스트 통과**, 26.2초                                           |
| `pnpm -C web content:validate`              |         0 | 골격 실행 확인, `stage: scaffold`, `validatedFiles: 0`                |
| `pnpm -C web install --frozen-lockfile`     |         0 | `Already up to date`, 418ms                                           |
| `pnpm -C web peers check`                   |         0 | `No peer dependency issues found`                                     |
| `pnpm -C web exec supabase --version`       |         0 | `3.0.0`                                                               |
| `pnpm -C web exec gltf-transform --version` |         0 | `4.5.1`                                                               |

최종 빌드 출력:

```text
▲ Next.js 16.4.5 (Turbopack)
✓ Compiled successfully in 1029ms
  Finished TypeScript in 5.0s
✓ Generating static pages using 5 workers (4/4) in 1153ms

Route (app)
┌ ○ /
├ ○ /_not-found
└ ○ /icon.svg

○ (Static) prerendered as static content
```

## 브라우저·시각 검증

Playwright가 `pnpm dev --hostname 127.0.0.1 --port 3100`으로 개발 서버를 실행했습니다.
데스크톱 1440×900 및 모바일 375×812 CSS px 환경에서 다음을 확인했습니다.

- 제목과 한국어 안내 표시, 실제 WebGL2 컨텍스트 생성
- 회전 중 프레임 변화, 일시정지 후 프레임 동일, 재생 동작
- 동작 줄이기 설정의 실시간 반영과 새로고침 후 유지
- 서버·클라이언트 초기 렌더 불일치 오류 없음
- 가로 넘침 없음, JavaScript 오류·브라우저 console error 없음
- axe 접근성 위반 **0개**(각 프로젝트)
- 두 화면의 스크린샷을 직접 열어 제목·문구·상자·버튼이 잘리지 않는지 확인

캔버스는 클라이언트 컴포넌트에서 `next/dynamic`의 `ssr: false`로 로드합니다.
동작 줄이기 설정은 `useSyncExternalStore`의 고정된 서버 스냅샷과 브라우저 미디어 쿼리 구독을 사용합니다.

**납품 스크린샷:** `docs/qa/T01a.png` · 1440×900 · 회전을 일시정지한 상태

SHA-256:

```text
7E567DB12598B1E588158C80BE331FF679F06AD5E92024CBDB5398D6391D5895
```

모바일 확인 화면은 Git에서 제외된 `web/test-results/`의 해당 프로젝트 `home.png`에 있습니다.
최종 E2E 뒤 포트 3000/3100의 리스너가 **0개**이고 `.next/dev/lock`이 없음을 확인했습니다.
브라우저 검사는 Chromium 소프트웨어 WebGL 환경으로, 실제 기기의 FPS 성능 검증은 아닙니다.

## 설치 버전

직접 의존성의 버전과 `pnpm-lock.yaml`을 고정했습니다.

| 런타임 패키지                   | 버전    |
| ------------------------------- | ------- |
| next                            | 16.4.5  |
| react / react-dom               | 19.3.1  |
| three                           | 0.187.0 |
| @react-three/fiber              | 9.8.2   |
| @react-three/drei               | 10.7.9  |
| three-mesh-bvh                  | 0.9.17  |
| @recast-navigation/core / three | 0.44.0  |
| zustand                         | 5.0.16  |
| motion                          | 14.9.0  |
| lucide-react                    | 1.66.0  |
| @radix-ui/react-dialog          | 1.3.1   |
| @radix-ui/react-slot            | 1.5.0   |
| @radix-ui/react-tabs            | 1.2.1   |
| @radix-ui/react-tooltip         | 1.4.1   |
| @supabase/supabase-js           | 2.118.0 |
| @supabase/ssr                   | 0.12.7  |
| @anthropic-ai/sdk               | 1.4.0   |
| zod                             | 4.6.7   |
| detect-gpu                      | 5.0.70  |

| 개발 패키지                          | 버전    |
| ------------------------------------ | ------- |
| typescript                           | 6.0.3   |
| eslint                               | 9.39.5  |
| eslint-config-next                   | 16.4.5  |
| tailwindcss / @tailwindcss/turbopack | 4.3.4   |
| @types/node                          | 24.19.2 |
| @types/react / @types/react-dom      | 19.3.0  |
| @types/three                         | 0.187.0 |
| vitest                               | 5.1.0   |
| vite                                 | 8.3.5   |
| @vitejs/plugin-react                 | 6.2.1   |
| @testing-library/react               | 16.3.3  |
| @testing-library/dom                 | 10.4.2  |
| @testing-library/jest-dom            | 7.0.1   |
| jsdom                                | 30.1.3  |
| @playwright/test                     | 1.64.1  |
| @axe-core/playwright                 | 4.14.0  |
| @gltf-transform/cli                  | 4.5.1   |
| supabase                             | 3.0.0   |
| prettier                             | 3.9.10  |

## 인계 사항

- 콘텐츠 검증은 의도적으로 골격입니다. 실제 콘텐츠가 통과했다고 해석하면 안 됩니다.
- `content/layout.json`과 실제 3D 월드는 T02에서 구현합니다. T01b에서 최종 디자인 시스템과 Pretendard 자체 호스팅을 적용합니다.
- `.env.example`의 11개 값은 모두 비어 있고 실제 비밀키는 사용하지 않았습니다.
- ESLint 10.14.0과 TypeScript 7.0.2는 확인 당시 Next.js 린트 플러그인의 peer 지원 범위 밖이었습니다.
  호환되는 ESLint 9.39.5·TypeScript 6.0.3으로 고정했습니다. ESLint 9 설치 시 지원 종료 경고가 있으므로
  플러그인의 ESLint 10 지원을 확인한 뒤 함께 갱신해야 합니다.
- pnpm은 명시적으로 지정한 Next.js 16.4.5와 관련 패키지 12개의 버전 한정 배포 후 대기 예외를 기록했습니다.
  해당 목록은 `pnpm-workspace.yaml`에서 검토할 수 있습니다.
- 개발 브라우저에서 R3F 내부의 `THREE.Clock` 사용에 대한 폐기 예정 경고가 출력됩니다.
  호출 위치는 `@react-three/fiber/dist/events-e51d7528.esm.js`이며 앱 코드에서 사용하지 않습니다.
  런타임 오류는 없고 WebGL 검사도 통과했으며, 이후 R3F 업데이트 시 확인할 항목입니다.
- 실행 환경의 `NO_COLOR`/`FORCE_COLOR` 중복 경고는 Playwright 출력 색상 설정에서 발생하며 테스트 실패가 아닙니다.
- 외부 서비스 연결·계정 생성·배포는 수행하지 않았습니다.

# MIND GYM 웹 앱

Next.js App Router·React·TypeScript·Tailwind CSS v4 기반의 개발 골격입니다.
현재 `/`에는 한국어 안내와 클라이언트에서만 로드되는 R3F 회전 상자가 표시됩니다.
실제 헬스장·인증·운동 콘텐츠·외부 서비스 연결은 후속 작업에서 구현합니다.

## 준비 및 실행

- Node.js **24 LTS**(검증 환경 24.22.1)
- pnpm **11.25.0**(`packageManager` 고정)
- WebGL2를 지원하는 브라우저

저장소 루트에서 실행합니다.

```sh
pnpm -C web install --frozen-lockfile
pnpm -C web dev
```

브라우저에서 `http://localhost:3000`을 엽니다. 스모크 화면은 환경 변수 없이 실행됩니다.
개발 서버는 사용 후 `Ctrl+C`로 종료합니다. 공유 폴더에서는 `next dev`를 한 명만 실행하며,
`build`와 E2E 검사도 개발 서버를 종료한 다음 실행합니다.

외부 서비스 연결이 필요한 단계에서 `.env.example`을 `.env.local`로 복사하고 값을 입력합니다.
`.env.example`에는 빈 키만 유지합니다. 서버용 키에 `NEXT_PUBLIC_` 접두사를 붙이지 않으며,
`.env.local`은 Git에 포함하지 않습니다.

## 명령어

| 명령(저장소 루트)              | 역할                                     |
| ------------------------------ | ---------------------------------------- |
| `pnpm -C web dev`              | 로컬 개발 서버                           |
| `pnpm -C web build`            | 프로덕션 빌드·Next.js 타입 검사          |
| `pnpm -C web start`            | 빌드 결과 실행                           |
| `pnpm -C web lint`             | ESLint 검사, 경고도 실패 처리            |
| `pnpm -C web typecheck`        | `tsc --noEmit` 독립 타입 검사            |
| `pnpm -C web test`             | Vitest 단위 테스트                       |
| `pnpm -C web test:e2e`         | Playwright 데스크톱·모바일 Chromium 검사 |
| `pnpm -C web content:validate` | 콘텐츠 검증 진입점 실행(현재 골격)       |

`content:validate`는 현재 종료 코드 0과 `stage: scaffold`, `validatedFiles: 0`을 출력합니다.
**아직 콘텐츠를 검증하지 않습니다.** `layout.json`은 T02, 기타 콘텐츠 스키마는 후속 작업에서 연결합니다.

## 테스트

```sh
pnpm -C web exec playwright install chromium
pnpm -C web lint
pnpm -C web typecheck
pnpm -C web test
pnpm -C web build
pnpm -C web test:e2e
pnpm -C web content:validate
```

E2E는 `127.0.0.1:3100`에서 전용 개발 서버를 시작하고 테스트 종료 시 정리합니다.
해당 포트의 기존 서버는 재사용하지 않습니다. 공유 폴더에서 다른 `next dev`가 실행 중이면 먼저 종료해야 합니다.
Chromium의 소프트웨어 WebGL 렌더러를 사용하므로 GPU가 없는 환경에서도 스모크 검사를 실행할 수 있습니다.
이 결과는 실제 모바일 GPU의 성능 측정이 아닙니다.

단위 테스트는 제목·장면 설명·일시정지/재생·동작 줄이기를 확인합니다.
E2E는 실제 WebGL2 컨텍스트, 재생 시 프레임 변화, 가로 넘침, 동작 줄이기,
브라우저 오류와 axe 접근성 위반을 검사합니다.
결과는 `test-results/`, HTML 보고서는 `playwright-report/`에 생성되며 Git에서 제외됩니다.

## 폴더 구조

```text
web/
├─ app/                     라우트·루트 레이아웃·전역 스타일
├─ components/
│  ├─ ui/                   공통 UI
│  ├─ world/                3D 캔버스와 월드
│  ├─ npc/ · hud/ · panels/
│  └─ sim/ · posing/ · presence/
├─ lib/
│  ├─ world/ · npc/ · sim/ · presence/
│  └─ server/ · client-api/
├─ content/
│  └─ exercises/ · routines/ · sim/ · npc/ · poses/
├─ public/                  models/ · textures/ · audio/
├─ supabase/                migrations/ · functions/ · tests/
├─ tests/                   unit/ · e2e/
└─ scripts/                 콘텐츠 검증 진입점
```

빈 폴더는 `.gitkeep`으로 추적합니다. 구현 코드는 `src/` 없이 배치하고 `@/*`는 `web/`를 가리킵니다.
공간 배치의 원본이 될 `content/layout.json`은 T02에서 실제 도면을 기준으로 생성합니다.

## 버전 및 구현 메모

- 직접 의존성 버전과 `pnpm-lock.yaml`을 고정했습니다. 설치에는 `--frozen-lockfile`을 사용합니다.
- Next.js 16.4.5·React 19.3.1·R3F 9.8.2·three 0.187.0·Tailwind CSS 4.3.4를 사용합니다.
- **호환성 예외:** ESLint 10과 TypeScript 7은 설치 시 Next.js 린트 플러그인의 peer 지원 범위를 벗어났습니다.
  지원 범위의 ESLint 9.39.5·TypeScript 6.0.3으로 고정했습니다. ESLint 9의 지원 종료 경고가 있으므로
  플러그인의 ESLint 10 지원이 확인되면 함께 올려야 합니다.
- pnpm이 Next.js 16.4.5의 명시적 설치를 위해 생성한 버전 한정 `minimumReleaseAgeExclude`를
  `pnpm-workspace.yaml`에 기록했습니다. 전체 패키지의 배포 후 대기 정책을 해제하지 않습니다.
- 3D 코드는 `components/world/smoke-canvas.tsx`의 `next/dynamic({ ssr: false })`로 분리합니다.
  중지 상태에서는 필요할 때만 렌더하고, 운영체제의 동작 줄이기 설정을 따릅니다.
- 동작 줄이기는 `useSyncExternalStore`로 구독하고 서버 초기값을 고정하여,
  해당 설정을 켜고 새로고침해도 서버·클라이언트 초기 화면이 일치합니다.
- T01a는 시스템 글꼴을 사용합니다. Pretendard 자체 호스팅과 최종 디자인 토큰은 T01b 범위입니다.
- 기본값은 외부 API를 호출하지 않는 로컬 목업 모드입니다.

## API 모드와 계정 복구

`NEXT_PUBLIC_API_MODE`를 비우거나 `mock`으로 설정하면 브라우저 저장소의 체험 데이터를 사용합니다. `live`로 설정하고 개발 서버를 다시 시작하거나 새로 빌드하면 T05의 실제 ClientApi를 사용합니다. 지원하지 않는 모드나 실제 연결 오류는 목업으로 우회하지 않습니다. 실제 서비스에는 Supabase URL·공개 키와 서버 환경 설정이 필요하며, 값은 `.env.local` 또는 배포 환경에서 관리합니다.

실가입 후 표시되는 복구 코드는 저장 확인을 마쳐야 안내를 닫을 수 있습니다. 자동 로그인에 실패한 경우에도 안내가 유지됩니다. 로그인 화면의 “복구 코드로 비밀번호 재설정”에서 새 비밀번호를 설정하면 새 복구 코드를 받아 보관하고 다시 로그인합니다. 앱은 복구 코드를 브라우저 저장소에 기록하지 않습니다.

Turnstile을 사용하는 환경은 공개 site key와 서버 secret을 함께 설정합니다. 가입 요청마다 토큰을 교체하며, 로그인·복구 폼에는 가입용 위젯을 재사용하지 않습니다. 실제 연결 화면의 자동 검증은 `tests/e2e/t08b-live.spec.ts`에서 HTTP 응답을 가로채는 fixture로 진행하므로 실제 계정이나 DB에 쓰지 않습니다.

## 참고

- [Next.js create-next-app](https://nextjs.org/docs/app/api-reference/cli/create-next-app)
- [Next.js 클라이언트 지연 로딩](https://nextjs.org/docs/app/guides/lazy-loading)
- [Next.js Vitest 설정](https://nextjs.org/docs/app/guides/testing/vitest)
- [React Three Fiber 설치](https://r3f.docs.pmnd.rs/getting-started/installation)
- [React 외부 상태 구독과 서버 렌더링](https://react.dev/reference/react/useSyncExternalStore#adding-support-for-server-rendering)

버전별 Next.js API는 설치된 `node_modules/next/dist/docs/` 문서와 함께 확인합니다.

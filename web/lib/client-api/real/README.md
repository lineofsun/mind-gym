# 실제 ClientApi 연결

`createRealClientApi()`는 T08 `ClientApi`를 구현합니다. 데모 여부는 항상 `false`이며, 인증·문의는 같은 출처의 `/api` 경로로, 출석·식단·운동은 Supabase 브라우저 클라이언트와 RLS로 처리합니다. 생성 시 외부 요청은 없고, 기능을 호출할 때 연결합니다.

```tsx
const api = createRealClientApi({
  // 가입 직후와 비밀번호 복구 직후, 일회성 코드 안내 화면에 전달합니다.
  onRecoveryCode: (code) => setRecoveryCode(code),
  // Turnstile을 운영 환경에 연결한 경우 현재 위젯 토큰을 전달합니다.
  turnstileToken: () => currentTurnstileToken,
});
```

복구 코드 안내 화면은 T08 호스트 UI에서 연결해야 합니다. 코드는 로그·분석·URL·localStorage에 넣지 않고, 사용자가 저장을 확인하면 화면 상태에서 지웁니다. `recover({ nickname, recoveryCode, password })`는 기존 코드를 교체하므로 새 코드도 같은 콜백으로 표시합니다.

Supabase 브라우저 클라이언트에는 `NEXT_PUBLIC_SUPABASE_URL`과 `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` 또는 `NEXT_PUBLIC_SUPABASE_ANON_KEY`만 사용합니다. 서비스 역할 키는 이 모듈에 전달하지 않습니다. SSR 인증 쿠키는 `@supabase/ssr` 서버·브라우저 클라이언트가 공유해야 하며, 트레이너 전용 세션과는 별개입니다.

## 답변 도착 알림

```ts
const unsubscribe = await api.subscribeToInquiryUpdates((summary) => {
  // 목록과 NPC의 답변 도착·업데이트·철회 후 검토 상태를 갱신합니다.
  updateInquiryStatus(summary);
});
// 화면 해제 또는 로그아웃 시 호출합니다.
unsubscribe();
```

구독 대상은 본인만 읽을 수 있는 `inquiry_notifications` 상태 테이블입니다. 문의·답변 본문은 구독하거나 직접 SELECT하지 않습니다. 답변 내용은 계속 `inquiries.open({ code, pin })`으로 열어야 합니다. 운영 Supabase에서 이 상태 테이블의 Realtime 발행을 활성화해야 합니다. `subscribeToAnswers`는 이 중 답변 완료만 받는 호환용 함수입니다.

가입은 사용자가 직접 확인한 `age14Confirmed: true`가 필요합니다. 하니램봇 외부 AI 처리 여부 `aiConsent`는 문의 입력값 그대로 서버에 전달하며, 이 어댑터에서 동의 값을 자동으로 채우지 않습니다.

## 검증과 경계

- `tests/unit/t05-client.test.ts`: PIN 전달·잠금 오류, 복구 코드, RLS 사용자 범위와 필드 변환, 체험 중복 저장, 출석 재시도, 서버 성장 집계, 비로그인 거부를 목으로 검증합니다.
- `tests/e2e/t05-console.spec.ts`: 담당자 로그인 → PIN 열람 → 루틴표 답변과 관리자 접근 거부 화면을 API 목으로 검증합니다.
- 트레이너 화면은 `/trainer`, 텔레그램 열람 주소는 `/trainer/inquiries/[code]`입니다. 텔레그램 SDK가 제공한 `initData`를 서버에 보내고, 서버 세션이 확인된 후에만 목록·PIN 화면을 표시합니다.
- 식단·루틴 초안은 메모리에서만 유지하며 문의 전환·로그아웃·답변 등록 후 삭제합니다. PIN은 열람 요청 직후 지웁니다.
- 운영 연결과 실제 텔레그램 발송은 별도 승인·설정 단계입니다. 테스트는 외부 메시지를 발송하지 않습니다.

쿠키 클라이언트 구성과 상태 구독은 [Supabase SSR 공식 문서](https://supabase.com/docs/guides/auth/server-side/creating-a-client), [Realtime Postgres Changes 공식 문서](https://supabase.com/docs/guides/realtime/postgres-changes)를 기준으로 했습니다.

# T05 서버 연결·검증 메모

`app/api/[...segments]/route.ts`는 Node 런타임에서 서버 라우터를 호출한다. 인증된 방문자 조회는 Supabase `getUser()`로 검증하고, 상태 변경에는 `APP_URL`과 같은 Origin을 요구한다. 트레이너는 별도 HttpOnly 1시간 세션을 사용한다.

## 환경변수 이름

값은 `.env.local` 또는 배포 플랫폼의 비공개 환경변수로만 설정한다.

| 이름 | 용도 |
|---|---|
| NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY | 브라우저 RLS 클라이언트 |
| SUPABASE_SERVICE_ROLE_KEY | 서버 관리 작업만 |
| AUTH_EMAIL_DOMAIN | 합성 이메일 도메인. 실제 메일 발송 없음 |
| APP_URL | 정확한 앱 origin. Telegram Mini App은 HTTPS |
| INQUIRY_ENC_KEY / INQUIRY_ENC_KEY_ID | 32바이트 암호화 키(hex/base64)와 버전(기본 v1) |
| RATE_LIMIT_SECRET | IP·닉네임 rate-limit 키 HMAC |
| TELEGRAM_BOT_TOKEN / TELEGRAM_WEBHOOK_SECRET | 봇 및 웹훅 검증 |
| TELEGRAM_DELIVERY_ENABLED | 기본 비활성. G4 승인 전 `true` 설정 금지 |
| CRON_SECRET | outbox/reminders/bot 크론 Bearer 인증 |
| TURNSTILE_SECRET_KEY / NEXT_PUBLIC_TURNSTILE_SITE_KEY | 둘 다 없으면 개발 모드 비활성, 한쪽만 있으면 가입 차단 |
| BOT_API_TOKENS | 토큰 ID·SHA-256 해시·스코프 목록. 원문 토큰은 브리지에만 보관 |

봇 토큰 목록의 각 항목 구조는 `{id,hash,scopes:["bot:jobs"]}`이다. 원문은 32자 이상 난수 base64url로 만들고, 서버에는 SHA-256 해시를 보관한다. 회전 시 새 해시를 먼저 추가하고 브리지 변경 후 이전 해시를 제거한다.

## 운영 연결 순서

1. 사용자 Supabase 로그인·프로젝트 확인 후 마이그레이션을 파일명 순서로 적용하고 seed를 적용한다. 로컬 검증은 PGlite이며 원격 프로젝트는 아직 연결되지 않았다. Vercel 프로젝트의 함수 런타임은 **Node 24.x**로 고정한 뒤 빌드·배포한다(Argon2 내장 API에 Node 24.7 이상 필요). `@electric-sql/pglite`는 devDependency이며 테스트에서만 import하고 런타임 번들에 넣지 않는다.
2. 합성 이메일 계정은 Admin API `email_confirm:true`로 만든다. SMTP·메일 인증을 호출하지 않는다. 가입 성공 시 12자리 복구 코드를 한 번 제공하며 호스트 UI가 복구 코드 콜백으로 저장 안내를 표시해야 한다.
3. `trainer_recipients`에 실제 담당자만 등록한다. 담당자 웹 로그인 암호는 `hashSecret`으로 만든 Argon2id 해시만 넣는다. 등록 코드는 24자 이상 난수를 생성한 뒤 SHA-256 해시와 만료 시간을 `trainer_registration_codes`에 저장하고 1회 링크로 전달한다. 개발 seed에는 담당자·비밀번호·채팅 ID가 없다.
4. Realtime publication에는 `inquiry_notifications`만 포함한다. `inquiries`, `inquiry_replies`, `bot_jobs`, 수신자·세션·아웃박스 테이블은 공개하지 않는다.
5. 크론은 서버 Bearer로 `/api/cron/outbox`, `/api/cron/reminders`, `/api/cron/bot`을 호출한다. outbox는 2분 lease와 fencing 토큰을 사용하며, 재시도는 최대 6회·지수 backoff, PIN 암호문 TTL은 24시간이다. 발송 성공/TTL 만료/최대 실패 시 payload를 지운다.
6. 텔레그램 승인 G4 후에만 발송 플래그와 webhook을 연결한다. 등록·알림은 private chat와 Telegram user ID의 일치를 요구한다. `/start reg_…`·`/status` 응답도 아웃박스로 전달한다.
7. D10 브리지 실연결은 별도 승인 후 한다. 첫 운영 설정 `autoPublish=false`는 관리자 승인 모드다. 서비스에 별도 LLM SDK/API 호출은 없다.
8. T01의 `web/content/exercises/*.json`을 통합하고 API 빌드 추적 파일에 해당 JSON이 포함되는지 확인한다. `research/out/exercises`는 별도 브랜치의 로컬 개발 fallback이며 프로젝트 밖 파일은 기본 Next 배포 추적에 포함되지 않으므로 운영에서 의존하지 않는다. 서버는 두 운동 폴더로 파일 접근을 한정한다.

Telegram API에는 발송 멱등 키가 없으므로 네트워크 단절이 ‘전달 성공 후 응답 유실’에 발생하면 드물게 알림이 중복될 수 있다. DB lease는 동시 발송을 막지만 외부 전송의 exactly-once를 보장하지는 않는다. 알림에는 문의 본문이 없다.

## 검증 경계

테스트는 임의 키·가짜 토큰·PGlite·목 Supabase/Telegram만 사용한다. 로컬 환경 파일은 테스트에 로드하지 않는다. 실제 Supabase 인증 쿠키·Realtime·웹훅 수신·텔레그램 실발송·원격 cron 설정은 연결 후 별도로 확인해야 한다. TOTP와 관리자 담당 재배정은 권장 후속 범위이며 현재 웹 로그인은 비밀번호·rate limit·HttpOnly 세션을 제공한다.

## 근거

- [Telegram Mini Apps HMAC 검증](https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app)
- [Telegram Bot API webhook secret](https://core.telegram.org/bots/api#setwebhook)
- [Supabase SSR createServerClient](https://supabase.github.io/ssr/functions/createServerClient.html)
- [Node crypto Argon2](https://nodejs.org/api/crypto.html#cryptoargon2algorithm-parameters-callback)

제품의 수치·안전 게이트는 D10/D6/D9의 구현 규칙이며 의료 적합성 보증을 의미하지 않는다.

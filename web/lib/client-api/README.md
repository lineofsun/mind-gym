# 로컬 체험 API

`index.ts`가 화면과 저장소 사이의 공통 계약입니다. `createMockClientApi({ storage?, latencyMs?, now?, demoReplies?, bridgeStatus?, bridgeHeartbeatAt? })`로 생성하며, 브라우저에서는 localStorage, Node에서는 인스턴스별 메모리 저장소를 기본으로 사용합니다. 서버 어댑터를 구현할 때 `ClientApi`를 유지하고 `demo`를 `false`로 설정할 수 있습니다.

현재 동작은 모두 로컬 체험입니다. 브라우저 저장소는 사용자에게 보이므로 실제 인증·권한 관리나 민감한 상담 보관에 사용할 수 없습니다. 비밀번호와 PIN은 무작위 16바이트 salt를 사용한 PBKDF2-SHA-256 120,000회 결과로 저장합니다. 상담 내용은 브라우저에 평문으로 남으며 실제 서버의 암호화·RLS·텔레그램 전송은 후속 어댑터의 책임입니다.

## 인증과 저장

- 새 저장소 키: `mind-gym.demo.client.v1`. 이전 `mind-gym.demo.accounts.v1`은 새 키가 없을 때 읽어서 계정을 이어받고 원본을 보존합니다.
- 가입·로그인은 세션을 저장하며 `auth.session()`으로 복구합니다. 로그아웃 저장에 실패하면 기존 세션을 유지합니다.
- 신규 화면은 만 14세 이상 확인 후 `ageConfirmed: true`를 전달합니다. 목업은 명시적인 `false`를 거절합니다. 이전 호출의 필드 생략은 목업 호환을 위해 허용하지만 이를 동의한 것으로 기록하지 않습니다. 실제 서버 가입은 연령 확인을 반드시 검증해야 합니다. 생년월일은 이 계약으로 수집하지 않습니다.
- API 인스턴스는 인증·세션 확인 또는 최초 기록 호출에서 확인한 계정에 연결됩니다. 다른 창이 계정을 바꾸면 기존 인스턴스의 기록 조회·저장·로그아웃은 `UNAUTHENTICATED`로 거절합니다. `auth.session()`을 명시적으로 다시 호출하면 반환된 방문자와 연결되므로, 화면도 그 결과의 닉네임·계정으로 함께 갱신해야 합니다. 가입·로그인도 성공 시 연결 계정을 바꿉니다.
- 같은 저장소 객체를 사용하는 API 인스턴스들의 호출을 순서대로 처리합니다. 변경은 분리된 초안에서 수행하고 `setItem` 성공 후 완료됩니다. 서로 다른 브라우저 탭의 쓰기 잠금은 제공하지 않습니다.
- 잘못된 저장 데이터는 `STORAGE_READ`, 저장 공간 부족 등 쓰기 실패는 `STORAGE_WRITE`로 반환하며 기존 데이터를 덮어쓰지 않습니다.
- `api.failNext("diet.add")`는 해당 작업의 다음 요청만 실패시킵니다. 인자를 생략하면 다음 요청을 실패시킵니다. 기본 지연은 140ms이며 테스트에서 `latencyMs: 0`을 사용합니다.

## 기록과 성장

- 날짜는 KST 기준 `YYYY-MM-DD`, 월은 `YYYY-MM`입니다. `getKstDate()`는 오늘 날짜를 반환합니다. 미래 날짜 기록은 거절하며 출석은 당일에만 가능합니다.
- 식단과 운동의 `list(date?)`는 날짜 생략 시 본인 전체 기록을 반환합니다. `dailyTotals`는 물을 포함합니다. `weeklyVolume`은 전달한 시작일부터 7일, 생략하면 이번 주 월요일부터 계산합니다.
- PR은 저장한 3대 운동 세트 중 가장 큰 실제 무게이며 동률이면 반복 수를 비교합니다. 추정 1RM은 계산하지 않습니다.
- 출석 10점, 운동 기록 5점, 체험 3점, 식단 기록은 하루 한 번 2점입니다. 실제 저장 시점의 KST 하루 상한은 30점이며 수정·삭제로 포인트를 다시 지급하지 않습니다.
- 체험 저장은 `sourceEventId`를 전달하면 중복 기록과 보상을 막습니다. `growth.awardExperience({ id })`에도 같은 ID를 사용합니다.
- 레벨은 100점마다 올라가며 900점에서 레벨 10입니다. 레벨 10의 `nextLevelAt`은 `null`입니다.

## 문의와 하니램봇

- `inquiries.create`와 `mine`은 요약만 반환합니다. `open({ code, pin })`은 본인 문의에 한해 내용·답변·선택 메타·첨부를 반환합니다.
- PIN은 숫자 4~6자리이며 앞자리 0을 보존합니다. 실패 5회 시 15분 잠그며 실패 횟수와 잠금을 저장소에 함께 기록합니다. 오류의 `attemptsRemaining`, `lockedUntil`로 화면을 구성합니다.
- 하니램봇 접수에는 최상위 `aiConsent`의 명시적인 선택이 필요합니다. `true`는 외부 AI 처리 동의 경로, `false`는 관리자 직접 답변 경로입니다. 생략은 거절하며, 기존 D7 저장 문의에 필드가 없으면 `false`로 읽습니다. 과거 요청에 동의를 소급해서 부여하지 않습니다.
- 하니램봇은 `trainerId: "ai_honeyram"`으로 접수합니다. `ai_honeyram_holo`도 같은 ID로 정규화합니다. 한도는 사용자별 KST 하루 2건·미답변 최대 3건이며, 사람 답변 선택과 AI 답변 선택, 두 NPC가 한도를 공유합니다. 일반 문의 한도는 별도로 KST 하루 5건입니다. 철회·검토·작성·대기 상태는 모두 미답변으로 집계하며, 공개된 `answered` 또는 `updated` 답변만 한도를 비웁니다.
- 식단·루틴 요청은 `requestType`, 운동 가능 일수, 하루 가능 시간(1~1,440분), 식습관, 식이 제한·알레르기 등의 메타에 저장합니다. 목록은 담당자·접수 시각·상태만으로 한도를 표시할 수 있고 상세 메타는 PIN 열람 후 제공합니다.
- 기본 수신자는 `trainer_free`입니다. 통증·부상은 선택한 수신자와 관계없이 프리웨이트 담당자에게 접수하며 `aiConsent: false`로 고정합니다. 다른 사람 트레이너에게 `aiConsent: true`로 접수하면 거절합니다. 유산소는 기본 프리웨이트 담당자를 사용하되 명시적인 하니램봇 수신자를 유지합니다.

## D10 비동기 답변 상태

- `inquiries.availability()`는 `status`(online/delayed/offline), `lastHeartbeatAt`, 현재 방문자의 AI 대기·작성 요청 수 `queueDepth`, `autoPublish`, `demo`를 반환합니다. 전역 큐·다른 방문자 정보는 노출하지 않습니다. 기본은 offline, 첫 주 정책에 맞춰 `autoPublish: false`입니다.
- `bridgeStatus`는 테스트용 온라인·지연 상태입니다. `bridgeHeartbeatAt`을 생략하면 인스턴스 생성 시각을 사용하며 5분 이후 오프라인이 됩니다. 실제 하트비트 전송·폴링은 없습니다. 미래·잘못된 하트비트는 온라인으로 표시하지 않습니다.
- 기본 AI 요청은 오프라인·지연이면 `queued`, 온라인 시연이면 `writing`, 사람 답변 요청은 `received`입니다. 시간이 지나도 답변을 자동 생성하지 않습니다. `demoReplies: false`는 모든 문의를 이 대기 상태로 두며, 기본 일반 문의만 정적 시연 답변을 제공합니다.
- `demoReplies: true`는 테스트용으로 이미 검토 완료된 정적 시연 답변을 제공합니다. 동의한 하니램봇 문의는 `answerSource: ai`, 사람 경로는 `human`으로 표시하지만 실제 AI나 트레이너가 작성한 답변은 아닙니다. `demo: true`와 본문의 시연 안내를 반드시 표시해야 합니다. 검토자 이름도 `시연 관리자`이며 실존 인물을 뜻하지 않습니다.
- 공개 상태는 received/queued/writing/reviewing/answered/updated/needs_human/revoked입니다. 요약에는 `answerSource`, `answeredAt`, `answerVersion`, `reviewStatus`(unreviewed/reviewed/edited/retracted), `reviewerName`을 포함할 수 있습니다. 엔진·모델명, 질문 본문, PIN, 첨부는 목록에 포함하지 않습니다.
- `open`은 `answered`·`updated`의 공개 답변만 반환합니다. 철회·검토 중에는 저장된 본문·첨부가 남아 있어도 응답에서 제외합니다. AI 답변의 `disclaimer`는 작성자가 넣은 값을 믿지 않고 어댑터가 고정 문구를 제공합니다. 관리자 수정 v2와 철회는 저장소 fixture로 검증하며 목업에 관리자 권한 API를 추가하지 않았습니다.
- `InquiryDetail.attachments`는 식단 표 또는 루틴 표의 선택 슬롯입니다. 기본 시연 답변에는 첨부가 없습니다. 답변 콘텐츠의 서버 JSON 스키마·운동 ID·칼로리·위험 신호 검사, 승인/수정/철회 권한, 사람 우선 처리, 외부 처리 동의 증빙과 연락처 마스킹, 암호화, 감사 기록은 T05 서버 책임입니다. 이 목업은 외부 요청·실제 AI·브리지·텔레그램 호출을 하지 않습니다.

검증 명령: `pnpm exec vitest run tests/unit/t08-client-api.test.ts`.

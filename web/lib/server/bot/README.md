# T05 ↔ T11 브리지 계약 (1.0)

브리지는 `bot:jobs` 스코프를 가진 Bearer 토큰을 사용한다. 원문 토큰을 URL·로그·작업 프롬프트에 넣지 않는다. 서버는 모든 봇 호출의 작업 종류·토큰 ID·성공 여부만 감사 기록에 남긴다.

| 경로 | 요청 | 응답 |
|---|---|---|
| GET `/api/bot/jobs?max=2&engine=agy` | engine = agy/codex/claude, max = 1~2 | `{jobs:[{id,engine,stage,leaseToken,leaseUntil,guideVersion,answerSchemaVersion,payload}]}` |
| POST `/api/bot/jobs/:id/answer` | `{leaseToken,engine,model,guideVersion,answer,risk?}` | `{status:"held"}` 또는 `{status:"published"}` |
| POST `/api/bot/jobs/:id/fail` | `{leaseToken,engine,reason,transient?}` | `{status:"queued"}` 또는 `{status:"needs_human"}` |
| POST `/api/bot/heartbeat` | 상태 본문은 선택 사항. 신원은 토큰 ID로 결정 | `{bridge:"online",server_time,offline_after_seconds:300}` |

클레임 페이로드는 `{category,content,meta,level,guideVersion,schemaVersion}`이다. `meta.requestType`에 `diet_plan`/`routine_plan`이 들어간다. **recipient/trainerId·문의번호·방문자 ID·닉네임·PIN은 포함하지 않는다.** 서버가 Hani/홀로그램의 동의된 설계 요청만 큐에 넣으며, 브리지도 category=pain을 거절한다. 클라이언트 정규화에서 recipient 필드를 필수로 요구하면 정상 작업을 읽을 수 없다.

`leaseToken`은 매 클레임마다 달라지는 UUID다. answer/fail에 받은 값을 그대로 보내야 하며, 같은 stage의 재시도라도 이전 토큰을 재사용하면 409다. `leaseUntil`은 ISO8601이고 서버 시각을 기준으로 한다. 실패 보고에는 `model`, `detail`, 원문 오류 메시지를 보내지 않는다.

허용 실패 코드는 `timeout`, `network`, `network_error`, `dispatch`, `dispatch_failed`, `engine_error`, `quota`, `invalid_output`, `cancelled`이다. `transient:true`는 network/dispatch 계열에서만 같은 stage 1회 재시도를 뜻한다. 브리지 내부의 `transient` 분류는 `network_error + transient:true` 등으로 변환하고, 정리·shutdown은 `cancelled`로 변환한다. 엔진 전환은 서버가 정하며 브리지는 다음 폴링에서 현재 stage를 받는다.

모델 계약은 agy=`gemini-3.8-flash-high`, codex=`gpt-6-astra`, claude=`claude-sonnet-5-5`이며 현재 guideVersion/answerSchemaVersion은 `1.0`이다. `answer`는 `web/content/bot/answer-schema.json`을 따른다. 식단은 원래 선택 입력의 몸무게·열량·단백질 합계와 TDEE 근거를 검증하고, 루틴 운동에는 `rir`·`superset`도 필요하다. 필드가 잘못된 초안도 암호화하여 held로 저장하며 관리자 수정 전 게시하지 않는다.

첫 운영 기본값은 `autoPublish=false`다. 봇 응답이 held여도 제출은 성공한 것으로 처리한다. 409는 리스·stage·가이드/모델 불일치이므로 이전 결과를 반복 제출하지 않는다. 전체 오류 응답은 `{error:{code,message}}`이며 민감한 원문을 포함하지 않는다.

실서비스 연결 전에는 **T11 목 서버의 응답 모양과 실패 코드가 이 계약을 그대로 따르는지** 확인한다. 웹 앱의 안전 검증은 구조·수치·키워드 검사이며 의료적 의미 전체의 정확성을 보증하지 않으므로, 첫 운영 관리자 승인 모드를 유지한다.

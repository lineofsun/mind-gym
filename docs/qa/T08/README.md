# T08 기능 UI 통합 검증

> D10 구현과 최종 브라우저 검증 완료. 목업 API 계약은 `e1f5c30a84390e77134d6b40573131453f72b2c8`로 먼저 분리 커밋했다.

## 결과 범위

T01b HUD 위에 출석·식단·운동·성장·문의·기구 정보를 연결하고 기존 인증을 `ClientApi` 목업으로 통합했다. 모든 기록과 문의는 이 브라우저의 localStorage에만 저장한다. 실제 서버·DB·텔레그램·모델 서비스 호출은 구현하지 않았다.

사용자 D10 결정(`msg_b6abaf934fa3`, `ADR-005-honeyram-ai-auto-answer-d10.md`)에 따라 최초 T08의 실시간 채팅·스트리밍 요구를 **별도 동의를 받는 비동기 AI 설계 요청과 사람 답변 선택**으로 대체했다. 화면은 `AI GUIDE`/`HOLO`, 정적 투어·FAQ, 추천 루틴 44종, 식단·루틴 설계 요청, PIN 열람을 제공한다. `ai.chatStream`은 없으며 실제 답변 엔진과 대기열은 T05/T11이 연결한다. D7의 사람 답변 전용·AI 표기 금지 정책은 D10으로 대체되었다.

## 검증 상태

| 검사 | 결과 | 증거 |
| --- | --- | --- |
| lint | 오류·경고 0, exit 0 | `lint.txt` |
| typecheck | exit 0 | `typecheck.txt` |
| 단위 테스트 | 7파일·75개 통과 | `unit.txt` |
| production build | 정적 페이지 8개 생성, exit 0 | `build.txt` |
| 콘텐츠 검증 | 운동46·루틴44·포즈12 | `content-validate.txt` |
| 브라우저 E2E | 전체 40개 중 24개 통과·중복 16개 제외, 실패 0 | `e2e-final.txt` |
| axe | 기능 36개·정책 8개 화면, 전체 위반 0 | `qa-summary.json`, 개별 `-axe.json` |

실행은 `pnpm -C web lint`, `typecheck`, `test`, `content:validate`, `build`로 모두 exit 0을 확인했다. 최종 E2E 명령은 `pnpm -C web test:e2e`이며 worker 1개로 전체 테스트를 실행했다. T08의 12개와 T01b 화면폭 행렬 4개는 desktop 프로젝트 안에서 375·768·1024·1440px을 직접 검사하므로 mobile 프로젝트의 같은 16개는 중복 방지를 위해 건너뛴다. 기존 키보드/터치 영역·WebGL/동작 줄이기 검사는 두 프로젝트에서 실행한다.

최종 빌드 중 받은 공유 PC 메모리 규칙에 따라 `%LOCALAPPDATA%/MIND_GYM/heavy.lock`을 확보해 빌드·E2E를 마쳤으며, 단위 테스트도 `pnpm -C web test --no-file-parallelism --maxWorkers=1`로 다시 실행했다. 모든 검사를 마친 뒤 소유한 잠금을 해제하고 개발 서버 3100번 포트가 닫힌 것을 확인했다.

초기 병렬 검사에서 공유 PC 부하로 테스트 worker 시작/실행 제한을 초과했고, 데스크톱 배지 접근성 오류도 발견했다. 표시 오류를 수정하고 브라우저 검사와 전체 단위·빌드 검사를 순차 실행한 최종 결과가 위 로그다. axe 9회를 포함한 T08 화면폭별 테스트의 전체 제한은 240초이며 개별 동작 제한은 15초다.

## 화면 증거

각 화면은 375·768·1024·1440px × 1000px에서 캡처하며 같은 이름의 `-axe.json`을 보관한다. 아래 이름 뒤에 `-{폭}.png`를 붙인다.

| 파일 접두어 | 확인한 내용 |
| --- | --- |
| attendance | 자동 출석, 월간 달력, 연속 출석·주간 현황 |
| diet | 음식 추가·수정, 물 추가·삭제, 하루 합계 |
| workout | 세트·반복·무게·시간 입력, 저장 기록·주간 볼륨 |
| inquiry | 잘못된 PIN 거절 후 올바른 PIN으로 내용·답변 열람 |
| growth | 실제 저장 내역에 따른 레벨·누적/일일 포인트 |
| equipment | 연구 데이터 사용법·근육 위치, 출처, 시연/체험 자리 |
| honeyram | AI GUIDE, 브리지 상태·설계 요청과 정적 안내 메뉴 |
| routine | 입문 우선 추천 루틴 상세와 위치 안내 버튼 |
| design-request | 홀로그램에서 연결한 설계 요청, 한도·선택 정보·AI 처리 동의 |

`policies/`에는 4폭의 `/privacy`·`/terms` 전체 페이지 캡처와 axe 결과를 별도로 보관한다. 개인정보·국외 이전·보유 기간은 실제 운영 전 확정해야 할 골격임을 화면에 명시했다. 운영 문의처는 사용자가 지정한 `lineofsun.root@gmail.com`이다.

`onboarding/entry-{폭}.png` 4장은 만14세 확인이 기본 미선택인 가입 카드다. 기존 T01b E2E에는 코디네이터 승인(`msg_60acab921223`의 응답)에 따라 이 확인란을 체크하는 한 줄만 추가했다. 전체 E2E가 다시 생성한 기존 QA 파일은 사전 백업과 SHA-256 대조로 원래 상태로 복원했다(`legacy-qa-preserved.json`: 원본 68개 검증, 변경 20개 복원).

375px은 하단 탭바와 25/60/95% 높이의 스크롤 가능한 바텀시트, 768·1024px은 좌측 패널, 1440px은 비모달 패널을 사용한다. 기구 패널은 1440px에서 우측에 열린다. 스크린샷은 시트 내부의 전체 문서를 펼친 이미지가 아니라 실제 뷰포트다.

Computer use 스킬을 확인했으며 T08 화면 검증에는 Playwright로 실제 Chromium을 조작하고 생성 이미지를 직접 열어 검토했다. 최종 하니램봇 375px은 기본 60% 시트에서 주요 버튼 5개가 모두 보인다. 기구 1440px, 개인정보 375px, 가입 카드 375px도 육안 검토했다. 사용자 추가 요청에 따른 Chrome DevTools MCP 설치는 개발 환경 작업으로 별도 완료했으며, 열린 Chrome 연결에는 원격 디버깅 활성화가 남아 있다.

## 기능 경계와 회귀 검사

- 가입→자동 출석→식단 CRUD→운동 저장→문의 접수→PIN 오류/성공→기구/루틴 위치 안내→홀로그램 설계 요청→새로고침 후 기록 복원 흐름.
- 별도 E2E에서 PIN 5회 실패와 새로고침 후 15분 잠금 유지.
- 만14세 확인을 체크하지 않으면 가입 차단. 외부 AI 동의 미체크 시 AI 접수 차단, 사람 직접 답변 선택 시 `aiConsent:false`로 정상 접수.
- 브리지 기본 오프라인·첫 주 전건 승인(`autoPublish:false`) 상태. UI는 주황 대기열을 표시하고 실제 외부 AI 요청을 보내지 않는다.
- PIN 열람 후 AI 작성·시각·관리자 검토 배지와 어댑터 면책을 표시한다. 테스트용 v2 수정·철회 데이터를 통해 업데이트 표시와 이전 본문·첨부 숨김을 검증한다.
- API 단위 검사: KST 날짜, 본인 기록, 저장 실패 롤백, 일일 성장 상한, 중복 이벤트, PIN 실패·잠금, 하니램봇 하루 2건·미답변 최대 3건, 통증 문의 담당자, 선택 메타 보존.
- 다른 창에서 계정을 바꾸면 기존 API 인스턴스의 조회·변경·로그아웃이 거절된다. `auth.session()` 또는 명시적인 로그인으로 새 세션을 확인해야 한다.
- 날짜 변경 시 이전 날짜 데이터와 늦은 응답을 숨기며, 실패 후 재조회로 복구한다.
- 요가·포징 체험 제안처럼 목록에 없는 운동 ID도 수정 시 원래 ID·이름·출처·이벤트 ID를 유지한다. 세트가 없는 기록에도 유효한 첫 세트를 추가할 수 있다.
- 1440px 문의 배지의 보이는 숫자를 접근 가능한 버튼 이름에도 포함해 axe 이름 불일치를 수정했다. 기구 탭은 좁은 패널에서도 단어가 갈라지지 않도록 조정했다.

## 콘텐츠 동기화

`pnpm -C web content:sync`는 원본을 전부 zod로 검증한 뒤 복사한다. 운동 46개·루틴 44개·포즈 12개 및 메타 3개, 운동 출처 27개·포즈 출처 18개를 읽고 생성 인덱스 3개를 포함해 108개 파일을 관리한다. C02 완료 후 재동기화와 연속 실행에서 **written 0 / unchanged 108 / removed 0**을 확인했다(`content-sync-c02-final.txt`, `content-sync-idempotency.txt`).

객체의 알 수 없는 필드와 깊은 `biomechanics` 필드를 보존한다. 중복 ID, 끊어진 운동/출처 참조, 잘못된 데이터, 원본과 출력 경로 중첩은 쓰기 전에 거절한다. `_sources.json`, `_routines.json`은 일반 운동·포즈로 세지 않는다. `content:validate`는 같은 로더의 읽기 전용 `--check` 모드다. Node 24에서 직접 실행하며 ESM 자동 감지 경고가 나지만 검증 실패는 아니다.

## 후속 통합 계약

- `HudShell`은 `api: ClientApi`, `nickname`, `onLogout`을 받는다. 랜딩의 `MockAuthClient` 생성부를 실제 어댑터 팩토리로 교체하면 된다. API 오류는 `ClientApiError`로 변환해야 PIN의 `attemptsRemaining`/`lockedUntil` 정보가 화면에 표시된다.
- `renderWorld`에는 안정적인 React 컴포넌트를 전달한다. `HudWorldActions.onEquipmentSelect(exerciseId)`는 기구 패널, `onTrainerSelect(trainerId)`는 담당자/하니램봇 패널, `onExperienceComplete(WorkoutInput)`은 저장 확인 제안을 연다. `children`으로 월드를 주입할 수도 있다.
- 위치 안내는 `onNavigateToEquipment(exerciseId)` 콜백과 `mind-gym:navigate-to-equipment` CustomEvent(`detail: { exerciseId }`)를 발생시킨다. 실제 길찾기는 T02 연결 지점이다.
- 시연/체험은 `data-machine-sim-slot="demo"|"experience"` 자리다. 실제 `MachineSim`, 애니메이션, 캐릭터 모프는 T09/T06/T07 통합 대상이다.
- 관리자의 `InquiryDetail.attachments`로 식단표·루틴표를 표시한다. 하니램봇 기본 목업은 답변 대기이며, 일반 문의에만 명시적인 체험 답변을 제공한다. 첨부 표와 위치 안내는 주입된 테스트 답변으로 검사한다.
- `inquiries.availability()`는 브리지 상태·본인 대기 건수·하트비트·게시 정책을 반환한다. 실제 어댑터는 서버 상태로 교체해야 한다. `aiConsent`와 답변 출처·버전·검토 상태도 API 계약에 포함한다.
- T05 소유 `web/content/bot/answer-schema.json`은 현재 공유 main에 없어 클라이언트 `DietCard`/`RoutineCard` 목업 계약을 사용한다. 실제 서버 JSON은 T05 어댑터에서 이 카드 형태로 변환하거나 함께 맞춰야 한다.
- 가입 UI는 만14세 이상 확인을 필수로 받고 `ageConfirmed:true`를 전달한다. 목업 API는 명시적인 false를 거절하지만 기존 호출의 생략은 호환을 위해 허용한다. 실서비스 서버의 필수 검증·동의 증빙은 T05에서 연결해야 한다.
- 원격 답변 구독/폴링은 T05에서 연결한다. HUD 배지는 현재 답변 완료 건수이고 패널 내부 열람 표시는 해당 마운트 동안 유지된다. 서비스 연결 시 고정된 체험 문구도 실제 상태와 연결해야 한다.

로컬 문의 내용은 평문이며 PIN과 계정 구분은 서버의 보안 경계가 아니다. 비밀번호/PIN은 salt를 포함한 PBKDF2 결과를 저장한다. 같은 저장소 객체의 요청은 직렬 처리하지만 서로 다른 탭의 동일 계정 동시 쓰기를 잠그지는 않는다. 실제 인증·권한·암호화·관리자 전달은 T05의 책임이다.

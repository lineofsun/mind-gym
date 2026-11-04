# T08b — 실제 API 연결·NPC 브리지·수준별 콘텐츠

2026-11-04, 공유 main. Task task_4a1a46479293 / Dispatch ctx_f858e8859abf.

## 결과

NPC 브리지, D9 수준별 처방과 초급 안전 검증, 실제 ClientApi 선택 및 계정 복구 화면을 완료했다. V1 통합 main(9e5d341)의 월드·시뮬레이션 배선을 유지했다. 기본은 목업이며 NEXT_PUBLIC_API_MODE=live일 때 실제 어댑터를 지연 생성한다. 다른 값이나 실제 어댑터 오류를 목업으로 우회하지 않는다.

그래픽 기본값·로딩·간편 보기는 코디네이터 결정 msg_8cd3273b1b8b로 V1에 이관했다. 이관 전 작성분은 20c33c1로 전달했고 이후 실제 월드 배선·렌더러·기구 시연/체험 구현을 변경하지 않았다. 마감은 코디네이터 답변 msg_055259625bf7로 16:20 KST로 연장됐다.

## 최종 검증

| 검사 | 결과 | 증거 |
| --- | --- | --- |
| frozen install | 통과 | install.txt |
| 전체 ESLint | 경고0, exit0 | lint.txt |
| 전체 typecheck | exit0 | typecheck.txt |
| 전체 단위 테스트 | 32파일, 362개 통과 | unit.txt |
| 프로덕션 build | exit0 | build.txt |
| 통합 콘텐츠 검증 | 운동46·루틴44·포즈12, stale0; 배치11구역·177기구; sim31/31 통과 | content-final.txt |
| 콘텐츠 동기화 멱등성 | written0 / unchanged108 / removed0 | content-sync-idempotency.txt |
| NPC·D9·간편 보기 E2E | 초기7개 흐름 검증 완료 | e2e.txt, e2e-webgl-recheck.txt |
| 실제 어댑터 복구 E2E | 375px HTTP fixture2개 통과 | e2e-live.txt |
| 최종 목업 입장 회귀 | 가입→자동 출석→문의, WebGL 미지원1개 재검증 통과 | e2e-webgl-recheck.txt |
| 접근성 | 화면11개, axe 전체 위반0 | *-axe.json |

첫 E2E 실행에서 WebGL 사례가 만료되는 출석 알림 문구를 찾다가 실패했다(6/7). 지속되는 출석 달력으로 단언을 수정했고, 최종 연결 코드에서도 해당 사례가 통과했다. 첫 빌드의 신규 구독 테스트 타입 추론 오류를 고친 뒤 최종 빌드·typecheck·전체 단위 검사가 통과했다. 실패를 감추기 위한 기능 변경이나 테스트 제외는 하지 않았다.

최종 중앙 검사의 설치·build·전체 unit·lint/typecheck·E2E는 단계별로 공용 heavy.lock을 CreateNew+DeleteOnClose로 획득하고 종료 시 해제했다. E2E는 worker1, 개발 서버3100번을 사용했고 종료 후 리스너가 없음을 확인했다. 기존 T01b/T08 증거는 덮어쓰지 않았다.

## 구현과 검증 범위

- mindgym:npc-action 이벤트를 검증해 기존 문의·AI GUIDE·사람 트레이너 패널을 연다. 문의 category·trainer·초안, 하니램봇 FAQ/루틴/안내 및 선택적 홀로그램 출처를 처리한다. 이벤트로 PIN·AI 동의·답변을 주입하지 않는다. 클래스 액션은 요가 담당자와 시간 안내를 열며 실제 알림 예약을 약속하지 않는다.
- 처방5필드 LevelValue와 루틴 level 배열을 지원한다. 사용자 수준→가까운 낮은 수준→명시적 스칼라 대체값으로 해석하고, 미지정/입문 경력은 초급으로 표시한다. 없는 처방을 상위 수준에서 가져오지 않는다.
- 초급/입문3대 운동의 RIR·휴식·데드리프트 반복 한계를 lint한다. ADR-004 주기화를 유지하며 하체 특화 루틴3주차 머신 고립9항목만 초급RIR2/중급RIR1로 바꿨다. 나머지 주차·복합 운동의 스칼라와 추가 연구 필드를 보존했다.
- 비동기 인증 팩토리는 live에서만 실제 모듈을 불러오며 목업 저장소에 접근하지 않는다. 세션 조회 실패와 로그인/복구 폼 사용을 분리하고, 이전 세션 응답이 사용자의 새 인증 동작을 덮어쓰지 않게 했다.
- 복구 코드는 가입 후 자동 로그인 실패에도 안내한다. 보관 확인 전 닫기를 막고, 앱 저장소·로그에 코드를 기록하지 않는다. 재설정하면 새 코드를 안내하고 로그인 화면으로 돌아간다. 복구 요청 중 내부 화면 이동을 막아 새 코드 응답을 놓치지 않도록 했다.
- 공개 site key가 설정된 live 가입에 Turnstile 위젯을 연결했다. 토큰 만료·오류·언마운트·가입 시도 후 토큰을 지우고 새 위젯을 사용한다. 위젯 단위7개 테스트가 전체 검사에 포함된다.
- 실제 API의 subscribeToInquiryUpdates를 한 번 구독하고 해제한다. 여러 문의의 동시 갱신을 code별로 보존한다. 열린 문의가 갱신/철회되면 본문·첨부·열람 PIN을 제거하고 갱신 전 요청의 늦은 응답을 버린다. 작성 중인 새 문의는 유지한다. 구독8개·철회/배치12개 단위 테스트가 포함된다.

## 화면 증거

1440px: npc-inquiry.png, npc-honeyram-faq.png, npc-honeyram-routines.png, npc-honeyram-design-request.png, npc-class-reminder.png, settings-1440.png, simple-1440.png, no-webgl-inquiry-1440.png, routine-level-1440.png.

375px: live-signup-recovery-375.png, live-renewed-recovery-375.png. 복구 코드 입력값은 스크린샷에서 마스킹했다. 각 PNG의 동명 -axe.json에 검사 결과가 있다. 이 증거는 패널과 간편 보기 검증이며, 실제3D·4개 화면폭·FPS 검증은 V1 소유다.

## 남은 운영 검증

실제 어댑터 E2E는 브라우저 HTTP 응답을 fixture로 대체했다. 자동 로그인 실패, 세션503 이후 복구, 요청 중 화면 이동 방지, 새 코드 안내·보관·로그인 복귀를 확인했다. 외부 origin과 허용하지 않은 API는 차단했으며 실제 계정 생성이나 DB 쓰기를 수행하지 않았다.

실제 Supabase 계정/DB·Realtime 전송·Cloudflare 보안 확인·배포 URL에서의 smoke는 코디네이터가 환경 연결 후 별도로 수행해야 한다. 코디네이터의 병합 알림 시점에는 Supabase URL이 미설정 상태였다. .env.local 값은 읽거나 수정하지 않았고 .env.example에는 모드 키 이름만 추가했다. live 활성화에는 web/README.md의 환경 설정과 서버 재시작/재빌드가 필요하다.

## 소유 경로와 인계

T02·T05·T07·T09 구현 소유 파일은 수정하지 않았다. 연결에 필요한 공용 경로 변경은 app/(marketing)/landing-client.tsx(인증·복구만, V1 월드 유지), auth-client.ts, components/hud/functional-hud.tsx(구독/상태 문구), .env.example(키 이름), README.md다. 기구 시연·체험 탭, 실제 API 구현, 월드 배치·렌더러·NPC 생산자는 그대로다.

V1 그래픽 인계분: lib/graphics.ts, lib/graphics-store.ts, components/hud의 graphics-boundary·settings-panel·loading-screen, 관련 HUD 래퍼와 그래픽 테스트. PC Medium·폰 Low·효과 기본off·WebGL/기기 기능 확인·설정 저장·진행 표시를 포함한다. 실제 월드의 DPR·GPU 정리·컨텍스트 손실은 V1 검증 범위다.

중간 커밋: 20c33c1(NPC/D9/그래픽 인계), 9daf2f1(복구·모드·Turnstile 준비), 8c8edb1(부분 검증), 57f43b7(브라우저 증거), 33bb369(비동기 인증·철회 보호). 최종 실제 연결 커밋 해시는 worker_done으로 함께 전달한다.

# T05 / D10 DB 검증 결과

- 검증일: 2026-11-04
- 런타임: Node 24.22.1, Vitest 5.1.0, PGlite 0.5.14
- 실행 위치: `web`
- 결과: **2개 파일, 43개 테스트 통과, 종료 코드 0**

```text
node node_modules/vitest/vitest.mjs run tests/unit/t05-database.test.ts tests/unit/t05-bot-database.test.ts --no-file-parallelism

Test Files  2 passed (2)
     Tests  43 passed (43)
  Duration  21.83s
```

`tests/pglite.ts`가 세 마이그레이션(001 core, 002 transport, 003 bot)과 `seed.sql`을 실제 PostgreSQL 엔진에서 적용했다. Supabase 관리 객체인 `auth.users`, `auth.uid()`와 역할만 스텁으로 제공했다. 테스트 파일은 PC 메모리 제약에 따라 직렬 실행했다.

검증된 항목:

- 모든 기반 테이블 RLS, 공개 뷰의 허용 필드·수정 금지, 익명/본인/타인/트레이너의 개인 기록 및 서버 전용 데이터 접근 범위.
- 서비스 역할만 상담 권한 검사 함수 호출 가능, 비공개 문의·답변·PIN·수신자·운영 정보 직접 조회 차단.
- 하니램봇·홀로그램 관리자 다중 수신, 통증 문의 프리웨이트 우선, 수신자 누락·추가 시 생성/아웃박스 전체 거부.
- KST 문의 5건/설계 2건, 미답변 설계 3건, PIN 5회 실패/15분 잠금과 사용자·담당자별 분리, 30분 claim 만료 및 15분 PIN 열람 권한.
- 답변 상태·본문 없는 Realtime 알림 원자성, 성장 포인트 하루 30점·동일 이벤트 멱등·운동 이벤트 식별자 불변.
- 웹훅 update_id·등록 코드 멱등, 그룹/만료 코드 거부, 아웃박스 리스 CAS·재시도·24시간 PIN 암호문 삭제, 48시간 리마인더 중복 방지.
- D10 별도 동의/대상 NPC/분류 검사, 기본 승인 모드 OFF, 큐 등록·당일 시작 상한, FIFO와 agy2/codex1/claude1·전체3건 동시 처리 제한.
- 리스 토큰·엔진 위조/만료 거부, 단계 내 일시 오류 1회 재시도·15분 제한, agy→codex→claude→needs_human 승계·전체45분 회수.
- 보류/승인/안전한 수정/v2 알림/철회, 사람이 먼저 답하면 봇 작업 취소, 30일 뒤 job 원문 제거와 방문자 답변 유지.
- 브리지 5분 하트비트 및 오프라인 알림 연속1시간 상한, 관리자 설정 권한·감사 기록.

별도 정적 검사로 PGlite 헬퍼와 두 DB 테스트 파일의 ESLint가 통과했다. 이 결과는 실제 Supabase Auth·Realtime 네트워크 전달이나 다중 PostgreSQL 연결의 잠금 경합 검증을 대신하지 않는다. 암호화 알고리즘·서버 게이트·HTTP 토큰·실제 서비스 계층 통합은 T05의 별도 테스트가 담당한다. 실제 외부 알림·배포·공개 서비스 트래픽은 실행하지 않았다.

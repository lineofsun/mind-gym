# T08b 통합 검증 및 인계

## 현재 범위와 상태

NPC UI 브리지와 D9 콘텐츠를 구현했고, 실제 ClientApi 연결은 T05 통합 main 병합 알림 후 진행한다. 16:10 KST 하드 마감이다. 그래픽 기본값·로딩·간편 보기는 코디네이터 지시(msg_8cd3273b1b8b)에 따라 V1으로 이관했고, 지시 수신 전에 작성한 변경만 그대로 인계한다. 전체 typecheck와 변경 TS 파일 lint가 통과했다. 15:23 기준 전체 단위13파일165개가 통과했고, NPC·D9·간편 보기 브라우저7개 흐름을 검증했다. 최종 월드·백엔드 통합 검증은 병합 후 진행한다.

## NPC·D9

- `mindgym:npc-action` 유효성 검사 후 기존 문의/AI GUIDE/트레이너 패널을 연다. DOM 이벤트만 구독하고 해제한다. PIN·AI 동의·답변을 이벤트로 주입하지 않는다. 클래스 알림은 요가 담당자와 시간 안내를 연다.
- T07 현재 honeyram 이벤트에 npcId가 없어 기본 인포데스크로 연다. optional npcId가 추가되면 HOLO도 보존한다. routines/tour/faq에 직접 진입할 수 있다.
- 처방5필드 LevelValue 및 상위 level 배열, 사용자 수준→낮은수준→명시적 scalar fallback을 지원한다. 운동 경력 미지정/입문은 초급으로 해석하고 없는 처방은 임의 생성하지 않는다.
- 초급/입문 대상 3대 운동의 RIR·휴식·데드리프트 반복 한계를 검증한다. ADR-004 주기화에 따라 하체 특화 루틴의 3주차 머신 고립9항목만 초급2/중급1로 바꾸고 다른 주차·복합 운동의 스칼라는 유지한다.
- 전체 단위13파일165개 통과(`unit.txt`). 재동기화 unchanged108/written0/removed0, 콘텐츠46/44/12 검증. NPC4·그래픽2·D9 1개 E2E 검증: 첫 실행6/7 통과(`e2e.txt`) 후 WebGL 테스트의 만료되는 알림 의존을 출석 달력 확인으로 수정해 해당1개 재검증 통과(`e2e-webgl-recheck.txt`).
- 1440px 캡처9개와 대응 axe 결과9개, 위반 총0. NPC 문의·FAQ·루틴·설계 요청·클래스 안내, 설정·간편 보기·WebGL 미지원 문의·수준별 루틴 화면. 간편 보기에서 검증했으며 V1의 최종 3D 화면 검증을 대체하지 않는다.

## V1 그래픽 인계 파일

- `web/lib/graphics.ts`, `graphics-store.ts`: PC Medium·폰 Low, 효과 기본off, 저장된 선택, WebGL/기기 기능 확인.
- `web/components/hud/graphics-boundary.tsx`, `settings-panel.tsx`, `loading-screen.tsx`: 간편 보기·설정·불확정 진행 표시.
- `web/components/hud/functional-hud.tsx`: 그래픽 경계 래퍼(같은 파일의 NPC 연결도 포함).
- `web/app/(marketing)/landing-client.tsx`: 그래픽 래퍼와 가짜65% 제거만 변경했고 실제 월드/API 배선은 아직 없음.
- `web/tests/unit/t08b-graphics.test.ts`, `web/tests/e2e/t08b-graphics.spec.ts`: 정책/간편 보기 회귀 작성; 실제 월드 DPR·GPU 정리·컨텍스트 손실 검증은 V1 담당.
- T02/T05/T07/T09 기존 소유 구현 파일 및 기구 시연·체험 탭은 수정하지 않았다.

## T05 연결 준비

실API `createRealClientApi({onRecoveryCode,turnstileToken})`와 `recover({nickname,recoveryCode,password})`, `subscribeToInquiryUpdates` 계약을 읽기 확인했다. 복구 코드는 가입후 자동 로그인 실패에도 먼저 전달되므로 저장안내는 인증 성공과 독립적으로 유지해야 한다. 실가입 Turnstile가 켜진 환경에서는 명시적 위젯을 연결하고 요청마다 일회용 토큰을 교체한다. 현재 복구 안내·폼과 Turnstile 컴포넌트만 준비됐으며 env선택과 실제 호출 연결은 아직 없다.

## 검증 운영

heavy.lock은 CreateNew+DeleteOnClose로 검사 단계마다 획득·해제한다. E2E는 3100번대 서버·worker1을 사용하고 종료한다. 기존 T01b/T08 QA 파일을 덮어쓰지 않는다. 최종 검증 수치와 커밋은 완료 시 이 보고서와 진행 원장에 갱신한다.

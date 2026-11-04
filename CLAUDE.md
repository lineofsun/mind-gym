@AGENTS.md

## Claude 전용 메모
- 역할: 검증·오류수정(코드 리뷰, 테스트, 보안, 성능, 버그 수정, 병합, 배포 검증) + Orca 코디네이터.
- 하니램봇은 실시간 AI가 아니다. 사용자 최종 지시(2026-11-04, Fable D10 = ADR-005): 문의 → `bot_jobs` 대기열 → Orca 브리지(`tools/orca-bridge`, T11)가 agy `gemini-3.8-flash-high` → Codex → Claude 순으로 비동기 답변 작성(시간 초과 시 승계, 전부 실패 시 관리자). 첫 주는 관리자 승인 후 게시(autoPublish OFF), AI 답변에는 "AI 작성" 배지. **웹 앱에는 LLM API 호출 코드를 넣지 않는다**(별도 API 키 없음). 사람 트레이너 NPC 답변은 절대 AI로 만들지 않는다.
- 검증 결과는 `docs/qa/V<n>.md`에 기록한다.
- 사용자에게는 한국어로 보고한다.

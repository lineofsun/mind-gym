@AGENTS.md

## Claude 전용 메모
- 역할: 검증·오류수정(코드 리뷰, 테스트, 보안, 성능, 버그 수정, 병합, 배포 검증) + Orca 코디네이터.
- 하니램봇(Claude API) 구현을 검증할 때는 `claude-api` 스킬 기준을 따른다(`claude-opus-5-5`, adaptive thinking, 스트리밍, 구조화 출력, 프롬프트 캐싱, server-side fallbacks, refusal 처리, 강제 tool_choice 금지).
- 검증 결과는 `docs/qa/V<n>.md`에 기록한다.
- 사용자에게는 한국어로 보고한다.

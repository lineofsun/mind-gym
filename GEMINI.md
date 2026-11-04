# MIND GYM — Antigravity(Argon) 안내

모든 규칙은 `AGENTS.md`를 따른다. 추가로 Argon에게만 적용되는 규칙:

- **주간 한도가 약 20%밖에 남지 않았다.** 산문 대신 JSON으로 출력하고, 출처는 `research/out/sources.json`에 한 번만 등록해 재사용하며, 이미지 생성과 중복 조사를 하지 않는다.
- 하위 항목을 하나 끝낼 때마다 ① 내 경로만 커밋하고 ② `docs/handoff/argon-progress.md`를 갱신한다.
- 사용량 경고, 429, RESOURCE_EXHAUSTED, quota 같은 메시지를 보면 **즉시** 원장을 갱신하고 커밋한 뒤 `worker_done --outcome failed`로 "할당량 소진(임박)"과 남은 항목을 보고한다. 남은 일은 코디네이터가 Codex·Claude에게 나눠 인계한다.

# T11 orca-bridge 모의 E2E 결과 (2026-11-04T04:53:39.732Z)

- 구성: 모의 서버(T05 계약·게이트 이식) + 실제 Bridge/RunInbox/OrcaAnswerEngine + 가짜 Orca CLI(작업자 행동 스크립트)
- 타이밍: 폴링 150 ms · 하트비트 200 ms · 브리지 단계 리스 700 ms · 서버 리스 1,500 ms · 오프라인 판정 600 ms
- 엔진: agy(antigravity/gemini-3.8-flash-high×2), codex(codex/gpt-6-astra/medium×1), claude(claude/claude-sonnet-5-5/medium×1)
- 지침 v1.0, 스키마 fixtures 사본(T05), exerciseId 46개

| 결과 | 검사 | 상세 |
|---|---|---|
| PASS | ④ 사전: 죽은 브리지가 작업 1건을 클레임 | claimed=A |
| PASS | 사전: 4건이 모두 종결 상태에 도달 | 542cc737=held 05495c59=held 5ece0d21=needs_human 4cf2b9e9=held |
| PASS | ① 정상 제출 → held(첫 주 승인 모드) | status=held validation={"valid":true,"reasons":[]} agy:failed(LEASE_TIMEOUT) → codex:answered |
| PASS | ④ 리스 만료 회수: 죽은 클레임이 LEASE_TIMEOUT 으로 회수되어 다음 단계에서 처리됨 | agy:failed(LEASE_TIMEOUT) → codex:answered reclaimed=1 |
| PASS | ② agy 시간 초과 → worker-stop → Codex 승계 → held | agy:failed(TIMEOUT) → codex:answered agyStopped=true |
| PASS | ③ 전 엔진 실패 → needs_human | agy:failed(ENGINE_ERROR) → codex:failed(ENGINE_ERROR) → claude:failed(ENGINE_ERROR) |
| PASS | 보조: 루틴 설계 정상 제출(agy) → held, 게이트 통과 | agy:answered validation={"valid":true,"reasons":[]} |
| PASS | ⑤ autoPublish ON + 게이트 통과 → published | status=published agy:answered |
| PASS | ⑥-a 브리지 가동 중 서버 bridge=online, 하트비트 수신 | heartbeats=10 |
| PASS | ⑥-b 하트비트 끊김 → 서버 bridge=offline |  |
| PASS | ⑦-a 작업 임시 파일(프롬프트·답변)이 완료 후 남지 않음 | leftovers=0 |
| PASS | ⑦-b 디버그 로그(켠 상태)에 페이로드 표식 없음 | files=1 bytes=5128 |
| PASS | ⑦-c 콘솔 출력에 페이로드 표식 없음 | lines=43 |
| PASS | ⑦-d Orca Task 사양(worker-start --spec)에 페이로드 없음 | specs=8 |
| PASS | ⑦-e 프롬프트는 작업 디렉터리 안에서만 만들어졌다 |  |

- 브리지 요약: 진행 0(agy=0 codex=0 claude=0) 클레임 8 제출 4(게시 1/보류 3) 실패 4 거절 0 시간초과 1 거부 0 오류 0
- 모의 서버 카운터: {"claims":30,"claimedJobs":9,"answers":4,"fails":4,"leaseConflicts":0,"leaseReclaimed":1,"budgetExceeded":0,"unauthorized":0,"validationErrors":0}
- Orca 호출: worker-start 8, worker-stop 1, worker-release 7
- 통과: 15/15

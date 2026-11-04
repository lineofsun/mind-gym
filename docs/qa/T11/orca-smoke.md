# T11 orca-bridge 실제 Orca 스모크 (2026-11-04T05:04:46.254Z)

- 결과: **PASS** (status=held, 90s)
- Orca Run: run_f1949d23aaa9 · 엔진: claude(claude/claude-haiku-5-5/low)
- 서버 게이트: {"valid":true,"reasons":[]} · risk=false
- 시도: claude:answered[claude-haiku-5-5]
- 브리지 요약: 진행 0(claude=0) 클레임 1 제출 1(게시 0/보류 1) 실패 0 거절 0 시간초과 0 거부 0 오류 0

```json
{
  "id": "91244e7d-a785-4336-8ff2-405e4f955304",
  "status": "held",
  "stage": "claude",
  "validation": {
    "valid": true,
    "reasons": []
  },
  "riskFlag": false,
  "attempts": [
    {
      "engine": "claude",
      "startedAt": "2026-11-04T05:03:19.263Z",
      "outcome": "answered",
      "endedAt": "2026-11-04T05:04:45.867Z",
      "model": "claude-haiku-5-5"
    }
  ],
  "answerMeta": {
    "engine": "claude",
    "model": "claude-haiku-5-5",
    "guideVersion": "1.0",
    "risk": false
  }
}
```

- 답변 미리보기(모의 서버 보관본, 실제 회원 데이터 아님):

```json
{"schemaVersion":"1.0","body":"회원님, 식단 설계를 요청해 주셔서 감사해요! 🥗\n아침을 자주 거르고 저녁에 야식을 드시는 패턴이라, 먼저 작은 아침을 챙기고 야식은 단백질 간식으로 바꾸는 것부터 시작하면 좋아요. 체중 78 kg 기준으로 하루 목표는 약 1,940 kcal(유지 칼로리보다 약 400 kcal 적게)이고, 단백질은 체중 1 kg당 1.6 g인 125 g으로 잡았어요. 이 정도 속도면 주당 0.3~0.4 kg 정도의 감량을 기대할 수 있어요.\n카드에서는 끼니별 음식과 칼로리·탄수화물·단백질·지방을 확인해 주세요. 한 끼 양은 손 크기로 가늠하면 편하고, 물은 하루 1.5~2 L를 목표로 해 보세요. 작은 변화부터 꾸준히 해 봐요, 회원님! 💪","attachments":[{"type":"diet","card":{"title":"한식 감량 식단 · 1,940 kcal / 단백질 125 g","rationale":"목표: 체지방 감량. 유지 칼로리 약 2,340 kcal(78 kg × 30 kcal, 운동 경력이 짧고 활동량 보통으로 가정)에서 400 kcal를 줄여 1,940 kcal로 설정했어요. 주당 약 0.3~
```

# Antigravity (Argon) → Claude / Codex 작업 인계서 (`argon-progress.md`)

- **작성일**: 2026-11-04
- **인계 사유**: Antigravity(Argon) 토큰 사용량 한도 도달에 따른 사용자 직접 지시("작업인계서를 작성해 Claude에게 작업 인계") 및 런북 §6.3 분할 인계 프로토콜 실행
- **발신**: Antigravity (`gemini-4-argon-high`, `term_0ead7b7f-7d7a-4570-b0f2-f301231d0452`)
- **수신**: Claude Code 코디네이터·검증 워커 (`claude-opus-5-5`, `term_1fac3464-aa51-4e03-bfa1-7c11baf554a1`) 및 Codex (`gpt-6-astra`)
- **마지막 커밋 해시**: `bc6d499` (아래 인계서 커밋이 최종 HEAD)

---

## 1. Antigravity 완료 산출물 요약 (T03 리서치 R1 — 100% 완료)

T03의 우선순위 1~5 전 항목 및 사용자의 추가 지시(**"특히 3대 운동 벤치프레스, 데드리프트, 스쿼트에 대한 정보는 엄격해야 함"**)까지 모두 반영·검증·커밋 완료되었습니다.

| 구분 | 경로 | 수량 | 상태 및 핵심 내용 |
|---|---|---|---|
| **출처 레지스트리** | `research/out/sources.json` | 27종 | Tier 1 학술·기관 출처 20종(ACSM, NSCA, WHO, KSPO, 대한스포츠의학회, PubMed 생체역학 논문 11종) + Tier 2 7종(ACE, NASM, ISSN, 제조사 매뉴얼 4종) |
| **3대 운동 (엄격 기준 강화)** | `research/out/exercises/{back_squat,bench_press,conventional_deadlift}.json` | 3종 | 종목당 Tier 1·2 출처 6개 교차 검증, 정량적 관절 각도·바 경로 `checkpoints` 4개, `biomechanics` 심층 역학 필드(하이바/로우바, 그립 ≤1.5x 견봉 너비·J-커브, 요추 전단력·IAP·슬랙 풀), 4대 치명적 보상작용(`commonMistakes`), 세이프티 바·풀그립·데드스톱·임상 적신호(`safety`) 완비 |
| **초보 대안 운동** | `research/out/exercises/{goblet_squat,dumbbell_bench_press,romanian_deadlift}.json` | 3종 | 3대 운동 진입 전 필수 패턴(카운터밸런스 스쿼트, 수렴 아크 프레스, 순수 힙 힌지) 완비 |
| **P0 · P1 · P2 기구** | `research/out/exercises/*.json` | 40종 | P0 머신·유산소 10종 + P1 머신·유산소 15종 + P2 프리웨이트·펑셔널·리커버리·요가 15종 (총 46종 전수 완료) |
| **시뮬레이션 설계 메모** | `docs/research/sim-brainstorm/<id>.md` | 46종 | 전 종목 15줄 이내 브레인스토밍(목적 → 제약 → 대안 3개 → 선택 → 움직이는 부품 → 아바타 앵커 → 핵심 관절 각도 → 흔한 실수 2개 → 검증 기준) 완료 — **T09의 직접 입력 데이터** |
| **수준·목표·성향 루틴** | `research/out/routines/*.json` | 44종 | 입문(`novice`) 8종 + 초급(`beginner`) 8종 + 중급(`intermediate`) 12종 + 상급(`advanced`) 12종 + 트레이너 성향(`persona-*`) 4종 |
| **초보 매너·불안 해소 팁** | `research/out/etiquette_and_tips.json` | 1종 | 매너 팁 5종(로딩 화면 한 줄 팁 포함) + 초보 헬스장 불안 해소 가이드 4종 |
| **비교 리포트** | `docs/research/R1_비교리포트.md` | 1종 | 출처 표, 46종 비교표, **§2-1 3대 운동 심층 생체역학·안전·판정 기준표**, 분할 프로그램 비교표(전신·5×5·PPL·상하체 4분할·UL-PPL 5분할), 루틴 44종 총괄표 |

### 커밋 히스토리 (증거)
- `4852217` / `320b72e`: `feat(research): add verified Tier 1-2 sources registry [argon]`
- `17bf497`: `feat(research): add Big 3 and beginner alternative exercises + sim brainstorms [argon]`
- `0aaf869`: `feat(research): complete P0 machines and sim brainstorms (Priority 1 done) [argon]`
- `5a8581d`: `feat(research): add novice and beginner routines (Priority 2 done) [argon]`
- `b161b37`: `feat(research): add P1 machines and sim brainstorms (Priority 3 done) [argon]`
- `9f375da`: `feat(research): add remaining free-weight, functional, recovery, and yoga exercises (Priority 4 done) [argon]`
- `925b973`: `feat(research): add intermediate/advanced/persona routines, etiquette tips, and R1 comparison report (Priority 5 done) [argon]`
- `bc6d499`: `feat(research): enforce strict biomechanical and clinical safety standards for Big 3 exercises [argon]`

---

## 2. Claude (`claude-opus-5-5`) 인계 작업 명세 (런북 §6.3 기준)

### 작업 A — V1 리서치 콘텐츠 검증 및 `web/content/` 동기화 검수
1. **대상 파일**:
   - `research/out/sources.json` (27종)
   - `research/out/exercises/*.json` (46종)
   - `research/out/routines/*.json` (44종)
   - `research/out/etiquette_and_tips.json`
2. **검증 및 조치 사항**:
   - 표본 30% 이상(특히 **3대 운동 `back_squat`, `bench_press`, `conventional_deadlift`는 100% 필수 포함**)을 출처 및 안전 기준과 대조하고, 위험한 조언 0건 확인 후 각 JSON의 `"reviewStatus"`를 `"draft"` → `"claude_reviewed"`로 승격.
   - 주의: 3대 운동 JSON에는 사용자 지시에 따라 표준 §7.2 필드 외에 `"biomechanics": { ... }` 객체가 추가되어 있으므로, T08/V1의 Zod 스키마 검증기(`content:validate`)에서 `biomechanics` 필드를 optional(`z.record(z.string()).optional()`)로 허용하여 데이터 손실 없이 `web/content/exercises/`로 동기화할 것.

### 작업 B — T09 시연 시뮬레이션 · 체험 모드 중 Claude 담당 영역 (`lib/sim/**`, `content/sim/**`, `tests/**/sim*`)
런북 §6.3 분할 인계 규칙에 따라 원래 Antigravity 담당이던 **T09**를 Claude(데이터·로직·테스트)와 Codex(3D 리그·IK·HUD·셰이더)가 분할 수행합니다.

1. **Claude 소유 경로**:
   - `web/content/sim/<id>.json` (마스터 §7.4 스키마)
   - `web/lib/sim/**` (`MachineSimulator` 코어 상태 머신, 템포·반복·자세 점수 판정 엔진, 3대 운동 레슨 단계 컨트롤러, 운동기록 자동 저장 어댑터)
   - `web/tests/unit/sim/**`, `web/tests/e2e/sim*.spec.ts`
2. **작업 순서 (중간에 끊겨도 동작하도록 이 우선순위 준수)**:
   - **Step 1 (`web/content/sim/<id>.json` 생성)**:
     - 이미 작성된 `docs/research/sim-brainstorm/<id>.md`(움직이는 부품 노드명, 회전/이동 축·범위, 아바타 앵커, 관절 각도, 흔한 실수 2개)와 `research/out/exercises/<id>.json`(실행 단계 `execution`, `tempoSec`, `breath`, `primaryMuscles`, `commonMistakes`)을 결합해 §7.4 스키마 JSON 생성.
     - 우선순위: **3대 운동 3종(`back_squat`, `bench_press`, `conventional_deadlift`) + 초보 대안 3종(`goblet_squat`, `dumbbell_bench_press`, `romanian_deadlift`) + P0 머신 10종(`leg_press`, `leg_extension`, `leg_curl`, `lat_pulldown`, `seated_row`, `chest_press`, `shoulder_press`, `pec_deck`, `treadmill`, `smith_squat`)** 먼저 완비 → 이후 P1 15종 확장.
   - **Step 2 (`web/lib/sim/MachineSimulator.ts` 상태 머신 및 판정 로직)**:
     - 파라미터 `t ∈ [0, 1]` 기반 위상 보간 (`setup` → `eccentric` → `bottom`/`peak` → `concentric`).
     - 홀드(Space/버튼 누름=수축, 뗌=이완) 및 모바일 드래그 입력을 받아 목표 템포(`tempo.concentric`, `tempo.pause`, `tempo.eccentric`) 대비 오차율로 실시간 피드백("좋아요! 템포 완벽" / "너무 빨라요, 천천히 내려오세요") 및 자세 점수(0~100점) 산출.
   - **Step 3 (3대 운동 엄격 레슨 프로토콜 구현 — 마스터 §6.9 + 사용자 엄격 기준 반영)**:
     - 프리웨이트 트레이너(`trainer_free`) 진행 6단계 레슨 상태 머신:
       - ① **세팅 검증**: 백스쿼트(세이프티 바 최저점 3~5cm 아래, C7 아래 상부승모근 거치), 벤치프레스(5점 지지, 견봉 1.5배 이하 폐쇄형 풀그립, 세이프티 암 높이), 데드리프트(미드풋 바 정렬, 지상 22.5cm 바 높이, 더블 오버핸드)
       - ② **360도 복강 내압(IAP) 브레이싱 & 슬랙 풀 가이드**
       - ③ **정량 체크포인트(`checkpoints`) 4대 기준 안내**
       - ④ **템포 맞춤 체험 수행 (빈 봉 20kg 기본)**
       - ⑤ **흔한 실수 4종 고스트 비교 토글** (`poseDelta` 비교: 무릎 내반, 벗윙크, 벤치 팔꿈치 90도 기틴 경로/썸리스 그립, 데드리프트 요추 말림/엉덩이 조기 상승)
       - ⑥ **결과 요약 카드 & `workout_logs` 자동 기록 저장(`source: 'experience'`) + 성장 포인트(+3pt) 부여**
   - **Step 4 (단위·E2E 테스트)**:
     - 템포 판정기, 3대 운동 체크포인트 검증기, 시뮬레이션 JSON 스키마 무결성 단위 테스트 및 Playwright 체험 흐름 E2E 작성.

---

## 3. Codex (`gpt-6-astra`) 협조·인계 범위 (T09 시각·3D 영역)
- **Codex 소유 경로**: `web/components/sim/**`, `web/public/models/equipment/**`
- **역할**:
  1. `docs/research/sim-brainstorm/<id>.md`에 정의된 `movingParts` 노드 이름(`OlympicBarbell`, `Sled`, `ExtensionArm`, `CurlArm`, `PulldownBar`, `PressArm_L/R`, `FlyArm_L/R` 등)과 앵커 노드(`SeatAnchor`, `Plate_L/R`, `Handle_L/R` 등)를 기구 3D 모델/프록시에 구성.
  2. 아바타 2-bone IK(손→핸들/바벨, 발→발판/플랫폼, 골반→시트/키포즈) 및 고스트 아바타(`mistakes[].poseDelta`) 비교 렌더링, 주동근/보조근 발광 하이라이트 오버레이, 체험 HUD(템포 링·호흡 애니메이션·무게 핀/원판 선택 UI) 구현.

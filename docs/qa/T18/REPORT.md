# T18 아기 트레이너 자동 포징 복원

- 기존 15분·45분 시간표와 트레이너 3인 순환, 무대 이동, 60초 시연 후 복귀를 유지하면서 `NpcLayer → PosingShow` 경로를 복원했다.
- 회원 체험과 동일한 기본 6포즈를 각 10초씩 적용한다. 프론트 더블 바이셉스, 프론트 랫 스프레드, 사이드 체스트, 백 더블 바이셉스, 앱도미널 앤 사이, 피지크 프론트 순서다.
- 현재 trainer GLB의 네 팔다리 본을 `createPoseRig`로 회전한다. 아기 리그에 없는 팔꿈치 본을 새로 만들지 않은 간단 포즈이며, 실제 보디빌딩 자세의 정밀 재현은 아니다. 기존 `body=T16` 메타데이터로 성인 키 재정규화를 건너뛰어 T17의 0.9배 크기를 보존한다.
- 포징 쇼 밖에서는 idle/walk만 사용한다. NPC GLB 로딩 중 또는 실패 시 사람 마네킹을 표시하지 않으며, 하니램봇의 코드 로봇 경로는 그대로 둔다. 회원 체험의 기본 포즈, 프리셋, 리그와 콘텐츠는 변경하지 않았다.

## 검증

| 검사 | 결과 | 증거 |
|---|---|---|
| lint | exit 0, 경고 없음 | validation-lint.txt |
| typecheck | exit 0 | validation-typecheck.txt |
| 전체 unit | 43 files / 443 tests passed, exit 0 | validation-unit.txt |
| build | exit 0 | validation-build.txt |
| 앱 포징 | 실제 스케줄 진입 → 6개 자막 → return 및 show=null | app-report.json |
| 회원 체험 | 공연 후 포징 체험 열기, 6개 선택 버튼 확인 | app-report.json |
| 에셋·로봇 보존 | SHA256 52/52 동일 | preservation-before.json, preservation-after.json |
| 장면 | 아기 GLB의 프론트 더블 바이셉스, 자막과 무대 확인 | posing-show.png |

신규 단위 검사는 public의 실제 trainer GLB 3종을 GLTFLoader + MeshoptDecoder로 읽고 네 본 바인딩, 기본 6포즈 팔 방향, 더블 바이셉스 팔 들기, 0.9배 메타데이터 및 스케일 보존, idle/walk 클립만 존재함을 확인한다. 기존 상태 머신 검사는 이동·60초 시연·귀환과 같은 시간대 중복 방지를 검증한다.

앱 검사는 개발용 `/dev/npc`의 로컬 모의 계정을 사용했다. 기존 QA 시계로 12:15 시간표를 실행하고 이동 대기만 줄이기 위해 트레이너를 무대 위치로 옮겼으며, 공연 상태를 강제로 지정하지 않았다. 완료한 공연 확인은 약 71초이며 페이지 오류는 0개다. 앞선 캡처 준비 시도 두 번은 진단 객체의 생성 시점 및 실제 방 경계 조건 때문에 대기 시간 초과가 났고, 앱 오류는 없었다(`app-setup-attempt.json`, `app-room-entry-attempt.json`). 준비 조건을 바로잡은 뒤 최종 검증을 완료했다.

전체 unit, build, 앱 확인은 각각 공용 heavy.lock을 획득·반환했으며 브라우저는 항상 한 개만 사용했다. 앱 서버와 브라우저는 종료했다. 외부 계정·실사용 알림·배포는 수행하지 않았으며, 배포는 코디네이터 담당이다.

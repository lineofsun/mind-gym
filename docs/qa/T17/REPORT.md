# T17 최종 검증 보고서

## 최종 적용

- 코디네이터 최종 정정 `msg_749ca65df1dc`: 트레이너 4인 모두 아기 캐릭터, 각자의 옷과 머리 특징 반영. 기존 T16 기준 NPC 0.9배, 회원 0.7배이며 모두 머리·얼굴·귀·머리카락을 목 기준 추가 0.8배로 줄였다. 중간의 ‘1명만’ 지시는 취소됐다.
- 1.2배 초기 지시는 폐기됐다. 최종 키는 회원 약 1.10m, NPC 약 1.41m다. 전체 크기는 GLB 부모에 한 번만 반영했고 포징 체험의 기존 성인 키 재정규화를 막았다.
- T16 아기 몸·얼굴·리그를 그대로 생성하고 머리만 위 비율로 변경했다. 하체 회색 티/갈색 짧은 머리, 상체 흰 티/같은 머리, 프리 검정 티/반바지/손목밴드, 요가 갈색 단발/회색 집업/흰 톱/검정 레깅스/맨발을 단색 기하 형상으로 구분한다.
- NPC 카드와 회원 이름표를 새 머리 높이 기준으로 배치했다. 클릭은 실제 모델 메시와 카드에 연결돼 별도의 성인 키 클릭 볼륨이 없다. 3인칭 바라보기 높이·옆 간격만 조정했으며 FPS 눈높이, 이동·충돌 및 줌 조작은 유지했다.
- 터치 기기의 트레이너 선택 패널에서 Tab · Enter와 스크린리더의 Enter 안내를 숨겼다.
- 하니램봇은 코드 로봇·크기·카드 높이(2.65) 그대로다. 공유 mannequin.tsx를 포함한 관련 파일 24개의 Git blob 해시가 HEAD와 동일하다(`honeyram-preservation.json`). 하니램봇 public GLB는 원래 없으며 새로 만들지 않았다.

## 제거한 NPC 팔 들기 경로

1. GLB는 idle/walk만 포함한다. wave 및 다른 클립은 출력에 포함하지 않는다.
2. NPC 시각 상태를 이동 시 Wander(walk), 정지/시연/대화/인사/클래스/포징/개그는 Idle로 통일한다. 시연 장소와 포징룸으로 이동하는 상태는 실제 경로가 있을 때만 walk다.
3. 자동 포징의 별도 PosingShow/PosingAvatar 렌더 경로를 제거했다. 더블 바이셉스·랫 스프레드 등 포징 프리셋으로 NPC 팔이 들리지 않으며 기존 상태 머신의 이동·60초 대기·복귀는 유지한다.
4. Class/Demonstrate 전용 클립 부재로 NpcMannequin을 표시하던 분기를 제거했다. 로드한 모델은 idle을 유지한다.
5. 로드 중/로드 실패 폴백에도 사람 NPC는 Idle/Wander만 전달하므로 마네킹의 시연 팔 동작이 실행되지 않는다. 하니램봇 상태와 코드 로봇은 변경하지 않았다.
6. 회원 본인이 고르는 포징 체험 6포즈는 유지한다. 안내 문구는 자동 NPC 포즈 시연을 약속하지 않도록 ‘함께해요’로 조정했다.

## 에셋 예산

| ID | LOD | 삼각형 | 바이트 |
|---|---:|---:|---:|
| trainer_lower | 0 | 9,964 | 140,240 |
| trainer_lower | 1 | 5,614 | 138,200 |
| trainer_upper | 0 | 9,964 | 140,240 |
| trainer_upper | 1 | 5,614 | 138,200 |
| trainer_free | 0 | 11,020 | 145,576 |
| trainer_free | 1 | 5,646 | 141,916 |
| trainer_yoga | 0 | 11,020 | 146,112 |
| trainer_yoga | 1 | 5,628 | 140,452 |
| visitor_base | 0 | 7,588 | 126,288 |
| visitor_base | 1 | 6,000 | 130,112 |

- 10개 모두 LOD0 ≤15k / LOD1 ≤6k, 1.5MB 미만. 텍스처 없음, meshopt 압축, idle/walk 두 클립.
- `published-models.json`: public GLB 10개가 승인 시안 후보와 바이트 단위로 같으며 SHA256 기록.
- 이전 TRELLIS NPC 8개는 해당 public 파일에서 교체됐고 별도 배포 사본을 남기지 않았다. 원본과 Git 이력은 보존한다.

## 검증 증거

- `validation-lint.txt`: exit 0 (첫 실행의 불필요 eslint-disable 경고 제거 후 재실행).
- `validation-typecheck.txt`: exit 0.
- `validation-unit.txt`: 42 files / 439 tests passed, exit 0. T17 이벤트별 idle/walk·로봇 상태 보존·미지원 클립 idle 복귀·크기와 카드 간격 회귀 검사 포함.
- `validation-build.txt`: production build exit 0.
- `playback-report.json`: 실제 GLTFLoader+meshopt 및 앱과 같은 재질 변환, 10개 GLB idle/walk 전 구간 30fps 샘플 정점 유한성·범위 검사 통과. `npc-baby-lineup.png`는 동일 정면 카메라·바닥에서 5종 비교.
- `app-final-report.json`, `app-mobile-final.png`: 최종 production 앱의 public GLB 로드 확인, Chromium 터치 에뮬레이션 390×844, 페이지 오류 0, 키보드 안내 표시 false. API 세션은 로컬 가짜 응답이며 운영 인증·DB 검증은 아니다. 화면의 로그인 안내도 이 가짜 세션 범위에서 나온다.
- `app-mobile.png`는 main 적용 전 후보 GLB만 대체한 최초 제출 화면이고 최종 증거는 `app-mobile-final.png`다.
- heavy.lock을 단계별 획득/반환, 브라우저 한 개씩 사용, 3620/3621 서버·브라우저 종료 및 리스너 없음 확인.

## 인계

- 공개 배포는 코디네이터 담당이다. 이 작업에서는 배포·유료 서비스·외부 계정·실사용 알림을 수행하지 않았다.
- 라이선스는 `docs/ASSETS_LICENSES.md` T17 절에 기록했다. 후보 GLB는 QA 로컬 폴더에만 두고 커밋은 public 최종 파일과 생성기·검증 증거만 포함한다.

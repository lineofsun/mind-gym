# T16 최종 검증 보고서

## 최종 변경

- 회원: **b3 아기 시안**을 사용자 승인(msg_2bdc6ee16557, 2026-11-04 21:24 KST) 후 공통 모델 1종으로 적용했다. 밝은 피부·큰 둥근 머리·짧은 팔다리·민트색 옷이며 안경과 원본의 허리 띠가 없다.
- 원본 Kenney CC0 모델에서 리그·idle/walk만 사용하고 외형은 `baby-mesh.cjs`로 새로 생성했다. 최종 PNG: `visitor-baby-preview.png` 및 동일한 `visitor-base-preview-b3.png`.
- 월드와 포징룸이 모두 `visitor_base/lod0.glb`, `lod1.glb`를 사용한다. 가입의 성별 선택은 상담 참고용이며 아이콘도 공통 아기로 통일했다. 이동·카메라 로직은 바꾸지 않았다.
- NPC: Attend는 idle, 대체 마네킹의 Attend/Talk 팔 들기 제거, 포징 공연의 legacy wave 프리셋도 중립화했다. 운동 시연은 유지했고 NPC GLB 8개는 HEAD와 Git blob 해시가 모두 같다(`npc-preservation.json`).
- 문의: 프로필 gender를 서버에서 읽어 기존 암호화 meta/outbox에 선택 필드로 저장한다. PIN 검증을 거친 트레이너·관리자 상세, 텔레그램 새 문의 문구, 개인정보를 줄인 봇 작업 payload에만 전달한다. 사용자 문의 목록·방문자 상세에는 새 성별 필드를 노출하지 않는다. 없는 값은 생략하며 DB 마이그레이션이 없다.

## 모델 예산 및 검증

| LOD | 삼각형 | GLB bytes | 클립 |
|---|---:|---:|---|
| 0 | 7,588 | 126,176 | idle / walk |
| 1 | 5,668 | 128,788 | idle / walk |

- 각 파일은 1.5MB 미만, LOD0 15k·LOD1 6k 미만이다. meshopt 압축이며 단색 재질이라 외부/내장 이미지 텍스처가 없다.
- `playback-report-baby.json`: 실제 GLTFLoader+meshopt 디코딩, 두 LOD의 idle/walk 전 프레임 30fps 정점 유한성 및 6포즈 검사 통과.
- `posing-six.png`: 6포즈 렌더. 원본 리그에 팔꿈치/무릎이 없어 4개 팔다리의 방향만 표현하는 베타 단순화이며 코디네이터가 사용자 선택과 함께 승인했다. 정밀 인체 포징은 아니다.
- 단위 테스트: gender 남/여/없음 전달, 기존 암호문 호환, 입력 gender 위조 거부, PIN 전 개인정보 비공개, 관리자 gender만 전달, 모든 NPC 상태의 wave 차단, 치비 관절 방향 매핑을 검증했다.
- `validation-lint.txt`: exit 0.
- `validation-typecheck.txt`: exit 0.
- `validation-unit.txt`: **41 files / 435 tests passed**, exit 0.
- `validation-build.txt`: exit 0.
- `app-report.json`, `app-idle.png`, `app-walk.png`: 최종 프로덕션 빌드에서 로컬 가짜 API 세션으로 입장, 실제 visitor_base GLB 200 응답·페이지 오류 0·이전 male/female 요청 0 확인. 브라우저·3619 서버 종료 확인. 실제 인증/운영 DB 검증은 아니다.
- 모든 무거운 단계는 공용 heavy.lock을 개별 획득/반환했다. 브라우저는 한 번에 하나만 사용했다.

## 배포와 보존

- 이전 visitor_male/visitor_female GLB 4개는 로컬 원본 다운로드 폴더의 previous-visitors에 백업한 뒤 public에서 제거했다. final public에는 회원용 visitor_base 두 파일만 있다.
- 비교용 1안/2안 GLB는 docs/qa 후보 폴더에만 있고 커밋·배포하지 않는다. 최종 출처·다운로드 URL·라이선스·해시는 `source-manifest.json`, `LICENSE-Kenney.txt`, `docs/ASSETS_LICENSES.md`의 T16 절이다.
- 실제 알림 전송·계정 생성·DB 변경·배포는 수행하지 않았다. 코디네이터가 승인된 커밋을 배포한다.

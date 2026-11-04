# T19 캐릭터·카드 렌더링 화질 개선

기준 커밋: `568fc75`. 회원 공통 아기 1종과 트레이너 4종의 메시를 재생성하고, 카드 텍스처·셰이딩·DPR·모바일 안내 배치를 개선했다.

## 구현

- 머리 곡면 56×32 분할, 몸·팔다리 곡면 추가 분할. 타원체의 해석적 노멀을 사용해 매끈한 표면을 유지한다.
- 기존 0.7 크기·0.8 머리 비율, 옷/머리/얼굴의 독립 재질 색, 기존 리그 관절과 idle/walk 채널 값을 보존했다.
- soft-toon 모드만 연속 명암으로 변경하고 윤곽의 검은 선을 제거, 약한 림 광량은 0.06으로 조정했다. 일반 toon/unlit 경로는 유지했다.
- 하나의 스킨에 속한 부품을 같은 재질별로 합쳐 draw call을 낮췄다. 스키닝 가중치와 관절 인덱스를 그대로 연결하며 색 경계는 재질별로 유지한다.
- 트레이너/회원 캔버스 텍스처: 기기 DPR에 따른 2~4배 크기, 선형 확대·삼선형 밉맵 축소·최대 8× 이방성 필터. 텍스트는 toneMapped=false로 원래 색을 유지한다.
- 실제 월드의 카드 depthTest/벽 뒤 약한 표시 동작은 유지한다. 프로필 패널·말풍선 등 기존 DOM 문자는 DOM으로 유지한다.
- 최종 렌더 DPR: Low 2, Medium 2.5, High 2.5. High 반사 성능은 이번 수용 측정 범위 밖이다.
- 모바일 포징 안내: 선택 패널·툴바 실제 높이를 ResizeObserver로 관찰해 아래 12px 간격으로 이동한다. 메인 HUD 안내 영역도 피한다.

## 성능 및 화면

Windows GPU Chromium headless, 브라우저 1개, 공용 heavy.lock을 단계별 확보했다. 모바일은 390×844 CSS px, deviceScaleFactor=3의 터치 에뮬레이션이고 PC는 별도 데스크톱 컨텍스트 1440×900이다. 실제 휴대폰 GPU 측정은 수행하지 않았다.

| 측정 | 수정 전 | 수정 후 | 예산 |
|---|---:|---:|---:|
| 모바일 Low FPS | 59.99 | 59.99 | ≥30 |
| 모바일 Low draw call | 62 | 33 | ≤100 |
| PC Medium FPS | 59.99 | 59.99 | ≥55 |
| PC Medium draw call | 65 | 37 | ≤150 |
| 다중 캐릭터 근접 PC draw call | 179 | 63 | ≤150 |

수정 후 canvas drawing buffer: 모바일 780×1688, PC 3600×2250. 페이지 오류 0. 최종 측정 `budgetsPassed=true`, `overlapPassed=true`.

포징 안내와 선택 패널의 세로 간격은 12.31px다. 전후 캡처는 같은 카메라를 사용하지만 NPC 배회·애니메이션 시점에 따라 주변 인원과 자세는 조금 다르다. 라인업은 동일 카메라·조명·idle 시점의 독립 비교로 고정했다.

- 휴대폰 포징 전/후: `before-mobile.png`, `after-mobile.png`
- 휴대폰 카드 근접 전/후: `before-mobile-card.png`, `after-mobile-card.png`
- PC 1440 전/후: `before-pc.png`, `after-pc.png`
- PC 카드 근접 전/후: `before-pc-card.png`, `after-pc-card.png`
- 회원+트레이너 4인 라인업 전/후: `before-lineup.png`, `after-lineup.png`

## 메시 예산

| 모델 | LOD | 삼각형 | 파일 bytes |
|---|---:|---:|---:|
| trainer_lower | 0 | 17,720 | 161,172 |
| trainer_lower | 1 | 6,662 | 114,296 |
| trainer_upper | 0 | 17,720 | 161,172 |
| trainer_upper | 1 | 6,662 | 114,296 |
| trainer_free | 0 | 19,400 | 166,936 |
| trainer_free | 1 | 6,667 | 112,652 |
| trainer_yoga | 0 | 16,040 | 150,960 |
| trainer_yoga | 1 | 6,668 | 114,204 |
| visitor_base | 0 | 13,780 | 141,012 |
| visitor_base | 1 | 6,662 | 111,404 |

## 보존 및 검증

`preservation.json`: 모든 10 GLB의 리그 관절 이름/변환, idle/walk 입력·출력 배열, 상위 크기, 재질 이름/색 일치. LOD0 inverse-bind 행렬은 동일하고 일부 LOD1은 Meshopt 위치 양자화 보정에 따라 최대 0.000669 차이가 난다. 리그 자체를 재설계한 것이 아니며 이 차이는 `playback-report.json`의 실제 스키닝 검사와 함께 검증했다.

`playback-report.json`: 전후 5종×2 LOD에서 idle/walk 재생, 포징 6종, 관절 바인딩 4개, 비정상 좌표 0 확인. `robot-before.json`과 `robot-after.json`: 하니램봇을 그리는 `web/components/npc/mannequin.tsx` SHA-256 일치. public/models/characters에는 로봇 GLB가 없으며 현재 로봇은 이 절차적 메시로 표시된다.

전체 검사 로그: `lint.txt`, `typecheck.txt`, `unit.txt`, `build.txt`. 최종 코드 기준 lint·typecheck·build exit=0, unit 44파일/448개 모두 통과. 각 로그 마지막 exit 코드와 진행 원장에 기록했다.

## 인계

소유 경로만 커밋한다. 원본 레퍼런스·로봇 파일·외부 배포·계정·실사용 알림은 변경하지 않았다. `prepare-model.cjs`는 기존 T16 CC0 리그 원본 위치를 재사용하며, 재현에 필요한 로컬 다운로드 경로는 T16 기록과 같다. 최종 GLB 자체는 실행에 외부 다운로드를 요구하지 않는다.

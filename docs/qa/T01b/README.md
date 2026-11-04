# T01b 검증 · 디자인 시스템, 입장 화면, HUD 셸

검증일: 2026-11-04. 실제 로컬 브라우저와 Next.js 프로덕션 빌드에서 확인했다.

## 구현과 연결점

- `/`: 좌측 입장 카드, 성별 선택, 닉네임·비밀번호 검증, 가입/재로그인, 정적 공간 미리보기와 HUD 전환.
- `/dev/ui`: 18종 UI 컴포넌트와 7구역 색상 갤러리.
- `/dev/smoke`: 기존 T01a R3F 캔버스를 보존한 경로. 기존 스모크 테스트의 경로만 이에 맞게 조정했다.
- `web/components/ui/kit.tsx`: UI 컴포넌트 공개 진입점.
- `web/components/hud/`: 데스크톱·태블릿·휴대폰 셸, 설정, 로딩 화면.
- `web/app/(marketing)/auth-client.ts`: T05가 교체할 `AuthClient` 인터페이스와 로컬 목업.
- `web/app/(marketing)/landing-client.tsx`: T02 `LandingScene`의 공개 API를 연결할 `next/dynamic` 진입점. 현재 로컬 정적 어댑터를 사용한다.

새 패키지 의존성은 없다. 코디네이터 D4 요청에 따라 `tsconfig.json`의 `allowImportingTsExtensions: true`를 추가했다. Pretendard Variable v1.3.9 공식 WOFF2 서브셋 92개를 변경 없이 자체 호스팅하며 OFL 전문을 보존했다.
디자인 결정과 폰트 출처는 [ADR-001](../../decisions/ADR-001-design-tokens.md)에 기록했다.

## 검증 결과

| 명령 / 검사                   | 결과                                     | 증거                                                 |
| ----------------------------- | ---------------------------------------- | ---------------------------------------------------- |
| `pnpm -C web lint`            | 종료 0, 경고 0                           | [lint.txt](lint.txt)                                 |
| `pnpm -C web typecheck`       | 종료 0                                   | [typecheck.txt](typecheck.txt)                       |
| `pnpm -C web test`            | 2개 파일 / 11개 테스트 통과              | [test.txt](test.txt)                                 |
| `pnpm -C web build`           | 종료 0, 정적 라우트 생성 성공            | [build.txt](build.txt)                               |
| `pnpm -C web test:e2e`        | 12 통과 / 중복 화면 행렬 4개 의도적 skip | [e2e.txt](e2e.txt)                                   |
| axe / 4폭 × 5화면             | 모든 위반 0, serious·critical 0          | 각 `*-axe.json`                                      |
| 프로덕션 디자인 브라우저 검사 | 0 FAIL / 1 WARN                          | [출력](taste-browser.txt), [JSON](taste/report.json) |

E2E는 가입→HUD→출석→설정→로그아웃→재로그인, 수평 넘침, 브라우저 오류, 대화상자 초점 가두기·Escape·초점 복귀,
바텀시트 25/60/95%와 작은 시트에서 입력 접근, 토글·라디오·탭 키보드 선택, PIN 숫자 정제와 앞자리 0 보존,
갤러리·모달 컨트롤 44×44px 이상을 검사한다. 기존 WebGL 회전/동작 줄이기도 회귀 검사한다.

단위 테스트는 닉네임 규칙·비밀번호 길이, 가입/로그인·중복·잘못된 비밀번호, 평문 미저장,
저장소 쓰기 오류, 손상된 JSON/레코드의 한국어 오류 처리를 검사한다.

## 스크린샷

아래 PNG는 Playwright에서 각 폭 × 높이 1000px로 촬영한 전체 페이지 또는 지정 요소 캡처다.
실제 휴대폰 높이 812px에서의 초기 화면과 스크롤 흐름은 `taste/mobile-*.jpg`에도 남겼다.

| 폭   | 랜딩                     | 입장 카드              | HUD                  | 갤러리                   | 출석                        | 설정                      |
| ---- | ------------------------ | ---------------------- | -------------------- | ------------------------ | --------------------------- | ------------------------- |
| 375  | [보기](landing-375.png)  | [보기](entry-375.png)  | [보기](hud-375.png)  | [보기](gallery-375.png)  | [보기](attendance-375.png)  | [보기](settings-375.png)  |
| 768  | [보기](landing-768.png)  | [보기](entry-768.png)  | [보기](hud-768.png)  | [보기](gallery-768.png)  | [보기](attendance-768.png)  | [보기](settings-768.png)  |
| 1024 | [보기](landing-1024.png) | [보기](entry-1024.png) | [보기](hud-1024.png) | [보기](gallery-1024.png) | [보기](attendance-1024.png) | [보기](settings-1024.png) |
| 1440 | [보기](landing-1440.png) | [보기](entry-1440.png) | [보기](hud-1440.png) | [보기](gallery-1440.png) | [보기](attendance-1440.png) | [보기](settings-1440.png) |

## 디자인 검토와 스킬 해석

선택 방향은 **Split stage**, seed **878642072**, 재추첨 0회다. 입장 카드는 좁게 두고 공간이 남는 폭을 사용한다.
`design`, `frontend-design`, `design-taste-frontend`, `ui-ux-pro-max`, `ui-styling`을 적용했다.

브라우저 검사 명령:

```powershell
pnpm -C web build
pnpm -C web start --hostname 127.0.0.1 --port 3180
node C:/Users/dohwa/.agents/skills/design-taste-frontend/scripts/inspect.mjs http://127.0.0.1:3180 --out docs/qa/T01b/taste --widths 1440,1024,768,375 --app
```

실제 Pretendard 적용률 100%, 헤드라인 4폭 모두 2줄, 수평 넘침 없음. 남은 `rainbow-chart` 경고는 차트가 아닌
마스터 §4.5의 **7개 구역 색상**이다. 명세에 따라 유지한다. 해당 스크린샷 8장을 모두 시각 검토했다.

[소스 휴리스틱 검사](taste-source.txt)는 10 FAIL / 12 WARN을 표시했다. 이 검사는 애플리케이션 문맥을 판단하지 못하며 다음을 포함한다.
글래스 패널의 그림자/하이라이트 보더, 선택·포커스 링, 탭·데이터 행 구분선, 입장 카드의 짧은 안내 문구는 이 앱의 디자인 결정으로 유지했다.
`padStart(2, "0")` 경고는 순번 장식이 아니라 비밀번호 해시의 바이트를 16진수로 직렬화하는 코드다.
소스 휴리스틱의 통과로 보고하지 않으며, 실제 앱 모드 브라우저 검사와 axe 결과를 구분한다.

### 시각 검토 기록

ROUND 1

- Seen in one second: 어두운 가상 헬스장과 좌측 입장 양식.
- Idea (one sentence): 처음 온 사람에게 차분한 입장 동선을 주고 공간을 크게 보여 준다.
- Live thing: 가입·로그인, 성별 선택, HUD 기록 패널, 갤러리 조작.
- Layout words by section: landing=좁은 입력+넓은 공간 / HUD=가장자리 도구 / gallery=기능별 샘플.
- Scores: design 6.5 · usability 7 · creativity 7 · content 5 → overall 6.5 (실서비스 완성도 기준의 보수적 자체 평가).
- Caps applied: T01b 명세상 정적 장면·시연 프로필이므로 완성 콘텐츠 점수 상한 5, 첫 화면 아래에 입장 버튼이 오는 짧은 화면의 사용성 상한 7. 미술·실사용자 평가를 대신하지 않는다.
- Top three problems: 갤러리 색 스와치가 보이지 않음 → 크기와 구역별 Pill 색을 보완; 휴대폰 이모트 마지막 라벨 줄바꿈 → 세로 아이콘+한 줄 라벨 구성; 달력 보이는 숫자와 접근성 이름 불일치 → `일` 표기를 일치시킴.

ROUND 2

- Seen in one second: 입장 카드의 큰 안내와 라임 CTA, 이름이 붙은 7구역 공간.
- Idea (one sentence): 입력을 따라 입장하면 필요한 도구만 가장자리에 남는다.
- Live thing: 입장·로그아웃·재로그인과 시트의 키보드 조작.
- Layout words by section: landing=입력/장면 분리 / mobile=장면→입력 / HUD=가장자리 / gallery=기능별.
- Scores: design 6.5 · usability 7 · creativity 7 · content 5 → overall 6.5 (위와 같은 완성 콘텐츠 상한 적용).
- Caps applied: 실제 3D·인증·기록이 아직 후속 작업이므로 시각 샘플의 정돈을 제품 완성도로 과대평가하지 않는다.
- Top three remaining limits: 작은 화면에서 입장 CTA까지 스크롤 필요; 태블릿의 예시 장면은 공간감을 위해 좌우가 일부 잘림; 실제 아바타·공간·프로필은 T02 이후 교체 대상. 명세에서 정한 현재 범위의 완료를 막는 오류는 아니며, 이후 실제 장면 통합 때 재평가한다.

외부 사진·영상은 도입하지 않았다. 공간 SVG는 이 작업에서 만든 원본 예시이며 실제 월드 배치의 근거가 아니다.

## 통합 시 남은 일

- T02의 실제 `LandingScene`을 연결하고 `entered`·`onEntered` 전환을 통합한다. world/lib/world/layout 소유 경로는 수정하지 않았다.
- T05에서 목업 `AuthClient`를 서버 인증으로 교체한다. 목업은 브라우저 저장소 한정이며, 닉네임 중복 범위도 같은 브라우저에 한정된다.
  비밀번호는 salt+PBKDF2 해시로 저장하지만 실제 계정 보안·동시 가입·세션 보호를 구현한 서버 인증이 아니다. 사용 화면에도 체험 모드와 다른 서비스 비밀번호 재사용 금지를 표시한다.
- 기록·출석·문의·인스턴스 인원은 예시이며, 설정 값 대부분은 화면 체험용이다. 로딩 진행률도 목업 전환 표시다.
- 개발·미리보기 서버는 QA 후 종료했고 3100·3180 포트에 남은 리스너가 없음을 확인했다. 외부 배포·외부 계정 생성·메시지 전송은 수행하지 않았다.

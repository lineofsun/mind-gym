from pathlib import Path
import json
root=Path('docs/qa/T14')
before=json.loads((root/'before/metrics.json').read_text(encoding='utf-8'))
after=json.loads((root/'after/metrics.json').read_text(encoding='utf-8'))
labels={'entered':'입장 직후','free':'프리웨이트','yoga':'요가·명상','cardio':'유산소','posing':'포징 룸'}
lines=['# T14 실내 디테일 보완 검증','', '2026-11-04 · Task task_8b0e058ce461 · Dispatch ctx_b6a27b893377','',
'## 구현 결과','',
'- 천장 패널·라인 조명, 천장 그리드·덕트, 벽 도장·하단 몰딩, 구역색 행잉 사인과 유리 투명도 보완. 기존 그림자·후처리 끔 유지.',
'- 자체 생성한 1024×1024 WebP 두 장으로 고무 매트와 우드 판재를 표현. 요가·명상 바닥과 데드리프트 플랫폼에 우드 적용.',
'- 카운터 상판·루버·모니터·간접광·탁상 정수기·수건, 락커 문·손잡이·통풍구, 벤치·화분·거울 프레임·포징 조명 프레임, 요가 쿠션·블록 보완.',
'- 덤벨과 컬러 원판을 인스턴스로 구성하고 머신 프레임·패드·케이블·스택 이음선·랙 구멍을 보완. 바닥 2개 메시, 사인 1개 아틀라스 메시, 벽 2개 메시, 기구는 형태/재질 배치.',
'- 원래 177개 장비 ID를 모두 유지. 레이아웃·내비메시·충돌·NPC·캐릭터·포징 파일 수정 없음. T12b의 카메라와 입장 중 천장 생략 동작 유지.','',
'## 전후 PNG','',
'- [랜딩·입장 비교](comparison-entry.png) · [4구역 비교](comparison-zones.png).',
'- 원본: before/{landing,entered,free,yoga,cardio,posing}.png.',
'- 결과: after/{landing,entered,free,yoga,cardio,posing}.png.',
'- 실제 브라우저 화면이며 이미지 생성/리터칭을 하지 않음. 비교 시트는 원본 PNG를 축소 배치한 것.',
'- 캡처 좌표·방향·줌을 동일하게 맞춘 QA 전용 위치 설정을 사용. 경로 탐색/이동 회귀는 이 캡처로 검증했다고 주장하지 않음.','',
'## 성능','',
'Chromium headless, ANGLE D3D11 Intel UHD, PC 1440×900 / 모바일 Pixel 7 viewport 375×812, deviceScaleFactor 1. 실제 휴대폰 성능으로 일반화하지 않는다. Low DPR 0.75, Medium DPR 1. 그림자·후처리는 꺼짐.',
'', '변경 전은 기존 gl.info 기반 진단 표본, 변경 후는 워밍업 후 실제 WebGL2 draw 호출을 120프레임 계측한 최대값이다. NPC 위치·프러스텀에 따라 호출 수가 달라지며 T13 캐릭터 작업이 병행되었으므로 차이를 전부 T14만의 효과로 해석하지 않는다.','',
'| PC Medium 장면 | 변경 전 calls | 변경 후 최대 calls | 변경 후 최대 tris | FPS | 텍스처 MiB 상한 |',
'|---|---:|---:|---:|---:|---:|']
for a in after:
    if a['mobile']: continue
    b=next(b for b in before if not b['mobile'] and b['name']==a['name'])
    lines.append(f"| {labels[a['name']]} | {b['calls']} | {a['gpuCallsMax']} | {a['gpuTrianglesMax']:,} | {a['gpuMeasuredFps']:.1f} | {a['textureMemoryMiBUpperBound']:.2f} |")
lines+=['','| 모바일 에뮬레이션 | 장면 | 최대 calls | 최대 tris | FPS | 텍스처 MiB 상한 |','|---|---|---:|---:|---:|---:|']
for a in after:
    if not a['mobile']:continue
    lines.append(f"| {a['tier']} | {labels[a['name']]} | {a['gpuCallsMax']} | {a['gpuTrianglesMax']:,} | {a['gpuMeasuredFps']:.1f} | {a['textureMemoryMiBUpperBound']:.2f} |")
lines+=['',
'**잔여 예산 초과:** PC Medium 포징 룸 172 calls > 150, 모바일 Low 포징 룸 121 calls > 100. 일반 구역은 예산 내이며 삼각형·텍스처 메모리·모바일 FPS 기준은 모든 측정 장면에서 충족했다. 포징 룸의 기존 초과는 개선됐지만 해소되지 않았고, T14 수정 금지 범위인 포징 캐릭터/거울 최적화에 대해 코디네이터에게 조정을 요청했다. 전체 드로우콜 예산 통과로 보고하지 않는다.',
'',
'텍스처 메모리는 WebGL 텍스처 할당 크기에 RGBA8 + 전체 mip chain을 적용한 보수적 상한 추정이다. VRAM 계측 도구의 실측치가 아니며 렌더 타깃/드라이버 오버헤드는 포함하지 않는다. 신규 파일 두 장은 합계 223,782 bytes, 원본 1K 타일 두 장의 GPU 상한은 약 10.67 MiB이며 1K 사인 아틀라스는 약 5.33 MiB다.',
'',
'- 원시 결과: [before/metrics.json](before/metrics.json), [after/metrics.json](after/metrics.json), [final-capture.log](final-capture.log).',
'- 브라우저 pageerror: 15개 측정 장면 모두 0.',
'',
'## 검사','',
'| 검사 | 결과 | 증거 |','|---|---|---|',
'| lint | 통과, 경고 0 | lint.log |',
'| typecheck | 통과 | typecheck.log |',
'| unit | 40파일 / 422개 통과 | unit.log |',
'| content:validate | 통과, 11구역·177장비·15,576쌍 확인·통로 최소 2m | content.log |',
'| build | 통과 | build.log |',
'| 장비 식별자 | 177/177 보존, 변환 좌표 유한 | equipment-identity.json |',
'| 브라우저 | 데스크톱 및 모바일 Low/Medium 화면·성능 캡처 완료 | after/metrics.json |',
'',
'모든 무거운 단계는 공용 heavy.lock을 CreateNew + DeleteOnClose로 각 단계마다 획득/반환했다. 개발 서버는 3714번을 사용하고 캡처 종료 finally에서 소유 프로세스 트리만 종료한다. 비용 발생·외부 배포 없음.',
'',
'## 검토·인계','',
'전후 시안은 코디네이터 status msg_5a297ec6ec70, 비교 시트 msg_5e1fb6c4eed5로 사용자 확인 요청했다. 작업 명세의 “먼저 전후 PNG를 status로 보내 사용자 확인 후 커밋” 조건에 따라 승인 전 커밋하지 않는다. 포징 잔여 예산 조정 질문은 msg_dea0064d9f5b로 전달했다.',
'']
(root/'v1-report.md').write_text('\n'.join(lines),encoding='utf-8')
print(root/'v1-report.md')

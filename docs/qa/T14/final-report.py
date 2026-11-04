from pathlib import Path
import json

root=Path('docs/qa/T14')
rows=json.loads((root/'final/metrics.json').read_text(encoding='utf-8'))
before=json.loads((root/'before/metrics.json').read_text(encoding='utf-8'))
names={'entered':'입장 직후','reception':'인포데스크','free':'프리웨이트','yoga':'요가·명상','cardio':'유산소','conditioning':'컨디셔닝','posing':'포징 룸'}
groups=[('PC Medium',[r for r in rows if not r['mobile']],150,500000,256),('모바일 Low',[r for r in rows if r['mobile'] and r['tier']=='low'],100,250000,160),('모바일 Medium',[r for r in rows if r['mobile'] and r['tier']=='medium'],150,500000,256)]
summary=[]
for label,items,calls,tris,memory in groups:
    result={'tier':label,'scenes':len(items),'callsMax':max(r['gpuCallsMax'] for r in items),'trianglesMax':max(r['gpuTrianglesMax'] for r in items),'textureMiBUpperBound':max(r['textureMemoryMiBUpperBound'] for r in items),'fpsMin':min(r['gpuMeasuredFps'] for r in items)}
    result['budgetPass']=result['callsMax']<=calls and result['trianglesMax']<=tris and result['textureMiBUpperBound']<=memory and result['fpsMin']>=30
    assert result['budgetPass'], result
    summary.append(result)
assert len(rows)==21 and all(r['gpuFrames']==120 and not r['errors'] and r['interior']['loaded']==r['interior']['expected']==18 for r in rows)
(root/'performance-summary.json').write_text(json.dumps(summary,indent=2,ensure_ascii=False),encoding='utf-8')
identity=json.loads((root/'equipment-identity.json').read_text(encoding='utf-8'))
text=['# T14 실내 인테리어 최종 검증','',
'2026-11-04. Task `task_8b0e058ce461`, Dispatch `ctx_b6a27b893377`. 레퍼런스의 블랙 노출 천장·선형 LED·다크 고무·목재·시티뷰 분위기를 적용했다. 타사 로고·원본 이미지·문구는 포함하지 않았다.','',
'## 변경 결과','',
'- 층고 4.2→4.7m와 외벽·유리·기둥·천장·조명·행잉 사인 높이 연동. 기존 독립 칸막이와 거울의 고정 높이는 유지했다.',
'- 노출 덕트·케이블 트레이·흡음 배플·슬림 LED, 구역별 액센트/색온도, 원본 MIND GYM 리셉션 월과 한글 사인·기하 아이콘·정적 운동 팁·프리웨이트 거울 면을 추가했다.',
'- CC0 고무/목재/도장 벽 1K WebP 8장(1,066,304 bytes), 자체 잔디 타일, 1K 공용 사인/그래픽/시티뷰 아틀라스를 사용한다. Low는 Lambert 색상 맵, Medium은 노멀·거칠기 맵을 사용한다.',
'- T15 공급 모델 34종 중 18종을 71곳에 적용했고 64개 기존 장비 시각 메시를 교체했다. 공통 256px 팔레트를 이용해 모델 전체 118,480 삼각형을 1 draw call로 병합했다. 압축 모델의 정규화 정수 속성을 float로 복원하고 mesh.matrixWorld를 적용한 뒤 월드 좌표로 병합한다.',
'- 모델은 기존 장비 외곽선 안에 균일하게 맞추며 벤치/수납함 위 소품만 추가했다. 장비 클릭은 병합 삼각형 범위를 기존 ID로 연결한다. 177/177 ID, 배치·충돌·내비 데이터 보존 검사 통과.',
'- 승인된 포징 성능 범위에서 14개 몸통·팔다리를 인스턴싱하고 머리/거울 정적 표면/프레임을 병합했다. 관절·포즈·머리 숨김·거울 복제·카메라 동작은 유지한다. 포징 보조 조명은 동일한 위치/밝기로 미리 마운트하고 진입 시 강도만 전환한다.',
'- 그림자·후처리는 계속 꺼져 있다. 새 조명은 shadow map이나 렌더 타깃을 만들지 않는다.','',
'## 전후 PNG','',
'- [착수 전→최종 랜딩·입장](comparison-entry.png), [착수 전→최종 4구역](comparison-zones.png).',
'- [확장 전→최종 랜딩·입장·인포데스크](v2-comparison-entry.png), [확장 전→최종 5구역](v2-comparison-zones.png).',
'- 원본 PNG: `before/`, `v2-before/`, `final/`. 최종은 랜딩·입장·인포데스크·프리웨이트·요가·유산소·컨디셔닝·포징 8장과 모바일 입장 2장이다.',
'- 결정적 카메라 비교용 위치 설정을 사용했다. 경로 이동 자체의 회귀 증거는 포징 E2E에 별도로 남겼다.','',
'## 성능','',
'Chromium headless, ANGLE D3D11 / Intel UHD. PC 1440×900, 모바일 Pixel 7 viewport 375×812, deviceScaleFactor 1, Low DPR 0.75 / Medium DPR 1. 실제 스마트폰이나 CPU 제한을 적용한 실기기 결과로 일반화하지 않는다.',
'실제 WebGL2 drawElements/drawArrays/instanced 호출을 워밍업 이후 120프레임 계측했다. 표의 호출/삼각형은 각 장면의 최대값이다. 첫 로드/셰이더 준비 지연은 이 정상 상태 FPS에 포함하지 않는다. 모든 장면에서 모델 18/18개가 로드됐고 pageerror는 0개였다.','',
'| 환경 | 최대 calls | 최대 tris | 텍스처 MiB 상한 | 최저 FPS | 예산 |',
'|---|---:|---:|---:|---:|---|']
for r in summary:text.append(f"| {r['tier']} | {r['callsMax']} | {r['trianglesMax']:,} | {r['textureMiBUpperBound']:.2f} | {r['fpsMin']:.2f} | 통과 |")
text+=['','| PC Medium 장면 | 착수 전 진단 calls | 최종 실제 최대 calls | 최종 tris | FPS |','|---|---:|---:|---:|---:|']
for r in groups[0][1]:
    b=next((x for x in before if x['name']==r['name'] and not x['mobile']),None)
    value=str(b.get('gpuCallsMax',b['calls'])) if b else '—'
    text.append(f"| {names[r['name']]} | {value} | {r['gpuCallsMax']} | {r['gpuTrianglesMax']:,} | {r['gpuMeasuredFps']:.2f} |")
text+=['','초기 값은 기존 gl.info 진단, 최종 값은 실제 WebGL 호출 표본이므로 차이를 정밀한 단일 변수 벤치마크로 해석하지 않는다. NPC 위치와 병행 T12/T13 변경에 따라 수치가 달라진다. v1 포징 예산 초과는 최종 최적화에서 해소됐다.',
'텍스처 메모리는 WebGL 할당 크기에 RGBA8+전체 mip chain을 적용한 보수적 상한 추정이다. 드라이버 오버헤드까지 포함한 VRAM 실측이 아니다. 원시 결과: [final/metrics.json](final/metrics.json), [performance-summary.json](performance-summary.json).','',
'## 검증','',
'| 검사 | 결과 | 증거 |','|---|---|---|']
for stage,label in [('lint','lint'),('typecheck','typecheck'),('unit','전체 단위'),('content','content:validate(layout 포함)'),('build','프로덕션 build'),('posing-e2e','포징·장비 클릭 E2E')]:
    path=root/f'final-{stage}.log'
    log=path.read_text(encoding='utf-8-sig',errors='replace') if path.exists() else ''
    status='통과' if 'exit=0' in log else '실행 중 / 확인 필요'
    text.append(f'| {label} | {status} | [{path.name}]({path.name}) |')
text+=['','단위 검사는 40파일/424개이며 메모리 경합을 줄이기 위해 `--maxWorkers=2`로 실행했다. 최초 기본 병렬 실행의 암호 해시·콘텐츠 파일 검사 5초 시간초과는 보존된 `v2-unit.log`에 기록했고, 제한 병렬 재실행에서 모두 통과했다.',
'포징 E2E는 기존 픽셀·포즈 assertions를 유지했다. T12의 새 진입 각도에 맞춰 테스트에서 북향을 명시하고, 방 밖에서 QA 전역이 해제되는 경우 기존 검사기 참조를 유지했다. 실제 거울 상의 픽셀·1인칭 머리 픽셀·유지 완료·시점 복귀·거울 업데이트 중단을 검사한다.',
'추가 장비 클릭 E2E는 PC와 모바일에서 실제 러닝머신을 클릭/탭해 `treadmill_12` 선택을 확인한다. 이 검사에서 터치 컨트롤러의 `ids[instanceId]` 계약을 확인했고, 병합 메시의 raycast가 삼각형 구간을 instanceId로 반환하도록 고쳤다. player-controller는 변경하지 않았다. 카메라 뒤쪽 장비의 가림을 피하도록 테스트만 장비 앞 1인칭으로 초기화했다.',
'천장 카메라: pitch ±1.15, zoom 0.7/6 네 조합 모두 camera.y ≤4.4m 확인. [ceiling-camera.json](final/ceiling-camera.json). 장비/모델 경계와 ID 검사: [equipment-identity.json](equipment-identity.json).','',
'## 출처·인계','',
'- [Poly Haven Rubber Tiles](https://polyhaven.com/a/rubber_tiles), [Wooden Floor 01](https://polyhaven.com/a/wooden_floor_01), [Beige Wall 001](https://polyhaven.com/a/beige_wall_001), [공식 CC0 라이선스](https://polyhaven.com/license). 원본은 LOCALAPPDATA 격리 폴더, 처리 WebP만 저장소에 포함한다.',
'- T15 공급 고정 커밋 `db882be039754d7a8f3d548db5be34d83000b3d9`, `materialKey=interior-palette-ee89e18377fd`. [T15 검증](../T15/), [전체 라이선스](../../ASSETS_LICENSES.md). T15가 제공한 CC0 모델과 메타데이터를 사용했으며 원본 스크립트를 실행하지 않았다.',
'- manifest SHA256 `dd0ef3ac8e88cb55f0d1102a7a0934672af2ac3c28d730e67d07aa0c3c284624`. 고정 커밋의 Git blob 일치와 GLB 34개 SHA256 일치 확인: [model-contract.json](model-contract.json).',
'- 무거운 단계마다 `%LOCALAPPDATA%/MIND_GYM/heavy.lock`을 CreateNew+DeleteOnClose로 획득/반환했다. 개발 서버 3714와 QA 브라우저는 각 실행 종료 시 소유 프로세스만 종료한다.',
'- 시안은 코디네이터 status로 먼저 전달하고 승인 후 경로 지정 커밋한다. 외부 배포·유료 작업 없음.']
(root/'README.md').write_text('\n'.join(text)+'\n',encoding='utf-8')
print(json.dumps(summary,ensure_ascii=False))

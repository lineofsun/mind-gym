from pathlib import Path
import json,hashlib
from PIL import Image,ImageDraw,ImageFont
here=Path(__file__).resolve().parent;root=here.parents[3]
m=json.loads((here/'manifest.runtime.json').read_text(encoding='utf-8'));rows=[];total=0;records=[]
for c in m['characters']:
    report=json.loads((here/'candidates'/c['id']/'output-report.json').read_text());play=json.loads((here/'candidates'/c['id']/'playback-report.json').read_text());assert all(r['passed'] for r in play)
    for lod in report['lods']:
        target=root/'web/public/models/characters'/c['id']/f'lod{lod["lod"]}.glb';assert hashlib.sha256(target.read_bytes()).hexdigest()==lod['sha256'];total+=target.stat().st_size
    rows.append(f'| {c["id"]} | {c["heightCm"]} | '+ ' / '.join(str(l['triangles']) for l in report['lods'])+' | '+' / '.join(str(l['bytes']) for l in report['lods'])+' |')
    records.append({'id':c['id'],'lods':report['lods'],'playbackVerified':True,'source':c['input']})
(here/'runtime-manifest.json').write_text(json.dumps({'humanCharacters':6,'runtimeFiles':12,'totalBytes':total,'robot':'existing code robot retained','characters':records},ensure_ascii=False,indent=2),encoding='utf-8')
text=f'''# T13 최종 인계 — TRELLIS 사람 캐릭터 6종

2026-11-04 20:40 KST 기준. 사용자 제공 결과를 6종·12개 GLB로 적용했다. 하니램봇은 기존 코드 로봇을 유지한다. 최초 3단 툰·림·외곽선 공용 코드 커밋은 `178a9e898cf6cf2083e964e725c1ffc500511b56`이며, 최종 TRELLIS는 원본 색을 유지하는 unlit 모드다.

## 적용과 예산

| 인물 | 키 cm | LOD0 / LOD1 삼각형 | LOD0 / LOD1 bytes |
|---|---:|---:|---:|
{chr(10).join(rows)}

사람 6종 전체 합계는 **{total:,} bytes**, 6,000,000-byte 제한 안이다. 원본이 1K이므로 업스케일하지 않았고, LOD0 WebP 품질 90·LOD1 84를 사용했다. 최종 작업 중 합의된 LOD 예산은 30k/8k이며, 입력 자체가 낮은 삼각형 수여서 두 LOD의 형상은 보존했다.

상체는 승인된 하체 파생 형상을 유지하고 흰 티만 재채색했다. 남성 방문자 손은 공식 CC0 Hand – Realistic, 여성 두 인물의 손은 공식 Body Female – Realistic에서 손만 추출했다. 손목 경계는 연결했고 남성 등판의 과도한 구운 음영을 완화했다. 손은 연결된 메시 영역으로 분리해 손·전완에 묶었고 손가락은 휴지 형태로 고정했다. 걷기 손목은 전완의 비틀림을 상쇄한다.

## 확인한 항목

- 12개 GLB 실제 GLTFLoader 로드, WebP·meshopt 디코드, 53본, idle/walk/wave 보존.
- 각 클립을 30fps로 샘플링한 모든 정점의 유한성·크기 검사, LOD0 정면/측면/45도 및 걷기·인사 PNG 검토.
- 손끝이 허벅지 본에 연결되던 오류를 정점별 추적으로 확인해 수정. 의상에 손 본 영향이 들어가지 않도록 분리.
- `pnpm -C web typecheck`: 통과. 재질·텍스처 해제·포징 리그 관련 단위 **8건 통과**. 수정한 TS/TSX 파일 lint도 별도 통과.
- 출력 SHA256와 main에 복사된 12개 파일 SHA256 일치. 교체 전 원본은 각 후보 폴더의 `previous-lod*.glb`로 보존(커밋 제외).

공용 재질·맵 해제를 NPC/방문자/포징 로더에 연결했다. 포징 체험에서 방문자 ID가 빠져 마네킹만 표시하던 코드를 수정했고, 인물별 키를 유지한다. 실제 앱 포징룸의 6포즈 화면 검증은 이번 마감에서 생략했으므로 V-final 확인이 필요하다.

## 비교와 남은 확인

`idle-lineup.png`, `walk-lineup.png`, `idle-side-lineup.png`, `before-after-trainers.png`가 리뷰 자료다. 개별 PNG와 검사 JSON은 `candidates/<id>/`에 있다. `runtime-manifest.json`은 실제 배포 파일의 크기·해시·클립 근거다.

20:30 코디네이터의 사용자 마감 지시에 따라 전체 lint/build·모바일 성능·추가 로봇 비교는 생략했고, V-final이 최종 커밋에서 build/FPS를 확인한다. 3613 개발 서버는 시작하지 않았으며, 브라우저 검사 때 쓴 3616 서버와 브라우저는 매번 종료했다.

후속 품질 항목: 요가 손의 잔여 어두운 텍스처와 손목 밴드 접합, 상체 티의 가는 경계 픽셀/가랑이 음영, 큰 팔 올림 포즈의 옷 접힘. 전 포즈에서 관통이 없음을 보장한 검사는 아니다. 노멀맵·표정/Growth 모프는 새로 생성하지 않았다. 원본·외부 .blend는 보존했고, 이전에 중단한 MPFB/전신 베이스 후보는 제품에 넣지 않았다.
'''
(here/'FINAL_REVIEW.md').write_text(text,encoding='utf-8')
font=ImageFont.truetype('C:/Windows/Fonts/malgun.ttf',22);canvas=Image.new('RGB',(2400,760),'#edf0f3');draw=ImageDraw.Draw(canvas);before=Image.open(here.parent/'before-trainers.png')
for i,c in enumerate(m['characters'][:3]):
    for k,img in enumerate([before.crop((i*600,150,(i+1)*600,1230)),Image.open(here/'candidates'/c['id']/'lod0-front.png')]):
        img.thumbnail((400,650));x=(i*2+k)*400;canvas.paste(img,(x+(400-img.width)//2,70));draw.text((x+18,25),c['id']+(' · 변경 전' if k==0 else ' · 적용 후'),font=font,fill='#243442')
draw.text((20,725),'기존 베타 → TRELLIS 적용 · 대기 자세/카메라가 다른 형상·재질 비교',font=font,fill='#243442');canvas.save(here/'before-after-trainers.png')
print('FINAL_REVIEW_READY',total)

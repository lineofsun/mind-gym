from pathlib import Path
from PIL import Image, ImageOps, ImageDraw, ImageFont
import sys
root=Path('docs/qa/T14')
before=sys.argv[1] if len(sys.argv)>1 else 'before'
after=sys.argv[2] if len(sys.argv)>2 else 'after'
prefix='v2-' if before.startswith('v2-') else ''
font=ImageFont.truetype('C:/Windows/Fonts/malgun.ttf',22)
small=ImageFont.truetype('C:/Windows/Fonts/malgun.ttf',17)
entry=[('landing','랜딩'),('entered','입장 직후')]+([('reception','인포데스크')] if prefix else [])
zones=[('free','프리웨이트'),('yoga','요가·명상'),('cardio','유산소')]+([('conditioning','컨디셔닝·잔디 트랙')] if prefix else [])+[('posing','포징 룸')]
if '--available' in sys.argv:
    zones=[row for row in zones if (root/after/f'{row[0]}.png').exists()]
for name,rows in [('comparison-entry',entry),('comparison-zones',zones)]:
    cellw,cellh=720,450
    sheet=Image.new('RGB',(cellw*2,70+len(rows)*(cellh+36)), '#17232b')
    draw=ImageDraw.Draw(sheet)
    draw.text((24,20),'변경 전',font=font,fill='white');draw.text((cellw+24,20),'T14 실내 디테일 보완',font=font,fill='white')
    for row,(slug,label) in enumerate(rows):
        for col,phase in enumerate([before,after]):
            im=Image.open(root/phase/f'{slug}.png').convert('RGB')
            fit=ImageOps.contain(im,(cellw,cellh))
            x=col*cellw+(cellw-fit.width)//2;y=70+row*(cellh+36)
            sheet.paste(fit,(x,y));draw.text((col*cellw+18,y+cellh+6),label,font=small,fill='#d5e2df')
    sheet.save(root/f'{prefix}{name}.png')
    print(root/f'{prefix}{name}.png')

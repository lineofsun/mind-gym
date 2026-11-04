from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
here=Path(__file__).resolve().parent
ids=['trainer_lower','trainer_upper','trainer_free','trainer_yoga','visitor_male','visitor_female']
names=['하체 트레이너','상체 트레이너','프리 트레이너','요가 트레이너','방문자 남성','방문자 여성']
font=ImageFont.truetype('C:/Windows/Fonts/malgun.ttf',24)
for name,filename in [('idle-lineup','lod0-front.png'),('walk-lineup','walk-front.png'),('wave-lineup','wave-front.png'),('idle-side-lineup','idle-side.png')]:
    canvas=Image.new('RGB',(1440,1460),'#edf0f3');draw=ImageDraw.Draw(canvas)
    for i,(character,label) in enumerate(zip(ids,names)):
        img=Image.open(here/'candidates'/character/filename).convert('RGB');img.thumbnail((480,660))
        x=(i%3)*480;y=(i//3)*730
        canvas.paste(img,(x+(480-img.width)//2,y+45));draw.text((x+24,y+10),label,fill='#263341',font=font)
    draw.text((24,1430),'실제 브라우저 GLB · 손·의상 세부 보정 진행 중',fill='#263341',font=font)
    canvas.save(here/(name+'.png'))

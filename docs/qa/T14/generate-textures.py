"""T14 오리지널 1K 반복 타일. 외부 이미지/라이선스 자산을 사용하지 않는다."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

out = Path('web/public/textures/interior')
out.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(1404)
size = 1024
grain = rng.normal(0, 3, (size, size))
rubber = np.clip(154 + grain, 0, 255).astype('uint8')
rubber = Image.fromarray(np.stack([rubber] * 3, axis=2))
draw = ImageDraw.Draw(rubber)
for _ in range(17000):
    x, y = rng.integers(0, size, 2)
    radius = int(rng.choice([0, 1, 1, 2]))
    v = int(rng.choice([113, 126, 171, 183, 195]))
    for dx in [-size, 0, size]:
        for dy in [-size, 0, size]:
            if -3 <= x + dx <= size + 3 and -3 <= y + dy <= size + 3:
                draw.ellipse((x+dx-radius, y+dy-radius, x+dx+radius, y+dy+radius), fill=(v,v,v))
draw.line((0,0,size,0), fill=(126,126,126), width=2)
draw.line((0,0,0,size), fill=(126,126,126), width=2)
rubber.save(out / 'rubber-speckle-1k.webp', quality=88, method=6)

y, x = np.mgrid[0:size, 0:size]
plank = y // 128
variation = np.array([0,8,-4,4,-7,7,-1,-5])[plank]
grain = 3*np.sin(y*.64 + 1.6*np.sin(x*2*np.pi/size)) + 2*np.sin(y*1.63 + 2*np.sin(x*4*np.pi/size))
grain += rng.normal(0,.8,(size,size))
base = np.stack([199+variation+grain, 168+variation+grain, 123+variation+grain],axis=2)
wood = Image.fromarray(np.clip(base,0,255).astype('uint8'))
draw = ImageDraw.Draw(wood)
for row in range(8):
    draw.line((0,row*128,size,row*128),fill=(153,123,87),width=2)
    seam = (row % 3) * 341
    draw.line((seam,row*128,seam,(row+1)*128),fill=(153,123,87),width=2)
wood.save(out / 'oak-planks-1k.webp', quality=90, method=6)
print([(p.name,p.stat().st_size) for p in out.glob('*.webp')])

from pathlib import Path
from PIL import Image, ImageDraw
import numpy as np
size=1024
rng=np.random.default_rng(14047)
grain=rng.normal(0,3,(size,size))
base=np.stack([60+grain,94+grain,62+grain],axis=2)
image=Image.fromarray(np.clip(base,0,255).astype('uint8'))
draw=ImageDraw.Draw(image)
for _ in range(120000):
    x,y=rng.integers(0,size,2)
    length=int(rng.integers(2,8))
    color=[(74,109,69),(84,118,73),(48,83,54),(64,101,63)][int(rng.integers(0,4))]
    draw.line((int(x),int(y),int(x)+1,int(y)+length),fill=color,width=1)
    if y+length>=size:draw.line((int(x),int(y)-size,int(x)+1,int(y)+length-size),fill=color,width=1)
out=Path('web/public/textures/interior/turf-fibers-1k.webp')
image.save(out,quality=86,method=6)
print(out, out.stat().st_size)

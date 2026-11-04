"""Convert verified CC0 image data; never executes downloaded content."""
from pathlib import Path
from PIL import Image, ImageEnhance
import hashlib, json, os

source = Path(os.environ['LOCALAPPDATA']) / 'MIND_GYM/downloads/polyhaven-T14-20261104-1850'
out = Path('web/public/textures/interior')
records = []
for asset, slug in [('rubber_tiles', 'rubber-tiles'), ('wooden_floor_01', 'wood-floor')]:
    for channel, suffix in [('Diffuse', 'color'), ('Rough', 'rough'), ('nor_gl', 'normal')]:
        original = source / f'{asset}-{channel}.jpg'
        im = Image.open(original).convert('RGB')
        assert im.size == (1024, 1024)
        if channel == 'Diffuse' and asset == 'rubber_tiles':
            # Preserve photographed wear and joints while lifting indoor readability.
            im = ImageEnhance.Brightness(im).enhance(2.2)
        if channel == 'Diffuse' and asset == 'wooden_floor_01':
            im = ImageEnhance.Color(im).enhance(.72)
            im = ImageEnhance.Brightness(im).enhance(1.12)
        dest = out / f'{slug}-{suffix}-1k.webp'
        im.save(dest, 'WEBP', quality=92, method=6)
        records.append({'asset':asset,'map':channel,'source':str(original),'source_sha256':hashlib.sha256(original.read_bytes()).hexdigest(),'output':str(dest),'sha256':hashlib.sha256(dest.read_bytes()).hexdigest(),'bytes':dest.stat().st_size})
wall_source = Path(os.environ['LOCALAPPDATA']) / 'MIND_GYM/downloads/polyhaven-T14-wall-20261104-1858'
for channel, suffix in [('Diffuse', 'color'), ('nor_gl', 'normal')]:
    original = wall_source / f'beige_wall_001-{channel}.jpg'
    im = Image.open(original).convert('RGB')
    assert im.size == (1024, 1024)
    if channel == 'Diffuse':
        im = ImageEnhance.Color(im).enhance(.15)
        im = ImageEnhance.Brightness(im).enhance(1.55)
    dest = out / f'painted-wall-{suffix}-1k.webp'
    im.save(dest, 'WEBP', quality=90, method=6)
    records.append({'asset':'beige_wall_001','map':channel,'source':str(original),'source_sha256':hashlib.sha256(original.read_bytes()).hexdigest(),'output':str(dest),'sha256':hashlib.sha256(dest.read_bytes()).hexdigest(),'bytes':dest.stat().st_size})
Path('docs/qa/T14/public-textures.json').write_text(json.dumps(records,indent=2),encoding='utf-8')
print(json.dumps({'maps':len(records),'bytes':sum(r['bytes'] for r in records)}))

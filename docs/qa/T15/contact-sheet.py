"""실제 GLB를 GLTFLoader로 렌더한 PNG를 콘택트 시트로 배치한다."""
import json
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

qa = Path(__file__).resolve().parent
root = qa.parents[2]
manifest = json.loads((root / "web/public/models/interior/manifest.json").read_text(encoding="utf-8"))
font_path = "C:/Windows/Fonts/malgun.ttf"
font = ImageFont.truetype(font_path, 21)
small = ImageFont.truetype(font_path, 16)
title = ImageFont.truetype(font_path, 32)
columns, width, height = 6, 420, 405
rows = math.ceil(len(manifest["models"]) / columns)
for suffix in ["", "-back"]:
    sheet = Image.new("RGB", (columns * width, rows * height + 100), "#f1f3f5")
    draw = ImageDraw.Draw(sheet)
    view = "정면 +Z에서 본 입체뷰" if not suffix else "후면 -Z에서 본 입체뷰"
    draw.text((26, 16), f"MIND GYM · T15 · {len(manifest['models'])}개 공개 CC0 모델 · {view}", font=title, fill="#1c303a")
    draw.text((28, 64), "실제 출력 GLB / GLTFLoader + MeshoptDecoder / 객체별 화면 맞춤 배율 / 바닥 중심 원점 / 단일 메시·재질", font=small, fill="#516471")
    for i, asset in enumerate(manifest["models"]):
        x, y = (i % columns) * width, (i // columns) * height + 100
        sheet.paste(Image.open(qa / f"renders/{asset['id']}{suffix}.png").convert("RGB"), (x, y))
        draw.text((x + 14, y + 345), f"{i + 1:02d}  {asset['nameKo']}", font=font, fill="#142c37")
        draw.text((x + 14, y + 375), f"{asset['id']}  ·  {asset['triangles']:,} tris  ·  {asset['bytes']/1024:.1f} KB", font=small, fill="#576b75")
    target = qa / f"contact-sheet{suffix}.png"
    sheet.save(target, optimize=True)
    print(target)

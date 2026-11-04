"""캔버스 양 끝 15%의 어두운 픽셀 비율을 기록합니다(벽 충돌 판정과 구분)."""
import json
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent
records = []
for name in ("1440-room.png", "375-room.png", "1440-landing-room.png", "375-landing-room.png"):
    with Image.open(root / name) as source:
        image = source.convert("RGB")
    width, height = image.size
    record = {"file": name, "size": [width, height]}
    for side, box in (
        ("left", (0, int(height * .3), int(width * .15), int(height * .85))),
        ("right", (int(width * .85), int(height * .3), width, int(height * .85))),
    ):
        pixels = list(image.crop(box).get_flattened_data())
        record[f"{side}_dark_fraction"] = round(sum(max(p) < 35 for p in pixels) / len(pixels), 4)
    records.append(record)
(root / "edge-occlusion.json").write_text(json.dumps(records, indent=2), encoding="utf-8")
print(json.dumps(records, indent=2))

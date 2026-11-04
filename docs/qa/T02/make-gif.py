"""브라우저 원본 캡처에서 짧은 입장 전환 GIF를 만든다. Pillow가 필요하다."""
import json
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent
sources = sorted((root / "frames").glob("fly-*.png"))
if len(sources) != 16:
    raise RuntimeError(f"캡처 16장이 필요합니다: {len(sources)}")
frames = [Image.open(p).convert("RGB").resize((960, 540), Image.Resampling.LANCZOS) for p in sources]
frames[0].save(root / "world-flyin.gif", save_all=True, append_images=frames[1:], duration=180, loop=0, optimize=True)
with Image.open(root / "world-flyin.gif") as gif:
    metadata = {"sourceFrames": len(sources), "gifFrames": gif.n_frames, "size": list(gif.size), "note": "실제 브라우저 캡처를 180ms 간격으로 재생한 미리보기이며 FPS 측정 자료가 아닙니다."}
(root / "gif-report.json").write_text(json.dumps(metadata, ensure_ascii=False, indent=2), encoding="utf-8")
print(json.dumps(metadata, ensure_ascii=False))

"""Encode unmodified browser capture frames; not AI-generated motion."""
from pathlib import Path
from PIL import Image
import json

root = Path(__file__).parent
for folder in (root / "gif-frames").iterdir():
    frames = [Image.open(p).convert("RGB") for p in sorted(folder.glob("*.png"))]
    filename = f"{folder.name}.gif" if folder.name.startswith("demo-") else f"rig-{folder.name}.gif"
    duration = 240
    if folder.name.startswith("demo-"):
        times = [frame["timeMs"] for frame in json.loads((root / "demo-recording.json").read_text(encoding="utf-8"))["frames"]]
        duration = [max(20, after - before) for before, after in zip(times, times[1:])]
        duration.append(duration[-1])
    frames[0].save(root / filename, save_all=True, append_images=frames[1:], duration=duration, loop=0, optimize=True)
    print(folder.name, len(frames), "frames", (root / filename).stat().st_size, "bytes")

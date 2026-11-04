"""공식 CC0 GLB와 출처 증거만 내려받는다. 다운로드 코드는 실행하지 않는다."""
import datetime
import hashlib
import json
import os
from pathlib import Path
import urllib.request

QA = Path(__file__).resolve().parent
STAMP = "20261104-T15"
DOWNLOADS = Path(os.environ["LOCALAPPDATA"]) / "MIND_GYM" / "downloads"
DEST = DOWNLOADS / "3dassets" / STAMP
LICENSES = QA / "licenses"
DEST.mkdir(parents=True, exist_ok=True)
LICENSES.mkdir(parents=True, exist_ok=True)

def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "MIND-GYM-asset-verification/1.0"})
    with urllib.request.urlopen(req, timeout=30) as res:
        return res.read()

def write_json(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

api_url = "https://3dassets.dev/api/v1/packs/gym-and-fitness-studio"
raw = get(api_url)
(DEST / "pack.json").write_bytes(raw)
pack = json.loads(raw)["data"]
assets = {asset["id"]: asset for asset in pack["assets"]}
selection = json.loads((QA / "asset-selection.json").read_text(encoding="utf-8"))
records = []
for item in selection:
    source = assets[item["sourceId"]]
    assert source["license"]["slug"] == "cc0-1.0"
    assert source["contributor"]["username"] == "3dassets"
    assert source["cdnUrl"].startswith("https://cdn.3dassets.dev/")
    path = DEST / f"{item['id']}.glb"
    if not path.exists():
        path.write_bytes(get(source["cdnUrl"]))
    data = path.read_bytes()
    assert data[:4] == b"glTF", path
    html = get(source["url"])
    (LICENSES / f"{item['id']}.html").write_bytes(html)
    evidence = {
        "retrievedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "metadataUrl": api_url,
        "pageUrl": source["url"],
        "downloadUrl": source["cdnUrl"],
        "downloadedFilename": path.name,
        "sha256": hashlib.sha256(data).hexdigest(),
        "bytes": len(data),
        "asset": source,
    }
    write_json(LICENSES / f"{item['id']}.json", evidence)
    records.append({**item, "localSource": str(path), "source": evidence})
    print(f"{item['id']}: {len(data)} bytes CC0", flush=True)
write_json(QA / "sources.json", records)
print(f"Downloaded {len(records)} GLBs to {DEST}")

"""선택한 GLB만 추출. ZIP의 실행 파일이나 스크립트는 읽거나 실행하지 않는다."""
import datetime
import hashlib
import json
import os
from pathlib import Path
import zipfile

qa = Path(__file__).resolve().parent
dest = Path(os.environ["LOCALAPPDATA"]) / "MIND_GYM/downloads/kenney/20261104-T15"
zip_path = dest / "kenney_furniture-kit.zip"
items = [
    ("pottedPlant", "potted-plant", "실내 화분", ["lounge", "yoga"], 1.25),
    ("loungeSofa", "lounge-sofa", "라운지 소파", ["lounge"], None),
    ("lampSquareCeiling", "ceiling-light", "천장 조명", ["lounge", "locker"], None),
]
records = json.loads((qa / "sources.json").read_text(encoding="utf-8"))
records = [r for r in records if r.get("sourceId", "").isdigit()]
with zipfile.ZipFile(zip_path) as archive:
    license_text = archive.read("License.txt").decode("utf-8-sig")
    assert "CC0" in license_text
    (qa / "licenses/kenney-License.txt").write_text(license_text, encoding="utf-8")
    (qa / "licenses/kenney-furniture-kit.html").write_bytes((dest / "source.html").read_bytes())
    for original, asset_id, name, zones, height in items:
        member = f"Models/GLTF format/{original}.glb"
        data = archive.read(member)
        assert data[:4] == b"glTF"
        path = dest / f"{original}.glb"
        path.write_bytes(data)
        source = {
            "retrievedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(),
            "pageUrl": "https://kenney.nl/assets/furniture-kit",
            "downloadUrl": "https://kenney.nl/assets/furniture-kit",
            "downloadedFilename": member,
            "sha256": hashlib.sha256(data).hexdigest(),
            "archiveSha256": hashlib.sha256(zip_path.read_bytes()).hexdigest(),
            "bytes": len(data),
            "asset": {
                "title": original, "id": original,
                "license": {"slug":"cc0-1.0", "name":"CC0 1.0 Universal", "url":"https://creativecommons.org/publicdomain/zero/1.0/"},
                "contributor": {"name":"Kenney", "url":"https://kenney.nl"},
                "aiGenerated": False,
                "aiGenerationEvidence": "2018년 공개 팩. 공식 페이지에 AI 생성 표기 없음.",
            },
        }
        (qa / f"licenses/{asset_id}.json").write_text(json.dumps(source, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
        item = {"sourceId":original,"id":asset_id,"nameKo":name,"category":"props","zones":zones,"maxTriangles":3000,"localSource":str(path),"source":source}
        if height:
            item["targetHeight"] = height
        if asset_id == "lounge-sofa":
            item["targetWidth"] = 2.0
        if asset_id == "ceiling-light":
            item["targetWidth"] = 0.6
            item["mount"] = "ceiling"
        records.append(item)
(qa / "sources.json").write_text(json.dumps(records, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
print(f"Sources ready: {len(records)}")

"""승인된 imagegen 결과에서 검토용 정면·컨택트·실루엣을 재현한다.

이미지 생성이나 외부 네트워크 호출은 하지 않는다. 소유 경로만 쓴다.
실루엣은 원본 정면의 외곽에서 추출하며 체형을 재조형하지 않는다.
"""

from __future__ import annotations

import hashlib
import json
from io import BytesIO
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage


HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
CONFIG = json.loads((HERE / "characters.json").read_text(encoding="utf-8"))
FONT = Path("C:/Windows/Fonts/malgun.ttf")
BOLD = Path("C:/Windows/Fonts/malgunbd.ttf")


def font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(BOLD if bold else FONT), size)


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def save_png(image: Image.Image, path: Path, allow_write: bool = True) -> None:
    buffer = BytesIO()
    image.save(buffer, format="PNG")
    content = buffer.getvalue()
    if path.exists() and path.read_bytes() == content:
        return
    assert allow_write, f"소유 범위 밖 정면 파일의 변경 감지: {path}"
    path.write_bytes(content)


def center_text(draw: ImageDraw.ImageDraw, center: float, y: int,
                text: str, size: int, bold: bool = False,
                color: str = "#25272b") -> None:
    face = font(size, bold)
    width = draw.textlength(text, font=face)
    draw.text((round(center - width / 2), y), text, font=face, fill=color)


def extract_front(character: dict) -> tuple[Image.Image, dict]:
    assert sha256(ROOT / character["conceptPath"]) == character["generatedSourceSha256"], character["id"]
    source = character.get("reviewSource", {
        "path": character["conceptPath"], "sha256": character["generatedSourceSha256"],
        "frontCrop": character["frontCrop"],
    })
    assert sha256(ROOT / source["path"]) == source["sha256"], character["id"]
    original = Image.open(ROOT / source["path"]).convert("RGB")
    assert original.size == (1536, 1024), (character["id"], original.size)
    crop = original.crop(tuple(source["frontCrop"]))
    pixels = np.asarray(crop)
    ink = np.min(pixels, axis=2) < 235

    # 하체 시트 바닥선처럼 시트 편집용으로 그려진 긴 수평선만 제거한다.
    # 캐릭터의 발이나 체형 폭을 잘라내거나 비율을 바꾸지는 않는다.
    baseline_threshold = character.get("baselineRowMinInkFraction", 0.95)
    baseline_rows = np.where(ink.mean(axis=1) > baseline_threshold)[0]
    baseline_rows = baseline_rows[baseline_rows > crop.height * 0.94]
    ink[baseline_rows] = False
    components, count = ndimage.label(ink, structure=np.ones((3, 3)))
    sizes = np.bincount(components.ravel())
    sizes[0] = 0
    largest = int(sizes.argmax())
    body = ndimage.binary_fill_holes(components == largest)
    mask = body.copy()
    if character["id"] == "ai_honeyram":
        # 호버 링은 몸과 떨어져 있다. 내부 빈 공간을 메우지 않고 보존한다.
        for label in range(1, count + 1):
            if label == largest or sizes[label] < 120:
                continue
            ys, xs = np.where(components == label)
            if ys.min() > crop.height * 0.9:
                mask |= components == label

    ys, xs = np.where(mask)
    assert len(xs) > 20000, character["id"]
    bounds = (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1)
    rgba = Image.fromarray(np.dstack([pixels, mask.astype(np.uint8) * 255]))
    content = rgba.crop(bounds)
    padded = Image.new("RGBA", (content.width + 16, content.height + 16))
    padded.alpha_composite(content, (8, 8))
    folder = ROOT / character["conceptPath"]
    folder = folder.parent
    writable = character["id"] in CONFIG.get("frontWriteScope", [c["id"] for c in CONFIG["characters"]])
    save_png(padded, folder / "front.png", writable)

    if character["silhouetteCode"]:
        silhouette = Image.new("RGBA", padded.size, (0, 0, 0, 0))
        silhouette.putalpha(padded.getchannel("A"))
        save_png(silhouette, folder / "front-silhouette.png", writable)

    body_ys, body_xs = np.where(body)
    body_height = int(body_ys.max() - body_ys.min() + 1)
    review = {
        "id": character["id"],
        "conceptSize": list(original.size),
        "crop": source["frontCrop"],
        "frontSourcePath": source["path"],
        "frontSourceSha256": source["sha256"],
        "frontSize": list(padded.size),
        "bodyPixelHeight": body_height,
        "contentBoundsWithinCrop": list(bounds),
        "silhouetteAreaPixels": int(body.sum()),
        "silhouetteAreaPerHeightSquared": round(float(body.sum()) / body_height ** 2, 5),
        "excludedBaselineRows": baseline_rows.tolist(),
        "conceptSha256": sha256(folder / "concept-sheet.png"),
        "frontSha256": sha256(folder / "front.png"),
        "aspectRatioPreserved": True,
        "bodyRatiosMeasured": False,
    }
    return padded, review


def compose(fronts: dict, reviews: dict, silhouettes: bool) -> None:
    characters = [c for c in CONFIG["characters"]
                  if not silhouettes or c["silhouetteCode"]]
    width, height = (2600, 1400) if silhouettes else (3500, 1400)
    sheet = Image.new("RGB", (width, height), "white")
    draw = ImageDraw.Draw(sheet)
    title = "NPC 실루엣 검토" if silhouettes else "MIND GYM · 오리지널 캐릭터"
    subtitle = ("이름·색·표정 없이 형태로 구분 · 정답은 summary.md"
                if silhouettes else "정면 7종 · 사용자 최신 체형 반영 · G1 기록은 summary.md")
    draw.text((64, 40), title, font=font(55, True), fill="#202226")
    draw.text((66, 119), subtitle, font=font(28), fill="#555961")
    draw.line((64, 180, width - 64, 180), fill="#d9dce1", width=2)
    column = (width - 120) / len(characters)
    floor = 1165
    for index, character in enumerate(characters):
        center = 60 + column * (index + 0.5)
        original = fronts[character["id"]]
        if silhouettes:
            original = Image.new("RGBA", original.size, (0, 0, 0, 0))
            original.putalpha(fronts[character["id"]].getchannel("A"))
        scale = character["heightCm"] * 5.2 / reviews[character["id"]]["bodyPixelHeight"]
        dimensions = (round(original.width * scale), round(original.height * scale))
        assert dimensions[0] < column - 12, (character["id"], dimensions, column)
        # 동일 배율을 X/Y에 적용하고 실루엣에는 중간회색이 생기지 않도록 한다.
        sampler = Image.Resampling.NEAREST if silhouettes else Image.Resampling.LANCZOS
        resized = original.resize(dimensions, sampler)
        x = round(center - resized.width / 2)
        y = floor - resized.height
        sheet.paste(resized, (x, y), resized)
        if silhouettes:
            center_text(draw, center, 1215, character["silhouetteCode"], 40, True)
        else:
            center_text(draw, center, 1203, character["nameKo"], 31, True)
            center_text(draw, center, 1257, f'{character["heightCm"]} cm', 26, color="#5c6069")
            center_text(draw, center, 1303, character["silhouette"], 22, color="#737780")
    if silhouettes:
        draw.text((64, 1333), "원본 정면의 외곽만 추출 · 체형 변형 없음 · 로봇 호버 링 보존",
                  font=font(24), fill="#5c6069")
    else:
        draw.text((64, 1360), "가상 캐릭터의 제작 목표입니다. 방문자 Lv1 기본값은 ADR-003에서 확정했습니다.",
                  font=font(20), fill="#737780")
    output = HERE / ("silhouettes.png" if silhouettes else "contact-sheet.png")
    save_png(sheet, output)


def compose_addenda() -> list[dict]:
    addenda = CONFIG.get("g1Addenda", [])
    if not addenda:
        return []
    sheet = Image.new("RGB", (1536 * len(addenda), 1168), "white")
    draw = ImageDraw.Draw(sheet)
    draw.text((48, 25), "MIND GYM · G1 보강 패널", font=font(48, True), fill="#202226")
    draw.text((48, 91), "조건부 승인(Fable 2026-11-04, ADR-003) · 얼굴·체형 후속 확인: Claude V2",
              font=font(27), fill="#555961")
    records = []
    for index, item in enumerate(addenda):
        path = ROOT / item["path"]
        assert sha256(path) == item["sha256"], path
        assert sha256(ROOT / item["editSourcePath"]) == item["editSourceSha256"], item["editSourcePath"]
        panel = Image.open(path).convert("RGB")
        assert panel.size == (1536, 1024), path
        sheet.paste(panel, (1536 * index, 144))
        records.append({**item, "size": list(panel.size)})
    save_png(sheet, HERE / "addenda-contact-sheet.png")
    return records


def write_manifest() -> int:
    paths = [path for path in HERE.iterdir() if path.is_file()]
    paths.extend(ROOT / path for path in CONFIG.get("additionalManifestPaths", []))
    for character in CONFIG["characters"]:
        paths.extend(path for path in (ROOT / character["conceptPath"]).parent.iterdir()
                     if path.is_file())
    paths = sorted(set(paths + [HERE / "manifest.json", HERE / "file-list.md"]))
    lines = ["# T04 / T04b 전체 산출물 목록", "", f"총 {len(paths)}개 파일. 모든 경로는 저장소 루트 기준.",
             "", "```text", *[path.relative_to(ROOT).as_posix() for path in paths], "```", "",
             "각 파일의 크기와 SHA-256은 manifest.json에 기록했다. manifest.json 자체는 해시 대상에서 제외한다.", ""]
    (HERE / "file-list.md").write_text("\n".join(lines), encoding="utf-8", newline="\n")
    records = [{"path": path.relative_to(ROOT).as_posix(), "bytes": path.stat().st_size,
                "sha256": sha256(path)} for path in paths if path.name != "manifest.json"]
    manifest = {"taskId": CONFIG["taskId"], "dispatchId": CONFIG["dispatchId"],
                "workContext": CONFIG.get("workContext"),
                "fileCountIncludingManifest": len(paths), "manifestSelfHashExcluded": True,
                "files": records}
    (HERE / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
    return len(paths)


def main() -> None:
    fronts, reviews = {}, {}
    for character in CONFIG["characters"]:
        fronts[character["id"]], reviews[character["id"]] = extract_front(character)
    compose(fronts, reviews, False)
    compose(fronts, reviews, True)
    addenda = compose_addenda()
    report = {
        "taskId": CONFIG["taskId"],
        "dispatchId": CONFIG["dispatchId"],
        "workContext": CONFIG.get("workContext"),
        "generationTool": CONFIG["generationTool"],
        "inputReferenceImages": CONFIG.get("referenceImages", []),
        "inputReferenceImagePolicy": CONFIG.get("referenceImagePolicy", "텍스트만 생성"),
        "revision": CONFIG.get("revision"),
        "conceptSets": len(reviews),
        "npcSilhouettes": 5,
        "g1Addenda": addenda,
        "g1Cancelled": CONFIG.get("g1Cancelled", []),
        "ratioConstraintsG1": CONFIG.get("ratioConstraintsG1"),
        "posingOverrideG1": CONFIG.get("posingOverrideG1"),
        "approvalG1": CONFIG.get("approvalG1", "대기"),
        "approvalBasis": CONFIG.get("approvalBasis"),
        "assembly": "원본 생성 시트 정면 추출, 등방 확대·축소, 배열, 외곽 마스크",
        "qa": {"pngDecoded": True, "completeSets": len(reviews) == 7,
               "sourceArtUnmodified": True, "ratioToleranceCertified": False,
               "independentBlindReview": False,
               "approvalG1": CONFIG.get("approvalG1", "대기"),
               "addendumIdentityReview": "제작자 육안 확인 완료; Claude V2 대기"},
        "characters": list(reviews.values()),
    }
    for key in ["contact-sheet", "silhouettes"]:
        path = HERE / f"{key}.png"
        report[key] = {"size": list(Image.open(path).size), "sha256": sha256(path)}
    if addenda:
        path = HERE / "addenda-contact-sheet.png"
        report["addenda-contact-sheet"] = {"size": list(Image.open(path).size), "sha256": sha256(path)}
    (HERE / "qa.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8", newline="\n")
    write_manifest()
    print(json.dumps({"sets": len(reviews), "silhouettes": 5,
                      "g1_addenda": len(addenda), "approvalG1": report["approvalG1"],
                      "contact": report["contact-sheet"]["size"],
                      "silhouette_sheet": report["silhouettes"]["size"]}, ensure_ascii=False))


if __name__ == "__main__":
    main()

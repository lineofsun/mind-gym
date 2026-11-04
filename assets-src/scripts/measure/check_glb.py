"""check_glb.py - GLB 자산 검사 (순수 Python, Blender 불필요).

검사 항목 (constraints.json "glb" 절):
  - 삼각형 수: LOD0 ≤ 45k · LOD1 ≤ 18k · LOD2 ≤ 6k (파일명 lod0/lod1/lod2 로 예산 자동 선택, --lod N 으로 강제)
  - 텍스처: KTX2(KHR_texture_basisu) 포맷 — 노멀 UASTC, 베이스컬러·이미시브 ETC1S, 크기 ≤ 2048, 밉맵 유무
  - 본 이름: Mixamo 호환(핵심 22 + 손가락 30), mixamorig: 접두사 허용
  - 블렌드셰이프: 눈 깜빡임·미소·놀람·A/I/U/E/O (이름은 constraints.json glb.blendshapes 정규식)
사용:
  python check_glb.py <file.glb|dir> [...] [--constraints constraints.json] [--lod N] [--out report.json] [--no-strict]
  디렉터리를 주면 안의 *.glb 를 모두 검사한다. 종료 코드: fail 이 있으면 1 (--no-strict 로 끔).
"""
from __future__ import annotations

import argparse
import base64
import json
import os
import re
import struct
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

from mgqa_common import MIXAMO_CORE, MIXAMO_FINGERS, canonical_bone_name, configure_stdout, now_iso, read_json, write_json  # noqa: E402

KTX2_IDENT = bytes([0xAB, 0x4B, 0x54, 0x58, 0x20, 0x32, 0x30, 0xBB, 0x0D, 0x0A, 0x1A, 0x0A])
PNG_IDENT = bytes([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A])
DF_MODEL = {163: "ETC1S", 166: "UASTC"}
SUPERCOMPRESSION = {0: "none", 1: "BasisLZ", 2: "Zstandard", 3: "ZLIB"}
PRIM_MODE_NAMES = {0: "POINTS", 1: "LINES", 2: "LINE_LOOP", 3: "LINE_STRIP", 4: "TRIANGLES", 5: "TRIANGLE_STRIP", 6: "TRIANGLE_FAN"}
CHUNK_JSON = 0x4E4F534A
CHUNK_BIN = 0x004E4942


# ---------------------------------------------------------------------------
# GLB / KTX2 파싱
# ---------------------------------------------------------------------------
def read_glb(path: str):
    with open(path, "rb") as fh:
        data = fh.read()
    if len(data) < 12 or data[:4] != b"glTF":
        if path.lower().endswith(".gltf"):
            gltf = json.loads(data.decode("utf-8"))
            return gltf, None, os.path.dirname(os.path.abspath(path))
        raise ValueError("GLB 매직이 아님")
    off = 12
    gltf = None
    binbuf = None
    while off + 8 <= len(data):
        clen, ctype = struct.unpack_from("<II", data, off)
        off += 8
        chunk = data[off:off + clen]
        off += clen
        if ctype == CHUNK_JSON:
            gltf = json.loads(chunk.decode("utf-8"))
        elif ctype == CHUNK_BIN:
            binbuf = chunk
    if gltf is None:
        raise ValueError("JSON 청크 없음")
    return gltf, binbuf, os.path.dirname(os.path.abspath(path))


def buffer_view_bytes(gltf, binbuf, base_dir, bv_index):
    bv = gltf["bufferViews"][bv_index]
    buf = gltf["buffers"][bv["buffer"]]
    if "uri" in buf:
        uri = buf["uri"]
        if uri.startswith("data:"):
            raw = base64.b64decode(uri.split(",", 1)[1])
        else:
            with open(os.path.join(base_dir, uri), "rb") as fh:
                raw = fh.read()
    else:
        raw = binbuf or b""
    start = bv.get("byteOffset", 0)
    return raw[start:start + bv["byteLength"]]


def image_bytes(gltf, binbuf, base_dir, img_index):
    img = gltf["images"][img_index]
    if "bufferView" in img:
        return buffer_view_bytes(gltf, binbuf, base_dir, img["bufferView"]), img.get("mimeType", "")
    uri = img.get("uri", "")
    if uri.startswith("data:"):
        header, b64 = uri.split(",", 1)
        return base64.b64decode(b64), header[5:].split(";")[0]
    p = os.path.join(base_dir, uri)
    if os.path.exists(p):
        with open(p, "rb") as fh:
            return fh.read(), img.get("mimeType", "")
    return b"", img.get("mimeType", "")


def parse_ktx2(data: bytes) -> dict:
    if len(data) < 80 or data[:12] != KTX2_IDENT:
        return {"ktx2": False}
    (vk_format, type_size, w, h, d, layers, faces, levels, scheme) = struct.unpack_from("<9I", data, 12)
    (dfd_off, dfd_len, kvd_off, kvd_len) = struct.unpack_from("<4I", data, 48)
    color_model = None
    if dfd_off and dfd_off + 16 <= len(data):
        # dfdTotalSize(4) + block: vendor/descriptor(4) + version/size(4) + colorModel(1) ...
        color_model = data[dfd_off + 12]
    fmt = DF_MODEL.get(color_model)
    if fmt is None and vk_format == 0 and scheme == 1:
        fmt = "ETC1S"
    if fmt is None:
        fmt = "uncompressed/other(vkFormat=%d)" % vk_format if vk_format else "unknown"
    return {"ktx2": True, "format": fmt, "vk_format": vk_format, "width": w, "height": h, "levels": levels,
            "supercompression": SUPERCOMPRESSION.get(scheme, str(scheme)), "color_model": color_model,
            "layers": layers, "faces": faces}


def png_size(data: bytes):
    if len(data) >= 24 and data[:8] == PNG_IDENT:
        w, h = struct.unpack_from(">II", data, 16)
        return w, h
    return None


# ---------------------------------------------------------------------------
# 검사
# ---------------------------------------------------------------------------
def count_triangles(gltf) -> dict:
    meshes = gltf.get("meshes", [])
    accessors = gltf.get("accessors", [])
    per_mesh = []
    for mi, m in enumerate(meshes):
        tris = 0
        prims = []
        for p in m.get("primitives", []):
            mode = p.get("mode", 4)
            if "indices" in p:
                n = accessors[p["indices"]]["count"]
            else:
                n = accessors[p["attributes"]["POSITION"]]["count"]
            if mode == 4:
                t = n // 3
            elif mode in (5, 6):
                t = max(0, n - 2)
            else:
                t = 0
            tris += t
            prims.append({"mode": PRIM_MODE_NAMES.get(mode, mode), "count": n, "tris": t,
                          "targets": len(p.get("targets", [])),
                          "compressed": [k for k in (p.get("extensions") or {}) if k in ("KHR_draco_mesh_compression", "EXT_meshopt_compression")]})
        per_mesh.append({"index": mi, "name": m.get("name"), "tris": tris, "primitives": prims})
    instanced = 0
    for n in gltf.get("nodes", []):
        if "mesh" in n:
            instanced += per_mesh[n["mesh"]]["tris"]
    unique = sum(m["tris"] for m in per_mesh)
    return {"unique": unique, "instanced": instanced, "meshes": per_mesh}


def texture_roles(gltf) -> dict:
    roles = {}

    def add(ti, role):
        if ti is None:
            return
        roles.setdefault(ti, set()).add(role)

    for m in gltf.get("materials", []):
        pbr = m.get("pbrMetallicRoughness", {})
        add((pbr.get("baseColorTexture") or {}).get("index"), "baseColor")
        add((pbr.get("metallicRoughnessTexture") or {}).get("index"), "metallicRoughness")
        add((m.get("normalTexture") or {}).get("index"), "normal")
        add((m.get("occlusionTexture") or {}).get("index"), "occlusion")
        add((m.get("emissiveTexture") or {}).get("index"), "emissive")
        for ext_name, ext in (m.get("extensions") or {}).items():
            for k, v in ext.items():
                if isinstance(v, dict) and "index" in v and k.lower().endswith("texture"):
                    add(v["index"], f"{ext_name}.{k}")
    return roles


def check_textures(gltf, binbuf, base_dir, cfg) -> list:
    out = []
    roles = texture_roles(gltf)
    fmt_rules = cfg.get("texture_formats", {})
    max_size = int(cfg.get("texture_max_size", 2048))
    for ti, tex in enumerate(gltf.get("textures", [])):
        ext = tex.get("extensions") or {}
        basisu = ext.get("KHR_texture_basisu")
        src = basisu["source"] if basisu else tex.get("source")
        entry = {"texture": ti, "name": tex.get("name"), "roles": sorted(roles.get(ti, [])), "image": src}
        if src is None:
            entry.update(status="fail", detail="source 없음")
            out.append(entry)
            continue
        data, mime = image_bytes(gltf, binbuf, base_dir, src)
        info = parse_ktx2(data)
        entry["mime"] = mime or gltf["images"][src].get("mimeType")
        problems = []
        if info.get("ktx2"):
            entry.update(format=info["format"], size=[info["width"], info["height"]], levels=info["levels"],
                         supercompression=info["supercompression"])
            for role in entry["roles"] or ["other"]:
                want = fmt_rules.get(role, fmt_rules.get("other", "any"))
                if want != "any" and info["format"] != want:
                    problems.append(f"{role}: {want} 필요, 실제 {info['format']}")
            if max(info["width"], info["height"]) > max_size:
                problems.append(f"크기 {info['width']}x{info['height']} > {max_size}")
            if info["levels"] <= 1:
                problems.append("밉맵 없음(levels=1)")
        else:
            sz = png_size(data)
            entry.update(format="PNG/JPEG(non-KTX2)", size=list(sz) if sz else None)
            if not cfg.get("allow_png_fallback", False):
                problems.append("KTX2 가 아님 (gltf-transform --ktx2 필요)")
            if sz and max(sz) > max_size:
                problems.append(f"크기 {sz[0]}x{sz[1]} > {max_size}")
        entry["status"] = "fail" if problems else "pass"
        entry["detail"] = "; ".join(problems) if problems else "ok"
        out.append(entry)
    return out


def check_bones(gltf, cfg) -> dict:
    nodes = gltf.get("nodes", [])
    joint_names = []
    for skin in gltf.get("skins", []):
        for j in skin.get("joints", []):
            joint_names.append(nodes[j].get("name", f"node{j}"))
    canon = {}
    unknown = []
    for n in joint_names:
        c = canonical_bone_name(n)
        if c:
            canon.setdefault(c, n)
        else:
            unknown.append(n)
    missing_core = [b for b in MIXAMO_CORE if b not in canon] if cfg.get("require_core", True) else []
    missing_fingers = [b for b in MIXAMO_FINGERS if b not in canon] if cfg.get("require_fingers", True) else []
    renamed = {c: raw for c, raw in canon.items() if raw != c and not re.match(r"^mixamorig\d*[:_]" + re.escape(c) + "$", raw)}
    status = "pass" if (joint_names and not missing_core and not missing_fingers) else "fail"
    detail = []
    if not joint_names:
        detail.append("skin/joints 없음")
    if missing_core:
        detail.append(f"핵심 본 누락 {len(missing_core)}: {missing_core[:8]}")
    if missing_fingers:
        detail.append(f"손가락 본 누락 {len(missing_fingers)}: {missing_fingers[:6]}…")
    if renamed:
        detail.append(f"별칭으로 인식(Mixamo 이름 아님) {len(renamed)}: {dict(list(renamed.items())[:4])}")
    if unknown:
        detail.append(f"미인식 본 {len(unknown)}: {unknown[:8]}")
    return {"status": status, "n_joints": len(joint_names), "n_recognized": len(canon), "missing_core": missing_core,
            "missing_fingers": missing_fingers, "unknown": unknown, "non_mixamo_names": renamed,
            "detail": "; ".join(detail) if detail else "ok"}


def check_blendshapes(gltf, cfg) -> dict:
    names = []
    per_mesh = {}
    for m in gltf.get("meshes", []):
        tn = (m.get("extras") or {}).get("targetNames")
        n_targets = max((len(p.get("targets", [])) for p in m.get("primitives", [])), default=0)
        if tn:
            per_mesh[m.get("name")] = list(tn)
            names.extend(tn)
        elif n_targets:
            per_mesh[m.get("name")] = [f"<unnamed x{n_targets}>"]
    found = {}
    missing = []
    for key, patterns in cfg.items():
        hits = [n for n in names if any(re.search(p, n, re.IGNORECASE) for p in patterns)]
        if hits:
            found[key] = sorted(set(hits))
        else:
            missing.append(key)
    status = "pass" if not missing else "fail"
    detail = "ok" if not missing else f"누락 {missing}" + ("" if names else " (morph target 이름 없음 — Blender 내보내기 시 export_morph=True, extras 포함)")
    return {"status": status, "n_targets_named": len(names), "found": found, "missing": missing, "per_mesh": per_mesh,
            "detail": detail}


def lod_from_name(path: str):
    m = re.search(r"lod([0-9])", os.path.basename(path), re.IGNORECASE)
    return int(m.group(1)) if m else None


def check_file(path: str, cfg: dict, lod_override=None) -> dict:
    gltf, binbuf, base_dir = read_glb(path)
    tri = count_triangles(gltf)
    lod = lod_override if lod_override is not None else lod_from_name(path)
    budgets = cfg.get("lod_budgets_tris", {})
    budget = budgets.get(f"lod{lod}") if lod is not None else None
    tri_status = "info"
    if budget is not None:
        tri_status = "pass" if tri["instanced"] <= budget else "fail"
    rep = {
        "file": os.path.abspath(path), "size_bytes": os.path.getsize(path),
        "asset": gltf.get("asset", {}), "extensions_used": gltf.get("extensionsUsed", []),
        "lod": lod,
        "triangles": {"status": tri_status, "budget": budget, "instanced": tri["instanced"], "unique": tri["unique"],
                      "meshes": tri["meshes"],
                      "detail": (f"{tri['instanced']} tris ≤ {budget}" if budget is not None else f"{tri['instanced']} tris (LOD 미지정 → 예산 없음)")},
        "textures": check_textures(gltf, binbuf, base_dir, cfg),
        "bones": check_bones(gltf, cfg.get("bones", {})),
        "blendshapes": check_blendshapes(gltf, cfg.get("blendshapes", {})),
        "nodes": len(gltf.get("nodes", [])), "animations": [a.get("name") for a in gltf.get("animations", [])],
    }
    fails = []
    if rep["triangles"]["status"] == "fail":
        fails.append("triangles")
    if any(t["status"] == "fail" for t in rep["textures"]):
        fails.append("textures")
    if rep["bones"]["status"] == "fail":
        fails.append("bones")
    if rep["blendshapes"]["status"] == "fail":
        fails.append("blendshapes")
    rep["status"] = "fail" if fails else "pass"
    rep["failed_sections"] = fails
    return rep


def render(rep: dict) -> str:
    L = []
    t = rep["triangles"]
    L.append(f"## {os.path.basename(rep['file'])} — {rep['status'].upper()} ({rep['size_bytes']/1e6:.2f} MB, LOD {rep['lod']})")
    if rep.get("error"):
        L.append(f"오류: {rep['error']}")
        return "\n".join(L)
    L.append("| 항목 | 판정 | 상세 |")
    L.append("|---|---|---|")
    L.append(f"| 삼각형 | {t['status'].upper()} | {t['detail']} (메시 {len(t['meshes'])}개, 고유 {t['unique']}) |")
    for tx in rep["textures"]:
        L.append(f"| 텍스처 #{tx['texture']} {','.join(tx['roles']) or 'unused'} | {tx['status'].upper()} | {tx.get('format')} {tx.get('size')} levels={tx.get('levels')} — {tx['detail']} |")
    if not rep["textures"]:
        L.append("| 텍스처 | INFO | 없음 |")
    b = rep["bones"]
    L.append(f"| 본 (joints {b['n_joints']}, 인식 {b['n_recognized']}) | {b['status'].upper()} | {b['detail']} |")
    s = rep["blendshapes"]
    L.append(f"| 블렌드셰이프 ({s['n_targets_named']} targets) | {s['status'].upper()} | {s['detail']} |")
    if rep.get("extensions_used"):
        L.append(f"| 확장 | INFO | {', '.join(rep['extensions_used'])} |")
    if rep.get("animations"):
        L.append(f"| 애니메이션 | INFO | {len(rep['animations'])}개: {rep['animations'][:8]} |")
    return "\n".join(L)


def main():
    configure_stdout()
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("paths", nargs="+")
    p.add_argument("--constraints", default=os.path.join(HERE, "constraints.json"))
    p.add_argument("--lod", type=int)
    p.add_argument("--out")
    p.add_argument("--no-strict", action="store_true")
    args = p.parse_args()
    cfg = read_json(args.constraints).get("glb", {})
    files = []
    for pth in args.paths:
        if os.path.isdir(pth):
            files += sorted(os.path.join(pth, f) for f in os.listdir(pth) if f.lower().endswith((".glb", ".gltf")))
        else:
            files.append(pth)
    reports = []
    for f in files:
        try:
            rep = check_file(f, cfg, args.lod)
        except Exception as exc:  # noqa: BLE001
            rep = {"file": os.path.abspath(f), "status": "fail", "error": f"{type(exc).__name__}: {exc}",
                   "size_bytes": os.path.getsize(f) if os.path.exists(f) else 0, "lod": None,
                   "triangles": {"status": "fail", "detail": "", "meshes": [], "unique": 0}, "textures": [],
                   "bones": {"status": "fail", "n_joints": 0, "n_recognized": 0, "detail": str(exc)},
                   "blendshapes": {"status": "fail", "n_targets_named": 0, "detail": ""}}
        reports.append(rep)
        print(render(rep))
        print()
    n_fail = sum(1 for r in reports if r["status"] == "fail")
    result = {"tool": "check_glb.py", "timestamp": now_iso(), "constraints": os.path.abspath(args.constraints),
              "n_files": len(reports), "n_fail": n_fail, "files": reports}
    if args.out:
        write_json(args.out, result)
        print(f"리포트 저장: {os.path.abspath(args.out)}")
    print(f"CHECK_GLB_RESULT {'FAIL' if n_fail else 'OK'} ({len(reports) - n_fail}/{len(reports)} files pass)")
    if n_fail and not args.no_strict:
        sys.exit(1)


if __name__ == "__main__":
    main()
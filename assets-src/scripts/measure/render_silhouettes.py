"""render_silhouettes.py - NPC 정면 직교 흑백 실루엣 시트(같은 스케일) + 승인 컨셉 실루엣 IoU (D8).

사용:
  blender -b --python render_silhouettes.py -- --input <id> <file> [object ...] [--input ...] --out sheet.png
      [--labels A,B,C,D,E | --shuffle --seed 1] [--px-per-m 400] [--margin 0.15] [--arm-angle 12|none]
      [--iou] [--concept-dir assets-src/characters] [--iou-exclude y:0-0.45 x:0.24-1 ...] [--iou-min 0.85]
입력: --input id path [object_names...] (반복). path 는 .blend(객체 append) 또는 .glb/.gltf/.obj/.fbx(임포트).
      객체 이름을 생략하면 파일의 모든 메시(의상·헤어 포함)를 쓴다. 바디만 원하면 --input id path Body.
출력: <out>.png 실루엣 시트(라벨 순서 = 입력 순서, --shuffle 이면 무작위), <out>.json(라벨→id, 키, IoU),
      캐릭터별 <stem>_<id>.png(높이 정규화 단독 실루엣), IoU 오버레이 <stem>_<id>_iou.png(빨강=컨셉만, 파랑=3D만, 회색=겹침).
IoU: 두 마스크를 각자 bbox 로 자르고 같은 높이로 맞춘 뒤 가로 중심·바닥을 정렬해 교집합/합집합. --iou-exclude 로
      y(바닥 기준 높이 비율)·x(중심에서 거리/키 비율) 띠를 제외할 수 있다(프리웨이트의 팔·목·다리 영역 마스크 옵션).
실루엣 렌더는 Workbench + film transparent 의 알파로 만든다(색·조명 무관). 알파 텍스처 헤어 카드는 불투명 사각형으로 나온다.
"""
from __future__ import annotations

import argparse
import os
import random
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

import numpy as np  # noqa: E402

import mgqa_common as C  # noqa: E402


def parse_args(argv):
    p = argparse.ArgumentParser(prog="render_silhouettes.py", description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--input", nargs="+", action="append", required=True, metavar=("ID", "PATH"))
    p.add_argument("--out", required=True)
    p.add_argument("--labels", default="A,B,C,D,E,F,G")
    p.add_argument("--shuffle", action="store_true")
    p.add_argument("--seed", type=int, default=1)
    p.add_argument("--px-per-m", type=float, default=400.0)
    p.add_argument("--margin", type=float, default=0.15)
    p.add_argument("--arm-angle", default="12")
    p.add_argument("--iou", action="store_true")
    p.add_argument("--concept-dir", default=os.path.normpath(os.path.join(HERE, "..", "..", "characters")))
    p.add_argument("--iou-exclude", nargs="*", default=[])
    p.add_argument("--iou-min", type=float)
    p.add_argument("--constraints", default=os.path.join(HERE, "constraints.json"))
    p.add_argument("--single-px", type=int, default=1024, help="단독 실루엣 높이(px)")
    return p.parse_args(argv)


# ---------------------------------------------------------------------------
# 입력 로드
# ---------------------------------------------------------------------------
def load_character(cid: str, path: str, names: list) -> dict:
    """파일을 현재 씬에 가져와 {id, objects(mesh), roots, armature} 를 돌려준다."""
    import bpy
    path = os.path.abspath(path)
    ext = os.path.splitext(path)[1].lower()
    before = set(bpy.data.objects)
    if ext == ".blend":
        with bpy.data.libraries.load(path, link=False) as (data_from, data_to):
            wanted = list(data_from.objects) if not names else [n for n in data_from.objects if n in names]
            missing = [n for n in names if n not in data_from.objects]
            if missing:
                raise SystemExit(f"[silhouettes] {cid}: {path} 에 객체 없음 {missing} (있는 것: {list(data_from.objects)[:20]})")
            data_to.objects = wanted
        appended = [o for o in data_to.objects if o is not None]
        # 의존 객체(아마추어 등)도 씬에 연결
        extra = [o for o in bpy.data.objects if o not in before and o not in appended]
        for o in appended + extra:
            if o.name not in bpy.context.scene.collection.objects:
                try:
                    bpy.context.scene.collection.objects.link(o)
                except RuntimeError:
                    pass
        new = appended + extra
    else:
        C.load_input_file(path, reset=False)
        new = [o for o in bpy.data.objects if o not in before]
        if names:
            keep = [o for o in new if o.name in names or o.type != "MESH"]
            for o in new:
                if o.type == "MESH" and o not in keep:
                    o.hide_render = True
            new = keep
    # 씬에 연결되지 않은 객체(glTF 임포터의 본 표시용 Icosphere 등)는 제외
    scene_objs = bpy.context.scene.objects
    new = [o for o in new if o.name in scene_objs]
    meshes = [o for o in new if o.type == "MESH" and not o.hide_render and not o.name.startswith("QA_")]
    arms = [o for o in new if o.type == "ARMATURE"]
    armature = None
    for m in meshes:
        a, _ = C.find_armature(m)
        if a is not None and a in new:
            armature = a
            break
    if armature is None and len(arms) == 1:
        armature = arms[0]
    if not names and armature is not None:
        # 캐릭터 메시 = 리그에 스킨됐거나 리그 아래에 매달린 메시만 (바닥·소품 등 제외)
        def belongs(o):
            if C.body_is_skinned_to(o, armature):
                return True
            p = o.parent
            while p is not None:
                if p == armature:
                    return True
                p = p.parent
            return False
        picked = [m for m in meshes if belongs(m)]
        dropped = [m.name for m in meshes if m not in picked]
        if picked:
            if dropped:
                print(f"[silhouettes] {cid}: 리그와 무관한 메시 제외 {dropped[:10]}")
            meshes = picked
    if not meshes:
        raise SystemExit(f"[silhouettes] {cid}: 렌더할 메시가 없음 ({path})")
    for o in new:
        if o.type == "MESH" and o not in meshes:
            o.hide_render = True
    roots = [o for o in new if o.parent is None or o.parent not in new]
    return {"id": cid, "path": path, "objects": meshes, "roots": roots, "armature": armature, "all": new}


def place_character(ch: dict, x_center: float, y_center: float = 0.0):
    import bpy
    mins, maxs = C.object_bounds_world(ch["objects"])
    cx = (mins[0] + maxs[0]) * 0.5
    cy = (mins[1] + maxs[1]) * 0.5
    dz = -mins[2]
    delta = (x_center - cx, y_center - cy, dz)
    for r in ch["roots"]:
        r.location = (r.location.x + delta[0], r.location.y + delta[1], r.location.z + delta[2])
    bpy.context.view_layer.update()
    mins, maxs = C.object_bounds_world(ch["objects"])
    ch["bounds"] = (mins.tolist(), maxs.tolist())
    ch["stature"] = float(maxs[2] - mins[2])
    ch["width"] = float(maxs[0] - mins[0])
    return ch


def set_visible(ch: dict, visible: bool):
    for o in ch["all"]:
        if o.type == "MESH" and o in ch["objects"]:
            o.hide_render = not visible


# ---------------------------------------------------------------------------
# 렌더
# ---------------------------------------------------------------------------
def setup_silhouette_scene(scene):
    import bpy
    C.set_render_engine(scene, "workbench")
    sh = scene.display.shading
    sh.light = "FLAT"
    sh.color_type = "SINGLE"
    sh.single_color = (0.0, 0.0, 0.0)
    sh.show_shadows = False
    sh.show_cavity = False
    sh.show_xray = False
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.resolution_percentage = 100
    try:
        scene.view_settings.view_transform = "Standard"
    except Exception:
        pass
    scene.display.render_aa = "8"
    for o in bpy.data.objects:
        if o.type in ("LIGHT", "CAMERA"):
            o.hide_render = True


def render_alpha(scene, cam, path):
    """렌더 후 알파 채널을 [H,W] float(0~1, 원점 좌하단) 로 돌려준다."""
    import bpy
    C.ensure_parent_dir(path)
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(path)
    arr = C.image_to_numpy(img)
    bpy.data.images.remove(img)
    return arr[..., 3]


def save_mask_png(mask, path, fg=(0.0, 0.0, 0.0), bg=(1.0, 1.0, 1.0)):
    h, w = mask.shape
    out = np.empty((h, w, 4), dtype=np.float32)
    m = mask[..., None].astype(np.float32)
    out[..., :3] = np.array(bg, dtype=np.float32) * (1 - m) + np.array(fg, dtype=np.float32) * m
    out[..., 3] = 1.0
    C.numpy_to_image(os.path.basename(path), out, filepath=path)


def ortho_camera(scene, cam, center_x, center_z, width_m, height_m, px_per_m, y_dist=-10.0):
    cam.data.type = "ORTHO"
    cam.location = (center_x, y_dist, center_z)
    cam.rotation_euler = (np.pi / 2, 0.0, 0.0)
    res_x = max(16, int(round(width_m * px_per_m)))
    res_y = max(16, int(round(height_m * px_per_m)))
    cap = 8192
    if res_x > cap or res_y > cap:
        s = cap / max(res_x, res_y)
        print(f"[silhouettes] 해상도 {res_x}x{res_y} 가 너무 커서 {s:.3f} 배로 줄임 (폭 {width_m:.2f} m — 바닥·소품이 섞였는지 확인)")
        res_x, res_y = int(res_x * s), int(res_y * s)
    scene.render.resolution_x, scene.render.resolution_y = res_x, res_y
    cam.data.sensor_fit = "AUTO"
    cam.data.ortho_scale = max(width_m, height_m)
    cam.data.clip_end = 100.0


def add_text(scene, text, x, z, size, name):
    import bpy
    curve = bpy.data.curves.new(name, type="FONT")
    curve.body = text
    curve.size = size
    curve.align_x = "CENTER"
    obj = bpy.data.objects.new(name, curve)
    scene.collection.objects.link(obj)
    obj.location = (x, 0.0, z)
    obj.rotation_euler = (np.pi / 2, 0.0, 0.0)
    return obj


# ---------------------------------------------------------------------------
# IoU
# ---------------------------------------------------------------------------
def load_concept_mask(path):
    """컨셉 실루엣 PNG → bool 마스크(원점 좌하단). 알파가 있으면 alpha>0.5, 없으면 어두운 픽셀."""
    import bpy
    img = bpy.data.images.load(path)
    arr = C.image_to_numpy(img)
    bpy.data.images.remove(img)
    alpha = arr[..., 3]
    if alpha.min() < 0.5:
        return alpha > 0.5
    return arr[..., :3].sum(axis=2) < 1.0


def crop_bbox(mask):
    ys, xs = np.nonzero(mask)
    if len(ys) == 0:
        return None
    return mask[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def resize_nearest(mask, h, w):
    H, W = mask.shape
    yi = np.minimum((np.arange(h) * (H / h)).astype(np.int64), H - 1)
    xi = np.minimum((np.arange(w) * (W / w)).astype(np.int64), W - 1)
    return mask[yi][:, xi]


def normalize_to_height(mask, h):
    m = crop_bbox(mask)
    if m is None:
        return None
    H, W = m.shape
    w = max(1, int(round(W * h / H)))
    return resize_nearest(m, h, w)


def parse_exclusions(items):
    ex = []
    for it in items:
        axis, rng = it.split(":", 1)
        lo, hi = (float(v) for v in rng.split("-"))
        ex.append((axis.strip().lower(), lo, hi))
    return ex


def silhouette_iou(mask_a, mask_b, height_px=800, exclusions=()):
    """mask_a=컨셉, mask_b=3D. 둘 다 원점 좌하단. 반환 (iou, overlay[H,W,4], info)"""
    a = normalize_to_height(mask_a, height_px)
    b = normalize_to_height(mask_b, height_px)
    if a is None or b is None:
        return None, None, {"error": "빈 마스크"}
    W = max(a.shape[1], b.shape[1])

    def pad(m):
        padl = (W - m.shape[1]) // 2
        out = np.zeros((height_px, W), dtype=bool)
        out[:, padl:padl + m.shape[1]] = m
        return out

    a, b = pad(a), pad(b)
    valid = np.ones_like(a)
    yy = (np.arange(height_px) / height_px)[:, None]              # 바닥 0 → 머리 1
    xx = (np.abs(np.arange(W) - (W - 1) / 2.0) / height_px)[None, :]  # 중심 거리 / 키
    for axis, lo, hi in exclusions:
        if axis == "y":
            valid &= ~((yy >= lo) & (yy <= hi))
        elif axis == "x":
            valid &= ~((xx >= lo) & (xx <= hi))
    inter = (a & b & valid).sum()
    union = ((a | b) & valid).sum()
    iou = float(inter) / float(union) if union else None
    overlay = np.ones((height_px, W, 4), dtype=np.float32)
    both = a & b
    only_a = a & ~b
    only_b = b & ~a
    overlay[both] = (0.35, 0.35, 0.35, 1.0)
    overlay[only_a] = (0.85, 0.15, 0.15, 1.0)
    overlay[only_b] = (0.15, 0.35, 0.90, 1.0)
    overlay[~valid] *= np.array([1.0, 1.0, 1.0, 0.0], dtype=np.float32)
    overlay[~valid, :3] = overlay[~valid, :3] * 0.5 + 0.5
    overlay[..., 3] = 1.0
    info = {"height_px": height_px, "width_px": int(W), "concept_px": int(a.sum()), "render_px": int(b.sum()),
            "intersection_px": int(inter), "union_px": int(union),
            "concept_width_norm": float(crop_bbox(mask_a).shape[1] / crop_bbox(mask_a).shape[0]),
            "render_width_norm": float(crop_bbox(mask_b).shape[1] / crop_bbox(mask_b).shape[0]),
            "exclusions": [f"{ax}:{lo}-{hi}" for ax, lo, hi in exclusions]}
    return iou, overlay, info


# ---------------------------------------------------------------------------
def main():
    import bpy
    C.configure_stdout()
    args = parse_args(C.script_args())
    C.reset_scene(empty=True)
    scene = bpy.context.scene
    warnings = []
    chars = []
    for item in args.input:
        if len(item) < 2:
            raise SystemExit("--input 은 'id path [objects...]' 형식")
        chars.append(load_character(item[0], item[1], item[2:]))
    # 팔 각도 정규화 (D8: 같은 A포즈 12°)
    for ch in chars:
        if ch["armature"] is not None and str(args.arm_angle).lower() not in ("none", "off", ""):
            skinned = [m for m in ch["objects"] if C.body_is_skinned_to(m, ch["armature"])]
            if skinned:
                ch["arm_norm"] = C.normalize_arm_pose(ch["armature"], float(args.arm_angle), warnings)
            else:
                ch["arm_norm"] = {}
                warnings.append(f"{ch['id']}: 아마추어에 스킨된 메시가 없어 팔 각도 정규화 생략")
    bpy.context.view_layer.update()
    # 배치: 입력 순서(또는 셔플) 로 X 축에 나열, 같은 스케일
    order = list(range(len(chars)))
    if args.shuffle:
        random.Random(args.seed).shuffle(order)
    labels = [s.strip() for s in args.labels.split(",")]
    statures = []
    for ch in chars:
        place_character(ch, 0.0)
        statures.append(ch["stature"])
    slot = max(ch["width"] for ch in chars) + 2 * args.margin
    total_w = slot * len(chars)
    max_h = max(statures)
    label_h = 0.14
    total_h = max_h + 2 * args.margin + label_h
    setup_silhouette_scene(scene)
    cam = C.make_camera(scene, "QA_SilCam", ortho=True)
    cam.hide_render = False
    # 1) 단독 실루엣(높이 정규화, IoU 용)
    singles = {}
    stem, ext = os.path.splitext(os.path.abspath(args.out))
    for ch in chars:
        set_visible(ch, False)
    for ch in chars:
        set_visible(ch, True)
        H = ch["stature"]
        wm = max(ch["width"], H * 0.6) * 1.1
        hm = H * 1.05
        ppm = args.single_px / hm
        ortho_camera(scene, cam, 0.0, H * 0.5, wm, hm, ppm)
        path = f"{stem}_{ch['id']}.png"
        alpha = render_alpha(scene, cam, path)
        mask = alpha > 0.5
        save_mask_png(mask, path)
        singles[ch["id"]] = mask
        set_visible(ch, False)
        print(f"[silhouettes] {ch['id']}: 키 {H:.3f} m, 폭 {ch['width']:.3f} m → {path}")
    # 2) 시트: 나란히 같은 스케일
    texts = []
    for slot_i, idx in enumerate(order):
        ch = chars[idx]
        x = -total_w / 2 + slot * (slot_i + 0.5)
        place_character(ch, x)
        set_visible(ch, True)
        texts.append(add_text(scene, labels[slot_i] if slot_i < len(labels) else str(slot_i + 1), x, -label_h * 0.9, label_h * 0.7, f"QA_Label_{slot_i}"))
    bpy.context.view_layer.update()
    ortho_camera(scene, cam, 0.0, (max_h + args.margin - label_h) * 0.5, total_w, total_h, args.px_per_m)
    alpha = render_alpha(scene, cam, stem + ext)
    save_mask_png(alpha > 0.5, stem + ext)
    print(f"[silhouettes] 시트 {scene.render.resolution_x}x{scene.render.resolution_y} px, {args.px_per_m:g} px/m → {stem + ext}")
    # 3) IoU
    iou_results = {}
    if args.iou:
        iou_min = args.iou_min
        if iou_min is None and os.path.exists(args.constraints):
            iou_min = float(C.read_json(args.constraints).get("silhouette", {}).get("iou_min", 0.85))
        iou_min = 0.85 if iou_min is None else iou_min
        exclusions = parse_exclusions(args.iou_exclude)
        for ch in chars:
            concept = os.path.join(args.concept_dir, ch["id"], "concept", "front-silhouette.png")
            if not os.path.exists(concept):
                iou_results[ch["id"]] = {"status": "skip", "detail": f"컨셉 실루엣 없음: {concept}"}
                continue
            cm = load_concept_mask(concept)
            iou, overlay, info = silhouette_iou(cm, singles[ch["id"]], exclusions=exclusions)
            ov_path = f"{stem}_{ch['id']}_iou.png"
            if overlay is not None:
                C.numpy_to_image(os.path.basename(ov_path), overlay, filepath=ov_path)
            status = "skip" if iou is None else ("pass" if iou >= iou_min else "fail")
            iou_results[ch["id"]] = {"status": status, "iou": iou, "iou_min": iou_min, "concept": concept,
                                     "overlay": ov_path, **info}
            print(f"[silhouettes] IoU {ch['id']}: {iou if iou is None else round(iou, 4)} (≥{iou_min} → {status.upper()}) → {ov_path}")
    result = {"tool": "render_silhouettes.py", "toolkit_version": C.TOOLKIT_VERSION, "blender": C.blender_version_string(),
              "timestamp": C.now_iso(), "sheet": stem + ext, "px_per_m": args.px_per_m,
              "labels": {labels[i] if i < len(labels) else str(i + 1): chars[idx]["id"] for i, idx in enumerate(order)},
              "characters": {ch["id"]: {"path": ch["path"], "objects": [o.name for o in ch["objects"]],
                                        "armature": ch["armature"].name if ch["armature"] else None,
                                        "stature_m": ch["stature"], "width_m": ch["width"],
                                        "arm_angle_normalization": ch.get("arm_norm"), "single": f"{stem}_{ch['id']}.png"}
                             for ch in chars},
              "iou": iou_results, "warnings": warnings}
    C.write_json(stem + ".json", result)
    n_fail = sum(1 for v in iou_results.values() if v.get("status") == "fail")
    print(f"RENDER_SILHOUETTES_DONE {'FAIL' if n_fail else 'OK'} iou_fail={n_fail}")


if __name__ == "__main__":
    main()
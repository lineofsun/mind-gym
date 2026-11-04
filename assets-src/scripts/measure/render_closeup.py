"""render_closeup.py - Posing Room 조명 클로즈업 렌더 (근육 분리선 확인용, §5.1 수용 테스트 3번 / D8 3m·6m 나란히).

사용:
  blender -b <file.blend> --python render_closeup.py -- [--file x.glb] [--object Body | --all-meshes] [--character id]
      --out closeup.png [--distances 3,6] [--focus torso|upper|legs|full] [--engine eevee|cycles|workbench]
      [--res 1600x1600] [--samples 64] [--arm-angle 12|none] [--shape-key K=V] [--frame N] [--cavity] [--focal 85]
조명(Posing Room): 탑라이트(머리 위 전방, 따뜻한 키) + 측면 림라이트 2개(뒤 좌우, 차가운 흰색) + 약한 필 + 어두운 배경.
출력: 거리별 <stem>_3m.png, <stem>_6m.png 와 나란히 합친 <out> (왼쪽 3 m, 오른쪽 6 m, 좌상단 거리 라벨),
      --cavity 를 주면 Workbench 캐비티(스컬프 분리선) 패스 <stem>_cavity_3m.png 도 함께.
분리 랜드마크 8개(D8): 삼각근-이두, 이두-삼두, 가슴-삼각근, 전거근·복사근, 복직근, 대퇴 3갈래, 내측광근, 비복근 2갈래 — 3 m 에서 보이고
6 m 에서도 실루엣에 남는지 나란히 비교한다.
"""
from __future__ import annotations

import argparse
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

import numpy as np  # noqa: E402

import mgqa_common as C  # noqa: E402

FOCUS_HEIGHT = {"torso": 0.70, "upper": 0.80, "legs": 0.42, "full": 0.52}
FOCUS_FOCAL = {"torso": 85.0, "upper": 85.0, "legs": 85.0, "full": 35.0}


def parse_args(argv):
    p = argparse.ArgumentParser(prog="render_closeup.py", description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--file")
    p.add_argument("--object")
    p.add_argument("--all-meshes", action="store_true", help="바디만이 아니라 씬의 모든 메시(의상·헤어)를 렌더")
    p.add_argument("--character", default="")
    p.add_argument("--out", required=True)
    p.add_argument("--distances", default="3,6")
    p.add_argument("--focus", default="torso", choices=sorted(FOCUS_HEIGHT))
    p.add_argument("--focal", type=float)
    p.add_argument("--engine", default="eevee", choices=["eevee", "cycles", "workbench"])
    p.add_argument("--res", default="1600x1600")
    p.add_argument("--samples", type=int, default=64)
    p.add_argument("--arm-angle", default="12")
    p.add_argument("--shape-key", action="append", default=[])
    p.add_argument("--frame", type=int)
    p.add_argument("--cavity", action="store_true")
    p.add_argument("--no-label", action="store_true")
    return p.parse_args(argv)


def ensure_material(obj):
    import bpy
    if obj.type != "MESH":
        return
    if any(m for m in obj.data.materials if m):
        return
    mat = bpy.data.materials.get("QA_Skin") or bpy.data.materials.new("QA_Skin")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (0.62, 0.45, 0.36, 1.0)
        bsdf.inputs["Roughness"].default_value = 0.5
    if obj.data.materials:
        obj.data.materials[0] = mat
    else:
        obj.data.materials.append(mat)


def setup_lighting(scene, center, z_top, z_mid):
    import bpy
    cx, cy = center
    scene.world = scene.world or bpy.data.worlds.new("QA_World")
    scene.world.use_nodes = True
    bg = scene.world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.012, 0.012, 0.014, 1.0)
        bg.inputs[1].default_value = 1.0
    target = (cx, cy, z_mid)
    # 탑라이트(키): 머리 위 전방 약 60°, 따뜻한 색
    C.add_light(scene, "QA_Key_Top", "AREA", (cx + 0.25, cy - 1.1, z_top + 1.3), 700.0, target, size=1.2, color=(1.0, 0.95, 0.88))
    # 측면 림라이트 2개: 뒤 좌우에서 차갑게, 근육 외곽선 강조
    C.add_light(scene, "QA_Rim_L", "SPOT", (cx + 1.7, cy + 1.3, z_top + 0.5), 900.0, target, size=0.4, color=(0.82, 0.90, 1.0), spot_size=1.1)
    C.add_light(scene, "QA_Rim_R", "SPOT", (cx - 1.7, cy + 1.3, z_top + 0.5), 900.0, target, size=0.4, color=(0.82, 0.90, 1.0), spot_size=1.1)
    # 약한 필: 그림자 속 분리선이 완전히 묻히지 않게
    C.add_light(scene, "QA_Fill", "AREA", (cx - 1.6, cy - 2.2, z_mid), 60.0, target, size=2.5, color=(0.95, 0.97, 1.0))
    # 어두운 바닥(거울 방 느낌의 반사 없는 무광)
    bpy.ops.mesh.primitive_plane_add(size=40, location=(cx, cy, 0.0))
    floor = bpy.context.object
    floor.name = "QA_Floor"
    mat = bpy.data.materials.new("QA_FloorMat")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (0.05, 0.05, 0.06, 1.0)
        bsdf.inputs["Roughness"].default_value = 0.9
    floor.data.materials.append(mat)
    return floor


def add_label(scene, cam, text, size=0.028):
    import bpy
    curve = bpy.data.curves.new(f"QA_Label_{text}", type="FONT")
    curve.body = text
    curve.size = size
    obj = bpy.data.objects.new(f"QA_Label_{text}", curve)
    scene.collection.objects.link(obj)
    obj.parent = cam
    # 카메라 로컬: 깊이 -1 m 에서 프레임 반폭 = 18 / focal (가로·세로 sensor fit AUTO, 정사각 해상도 가정)
    half = 18.0 / cam.data.lens
    obj.location = (-half * 0.92, half * 0.80, -1.0)
    mat = bpy.data.materials.new(f"QA_LabelMat_{text}")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    for n in list(nodes):
        nodes.remove(n)
    out = nodes.new("ShaderNodeOutputMaterial")
    em = nodes.new("ShaderNodeEmission")
    em.inputs[0].default_value = (1.0, 0.85, 0.3, 1.0)
    em.inputs[1].default_value = 3.0
    mat.node_tree.links.new(em.outputs[0], out.inputs[0])
    curve.materials.append(mat)
    return obj


def configure_engine(scene, engine, samples):
    ident = C.set_render_engine(scene, engine)
    if engine == "eevee":
        ee = scene.eevee
        for attr, val in (("taa_render_samples", samples), ("use_shadows", True), ("use_raytracing", False),
                          ("shadow_ray_count", 2), ("shadow_step_count", 4)):
            try:
                setattr(ee, attr, val)
            except Exception:
                pass
    elif engine == "cycles":
        scene.cycles.samples = samples
        try:
            scene.cycles.use_denoising = True
        except Exception:
            pass
    else:
        sh = scene.display.shading
        sh.light = "STUDIO"
        sh.color_type = "MATERIAL"
        sh.show_shadows = True
        sh.show_cavity = True
        sh.cavity_type = "BOTH"
    try:
        scene.view_settings.view_transform = "AgX"
    except Exception:
        pass
    return ident


def render_to(scene, path):
    import bpy
    C.ensure_parent_dir(path)
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


def main():
    import bpy
    C.configure_stdout()
    args = parse_args(C.script_args())
    warnings = []
    if args.file:
        C.load_input_file(args.file)
    if args.frame is not None:
        bpy.context.scene.frame_set(args.frame)
    scene = bpy.context.scene
    body, how = C.find_body_object(args.object)
    arm, arm_how = C.find_armature(body)
    C.set_shape_keys(body, {k: float(v) for k, v in (s.rsplit("=", 1) for s in args.shape_key)}, warnings)
    if arm is not None and str(args.arm_angle).lower() not in ("none", "off", ""):
        if C.body_is_skinned_to(body, arm):
            C.normalize_arm_pose(arm, float(args.arm_angle), warnings)
    bpy.context.view_layer.update()
    # 렌더 대상 선택
    targets = [o for o in bpy.data.objects if o.type == "MESH"] if args.all_meshes else [body]
    for o in bpy.data.objects:
        if o.type == "MESH":
            o.hide_render = o not in targets
        if o.type in ("LIGHT", "CAMERA"):
            o.hide_render = True  # 기존 조명·카메라는 끈다
    for o in targets:
        ensure_material(o)
    mins, maxs = C.object_bounds_world(targets)
    H = float(maxs[2] - mins[2])
    cx = float((mins[0] + maxs[0]) * 0.5)
    cy = float((mins[1] + maxs[1]) * 0.5)
    z_floor = float(mins[2])
    z_focus = z_floor + FOCUS_HEIGHT[args.focus] * H
    focal = args.focal or FOCUS_FOCAL[args.focus]
    floor = setup_lighting(scene, (cx, cy), float(maxs[2]), z_floor + 0.55 * H)
    floor.location.z = z_floor - 0.001
    w, h = (int(v) for v in args.res.lower().split("x"))
    scene.render.resolution_x, scene.render.resolution_y = w, h
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = False
    engine_id = configure_engine(scene, args.engine, args.samples)
    cam = C.make_camera(scene, "QA_CloseupCam", ortho=False)
    cam.data.lens = focal
    cam.data.sensor_width = 36.0
    cam.data.sensor_fit = "AUTO"
    stem, ext = os.path.splitext(os.path.abspath(args.out))
    distances = [float(d) for d in args.distances.split(",") if d.strip()]
    outputs = []
    label = None
    for d in distances:
        cam.location = (cx, cy - d, z_focus)
        C.look_at(cam, (cx, cy, z_focus))
        if label is not None:
            bpy.data.objects.remove(label, do_unlink=True)
            label = None
        if not args.no_label:
            txt = f"{d:g} m" + (f"  {args.character}" if args.character else "")
            label = add_label(scene, cam, txt)
        path = f"{stem}_{d:g}m.png"
        render_to(scene, path)
        outputs.append({"distance_m": d, "path": path})
        print(f"[closeup] {d:g} m → {path}")
    # 나란히 합치기
    if len(outputs) >= 2:
        arrays = []
        for o in outputs:
            img = bpy.data.images.load(o["path"])
            arrays.append(C.image_to_numpy(img))
            bpy.data.images.remove(img)
        hh = min(a.shape[0] for a in arrays)
        sep = np.ones((hh, 8, 4), dtype=np.float32)
        sep[..., :3] = 0.35
        pieces = []
        for i, a in enumerate(arrays):
            pieces.append(a[:hh])
            if i < len(arrays) - 1:
                pieces.append(sep)
        combo = np.concatenate(pieces, axis=1)
        C.numpy_to_image("QA_closeup_combo", combo, filepath=stem + ext)
        print(f"[closeup] 나란히 → {stem + ext}")
    elif outputs:
        import shutil
        shutil.copyfile(outputs[0]["path"], stem + ext)
    cavity_path = None
    if args.cavity:
        C.set_render_engine(scene, "workbench")
        sh = scene.display.shading
        sh.light = "STUDIO"
        sh.color_type = "SINGLE"
        sh.single_color = (0.75, 0.75, 0.75)
        sh.show_shadows = True
        sh.show_cavity = True
        sh.cavity_type = "BOTH"
        sh.cavity_ridge_factor = 1.5
        sh.cavity_valley_factor = 1.5
        try:
            sh.curvature_ridge_factor = 1.5
            sh.curvature_valley_factor = 1.5
        except Exception:
            pass
        d = distances[0]
        cam.location = (cx, cy - d, z_focus)
        C.look_at(cam, (cx, cy, z_focus))
        if label is not None:
            bpy.data.objects.remove(label, do_unlink=True)
            label = None
        if not args.no_label:
            label = add_label(scene, cam, f"{d:g} m cavity" + (f"  {args.character}" if args.character else ""))
        cavity_path = f"{stem}_cavity_{d:g}m.png"
        render_to(scene, cavity_path)
        print(f"[closeup] 캐비티 패스 → {cavity_path}")
    info = {"tool": "render_closeup.py", "toolkit_version": C.TOOLKIT_VERSION, "blender": C.blender_version_string(),
            "timestamp": C.now_iso(), "character": args.character, "input": args.file or bpy.data.filepath,
            "objects": [o.name for o in targets], "object_selected_by": how, "armature": arm.name if arm else None,
            "engine": engine_id, "focus": args.focus, "focal_mm": focal, "resolution": [w, h], "samples": args.samples,
            "distances_m": distances, "outputs": outputs, "combined": stem + ext, "cavity": cavity_path,
            "lighting": "Posing Room: top key(warm) + 2 side rims(cool, behind) + weak fill, dark world/floor",
            "stature_m": H, "warnings": warnings}
    C.write_json(stem + ".json", info)
    print(f"RENDER_CLOSEUP_DONE {stem + ext}")


if __name__ == "__main__":
    main()
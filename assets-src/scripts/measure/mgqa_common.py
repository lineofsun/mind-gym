"""mgqa_common.py - C03 캐릭터 QA 툴킷 공통 헬퍼 (Blender 4.x / 5.x 헤드리스).

이 모듈은 Blender 내부 Python에서 import 된다 (bpy 필요). bpy 가 없는 환경에서는
순수 함수(인자 파싱, 본 이름 정규화, 숫자 유틸)만 쓸 수 있다.

좌표 규약: Blender 월드 좌표(Z-up). 캐릭터는 -Y 를 바라보고 +X 가 캐릭터의 왼쪽이다
(glTF 임포트·Mixamo·MPFB2 기본). 폭 = X 범위, 두께(깊이) = Y 범위, 높이 = Z.
"""
from __future__ import annotations

import json
import os
import re
import sys
import time

try:
    import numpy as np
except ImportError:  # pragma: no cover - numpy ships with Blender
    np = None

try:
    import bpy  # type: ignore
    from mathutils import Matrix, Vector  # type: ignore
except ImportError:  # 순수 Python 실행(테스트·판정기)
    bpy = None
    Matrix = Vector = None

TOOLKIT_VERSION = "0.2.0"
HERE = os.path.dirname(os.path.abspath(__file__))


# ---------------------------------------------------------------------------
# 콘솔 / 인자
# ---------------------------------------------------------------------------
def configure_stdout() -> None:
    """Windows 콘솔(cp949)에서도 한국어 출력이 깨지지 않게 한다."""
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8", errors="replace")  # type: ignore[attr-defined]
        except Exception:
            pass


def script_args(argv=None):
    """`blender -b ... --python x.py -- a b c` 에서 `--` 뒤의 인자만 돌려준다."""
    argv = sys.argv if argv is None else argv
    if "--" in argv:
        return list(argv[argv.index("--") + 1:])
    # Blender 밖(순수 python)에서 직접 실행한 경우
    return list(argv[1:]) if bpy is None else []


def blender_version_string() -> str:
    return bpy.app.version_string if bpy else "n/a"


def blender_version_tuple():
    return tuple(bpy.app.version) if bpy else (0, 0, 0)


def now_iso() -> str:
    return time.strftime("%Y-%m-%dT%H:%M:%S%z")


def write_json(path: str, data) -> None:
    os.makedirs(os.path.dirname(os.path.abspath(path)) or ".", exist_ok=True)
    with open(path, "w", encoding="utf-8") as fh:
        json.dump(data, fh, ensure_ascii=False, indent=2)
        fh.write("\n")


def read_json(path: str):
    with open(path, "r", encoding="utf-8") as fh:
        return json.load(fh)


# ---------------------------------------------------------------------------
# 본 이름 (Mixamo 표준 + MPFB2 game_engine(UE) 별칭)
# ---------------------------------------------------------------------------
MIXAMO_CORE = [
    "Hips", "Spine", "Spine1", "Spine2", "Neck", "Head",
    "LeftShoulder", "LeftArm", "LeftForeArm", "LeftHand",
    "RightShoulder", "RightArm", "RightForeArm", "RightHand",
    "LeftUpLeg", "LeftLeg", "LeftFoot", "LeftToeBase",
    "RightUpLeg", "RightLeg", "RightFoot", "RightToeBase",
]
MIXAMO_FINGERS = [
    f"{side}Hand{finger}{i}"
    for side in ("Left", "Right")
    for finger in ("Thumb", "Index", "Middle", "Ring", "Pinky")
    for i in (1, 2, 3)
]
MIXAMO_OPTIONAL = ["HeadTop_End", "LeftToe_End", "RightToe_End", "LeftHandThumb4", "RightHandThumb4"]

# MPFB2 game_engine 리그(UE 식) → Mixamo
_UE_ALIASES = {
    "pelvis": "Hips", "spine_01": "Spine", "spine_02": "Spine1", "spine_03": "Spine2",
    "neck_01": "Neck", "head": "Head",
}
for _suffix, _side in (("l", "Left"), ("r", "Right")):
    for _src, _dst in (("clavicle", "Shoulder"), ("upperarm", "Arm"), ("lowerarm", "ForeArm"),
                       ("hand", "Hand"), ("thigh", "UpLeg"), ("calf", "Leg"), ("foot", "Foot"),
                       ("ball", "ToeBase")):
        _UE_ALIASES[f"{_src}_{_suffix}"] = _side + _dst
    for _finger, _title in (("thumb", "Thumb"), ("index", "Index"), ("middle", "Middle"),
                            ("ring", "Ring"), ("pinky", "Pinky")):
        for _j in (1, 2, 3):
            _UE_ALIASES[f"{_finger}_{_j:02d}_{_suffix}"] = f"{_side}Hand{_title}{_j}"

_PREFIX_RE = re.compile(r"^(mixamorig\d*|armature|rig)[:_.]", re.IGNORECASE)
_STRIP_RE = re.compile(r"[\s_.\-:]")


def normalize_bone_name(name: str) -> str:
    """접두사(mixamorig:)와 구분 문자를 제거하고 소문자로 만든다."""
    name = _PREFIX_RE.sub("", name.strip())
    return _STRIP_RE.sub("", name).lower()


_CANON_BY_NORM = {normalize_bone_name(n): n for n in MIXAMO_CORE + MIXAMO_FINGERS + MIXAMO_OPTIONAL}
_ALIAS_BY_NORM = {normalize_bone_name(k): v for k, v in _UE_ALIASES.items()}


def canonical_bone_name(name: str):
    """임의의 본 이름을 Mixamo 표준 이름으로 바꾼다. 모르면 None."""
    n = normalize_bone_name(name)
    if n in _CANON_BY_NORM:
        return _CANON_BY_NORM[n]
    if n in _ALIAS_BY_NORM:
        return _ALIAS_BY_NORM[n]
    return None


# ---------------------------------------------------------------------------
# 씬 / 입력 파일
# ---------------------------------------------------------------------------
def reset_scene(empty: bool = True) -> None:
    bpy.ops.wm.read_factory_settings(use_empty=empty)


def load_input_file(path: str, reset: bool = True):
    """`.blend` 는 열고, `.glb/.gltf/.obj/.fbx` 는 (빈 씬에) 임포트한다.

    반환: (kind, imported_object_names)
    """
    path = os.path.abspath(path)
    if not os.path.exists(path):
        raise FileNotFoundError(path)
    ext = os.path.splitext(path)[1].lower()
    if ext == ".blend":
        if os.path.normcase(bpy.data.filepath) != os.path.normcase(path):
            bpy.ops.wm.open_mainfile(filepath=path, load_ui=False)
        return "blend", [o.name for o in bpy.data.objects]
    if reset:
        reset_scene(empty=True)
    before = {o.name for o in bpy.data.objects}
    if ext in (".glb", ".gltf"):
        bpy.ops.import_scene.gltf(filepath=path)
    elif ext == ".obj":
        bpy.ops.wm.obj_import(filepath=path)
    elif ext == ".fbx":
        bpy.ops.import_scene.fbx(filepath=path)
    else:
        raise ValueError(f"지원하지 않는 입력 형식: {ext}")
    after = [o.name for o in bpy.data.objects if o.name not in before]
    return ext.lstrip("."), after


def mesh_objects(names=None, scene_only: bool = True):
    """씬에 연결된 메시 객체. (glTF 임포터가 만드는 본 표시용 'Icosphere' 처럼 씬 밖 객체는 제외)"""
    objs = [o for o in bpy.data.objects if o.type == "MESH"]
    if scene_only:
        in_scene = [o for o in objs if o.name in bpy.context.scene.objects]
        objs = in_scene or objs
    if names:
        objs = [o for o in objs if o.name in names]
    return objs


BODY_NAME_CANDIDATES = ("Body", "BodyMesh", "Human", "body", "Base", "base", "Armature_Body")


def find_body_object(name: str | None = None, candidates=None):
    """계측 대상(의상 없는 베이스 메시)을 고른다.

    우선순위: --object 이름 > custom prop qa_role == 'unclothed_base' > 이름 후보 > 정점 최다 메시.
    반환 (object, how)
    """
    if name:
        obj = bpy.data.objects.get(name)
        if obj is None or obj.type != "MESH":
            avail = ", ".join(sorted(o.name for o in bpy.data.objects if o.type == "MESH"))
            raise SystemExit(f"[measure] 메시 객체를 찾을 수 없음: {name!r}. 사용 가능: {avail}")
        return obj, "arg:--object"
    pool = mesh_objects(candidates)
    for o in pool:
        try:
            if o.get("qa_role") == "unclothed_base":
                return o, "custom-prop:qa_role=unclothed_base"
        except Exception:
            pass
    by_name = {o.name: o for o in pool}
    for cand in BODY_NAME_CANDIDATES:
        if cand in by_name:
            return by_name[cand], f"name:{cand}"
    if not pool:
        raise SystemExit("[measure] 씬에 메시 객체가 없음")
    best = max(pool, key=lambda o: len(o.data.vertices))
    return best, f"fallback:largest-mesh({best.name})"


def find_armature(body):
    """바디의 아마추어 모디파이어 대상 > 부모 아마추어 > 씬의 유일한 아마추어."""
    for m in body.modifiers:
        if m.type == "ARMATURE" and m.object is not None:
            return m.object, "modifier"
    p = body.parent
    while p is not None:
        if p.type == "ARMATURE":
            return p, "parent"
        p = p.parent
    arms = [o for o in bpy.data.objects if o.type == "ARMATURE"]
    if len(arms) == 1:
        return arms[0], "scene-only-armature"
    return None, ("none" if not arms else f"ambiguous({len(arms)})")


def set_shape_keys(obj, assignments: dict, warnings: list | None = None) -> dict:
    """{'Growth': 1.0} 처럼 셰이프키 값을 설정한다. 적용된 값을 돌려준다."""
    applied = {}
    sk = obj.data.shape_keys
    if not assignments:
        return applied
    if sk is None:
        if warnings is not None:
            warnings.append(f"셰이프키가 없는 메시에 --shape-key 지정: {list(assignments)}")
        return applied
    for key, value in assignments.items():
        kb = sk.key_blocks.get(key)
        if kb is None:
            if warnings is not None:
                warnings.append(f"셰이프키 없음: {key!r} (있는 키: {[k.name for k in sk.key_blocks]})")
            continue
        kb.value = float(value)
        applied[key] = float(value)
    return applied


def mesh_to_numpy(obj, apply_world: bool = True):
    """모디파이어·셰이프키·아마추어가 적용된(evaluated) 메시를 (verts[V,3], tris[T,3]) 로 돌려준다."""
    dg = bpy.context.evaluated_depsgraph_get()
    ev = obj.evaluated_get(dg)
    me = ev.to_mesh()
    try:
        n = len(me.vertices)
        co = np.empty(n * 3, dtype=np.float32)
        me.vertices.foreach_get("co", co)
        co = co.reshape(-1, 3).astype(np.float64)
        calc = getattr(me, "calc_loop_triangles", None)
        if calc is not None:
            try:
                calc()
            except Exception:
                pass
        lt = me.loop_triangles
        m = len(lt)
        tris = np.empty(m * 3, dtype=np.int32)
        lt.foreach_get("vertices", tris)
        tris = tris.reshape(-1, 3).astype(np.int64)
    finally:
        ev.to_mesh_clear()
    if apply_world:
        M = np.array(obj.matrix_world, dtype=np.float64)
        co = co @ M[:3, :3].T + M[:3, 3]
    return co, tris


def bone_landmarks_world(armature) -> dict:
    """{canonical_name: {'head': (x,y,z), 'tail': (x,y,z), 'raw': name}} - 포즈 상태 기준 월드 좌표."""
    out = {}
    if armature is None:
        return out
    M = armature.matrix_world
    for pb in armature.pose.bones:
        canon = canonical_bone_name(pb.name)
        if canon is None or canon in out:
            continue
        head = M @ pb.head
        tail = M @ pb.tail
        out[canon] = {"head": (head.x, head.y, head.z), "tail": (tail.x, tail.y, tail.z), "raw": pb.name}
    return out


def list_bone_names(armature):
    return [b.name for b in armature.data.bones] if armature is not None else []


def _angle_from_down(head, tail) -> float:
    """본 방향이 수직 아래(-Z)에서 벌어진 각도(도)."""
    import math
    d = [t - h for h, t in zip(head, tail)]
    L = math.sqrt(sum(x * x for x in d))
    if L <= 1e-12:
        return 0.0
    c = max(-1.0, min(1.0, -d[2] / L))
    return math.degrees(math.acos(c))


def pose_angles(bones: dict) -> dict:
    """팔 벌림(Arm 본)·다리 벌림(UpLeg 본) 각도(도). 본이 없으면 None."""
    out = {}
    for key, name in (("arm_left", "LeftArm"), ("arm_right", "RightArm"),
                      ("leg_left", "LeftUpLeg"), ("leg_right", "RightUpLeg")):
        b = bones.get(name)
        out[key] = None if b is None else _angle_from_down(b["head"], b["tail"])
    return out


def body_is_skinned_to(body, armature) -> bool:
    return any(m.type == "ARMATURE" and m.object == armature for m in body.modifiers)


def normalize_arm_pose(armature, target_deg: float, warnings: list | None = None) -> dict:
    """LeftArm/RightArm 포즈 본을 정면 평면에서 수직 아래로부터 target_deg 만큼 벌어지게 회전시킨다.

    어깨 관절(head)은 고정된다. 자식(ForeArm·Hand)은 따라온다. 반환: {side: {before_deg, after_deg}}
    """
    import math
    out = {}
    if armature is None:
        return out
    if armature.data.pose_position != "POSE":
        if warnings is not None:
            warnings.append("아마추어가 REST 포즈 모드라 팔 각도 정규화가 메시에 반영되지 않는다")
        return out
    M = armature.matrix_world
    Minv = M.inverted()
    canon = {}
    for pb in armature.pose.bones:
        c = canonical_bone_name(pb.name)
        if c in ("LeftArm", "RightArm") and c not in canon:
            canon[c] = pb
    for side, sign in (("Left", 1.0), ("Right", -1.0)):
        pb = canon.get(f"{side}Arm")
        if pb is None:
            continue
        head_w = M @ pb.head
        tail_w = M @ pb.tail
        d = (tail_w - head_w)
        if d.length <= 1e-9:
            continue
        d.normalize()
        before = math.degrees(math.acos(max(-1.0, min(1.0, -d.z))))
        th = math.radians(target_deg)
        des = Vector((math.sin(th) * sign, 0.0, -math.cos(th)))
        axis = d.cross(des)
        dot = max(-1.0, min(1.0, d.dot(des)))
        if axis.length < 1e-9:
            out[side.lower()] = {"before_deg": before, "after_deg": before, "changed": False}
            continue
        R = Matrix.Rotation(math.acos(dot), 4, axis.normalized())
        T = Matrix.Translation(head_w)
        W = M @ pb.matrix
        pb.matrix = Minv @ (T @ R @ T.inverted() @ W)
        bpy.context.view_layer.update()
        d2 = (M @ pb.tail - M @ pb.head).normalized()
        after = math.degrees(math.acos(max(-1.0, min(1.0, -d2.z))))
        out[side.lower()] = {"before_deg": before, "after_deg": after, "changed": True}
    return out


# ---------------------------------------------------------------------------
# 렌더 공통
# ---------------------------------------------------------------------------
def available_engines():
    try:
        return [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items]
    except Exception:
        return []


def set_render_engine(scene, preferred: str) -> str:
    """'eevee' | 'cycles' | 'workbench' 를 버전에 맞는 엔진 ID 로 설정하고 실제 ID 를 돌려준다."""
    pref = preferred.lower()
    order = {
        "eevee": ["BLENDER_EEVEE_NEXT", "BLENDER_EEVEE"],
        "cycles": ["CYCLES"],
        "workbench": ["BLENDER_WORKBENCH"],
    }[pref]
    last_err = None
    for ident in order:
        try:
            scene.render.engine = ident
            return ident
        except Exception as exc:  # TypeError: enum not found
            last_err = exc
    raise RuntimeError(f"렌더 엔진을 설정할 수 없음: {preferred} ({last_err}); 가능: {available_engines()}")


def make_camera(scene, name="QA_Camera", ortho=False):
    cam_data = bpy.data.cameras.new(name)
    cam = bpy.data.objects.new(name, cam_data)
    scene.collection.objects.link(cam)
    cam_data.type = "ORTHO" if ortho else "PERSP"
    scene.camera = cam
    return cam


def look_at(obj, target):
    """obj 의 -Z 축이 target 을 보게 회전(카메라·조명용)."""
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


def add_light(scene, name, kind, location, energy, target=None, size=1.0, color=(1.0, 1.0, 1.0), spot_size=None):
    data = bpy.data.lights.new(name, kind)
    data.energy = energy
    data.color = color
    if kind == "AREA":
        data.shape = "DISK"
        data.size = size
    if kind == "SPOT" and spot_size is not None:
        data.spot_size = spot_size
        data.spot_blend = 0.5
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.location = location
    if target is not None:
        look_at(obj, target)
    return obj


def object_bounds_world(objs):
    """여러 객체의 월드 바운딩 박스 (min[3], max[3]) - evaluated 메시 기준."""
    mins = np.array([np.inf] * 3)
    maxs = np.array([-np.inf] * 3)
    for o in objs:
        if o.type != "MESH":
            continue
        try:
            co, _ = mesh_to_numpy(o, apply_world=True)
        except Exception:
            continue
        if len(co) == 0:
            continue
        mins = np.minimum(mins, co.min(axis=0))
        maxs = np.maximum(maxs, co.max(axis=0))
    return mins, maxs


def image_to_numpy(image):
    """bpy Image → float32 [H, W, 4] (원점 좌하단)."""
    w, h = image.size
    buf = np.empty(w * h * 4, dtype=np.float32)
    image.pixels.foreach_get(buf)
    return buf.reshape(h, w, 4)


def numpy_to_image(name, arr, filepath=None):
    """float32 [H, W, 4] → bpy Image 저장 (PNG)."""
    h, w = arr.shape[:2]
    img = bpy.data.images.new(name, width=w, height=h, alpha=True, float_buffer=False)
    img.pixels.foreach_set(np.ascontiguousarray(arr, dtype=np.float32).reshape(-1))
    if filepath:
        img.filepath_raw = filepath
        img.file_format = "PNG"
        img.save()
    return img


def ensure_parent_dir(path: str) -> None:
    os.makedirs(os.path.dirname(os.path.abspath(path)) or ".", exist_ok=True)

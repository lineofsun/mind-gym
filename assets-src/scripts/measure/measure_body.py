"""measure_body.py - 체형 계측 + constraints.json 단일 캐릭터 판정 (Blender 4.x/5.x 헤드리스).

사용:
  blender -b <file.blend> --python measure_body.py -- --object Body --character trainer_lower --out report.json
  blender -b --python measure_body.py -- --file model.glb --character visitor_male --out report.json
옵션:
  --file PATH          .blend 를 열거나 .glb/.gltf/.obj/.fbx 를 빈 씬에 임포트 (생략 시 현재 열린 파일)
  --object NAME        계측할 메시 (생략: qa_role=unclothed_base > Body/BodyMesh/Human > 정점 최다)
  --armature NAME      본 랜드마크용 아마추어 (생략: 모디파이어/부모/씬 유일 아마추어)
  --no-bones           본을 무시하고 키 비율 폴백만 사용
  --shape-key K=V      셰이프키 값 설정 (반복 가능, 예: --shape-key Growth=1)
  --frame N            씬 프레임 설정 (애니메이션된 셰이프키 등)
  --scale S            좌표 배율 (예: 데시미터 파일이면 0.1)
  --character ID       constraints.json 의 캐릭터 ID (판정용)
  --variant NAME       변형 (예: lv10) → 판정 키 'ID:변형'
  --constraints PATH   기본: 이 스크립트 옆 constraints.json
  --out PATH           리포트 JSON (기본: <file>.measure.json)
  --step M             창 안 슬라이스 간격 (기본 0.002 m)
  --profile            전신 폭 프로파일(1cm 간격)을 리포트에 포함
  --no-judge           판정 생략

리포트의 모든 길이는 입력 단위(미터 권장)이며 `--scale` 적용 후 값이다.
"""
from __future__ import annotations

import argparse
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

import numpy as np  # noqa: E402

import bodymetrics as bm  # noqa: E402
import mgqa_common as C  # noqa: E402

MEASURE_VERSION = "0.2.0"
ACROMION_ABOVE_JOINT = 0.03      # 견봉 높이 = 어깨 관절(Arm.head) + 3cm
DEFAULT_ARM_ANGLE_DEG = 12.0     # 계측 전 팔 벌림 정규화 각도 (A포즈, D8: 실루엣과 같은 팔 12°). 'none' 으로 끌 수 있다.
ARM_ANGLE_WARN_DEG = 30.0        # 이보다 벌어진 팔은 어깨 창 아래쪽에서 몸통과 합쳐져 폭을 부풀린다

# 키 비율 폴백 (Drillis & Contini 1966, NASA-STD-3000 성인 남성 근사). 리포트에 기록된다.
FALLBACK_RATIOS = {
    "acromion": 0.818,   # 견봉 높이
    "c7": 0.854,         # 경추 7번(cervicale)
    "chest_lo": 0.66, "chest_hi": 0.78,   # 가슴 깊이 탐색 창
    "waist_lo": 0.56, "waist_hi": 0.67,   # 최하위 늑골~장골능 탐색 창
    "trochanter": 0.53,  # 대전자
    "knee": 0.285,       # 무릎(경골점)
    "ankle": 0.04,       # 발목(복사뼈)
    "crotch": 0.47,      # 가랑이 (기하 탐지 실패 시)
}

METRIC_LABELS = {
    "stature": "키",
    "shoulder_width": "어깨 폭(삼각근 최대)",
    "waist_width": "허리 폭(최소)",
    "hip_width": "엉덩이 폭(대전자)",
    "thigh_width": "허벅지 한쪽 최대폭",
    "calf_width": "종아리 한쪽 최대폭",
    "neck_width": "목 폭(C7)",
    "chest_depth": "몸통 두께(측면 가슴)",
    "forearm_circumference": "전완 둘레(최대)",
    "forearm_width": "전완 최대폭",
    "volume_m3": "체적(m³)",
    "shoulder_to_waist": "어깨/허리",
    "shoulder_to_hip": "어깨/엉덩이",
    "thigh_to_waist": "허벅지/허리",
    "hip_to_waist": "엉덩이/허리",
    "calf_to_thigh": "종아리/허벅지",
    "neck_to_waist": "목/허리",
    "shoulder_width_norm": "어깨폭/키",
    "calf_width_norm": "종아리폭/키",
    "chest_depth_norm": "몸통두께/키",
}


# ---------------------------------------------------------------------------
# 랜드마크
# ---------------------------------------------------------------------------
def resolve_landmarks(bones: dict, z_floor: float, stature: float):
    """본(Mixamo 이름) 위치가 있으면 쓰고, 없으면 키 비율 폴백. 각 항목에 source 를 기록."""
    H = stature

    def bz(name):
        b = bones.get(name)
        return None if b is None else float(b["head"][2])

    def avg(*names):
        vals = [bz(n) for n in names if bz(n) is not None]
        return (sum(vals) / len(vals)) if vals else None

    lm = {}

    def put(key, bone_val, bone_src, ratio_key):
        if bone_val is not None:
            lm[key] = {"z": float(bone_val), "source": f"bone:{bone_src}"}
        else:
            lm[key] = {"z": float(z_floor + FALLBACK_RATIOS[ratio_key] * H), "source": f"ratio:{FALLBACK_RATIOS[ratio_key]}H"}

    # 견봉: 어깨 관절 중심(Arm.head)은 견봉보다 ~3cm 아래 (Mixamo/MPFB game 리그 실측: 관절 0.79H vs 견봉 0.818H)
    arm_z = avg("LeftArm", "RightArm")
    put("acromion", None if arm_z is None else arm_z + ACROMION_ABOVE_JOINT, f"LeftArm/RightArm.head+{ACROMION_ABOVE_JOINT}", "acromion")
    put("c7", bz("Neck"), "Neck.head", "c7")
    put("hip_joint", avg("LeftUpLeg", "RightUpLeg"), "LeftUpLeg/RightUpLeg.head", "trochanter")
    put("knee", avg("LeftLeg", "RightLeg"), "LeftLeg/RightLeg.head", "knee")
    put("ankle", avg("LeftFoot", "RightFoot"), "LeftFoot/RightFoot.head", "ankle")

    windows = {}
    # 허리: 장골능(≈ Spine.head, 골반 위) ~ 최하위 늑골(≈ Spine2.head + 3cm). 본이 없으면 0.56H~0.67H.
    # (MPFB game 리그 실측: Hips.head 는 고관절 높이 0.53H 라 창 하한으로 쓰면 허리를 놓친다)
    if bz("Spine") is not None or bz("Hips") is not None:
        lo = bz("Spine") if bz("Spine") is not None else bz("Hips") + 0.08
        hi = (bz("Spine2") + 0.03) if bz("Spine2") is not None else lo + 0.16
        src = ("bone:Spine.head" if bz("Spine") is not None else "bone:Hips.head+0.08") + \
              (" ~ Spine2.head+0.03" if bz("Spine2") is not None else " ~ +0.16")
    else:
        lo, hi = z_floor + FALLBACK_RATIOS["waist_lo"] * H, z_floor + FALLBACK_RATIOS["waist_hi"] * H
        src = "ratio:0.56H~0.67H"
    lo = max(lo, z_floor + 0.50 * H)
    hi = min(hi, z_floor + 0.72 * H)
    if hi - lo < 0.06:
        mid = (lo + hi) * 0.5
        lo, hi = mid - 0.03, mid + 0.03
    windows["waist"] = {"lo": lo, "hi": hi, "source": src}
    # 가슴 깊이: 하부 흉곽 위 ~ C7 아래. 본이 없으면 0.66H~0.78H.
    if bz("Spine1") is not None and bz("Neck") is not None:
        lo, hi = bz("Spine1") + 0.02, bz("Neck") - 0.08
        src = "bone:Spine1.head+0.02 ~ Neck.head-0.08"
    else:
        lo, hi = z_floor + FALLBACK_RATIOS["chest_lo"] * H, z_floor + FALLBACK_RATIOS["chest_hi"] * H
        src = "ratio:0.66H~0.78H"
    if hi - lo < 0.05:
        mid = (lo + hi) * 0.5
        lo, hi = mid - 0.025, mid + 0.025
    windows["chest"] = {"lo": lo, "hi": hi, "source": src}
    windows["shoulder"] = {"lo": lm["acromion"]["z"] - 0.05, "hi": lm["acromion"]["z"] + 0.05, "source": "acromion ±0.05"}
    # 엉덩이: 대전자 ≈ 고관절 높이. 창을 넓히면 벌린 다리의 윗허벅지가 섞이므로 ±2cm 로 좁게 잡는다.
    windows["hip"] = {"lo": lm["hip_joint"]["z"] - 0.02, "hi": lm["hip_joint"]["z"] + 0.02, "source": "hip_joint ±0.02"}
    windows["calf"] = {"lo": lm["ankle"]["z"] + 0.05, "hi": lm["knee"]["z"] - 0.02, "source": "ankle+0.05 ~ knee-0.02"}
    windows["neck_min"] = {"lo": lm["c7"]["z"], "hi": lm["c7"]["z"] + 0.06, "source": "c7 ~ c7+0.06"}
    return lm, windows


# ---------------------------------------------------------------------------
# 계측
# ---------------------------------------------------------------------------
def _strip(res: dict, keep_samples: bool) -> dict:
    out = {"value_m": res["value"], "z": res["z"], "window": res["window"], "step": res["step"],
           "missing_slices": res["missing"], "component": res["component"]}
    if keep_samples:
        out["samples"] = res["samples"]
    return out


def measure_mesh(verts: np.ndarray, tris: np.ndarray, bones: dict | None = None, step: float = 0.002,
                 keep_samples: bool = False, profile: bool = False, warnings: list | None = None) -> dict:
    """numpy 메시(+본 랜드마크)로 모든 지표를 계산해 리포트 dict 를 돌려준다. bpy 불필요."""
    warnings = [] if warnings is None else warnings
    bones = bones or {}
    mesh = bm.SliceMesh(verts, tris)
    z_floor = float(mesh.bbox_min[2])
    z_top = float(mesh.bbox_max[2])
    H = z_top - z_floor
    u_center = float((mesh.bbox_min[0] + mesh.bbox_max[0]) * 0.5)
    if H < 0.5 or H > 3.0:
        warnings.append(f"키가 {H:.3f} (단위 미터 기준 비정상). --scale 확인 필요")
    lm, win = resolve_landmarks(bones, z_floor, H)
    method = "bones" if all(v["source"].startswith("bone:") for v in lm.values()) else (
        "proportions" if not any(v["source"].startswith("bone:") for v in lm.values()) else "mixed")

    # 가랑이: 기하 탐지
    crotch = bm.find_crotch(mesh, u_center, z_floor + 0.30 * H, z_floor + 0.65 * H)
    if crotch is None:
        crotch = z_floor + FALLBACK_RATIOS["crotch"] * H
        lm["crotch"] = {"z": crotch, "source": f"ratio:{FALLBACK_RATIOS['crotch']}H (기하 탐지 실패)"}
        warnings.append("가랑이 높이를 기하로 찾지 못함(다리가 분리되지 않음?) → 0.47H 폴백")
    else:
        lm["crotch"] = {"z": crotch, "source": "geometry:lowest z with central component"}
        if crotch < z_floor + 0.35 * H or crotch > z_floor + 0.60 * H:
            warnings.append(f"가랑이 높이 {crotch - z_floor:.3f} 가 키 대비 비정상 범위 (0.35H~0.60H 밖)")
    win["thigh"] = {"lo": crotch - 0.15, "hi": crotch - 0.08, "source": "crotch-0.15 ~ crotch-0.08"}

    M = {}
    r = bm.scan_window(mesh, win["shoulder"]["lo"], win["shoulder"]["hi"], step, u_center, "central", "width", "max")
    M["shoulder_width"] = _strip(r, keep_samples)
    r = bm.scan_window(mesh, win["waist"]["lo"], win["waist"]["hi"], step, u_center, "central", "width", "min")
    M["waist_width"] = _strip(r, keep_samples)
    r = bm.scan_window(mesh, win["hip"]["lo"], win["hip"]["hi"], step, u_center, "central", "width", "max")
    M["hip_width"] = _strip(r, keep_samples)
    for key, win_key in (("thigh_width", "thigh"), ("calf_width", "calf")):
        sides = {}
        for side in ("left", "right"):
            rr = bm.scan_window(mesh, win[win_key]["lo"], win[win_key]["hi"], step, u_center, side, "width", "max")
            sides[side] = _strip(rr, keep_samples)
        vals = {s: sides[s]["value_m"] for s in sides if sides[s]["value_m"] is not None}
        if vals:
            best_side = max(vals, key=vals.get)
            asym = (abs(vals.get("left", 0) - vals.get("right", 0)) / max(vals.values())) if len(vals) == 2 else None
            M[key] = {"value_m": vals[best_side], "side": best_side, "z": sides[best_side]["z"],
                      "window": sides[best_side]["window"], "left": sides.get("left"), "right": sides.get("right"),
                      "asymmetry": asym}
            if asym is not None and asym > 0.05:
                warnings.append(f"{key}: 좌우 비대칭 {asym*100:.1f}% (left={vals.get('left'):.4f}, right={vals.get('right'):.4f})")
        else:
            M[key] = {"value_m": None, "side": None, "left": sides.get("left"), "right": sides.get("right"),
                      "window": [win[win_key]["lo"], win[win_key]["hi"]]}
            warnings.append(f"{key}: 창 안에서 한쪽 성분을 찾지 못함")
    # 목: C7 높이의 중앙 성분 폭 (+ 참고용 최소)
    comps = mesh.slice_z(lm["c7"]["z"])
    c = bm.pick_central(comps, u_center)
    M["neck_width"] = {"value_m": None if c is None else c.width, "z": lm["c7"]["z"],
                       "component": None if c is None else c.as_dict(), "n_components": len(comps)}
    rmin = bm.scan_window(mesh, win["neck_min"]["lo"], win["neck_min"]["hi"], step, u_center, "central", "width", "min")
    M["neck_width"]["min_above_c7"] = {"value_m": rmin["value"], "z": rmin["z"], "window": rmin["window"]}
    if c is None:
        warnings.append("neck_width: C7 높이에 중앙 성분 없음")
    r = bm.scan_window(mesh, win["chest"]["lo"], win["chest"]["hi"], step, u_center, "central", "depth", "max")
    M["chest_depth"] = _strip(r, keep_samples)
    # 전완 둘레 (본 필요)
    fa = {}
    for side in ("Left", "Right"):
        b = bones.get(f"{side}ForeArm")
        if b is None:
            continue
        res = bm.max_perimeter_along_bone(mesh, b["head"], b["tail"])
        if res is not None:
            fa[side.lower()] = {"value_m": res["value"], "t": res["t"], "bone_length": res["bone_length"],
                                "max_width": res.get("max_width")}
    if fa:
        best = max(fa, key=lambda s: fa[s]["value_m"] or 0.0)
        M["forearm_circumference"] = {"value_m": fa[best]["value_m"], "side": best, "left": fa.get("left"),
                                      "right": fa.get("right"), "method": "bone-axis perpendicular slices (LeftForeArm/RightForeArm)"}
        bw = max(fa, key=lambda s: fa[s]["max_width"] or 0.0)
        M["forearm_width"] = {"value_m": fa[bw]["max_width"], "side": bw,
                              "left": fa.get("left", {}).get("max_width"), "right": fa.get("right", {}).get("max_width"),
                              "method": "max diameter (max of width/depth) of bone-axis perpendicular slices"}
    else:
        M["forearm_circumference"] = {"value_m": None, "method": "skipped: ForeArm bone not found"}
        M["forearm_width"] = {"value_m": None, "method": "skipped: ForeArm bone not found"}
    # 체적 (D8): 아일랜드별 |부호 부피| 합. 워터타이트가 아니면 참고용.
    vol = mesh.volume_by_islands()
    M["volume_m3"] = {"value_m3": vol["volume_m3"], "watertight": vol["watertight"], "boundary_edges": vol["boundary_edges"],
                      "nonmanifold_edges": vol["nonmanifold_edges"], "n_islands": vol["n_islands"],
                      "island_volumes_m3": vol["island_volumes_m3"], "n_verts_welded": mesh.n_welded,
                      "method": "divergence theorem per edge-connected island (welded mesh)"}
    if not vol["watertight"]:
        warnings.append(f"메시가 워터타이트가 아님(경계 edge {vol['boundary_edges']}개) → 체적 {vol['volume_m3']:.4f} m³ 는 참고용")

    # 포즈 점검: 허리 높이에서 몸통 외 성분(팔) 개수 + 본으로 잰 팔·다리 벌림 각도
    zw = M["waist_width"]["z"] if M["waist_width"]["z"] is not None else (win["waist"]["lo"] + win["waist"]["hi"]) * 0.5
    comps = mesh.slice_z(zw)
    central = bm.pick_central(comps, u_center)
    others = [cc for cc in comps if cc is not central]
    angles = C.pose_angles(bones)
    pose = {"z": zw, "n_components": len(comps), "n_non_central": len(others),
            "arm_abduction_deg": angles, "arm_angle_warn_deg": ARM_ANGLE_WARN_DEG,
            "note": "A포즈라면 허리 높이에 팔(손) 성분 2개가 몸통과 분리돼 있어야 한다"}
    if len(others) == 0:
        warnings.append("허리 높이에서 팔 성분이 분리되지 않음 (A포즈가 아니거나 팔이 몸통에 붙음) → 허리·어깨 폭 과대 가능")
    arm_angles = [a for k, a in angles.items() if k.startswith("arm") and a is not None]
    if arm_angles and max(arm_angles) > ARM_ANGLE_WARN_DEG + 0.05:
        warnings.append(f"팔 벌림 각도 {max(arm_angles):.1f}° > {ARM_ANGLE_WARN_DEG}°: 어깨 창 아래쪽에서 윗팔이 삼각근 밖으로 나와 "
                        f"어깨 폭이 부풀 수 있다 (--arm-angle 로 정규화 권장)")
    leg_angles = [a for k, a in angles.items() if k.startswith("leg") and a is not None]
    if leg_angles:
        import math as _m
        splay = max(leg_angles)
        cosf = _m.cos(_m.radians(splay))
        for key in ("thigh_width", "calf_width"):
            if M[key].get("value_m") is not None:
                M[key]["leg_splay_deg"] = splay
                M[key]["value_axis_corrected_m"] = M[key]["value_m"] * cosf
        if splay > 15.0:
            warnings.append(f"다리 벌림 각도 {splay:.1f}° > 15°: 수평 단면 폭이 1/cos 만큼 커진다 (value_axis_corrected_m 참고)")

    def val(k):
        v = M.get(k, {}).get("value_m")
        return None if v is None else float(v)

    def ratio(a, b):
        va, vb = val(a), val(b)
        return None if (va is None or vb in (None, 0.0)) else va / vb

    ratios = {
        "shoulder_to_waist": ratio("shoulder_width", "waist_width"),
        "shoulder_to_hip": ratio("shoulder_width", "hip_width"),
        "thigh_to_waist": ratio("thigh_width", "waist_width"),
        "hip_to_waist": ratio("hip_width", "waist_width"),
        "calf_to_thigh": ratio("calf_width", "thigh_width"),
        "neck_to_waist": ratio("neck_width", "waist_width"),
        "shoulder_width_norm": None if val("shoulder_width") is None else val("shoulder_width") / H,
        "calf_width_norm": None if val("calf_width") is None else val("calf_width") / H,
        "chest_depth_norm": None if val("chest_depth") is None else val("chest_depth") / H,
    }
    report = {
        "tool": "measure_body.py", "tool_version": MEASURE_VERSION,
        "mesh": {"n_verts": mesh.n_verts, "n_tris": mesh.n_tris,
                 "bbox_min": [float(x) for x in mesh.bbox_min], "bbox_max": [float(x) for x in mesh.bbox_max]},
        "stature_m": H, "z_floor": z_floor, "u_center": u_center,
        "landmark_method": method,
        "bones_found": sorted(bones.keys()),
        "landmarks": lm,
        "windows": {k: {"lo": float(v["lo"]), "hi": float(v["hi"]), "source": v["source"]} for k, v in win.items()},
        "fallback_ratios": FALLBACK_RATIOS,
        "measurements": M,
        "ratios": ratios,
        "pose_check": pose,
        "warnings": warnings,
    }
    if profile:
        prof = []
        for z in bm.z_range(z_floor + 0.005, z_top - 0.005, 0.01):
            comps = mesh.slice_z(float(z))
            cc = bm.pick_central(comps, u_center)
            prof.append({"z": float(z), "central_width": None if cc is None else cc.width,
                         "central_depth": None if cc is None else cc.depth, "n_components": len(comps)})
        report["profile"] = prof
    return report


# ---------------------------------------------------------------------------
# 판정 (단일 캐릭터: 키, 명목 비율 ±tol, 절대값 규칙)
# ---------------------------------------------------------------------------
def get_metric(report: dict, name: str):
    if name == "stature":
        return report.get("stature_m")
    if name in report.get("ratios", {}):
        return report["ratios"][name]
    m = report.get("measurements", {}).get(name)
    if m is None:
        return None
    v = m.get("value_m")
    return m.get("value_m3") if v is None else v


def subject_key(character: str | None, variant: str | None) -> str | None:
    if not character:
        return None
    if variant and variant.lower() not in ("", "lv1", "default", "base"):
        return f"{character}:{variant.lower()}"
    return character


def judge_single(report: dict, constraints: dict, character: str | None, variant: str | None = None) -> list:
    checks = []
    key = subject_key(character, variant)
    if key is None:
        return checks
    chars = constraints.get("characters", {})
    base = chars.get(character)
    if base is None:
        checks.append({"id": "CHAR", "level": "info", "status": "skip",
                       "desc": f"constraints.json 에 캐릭터 {character!r} 없음 (있는 ID: {sorted(chars)})"})
        return checks
    spec = dict(base)
    if key != character:
        var = (base.get("variants") or {}).get(variant.lower(), {})
        spec.update({k: v for k, v in var.items() if k != "label"})
        spec["label"] = f"{base.get('label', character)} ({var.get('label', variant)})"
    tol = constraints.get("tolerance", {})
    rtol = float(tol.get("nominal_ratio_pct", 10)) / 100.0
    htol = float(tol.get("height_pct", 2)) / 100.0

    # 키
    if spec.get("height_m"):
        actual = report.get("stature_m")
        target = float(spec["height_m"])
        ok = actual is not None and abs(actual - target) / target <= htol
        checks.append({"id": "H", "level": "nominal", "status": "pass" if ok else "fail", "metric": "stature",
                       "desc": f"키 {target:.2f} m ±{htol*100:.0f}%", "actual": actual, "target": target,
                       "range": [target * (1 - htol), target * (1 + htol)]})
    # 체적 (D8): 체중/1.05 g/cm³ 목표 ±10%
    if spec.get("volume_m3"):
        vtol = float(tol.get("volume_pct", 10)) / 100.0
        vm = report.get("measurements", {}).get("volume_m3", {})
        actual = vm.get("value_m3")
        target = float(spec["volume_m3"])
        if actual is None:
            status = "skip"
        else:
            status = "pass" if abs(actual - target) / target <= vtol else "fail"
        entry = {"id": "VOL", "level": "constraint", "status": status, "metric": "volume_m3",
                 "desc": f"체적 {target:.3f} m³ ±{vtol*100:.0f}% (체중/1.05 g/cm³)" + ("" if vm.get("watertight", True) else " — 비워터타이트(참고용)"),
                 "actual": actual, "target": target, "range": [target * (1 - vtol), target * (1 + vtol)]}
        if actual is not None and not vm.get("watertight", True):
            entry["status"] = "info"
        checks.append(entry)
    # 명목 비율
    for metric, target in (spec.get("nominal") or {}).items():
        overridden = (spec.get("nominal_overridden_by") or {}).get(metric)
        actual = get_metric(report, metric)
        lo, hi = float(target) * (1 - rtol), float(target) * (1 + rtol)
        if overridden:
            checks.append({"id": f"N:{metric}", "level": "nominal", "status": "info", "metric": metric,
                           "desc": f"{METRIC_LABELS.get(metric, metric)} 명목 {target} (판정은 {overridden} 가 대체)",
                           "actual": actual, "target": float(target), "range": [lo, hi]})
            continue
        if actual is None:
            status = "skip"
        else:
            status = "pass" if lo <= actual <= hi else "fail"
        checks.append({"id": f"N:{metric}", "level": "nominal", "status": status, "metric": metric,
                       "desc": f"{METRIC_LABELS.get(metric, metric)} 명목 {target} ±{rtol*100:.0f}%",
                       "actual": actual, "target": float(target), "range": [lo, hi]})
    # 절대값 규칙 (subject == key, ref 없는 것)
    for rule in constraints.get("rules", []):
        if rule.get("subject") != key:
            continue
        op = rule.get("op")
        if op not in (">=", "<=", "between") or rule.get("ref") or rule.get("among"):
            continue
        metric = rule.get("metric")
        actual = get_metric(report, metric)
        if actual is None:
            status = "skip"
        elif op == ">=":
            status = "pass" if actual >= float(rule["value"]) else "fail"
        elif op == "<=":
            status = "pass" if actual <= float(rule["value"]) else "fail"
        else:
            status = "pass" if float(rule["lo"]) <= actual <= float(rule["hi"]) else "fail"
        entry = {"id": rule["id"], "level": "constraint", "status": status, "metric": metric,
                 "desc": rule.get("desc", ""), "actual": actual}
        if op == "between":
            entry["range"] = [float(rule["lo"]), float(rule["hi"])]
        else:
            entry["op"] = op
            entry["value"] = float(rule["value"])
        if rule.get("proxy"):
            entry["proxy"] = True
        checks.append(entry)
    return checks


def summarize_checks(checks: list) -> dict:
    out = {"pass": 0, "fail": 0, "skip": 0, "info": 0}
    for c in checks:
        out[c["status"]] = out.get(c["status"], 0) + 1
    return out


# ---------------------------------------------------------------------------
# 출력
# ---------------------------------------------------------------------------
def format_report_table(report: dict) -> str:
    lines = []
    M = report["measurements"]
    lines.append("| 지표 | 값(m) | z | 창 | 비고 |")
    lines.append("|---|---:|---:|---|---|")
    lines.append(f"| 키 | {report['stature_m']:.4f} | | | 메시 Z 범위 |")
    for k in ("shoulder_width", "waist_width", "hip_width", "thigh_width", "calf_width", "neck_width", "chest_depth",
              "forearm_width", "forearm_circumference", "volume_m3"):
        m = M.get(k, {})
        v = m.get("value_m", m.get("value_m3"))
        if k == "volume_m3" and v is not None:
            m = dict(m, side=None)
            m["window"] = None
        z = m.get("z")
        w = m.get("window")
        note = ""
        if "side" in m and m.get("side"):
            note = f"{m['side']}"
            if m.get("asymmetry") is not None:
                note += f", 비대칭 {m['asymmetry']*100:.1f}%"
        if k in ("forearm_circumference", "forearm_width") and v is None:
            note = m.get("method", "")
        if k == "volume_m3":
            note = ("워터타이트" if m.get("watertight") else f"비워터타이트(경계 edge {m.get('boundary_edges')})") + f", 아일랜드 {m.get('n_islands')}"
        lines.append(f"| {METRIC_LABELS[k]} | {'—' if v is None else f'{v:.4f}'} | {'' if z is None else f'{z:.3f}'} | "
                     f"{'' if not w else f'{w[0]:.3f}~{w[1]:.3f}'} | {note} |")
    lines.append("")
    lines.append("| 비율 | 값 |")
    lines.append("|---|---:|")
    for k, v in report["ratios"].items():
        lines.append(f"| {METRIC_LABELS.get(k, k)} | {'—' if v is None else f'{v:.4f}'} |")
    lines.append("")
    lines.append(f"랜드마크 방식: {report['landmark_method']} · 본 {len(report['bones_found'])}개 인식")
    for k, v in report["landmarks"].items():
        lines.append(f"  - {k}: z={v['z']:.4f} ({v['source']})")
    pc = report.get("pose_check", {})
    ang = pc.get("arm_abduction_deg") or {}
    fmt_a = lambda v: "—" if v is None else f"{v:.1f}°"  # noqa: E731
    lines.append(f"포즈: 허리 높이 성분 {pc.get('n_components')}개(비중앙 {pc.get('n_non_central')}) · "
                 f"팔 벌림 L {fmt_a(ang.get('arm_left'))} R {fmt_a(ang.get('arm_right'))} · "
                 f"다리 벌림 L {fmt_a(ang.get('leg_left'))} R {fmt_a(ang.get('leg_right'))}")
    norm = (report.get("input") or {}).get("arm_angle_normalization") or {}
    if norm.get("applied"):
        parts = [f"{s} {v['before_deg']:.1f}°→{v['after_deg']:.1f}°" for s, v in norm["applied"].items()]
        lines.append(f"팔 각도 정규화(--arm-angle {norm.get('target_deg')}): " + ", ".join(parts))
    if report.get("warnings"):
        lines.append("경고:")
        for w in report["warnings"]:
            lines.append(f"  ! {w}")
    return "\n".join(lines)


def format_checks_table(checks: list) -> str:
    if not checks:
        return "(판정 없음)"
    lines = ["| ID | 판정 | 내용 | 실측 | 기준 |", "|---|---|---|---:|---|"]
    for c in checks:
        crit = ""
        if "range" in c:
            crit = f"{c['range'][0]:.4f}~{c['range'][1]:.4f}"
        elif "value" in c:
            crit = f"{c.get('op', '')} {c['value']:.4f}"
        a = c.get("actual")
        lines.append(f"| {c['id']} | {c['status'].upper()} | {c.get('desc', '')} | {'—' if a is None else f'{a:.4f}'} | {crit} |")
    s = summarize_checks(checks)
    lines.append("")
    lines.append(f"판정 요약: pass {s['pass']} · fail {s['fail']} · skip {s['skip']} · info {s['info']}")
    return "\n".join(lines)


# ---------------------------------------------------------------------------
# CLI (Blender)
# ---------------------------------------------------------------------------
def parse_args(argv):
    p = argparse.ArgumentParser(prog="measure_body.py", description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--file")
    p.add_argument("--object")
    p.add_argument("--armature")
    p.add_argument("--no-bones", action="store_true")
    p.add_argument("--shape-key", action="append", default=[])
    p.add_argument("--frame", type=int)
    p.add_argument("--scale", type=float, default=1.0)
    p.add_argument("--character")
    p.add_argument("--variant")
    p.add_argument("--constraints", default=os.path.join(HERE, "constraints.json"))
    p.add_argument("--out")
    p.add_argument("--step", type=float, default=0.002)
    p.add_argument("--profile", action="store_true")
    p.add_argument("--keep-samples", action="store_true")
    p.add_argument("--no-judge", action="store_true")
    p.add_argument("--arm-angle", default=str(DEFAULT_ARM_ANGLE_DEG),
                   help=f"계측 전 Arm 본을 정면 평면에서 이 각도(도)로 벌리도록 포즈 정규화 (기본 {DEFAULT_ARM_ANGLE_DEG}, 'none' 이면 끔)")
    return p.parse_args(argv)


def parse_shape_keys(items):
    out = {}
    for it in items:
        if "=" not in it:
            raise SystemExit(f"--shape-key 형식은 이름=값: {it!r}")
        k, v = it.rsplit("=", 1)
        out[k] = float(v)
    return out


def run_blender(args) -> dict:
    import bpy  # noqa: F401

    warnings: list[str] = []
    input_path = args.file
    if input_path:
        kind, _ = C.load_input_file(input_path)
    else:
        input_path = bpy.data.filepath or "(unsaved scene)"
    if args.frame is not None:
        bpy.context.scene.frame_set(args.frame)
    body, how = C.find_body_object(args.object)
    if args.no_bones:
        arm, arm_how = None, "disabled(--no-bones)"
    elif args.armature:
        arm = bpy.data.objects.get(args.armature)
        arm_how = "arg:--armature"
        if arm is None or arm.type != "ARMATURE":
            raise SystemExit(f"[measure] 아마추어를 찾을 수 없음: {args.armature!r}")
    else:
        arm, arm_how = C.find_armature(body)
    applied = C.set_shape_keys(body, parse_shape_keys(args.shape_key), warnings)
    bpy.context.view_layer.update()
    arm_norm = {}
    if arm is not None and str(args.arm_angle).lower() not in ("none", "off", "no", ""):
        if C.body_is_skinned_to(body, arm):
            arm_norm = C.normalize_arm_pose(arm, float(args.arm_angle), warnings)
            bpy.context.view_layer.update()
        else:
            warnings.append(f"바디가 아마추어 {arm.name!r} 에 스킨되지 않아 팔 각도 정규화를 건너뜀")
    verts, tris = C.mesh_to_numpy(body)
    verts = verts * float(args.scale)
    bones = C.bone_landmarks_world(arm) if arm is not None else {}
    if args.scale != 1.0:
        for b in bones.values():
            b["head"] = tuple(float(x) * args.scale for x in b["head"])
            b["tail"] = tuple(float(x) * args.scale for x in b["tail"])
    if arm is not None and not bones:
        warnings.append(f"아마추어 {arm.name!r} 의 본 이름이 Mixamo/MPFB 규약과 맞지 않아 비율 폴백 사용: {C.list_bone_names(arm)[:12]}...")
    report = measure_mesh(verts, tris, bones, step=args.step, keep_samples=args.keep_samples, profile=args.profile, warnings=warnings)
    report["input"] = {
        "file": input_path, "object": body.name, "object_selected_by": how,
        "armature": None if arm is None else arm.name, "armature_selected_by": arm_how,
        "armature_bones_raw": C.list_bone_names(arm) if arm is not None else [],
        "shape_keys_applied": applied, "frame": args.frame, "scale": args.scale,
        "modifiers": [m.type for m in body.modifiers],
        "arm_angle_normalization": {"target_deg": args.arm_angle, "applied": arm_norm},
    }
    report["blender"] = C.blender_version_string()
    report["timestamp"] = C.now_iso()
    report["character"] = args.character
    report["variant"] = args.variant
    report["subject"] = subject_key(args.character, args.variant)
    if not args.no_judge and args.character:
        if os.path.exists(args.constraints):
            constraints = C.read_json(args.constraints)
            report["constraints_file"] = os.path.abspath(args.constraints)
            report["constraints_version"] = constraints.get("version")
            report["checks"] = judge_single(report, constraints, args.character, args.variant)
            report["checks_summary"] = summarize_checks(report["checks"])
        else:
            report["checks"] = []
            warnings.append(f"constraints.json 없음: {args.constraints}")
    return report


def main():
    C.configure_stdout()
    args = parse_args(C.script_args())
    if C.bpy is None:
        raise SystemExit("measure_body.py 는 Blender 안에서 실행해야 한다: blender -b <file> --python measure_body.py -- ...")
    report = run_blender(args)
    out = args.out
    if not out:
        base = report["input"]["file"]
        base = os.path.splitext(base)[0] if os.path.exists(base) else "measure"
        suffix = f".{report['subject']}" if report.get("subject") else ""
        out = f"{base}{suffix}.measure.json".replace(":", "-")
    C.write_json(out, report)
    print("\n=== MEASURE_BODY 리포트 ===")
    print(f"입력: {report['input']['file']} · 객체 {report['input']['object']} ({report['input']['object_selected_by']})"
          f" · 아마추어 {report['input']['armature']} ({report['input']['armature_selected_by']})")
    print(format_report_table(report))
    if report.get("checks") is not None:
        print("\n=== 판정 (constraints.json) ===")
        print(format_checks_table(report["checks"]))
    print(f"\n리포트 저장: {os.path.abspath(out)}")
    print("MEASURE_BODY_DONE " + ("FAIL" if report.get("checks_summary", {}).get("fail") else "OK"))


if __name__ == "__main__":
    main()

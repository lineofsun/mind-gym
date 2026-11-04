"""selftest_synthetic.py - 합성 메시 자가 검증: 치수를 아는 타원 단면 바디로 폭 추출 오차 ±2% 를 확인한다.

두 가지 실행 방식
  1) 순수 Python (numpy 만):   python selftest_synthetic.py [--out report.json] [--tol 2]
     - 케이스 A: 비율 폴백(본 없음)      - 케이스 B: 본 랜드마크(명세의 Mixamo 본)
  2) Blender 헤드리스:          blender -b --python selftest_synthetic.py -- [--out report.json] [--tol 2] [--keep DIR]
     - A, B 에 더해
     - 케이스 C: Blender 객체 + Mixamo 아마추어 + 아마추어 모디파이어 + 오브젝트 변환(이동·10배 스케일, --scale 0.1)
     - 케이스 D: GLB 내보내기 → measure_body 의 --file 임포트 경로로 재계측 (Y-up 변환·본 이름 보존 확인)
종료 코드: 모두 통과 0, 실패 1. 결과 표는 stdout, JSON 은 --out.
"""
from __future__ import annotations

import argparse
import os
import sys
import tempfile
import time

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

import numpy as np  # noqa: E402

import bodymetrics as bm  # noqa: E402
import measure_body as MB  # noqa: E402
import mgqa_common as C  # noqa: E402

COMPARE_KEYS = ["stature", "shoulder_width", "waist_width", "hip_width", "thigh_width", "calf_width",
                "neck_width", "neck_min_width", "chest_depth", "crotch_above_floor", "forearm_circumference"]


def extract(report: dict) -> dict:
    out = {"stature": report["stature_m"]}
    for k in ("shoulder_width", "waist_width", "hip_width", "thigh_width", "calf_width", "neck_width", "neck_min_width",
              "chest_depth", "forearm_circumference"):
        out[k] = report["measurements"].get(k, {}).get("value_m")
    out["crotch_above_floor"] = report["landmarks"]["crotch"]["z"] - report["z_floor"]
    return out


def compare(name: str, report: dict, truth: dict, tol_pct: float, expect_forearm: bool) -> dict:
    got = extract(report)
    rows = []
    ok_all = True
    for k in COMPARE_KEYS:
        t = truth["crotch_z"] if k == "crotch_above_floor" else truth.get(k)
        g = got.get(k)
        if k == "forearm_circumference" and not expect_forearm:
            rows.append({"metric": k, "truth": t, "measured": g, "err_pct": None, "status": "n/a (본 없음)"})
            continue
        if g is None or t in (None, 0):
            rows.append({"metric": k, "truth": t, "measured": g, "err_pct": None, "status": "FAIL (값 없음)"})
            ok_all = False
            continue
        err = (g - t) / t * 100.0
        ok = abs(err) <= tol_pct
        ok_all &= ok
        rows.append({"metric": k, "truth": t, "measured": g, "err_pct": err, "status": "PASS" if ok else "FAIL"})
    return {"case": name, "pass": ok_all, "rows": rows, "landmark_method": report["landmark_method"],
            "warnings": report.get("warnings", []), "n_tris": report["mesh"]["n_tris"],
            "elapsed_s": report.get("elapsed_s")}


def print_case(res: dict) -> None:
    el = "" if res.get("elapsed_s") is None else f" · {res['elapsed_s']:.1f}s"
    print(f"\n[{res['case']}] 랜드마크={res['landmark_method']} · 삼각형 {res['n_tris']}{el} · "
          f"{'PASS' if res['pass'] else 'FAIL'}")
    print("| 지표 | 정답(m) | 측정(m) | 오차% | 판정 |")
    print("|---|---:|---:|---:|---|")
    for r in res["rows"]:
        t = "—" if r["truth"] is None else f"{r['truth']:.4f}"
        g = "—" if r["measured"] is None else f"{r['measured']:.4f}"
        e = "—" if r["err_pct"] is None else f"{r['err_pct']:+.2f}"
        print(f"| {r['metric']} | {t} | {g} | {e} | {r['status']} |")
    for w in res["warnings"]:
        print(f"  ! {w}")


# ---------------------------------------------------------------------------
# numpy 케이스
# ---------------------------------------------------------------------------
def bones_from_spec(spec: dict, scale: float = 1.0, offset=(0.0, 0.0, 0.0)) -> dict:
    out = {}
    for name, (head, tail) in spec["bones"].items():
        out[name] = {"head": tuple(h * scale + o for h, o in zip(head, offset)),
                     "tail": tuple(t * scale + o for t, o in zip(tail, offset)), "raw": name}
    return out


def run_numpy_cases(tol: float, step: float) -> list:
    spec = bm.synthetic_body_spec(1.80)
    verts, tris = bm.build_synthetic_body(spec, segments=96)
    results = []
    t0 = time.time()
    rep = MB.measure_mesh(verts, tris, bones=None, step=step)
    rep["elapsed_s"] = time.time() - t0
    results.append(compare("A numpy/proportions(본 없음, 키 비율 폴백)", rep, spec["truth"], tol, expect_forearm=False))
    t0 = time.time()
    rep = MB.measure_mesh(verts, tris, bones=bones_from_spec(spec), step=step)
    rep["elapsed_s"] = time.time() - t0
    results.append(compare("B numpy/bones(Mixamo 본 랜드마크)", rep, spec["truth"], tol, expect_forearm=True))
    # GLB 처럼 삼각형마다 정점이 복제된 메시 → 용접(weld) 경로 검증
    sv, st = bm.split_vertices_per_triangle(verts, tris)
    t0 = time.time()
    rep = MB.measure_mesh(sv, st, bones=bones_from_spec(spec), step=step)
    rep["elapsed_s"] = time.time() - t0
    res = compare("A3 numpy/split-vertices(삼각형별 정점 복제 → 용접)", rep, spec["truth"], tol, expect_forearm=True)
    res["n_verts_raw"] = int(len(sv))
    results.append(res)
    # 체적(D8): 닫힌 구의 부피가 4/3·π·r³ 과 맞는지 (폴리곤 근사라 조금 작다)
    import math as _m
    r = 0.25
    sv2, st2 = bm.sphere_mesh((0.1, -0.2, 0.3), r, segments=128, rings=64)
    stats = bm.SliceMesh(sv2, st2).volume_by_islands()
    truth_v = 4.0 / 3.0 * _m.pi * r ** 3
    err_v = (stats["volume_m3"] - truth_v) / truth_v * 100.0
    ok_v = abs(err_v) <= tol and stats["watertight"] and stats["n_islands"] == 1
    results.append({"case": "A4 numpy/volume(닫힌 구 r=0.25, 128x64)", "pass": ok_v, "landmark_method": "n/a",
                    "n_tris": int(len(st2)), "elapsed_s": None, "warnings": [],
                    "rows": [{"metric": "volume_m3", "truth": truth_v, "measured": stats["volume_m3"], "err_pct": err_v,
                              "status": "PASS" if abs(err_v) <= tol else "FAIL"},
                             {"metric": "watertight", "truth": 1.0, "measured": 1.0 if stats["watertight"] else 0.0,
                              "err_pct": 0.0 if stats["watertight"] else -100.0, "status": "PASS" if stats["watertight"] else "FAIL"},
                             {"metric": "n_islands", "truth": 1.0, "measured": float(stats["n_islands"]),
                              "err_pct": (stats["n_islands"] - 1) * 100.0, "status": "PASS" if stats["n_islands"] == 1 else "FAIL"}]})
    # 키가 다른 바디(1.62)도 폴백이 잡는지
    spec2 = bm.synthetic_body_spec(1.62)
    v2, t2 = bm.build_synthetic_body(spec2, segments=96)
    t0 = time.time()
    rep = MB.measure_mesh(v2, t2, bones=None, step=step)
    rep["elapsed_s"] = time.time() - t0
    results.append(compare("A2 numpy/proportions 키 1.62", rep, spec2["truth"], tol, expect_forearm=False))
    # E(C03b): 허벅지 맞닿음 — 다리 간격을 줄여 허벅지 플래토(반폭 0.09)가 1 cm 겹치는 바디.
    #   가랑이가 무릎 쪽으로 내려가지 않고(중심선 두께 조건 + 본 타당 범위), 한쪽 허벅지 폭은 중심선 기준 반폭(leg_x+0.09)
    spec3 = bm.synthetic_body_spec(1.80, leg_x=0.087)
    v3, t3 = bm.build_synthetic_body(spec3, segments=96)
    for label, bones in (("E numpy/thigh-touch bones(허벅지 맞닿음, 본)", bones_from_spec(spec3)),
                         ("E2 numpy/thigh-touch proportions(허벅지 맞닿음, 폴백)", None)):
        t0 = time.time()
        rep = MB.measure_mesh(v3, t3, bones=bones, step=step)
        rep["elapsed_s"] = time.time() - t0
        res = compare(label, rep, spec3["truth"], tol, expect_forearm=bones is not None)
        tw = rep["measurements"]["thigh_width"]
        res["thigh_merged"] = bool(tw.get("merged"))
        res["crotch"] = rep["landmarks"]["crotch"]
        if not tw.get("merged"):
            res["pass"] = False
            res["warnings"] = list(res["warnings"]) + ["허벅지 맞닿음 사례인데 merged 플래그가 없음"]
        if not str(rep["landmarks"]["crotch"]["source"]).startswith("geometry"):
            res["pass"] = False
            res["warnings"] = list(res["warnings"]) + [f"가랑이가 기하 탐지로 잡히지 않음: {rep['landmarks']['crotch']['source']}"]
        results.append(res)
    # E3(C03b/D11): 가랑이 폴백 — 골반 바닥을 고관절 바로 아래(−0.03)로 올려 탐지 띠(고관절 −0.05~−0.15) 안에 중앙 성분이 없게 하면
    #   고관절 − 0.09 폴백이 쓰이고 crotch_fallback 경고가 나며, 허벅지 플래토는 여전히 창 안에서 잡힌다
    spec4 = bm.synthetic_body_spec(1.80, leg_x=0.087, torso_bottom=0.924)
    v4, t4 = bm.build_synthetic_body(spec4, segments=96)
    t0 = time.time()
    rep = MB.measure_mesh(v4, t4, bones=bones_from_spec(spec4), step=step)
    rep["elapsed_s"] = time.time() - t0
    truth3 = dict(spec4["truth"])
    truth3["crotch_z"] = 0.954 - MB.CROTCH_FALLBACK_BELOW_HIP   # 폴백 = 고관절 − 0.09
    res = compare("E3 numpy/crotch-fallback(띠 안에 가랑이 없음 → 고관절−0.09 = 0.864)", rep, truth3, tol, expect_forearm=True)
    res["crotch"] = rep["landmarks"]["crotch"]
    if "crotch_fallback" not in " ".join(rep["warnings"]):
        res["pass"] = False
        res["warnings"] = list(res["warnings"]) + ["crotch_fallback 경고가 없음"]
    results.append(res)
    return results


# ---------------------------------------------------------------------------
# Blender 케이스
# ---------------------------------------------------------------------------
def build_blender_scene(spec: dict, name_mesh="Body", name_rig="synth_Rig"):
    import bpy

    C.reset_scene(empty=True)
    verts, tris, parts = bm.build_synthetic_body(spec, segments=96, return_parts=True)
    me = bpy.data.meshes.new(name_mesh + "Mesh")
    me.from_pydata(verts.tolist(), [], tris.tolist())
    me.update()
    body = bpy.data.objects.new(name_mesh, me)
    bpy.context.scene.collection.objects.link(body)
    body["qa_role"] = "unclothed_base"
    # 아마추어
    arm_data = bpy.data.armatures.new(name_rig)
    rig = bpy.data.objects.new(name_rig, arm_data)
    bpy.context.scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    parents = {
        "Spine": "Hips", "Spine1": "Spine", "Spine2": "Spine1", "Neck": "Spine2", "Head": "Neck",
        "LeftShoulder": "Spine2", "LeftArm": "LeftShoulder", "LeftForeArm": "LeftArm", "LeftHand": "LeftForeArm",
        "RightShoulder": "Spine2", "RightArm": "RightShoulder", "RightForeArm": "RightArm", "RightHand": "RightForeArm",
        "LeftUpLeg": "Hips", "LeftLeg": "LeftUpLeg", "LeftFoot": "LeftLeg", "LeftToeBase": "LeftFoot",
        "RightUpLeg": "Hips", "RightLeg": "RightUpLeg", "RightFoot": "RightLeg", "RightToeBase": "RightFoot",
    }
    eb = {}
    order = ["Hips"] + [k for k in parents]
    for bname in order:
        head, tail = spec["bones"][bname]
        b = arm_data.edit_bones.new(bname)
        b.head = head
        b.tail = tail
        eb[bname] = b
    for bname, pname in parents.items():
        eb[bname].parent = eb[pname]
    bpy.ops.object.mode_set(mode="OBJECT")
    # 리지드 스킨: 팔 아일랜드 → LeftArm/RightArm, 나머지 → Hips. 아마추어 모디파이어로 포즈 정규화·GLB 경로 검증
    groups = {"Hips": [], "LeftArm": [], "RightArm": []}
    for nm, s, e in parts:
        key = "LeftArm" if nm == "arm_left" else ("RightArm" if nm == "arm_right" else "Hips")
        groups[key].extend(range(s, e))
    for key, ids in groups.items():
        vg = body.vertex_groups.new(name=key)
        vg.add(ids, 1.0, "REPLACE")
    mod = body.modifiers.new("Armature", "ARMATURE")
    mod.object = rig
    body.parent = rig
    return body, rig


def run_blender_cases(tol: float, step: float, keep_dir: str | None) -> list:
    import bpy

    results = []
    spec = bm.synthetic_body_spec(1.80)
    # C: 객체 변환 + 스케일
    body, rig = build_blender_scene(spec)
    rig.location = (0.3, -0.2, 0.25)
    rig.scale = (10.0, 10.0, 10.0)   # 데시미터 파일처럼 10배 → --scale 0.1
    bpy.context.view_layer.update()
    t0 = time.time()
    verts, tris = C.mesh_to_numpy(body)
    verts *= 0.1
    bones = C.bone_landmarks_world(rig)
    for b in bones.values():
        b["head"] = tuple(x * 0.1 for x in b["head"])
        b["tail"] = tuple(x * 0.1 for x in b["tail"])
    rep = MB.measure_mesh(verts, tris, bones, step=step)
    rep["elapsed_s"] = time.time() - t0
    res = compare("C blender/objects(아마추어 모디파이어·이동·10배 스케일·--scale 0.1)", rep, spec["truth"], tol, expect_forearm=True)
    res["bones_found"] = len(rep["bones_found"])
    results.append(res)
    # D: GLB 왕복
    rig.location = (0.0, 0.0, 0.0)
    rig.scale = (1.0, 1.0, 1.0)
    bpy.context.view_layer.update()
    out_dir = keep_dir or tempfile.mkdtemp(prefix="mgqa_selftest_")
    os.makedirs(out_dir, exist_ok=True)
    glb = os.path.join(out_dir, "synthetic_body.glb")
    bpy.ops.object.select_all(action="DESELECT")
    body.select_set(True)
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=glb, export_format="GLB", use_selection=True, export_skins=True, export_yup=True,
                              export_animations=False, export_extras=True)
    if keep_dir:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out_dir, "synthetic_body.blend"))
    # 기본값(--arm-angle 20)으로 팔 각도 정규화까지 거친다: 팔은 30°→20° 로 회전하지만 정답은 그대로여야 한다
    args = MB.parse_args(["--file", glb, "--no-judge", "--step", str(step)])
    t0 = time.time()
    rep = MB.run_blender(args)
    rep["elapsed_s"] = time.time() - t0
    target_deg = MB.DEFAULT_ARM_ANGLE_DEG
    res = compare(f"D blender/glb-roundtrip(내보내기→--file 임포트, 본 이름 보존, 팔 각도 30°→{target_deg:g}° 정규화)", rep, spec["truth"], tol, expect_forearm=True)
    res["glb"] = glb
    res["object_selected_by"] = rep["input"]["object_selected_by"]
    res["armature"] = rep["input"]["armature"]
    res["bones_found"] = len(rep["bones_found"])
    res["arm_angle_normalization"] = rep["input"]["arm_angle_normalization"]
    res["volume"] = rep["measurements"].get("volume_m3")
    norm = rep["input"]["arm_angle_normalization"]["applied"]
    if not norm or any(abs(v["after_deg"] - target_deg) > 0.5 for v in norm.values()):
        res["pass"] = False
        res["warnings"] = list(res["warnings"]) + [f"팔 각도 정규화 실패: {norm}"]
    results.append(res)
    if keep_dir:
        C.write_json(os.path.join(out_dir, "synthetic_body.measure.json"), rep)
    return results


def main():
    C.configure_stdout()
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--out")
    p.add_argument("--tol", type=float, default=2.0, help="허용 오차 %% (기본 2)")
    p.add_argument("--step", type=float, default=0.002)
    p.add_argument("--keep", help="Blender 케이스의 GLB/blend/리포트를 남길 폴더")
    p.add_argument("--numpy-only", action="store_true")
    args = p.parse_args(C.script_args())
    in_blender = C.bpy is not None and not args.numpy_only
    print(f"selftest_synthetic: tol=±{args.tol}% step={args.step} m · 실행 환경: "
          f"{'Blender ' + C.blender_version_string() if C.bpy else 'python ' + sys.version.split()[0]} · numpy {np.__version__}")
    results = run_numpy_cases(args.tol, args.step)
    if in_blender:
        results += run_blender_cases(args.tol, args.step, args.keep)
    for r in results:
        print_case(r)
    all_ok = all(r["pass"] for r in results)
    summary = {"tool": "selftest_synthetic.py", "toolkit_version": C.TOOLKIT_VERSION, "timestamp": C.now_iso(),
               "env": ("blender " + C.blender_version_string()) if C.bpy else ("python " + sys.version.split()[0]),
               "numpy": np.__version__, "tol_pct": args.tol, "step_m": args.step,
               "all_pass": all_ok, "cases": results}
    if args.out:
        C.write_json(args.out, summary)
        print(f"\n리포트 저장: {os.path.abspath(args.out)}")
    print(f"\nSELFTEST_RESULT {'PASS' if all_ok else 'FAIL'} ({sum(r['pass'] for r in results)}/{len(results)} cases)")
    sys.exit(0 if all_ok else 1)


if __name__ == "__main__":
    main()
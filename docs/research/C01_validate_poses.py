"""Validate C01 posing-room data (pose JSON, source registry, posing-time routines, report tables).

Usage (from the repo root):
  python -I docs/research/C01_validate_poses.py research/out/poses [docs/research/C01_포즈_리포트.md]
Exit code 0 = all checks passed.
"""
import json
import os
import re
import sys

REQUIRED = ["id", "nameKo", "nameEn", "divisions", "descriptionKo", "keyTipsKo",
            "commonMistakesKo", "holdSec", "demoBy", "animationClip", "sources"]
DIVISIONS = {"bodybuilding", "classic_physique", "physique", "sports_model"}
TRAINERS = {"trainer_lower", "trainer_upper", "trainer_free"}
BASIC = ["front_double_biceps", "front_lat_spread", "side_chest", "back_double_biceps",
         "abs_and_thighs", "physique_front"]
EXTENDED = ["back_lat_spread", "side_triceps", "most_muscular", "vacuum", "physique_back", "quarter_turn"]
# master §5.4 posing clips (trainer list) — animationClip must be one of these
POSING_CLIPS = set(BASIC + EXTENDED)
# master §5.4 non-posing clips allowed in routines (common + trainer-specific)
ROUTINE_EXTRA_CLIPS = {"wave", "nod", "idle", "turn", "quad_flex", "lat_spread", "check_watch", "one_more_cheer"}
# §6.13 + coordinator decision (2026-11-04)
DEMO_BY = {
    "front_double_biceps": "trainer_free", "back_double_biceps": "trainer_free", "vacuum": "trainer_free",
    "most_muscular": "trainer_free", "back_lat_spread": "trainer_free",
    "side_chest": "trainer_lower", "abs_and_thighs": "trainer_lower", "front_lat_spread": "trainer_lower",
    "side_triceps": "trainer_lower",
    "physique_front": "trainer_upper", "physique_back": "trainer_upper", "quarter_turn": "trainer_upper",
}
FACINGS = {"front", "left_side", "back", "right_side"}

errors = []


def err(msg):
    errors.append(msg)


def nonempty_str_list(v, lo, hi):
    return isinstance(v, list) and lo <= len(v) <= hi and all(isinstance(x, str) and x.strip() for x in v)


def load(path):
    with open(path, "rb") as fh:
        raw = fh.read()
    if raw.startswith(b"\xef\xbb\xbf"):
        err(f"{os.path.basename(path)}: UTF-8 BOM present")
    if b"\r\n" in raw:
        err(f"{os.path.basename(path)}: CRLF line endings")
    return json.loads(raw.decode("utf-8"))


def main():
    poses_dir = sys.argv[1]
    report = sys.argv[2] if len(sys.argv) > 2 else None

    sources = load(os.path.join(poses_dir, "_sources.json"))
    for sid, s in sources.items():
        for f in ("title", "publisher", "url", "accessed", "tier"):
            if not isinstance(s.get(f), str) or not s[f].strip():
                err(f"_sources.json {sid}: missing {f}")
        if not s.get("url", "").startswith("https://"):
            err(f"_sources.json {sid}: url must be https")
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", s.get("accessed", "")):
            err(f"_sources.json {sid}: accessed must be YYYY-MM-DD")
        if s.get("tier") not in ("Tier 1", "Tier 2", "Tier 3"):
            err(f"_sources.json {sid}: bad tier")

    poses, usage = {}, {sid: [] for sid in sources}
    files = sorted(f for f in os.listdir(poses_dir) if f.endswith(".json") and not f.startswith("_"))
    for f in files:
        p = load(os.path.join(poses_dir, f))
        pid = p.get("id")
        if f != f"{pid}.json":
            err(f"{f}: id '{pid}' does not match filename")
        missing = [k for k in REQUIRED if k not in p or p[k] in (None, "", [])]
        if missing:
            err(f"{f}: missing required fields {missing}")
        if not (isinstance(p.get("divisions"), list) and p["divisions"] and set(p["divisions"]) <= DIVISIONS):
            err(f"{f}: bad divisions {p.get('divisions')}")
        if not nonempty_str_list(p.get("descriptionKo"), 3, 5):
            err(f"{f}: descriptionKo must be 3-5 steps")
        if not nonempty_str_list(p.get("keyTipsKo"), 2, 3):
            err(f"{f}: keyTipsKo must be 2-3 tips")
        if not nonempty_str_list(p.get("commonMistakesKo"), 1, 5):
            err(f"{f}: commonMistakesKo must be a non-empty list")
        if not (isinstance(p.get("holdSec"), int) and 3 <= p["holdSec"] <= 5):
            err(f"{f}: holdSec must be int 3-5")
        if p.get("demoBy") not in TRAINERS or DEMO_BY.get(pid) != p.get("demoBy"):
            err(f"{f}: demoBy {p.get('demoBy')} != expected {DEMO_BY.get(pid)}")
        if p.get("animationClip") not in POSING_CLIPS or p.get("animationClip") != pid:
            err(f"{f}: animationClip {p.get('animationClip')} not the §5.4 clip for {pid}")
        srcs = p.get("sources", [])
        if len(set(srcs)) < 2 or len(set(srcs)) != len(srcs):
            err(f"{f}: needs >=2 unique sources")
        for sid in srcs:
            if sid not in sources:
                err(f"{f}: unknown source {sid}")
            else:
                usage[sid].append(pid)
        loc = p.get("sourceLocators", {})
        if set(loc) != set(srcs):
            err(f"{f}: sourceLocators keys != sources")
        expected_set = "basic" if pid in BASIC else "extended"
        if p.get("set") != expected_set:
            err(f"{f}: set {p.get('set')} != {expected_set}")
        poses[pid] = p

    for pid in BASIC + EXTENDED:
        if pid not in poses:
            err(f"missing pose file: {pid}.json")
    if len(poses) != 12:
        err(f"expected 12 poses, found {len(poses)}")
    unused = [sid for sid, used in usage.items() if not used]
    if unused:
        err(f"_sources.json entries not referenced by any pose: {unused}")

    routines = load(os.path.join(poses_dir, "_routines.json"))["routines"]
    if sorted(r["trainerId"] for r in routines) != sorted(TRAINERS):
        err("routines must cover each bodybuilder trainer exactly once")
    for r in routines:
        t = 0
        for s in r["steps"]:
            tag = f"{r['id']}#{s['order']}"
            if s["startSec"] != t:
                err(f"{tag}: gap/overlap at {s['startSec']} (expected {t})")
            if s["endSec"] - s["startSec"] != s["transitionSec"] + s["holdSec"]:
                err(f"{tag}: duration != transition + hold")
            if s["facing"] not in FACINGS:
                err(f"{tag}: bad facing")
            if s["poseId"]:
                if s["poseId"] not in poses:
                    err(f"{tag}: unknown pose {s['poseId']}")
                elif s["animationClip"] != poses[s["poseId"]]["animationClip"]:
                    err(f"{tag}: clip mismatch")
                elif s["holdSec"] != poses[s["poseId"]]["holdSec"]:
                    err(f"{tag}: hold differs from pose holdSec")
            elif s["animationClip"] not in ROUTINE_EXTRA_CLIPS:
                err(f"{tag}: clip {s['animationClip']} not in master §5.4 list")
            t = s["endSec"]
        if t != 60:
            err(f"{r['id']}: total {t}s != 60s")
        for sid in r.get("sources", []):
            if sid not in sources:
                err(f"{r['id']}: unknown source {sid}")

    if report:
        with open(report, encoding="utf-8") as fh:
            md = fh.read()
        for r in routines:
            for s in r["steps"]:
                start = f"0:{s['startSec']:02d}"
                end = "1:00" if s["endSec"] == 60 else f"0:{s['endSec']:02d}"
                pat = (rf"\|\s*{s['order']}\s*\|\s*{re.escape(start)}–{re.escape(end)}\s*\|\s*{re.escape(s['labelKo'])}\s*\|"
                       rf"\s*`{re.escape(s['animationClip'])}`\s*\|[^|]*\|\s*{s['transitionSec']}\s*\|\s*{s['holdSec']}\s*\|")
                if not re.search(pat, md):
                    err(f"report table row missing/mismatched: {r['id']} step {s['order']}")

    print(f"poses: {len(poses)} (basic {sum(1 for p in poses.values() if p.get('set') == 'basic')}, "
          f"extended {sum(1 for p in poses.values() if p.get('set') == 'extended')})")
    print("sources per pose: " + ", ".join(f"{pid}={len(poses[pid]['sources'])}" for pid in BASIC + EXTENDED if pid in poses))
    print(f"source registry: {len(sources)} entries; usage: " + ", ".join(f"{sid}={len(u)}" for sid, u in usage.items()))
    print("routines: " + ", ".join(f"{r['trainerId']}={r['steps'][-1]['endSec']}s/{len(r['steps'])} steps" for r in routines))
    if report:
        print("report routine tables: checked against _routines.json")
    if errors:
        print(f"FAIL: {len(errors)} error(s)")
        for e in errors:
            print(" -", e)
        return 1
    print("OK: 0 errors (required fields missing: 0)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

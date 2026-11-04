"""judge_constraints.py - 여러 캐릭터의 measure_body 리포트를 모아 constraints.json 전체(B1~B6)를 판정한다.

순수 Python (bpy 불필요, numpy 필요 — Blender 내장 Python 또는 시스템 Python 모두 가능).

사용:
  python judge_constraints.py --reports r1.json r2.json ... [--constraints constraints.json] [--out judgment.json] [--md judgment.md]
  리포트의 subject(= --character[:--variant]) 로 캐릭터를 식별한다. 파일명으로 강제하려면 --map trainer_lower=path.json

판정 상태: pass / fail / skip(필요한 리포트 없음) / info(manual 규칙·명목값 대체) / partial(max_among 에서 일부 비교 대상 없음)
종료 코드: fail 이 하나라도 있으면 1 (--no-strict 로 끔)
"""
from __future__ import annotations

import argparse
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)

import mgqa_common as C  # noqa: E402
from measure_body import METRIC_LABELS, get_metric, judge_single, summarize_checks  # noqa: E402


def load_reports(paths, mapping):
    reports = {}
    for p in paths:
        r = C.read_json(p)
        key = r.get("subject") or r.get("character")
        if not key:
            key = os.path.splitext(os.path.basename(p))[0]
        if key in reports:
            print(f"[judge] 중복 subject {key!r}: {p} 가 이전 것을 덮어씀")
        r["_path"] = p
        reports[key] = r
    for item in mapping:
        if "=" not in item:
            raise SystemExit(f"--map 형식은 subject=path: {item!r}")
        key, p = item.split("=", 1)
        r = C.read_json(p)
        r["_path"] = p
        reports[key] = r
    return reports


def fmt(v):
    return "—" if v is None else f"{v:.4f}"


def judge_rules(constraints: dict, reports: dict) -> list:
    out = []
    for rule in constraints.get("rules", []):
        rid = rule["id"]
        op = rule.get("op")
        subj = rule.get("subject")
        metric = rule.get("metric")
        desc = rule.get("desc", "")
        label = METRIC_LABELS.get(metric, metric) if metric else ""
        entry = {"id": rid, "group": rule.get("group", ""), "subject": subj, "metric": metric, "desc": desc, "op": op}
        if rule.get("proxy"):
            entry["proxy"] = True
        if op == "manual":
            entry.update(status="info", detail="수치 판정 없음(수동 확인)")
            out.append(entry)
            continue
        rs = reports.get(subj)
        if rs is None:
            entry.update(status="skip", detail=f"{subj} 리포트 없음")
            out.append(entry)
            continue
        actual = get_metric(rs, metric)
        entry["actual"] = actual
        if actual is None:
            entry.update(status="skip", detail=f"{subj} 리포트에 {metric} 없음")
            out.append(entry)
            continue
        if rule.get("ordering"):
            entry["ordering"] = True
        if op == "between_ref":
            rr = reports.get(rule["ref"])
            refv = None if rr is None else get_metric(rr, metric)
            if refv is None:
                entry.update(status="skip", detail=f"비교 대상 {rule['ref']} 리포트/값 없음")
                out.append(entry)
                continue
            lo, hi = float(rule["lo_factor"]) * refv, float(rule["hi_factor"]) * refv
            ok = lo <= actual <= hi
            entry.update(status="pass" if ok else "fail", range=[lo, hi], ref=rule["ref"], ref_value=refv,
                         detail=f"{label} {fmt(actual)} in [{rule['lo_factor']}, {rule['hi_factor']}] × {rule['ref']}({fmt(refv)}) = [{fmt(lo)}, {fmt(hi)}]")
        elif op in (">=", "<=") and "ref" in rule:
            rr = reports.get(rule["ref"])
            if rr is None:
                entry.update(status="skip", detail=f"비교 대상 {rule['ref']} 리포트 없음")
                out.append(entry)
                continue
            refv = get_metric(rr, metric)
            if refv is None:
                entry.update(status="skip", detail=f"{rule['ref']} 리포트에 {metric} 없음")
                out.append(entry)
                continue
            thr = float(rule.get("factor", 1.0)) * refv
            ok = actual >= thr if op == ">=" else actual <= thr
            entry.update(status="pass" if ok else "fail", threshold=thr, ref=rule["ref"], ref_value=refv,
                         detail=f"{label} {fmt(actual)} {op} {rule.get('factor', 1.0)} × {rule['ref']}({fmt(refv)}) = {fmt(thr)}")
        elif op in (">=", "<="):
            thr = float(rule["value"])
            ok = actual >= thr if op == ">=" else actual <= thr
            entry.update(status="pass" if ok else "fail", threshold=thr, detail=f"{label} {fmt(actual)} {op} {fmt(thr)}")
        elif op == "between":
            lo, hi = float(rule["lo"]), float(rule["hi"])
            ok = lo <= actual <= hi
            entry.update(status="pass" if ok else "fail", range=[lo, hi], detail=f"{label} {fmt(actual)} in [{lo}, {hi}]")
        elif op == "between_refs":
            lo_r, hi_r = reports.get(rule["lo_ref"]), reports.get(rule["hi_ref"])
            if lo_r is None or hi_r is None:
                entry.update(status="skip", detail=f"비교 대상 리포트 없음 ({rule['lo_ref']}/{rule['hi_ref']})")
                out.append(entry)
                continue
            lo, hi = get_metric(lo_r, metric), get_metric(hi_r, metric)
            if lo is None or hi is None:
                entry.update(status="skip", detail="비교 대상 값 없음")
                out.append(entry)
                continue
            lo, hi = min(lo, hi), max(lo, hi)
            ok = lo <= actual <= hi
            entry.update(status="pass" if ok else "fail", range=[lo, hi],
                         detail=f"{label} {fmt(actual)} in [{rule['lo_ref']} {fmt(lo)}, {rule['hi_ref']} {fmt(hi)}]")
        elif op == "max_among":
            others = [k for k in rule.get("among", []) if k != subj]
            present = [(k, get_metric(reports[k], metric)) for k in others if k in reports]
            present = [(k, v) for k, v in present if v is not None]
            missing = [k for k in others if k not in [p[0] for p in present]]
            if not present:
                entry.update(status="skip", detail="비교할 다른 캐릭터 리포트 없음")
                out.append(entry)
                continue
            worst = max(present, key=lambda kv: kv[1])
            ok = actual >= worst[1]
            status = ("pass" if ok else "fail") if not missing else ("partial" if ok else "fail")
            entry.update(status=status, compared=dict(present), missing=missing,
                         detail=f"{label} {fmt(actual)} vs 최대 {worst[0]} {fmt(worst[1])}" + (f" (미비교: {missing})" if missing else ""))
        else:
            entry.update(status="skip", detail=f"알 수 없는 op {op!r}")
        out.append(entry)
    return out


def render_markdown(constraints, reports, rule_results, per_char) -> str:
    lines = []
    lines.append(f"# 체형 제약 판정 (constraints {constraints.get('version')} · {constraints.get('status')})")
    lines.append("")
    lines.append(f"리포트 {len(reports)}개: " + ", ".join(f"`{k}`" for k in sorted(reports)))
    lines.append("")
    lines.append("## 지표 요약")
    lines.append("")
    cols = ["stature", "shoulder_width", "waist_width", "hip_width", "thigh_width", "calf_width", "neck_width", "neck_min_width",
            "chest_depth", "forearm_width", "volume_m3", "shoulder_to_waist", "shoulder_to_hip", "thigh_to_waist"]
    lines.append("| subject | " + " | ".join(METRIC_LABELS.get(c, c) for c in cols) + " | 랜드마크 |")
    lines.append("|---|" + "---:|" * len(cols) + "---|")
    for k in sorted(reports):
        r = reports[k]
        lines.append(f"| {k} | " + " | ".join(fmt(get_metric(r, c)) for c in cols) + f" | {r.get('landmark_method')} |")
    lines.append("")
    lines.append("## 대비 제약 (B1~B6)")
    lines.append("")
    lines.append("| ID | 판정 | 대상 | 내용 | 상세 |")
    lines.append("|---|---|---|---|---|")
    for e in rule_results:
        px = " (대용)" if e.get("proxy") else ""
        st = e["status"].upper()
        if e.get("ordering") and e["status"] == "fail":
            st = "**FAIL(순서)**"
        lines.append(f"| {e['id']} | {st} | {e.get('subject') or ''} | {e['desc']}{px} | {e.get('detail', '')} |")
    s = summarize(rule_results)
    n_order_fail = sum(1 for e in rule_results if e.get("ordering") and e["status"] == "fail")
    lines.append("")
    lines.append("요약: " + " · ".join(f"{k} {v}" for k, v in s.items()) + f" · 순서 제약 위반 {n_order_fail}")
    lines.append("")
    lines.append("## 캐릭터별 키·명목 비율·절대값 규칙")
    lines.append("")
    for k in sorted(per_char):
        checks = per_char[k]
        if not checks:
            continue
        lines.append(f"### {k}")
        lines.append("")
        lines.append("| ID | 판정 | 내용 | 실측 | 기준 |")
        lines.append("|---|---|---|---:|---|")
        for c in checks:
            crit = ""
            if "range" in c:
                crit = f"{c['range'][0]:.4f}~{c['range'][1]:.4f}"
            elif "value" in c:
                crit = f"{c.get('op', '')} {c['value']:.4f}"
            lines.append(f"| {c['id']} | {c['status'].upper()} | {c.get('desc', '')} | {fmt(c.get('actual'))} | {crit} |")
        lines.append("")
    return "\n".join(lines)


def summarize(results):
    s = {}
    for e in results:
        s[e["status"]] = s.get(e["status"], 0) + 1
    return s


def main():
    C.configure_stdout()
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--reports", nargs="*", default=[])
    p.add_argument("--map", action="append", default=[])
    p.add_argument("--constraints", default=os.path.join(HERE, "constraints.json"))
    p.add_argument("--out")
    p.add_argument("--md")
    p.add_argument("--no-strict", action="store_true")
    args = p.parse_args(C.script_args())
    constraints = C.read_json(args.constraints)
    reports = load_reports(args.reports, args.map)
    if not reports:
        raise SystemExit("리포트가 없음: --reports 또는 --map 지정")
    rule_results = judge_rules(constraints, reports)
    per_char = {}
    for key, r in reports.items():
        ch = r.get("character") or key.split(":")[0]
        var = r.get("variant") or (key.split(":")[1] if ":" in key else None)
        per_char[key] = judge_single(r, constraints, ch, var)
    md = render_markdown(constraints, reports, rule_results, per_char)
    print(md)
    result = {"tool": "judge_constraints.py", "toolkit_version": C.TOOLKIT_VERSION, "timestamp": C.now_iso(),
              "constraints_version": constraints.get("version"), "constraints_status": constraints.get("status"),
              "reports": {k: v.get("_path") for k, v in reports.items()},
              "rules": rule_results, "rules_summary": summarize(rule_results),
              "per_character": per_char,
              "per_character_summary": {k: summarize_checks(v) for k, v in per_char.items()}}
    if args.out:
        C.write_json(args.out, result)
        print(f"\nJSON 저장: {os.path.abspath(args.out)}")
    if args.md:
        C.ensure_parent_dir(args.md)
        with open(args.md, "w", encoding="utf-8") as fh:
            fh.write(md + "\n")
        print(f"Markdown 저장: {os.path.abspath(args.md)}")
    rule_ids = {r["id"] for r in constraints.get("rules", [])}
    n_fail = result["rules_summary"].get("fail", 0) + sum(
        1 for checks in per_char.values() for c in checks if c["status"] == "fail" and c["id"] not in rule_ids)
    result["n_fail"] = n_fail
    print(f"\nJUDGE_RESULT {'FAIL' if n_fail else 'OK'} (fail {n_fail})")
    if n_fail and not args.no_strict:
        sys.exit(1)


if __name__ == "__main__":
    main()
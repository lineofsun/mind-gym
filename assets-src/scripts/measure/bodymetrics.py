"""bodymetrics.py - 삼각형 메시 단면 계측 코어 (순수 numpy, bpy 불필요).

T06.md "G1 판정 메모 A. 계측 프로토콜" 구현:
  의상 없는 베이스 메시 · A포즈 · 정면 직교 기준으로, 높이별 수평 단면에서
  "중앙 연결 성분"(몸통/골반을 지나는 닫힌 윤곽)의 X-폭을 잰다.

알고리즘
  1. 모든 메시 edge 에 대해 평면 교차점을 한 번만 계산(공유 edge → 동일 점)하고,
     교차 edge 가 정확히 2개인 삼각형마다 선분(edge id 쌍)을 만든다. GLB 처럼 정점이 복제된 메시는 먼저 용접한다.
  2. edge id 를 노드로 union-find → 닫힌 윤곽(loop) = 연결 성분. 부동소수 매칭 없음.
  3. 서로 다른 아일랜드가 겹치는 경우(팔이 몸통에 박힌 합성 메시, 분절 로봇 등)는 2D 포함·교차 검사로 윤곽을 합친다.
     merge_mode="all" 은 겹치는 모든 윤곽을, "central" 은 중심선을 포함하는 윤곽끼리만 합친다(팔·손이 몸통을 뚫어도 섞이지 않음).
  4. "중앙 성분" = X 범위가 중심선(x_center)을 포함하는 성분 중 둘레가 가장 긴 것.
     "한쪽 성분" = 중심선 한쪽에 있는 성분 중 둘레가 가장 긴 것(허벅지·종아리). 좌우가 맞닿아 한 성분이면
     중심선 기준 반폭(umax - x_center)으로 '한쪽' 폭을 잰다(split_merged).
  5. 가랑이 = 아래에서 위로 훑어 중앙 성분이 처음 생기면서 중심선 두께(chord)가 성분 두께의 min_chord_ratio 이상인 높이.
     맞닿은 허벅지는 중심선에서 얇게 겹치므로(chord 작음) 가랑이로 오인하지 않는다.

좌표: u = X(폭), v = Y(두께), 높이 = Z. 단위는 입력 그대로(미터 권장).
"""
from __future__ import annotations

import math
from dataclasses import dataclass

import numpy as np


# ---------------------------------------------------------------------------
# 단면 성분
# ---------------------------------------------------------------------------
@dataclass
class Component:
    points: np.ndarray            # (K, 2) 평면 내 좌표 (u, v)
    segments: np.ndarray          # (S, 2) points 인덱스
    points3d: np.ndarray | None = None   # (K, 3) 월드 좌표 (팔 본 근접 검사용)
    umin: float = 0.0
    umax: float = 0.0
    vmin: float = 0.0
    vmax: float = 0.0
    cu: float = 0.0
    cv: float = 0.0
    perimeter: float = 0.0
    merged_from: int = 1          # 겹침 병합된 원래 윤곽 수

    def finalize(self) -> "Component":
        p = self.points
        self.umin, self.vmin = float(p[:, 0].min()), float(p[:, 1].min())
        self.umax, self.vmax = float(p[:, 0].max()), float(p[:, 1].max())
        a = p[self.segments[:, 0]]
        b = p[self.segments[:, 1]]
        lengths = np.linalg.norm(a - b, axis=1)
        self.perimeter = float(lengths.sum())
        mids = (a + b) * 0.5
        if self.perimeter > 0:
            w = lengths / self.perimeter
            self.cu = float((mids[:, 0] * w).sum())
            self.cv = float((mids[:, 1] * w).sum())
        else:
            self.cu, self.cv = float(p[:, 0].mean()), float(p[:, 1].mean())
        return self

    @property
    def width(self) -> float:
        return self.umax - self.umin

    @property
    def depth(self) -> float:
        return self.vmax - self.vmin

    def contains_u(self, u: float, tol: float = 0.0) -> bool:
        return (self.umin - tol) <= u <= (self.umax + tol)

    def chord_at_u(self, u: float) -> float:
        """수직선 u 와 윤곽 선분의 교차 v 값 범위(max-min). 교차가 2개 미만이면 0."""
        p = self.points
        a = p[self.segments[:, 0]]
        b = p[self.segments[:, 1]]
        cond = (a[:, 0] > u) != (b[:, 0] > u)
        if cond.sum() < 2:
            return 0.0
        a, b = a[cond], b[cond]
        t = (u - a[:, 0]) / (b[:, 0] - a[:, 0])
        v = a[:, 1] + t * (b[:, 1] - a[:, 1])
        return float(v.max() - v.min())

    def half_width(self, u_center: float, side: str) -> float:
        """중심선 기준 한쪽 폭 (맞닿은 허벅지용). side='left' → +X 쪽."""
        return (self.umax - u_center) if side == "left" else (u_center - self.umin)

    def as_dict(self) -> dict:
        return {
            "umin": self.umin, "umax": self.umax, "vmin": self.vmin, "vmax": self.vmax,
            "cu": self.cu, "cv": self.cv, "width": self.width, "depth": self.depth,
            "perimeter": self.perimeter, "n_points": int(len(self.points)), "merged_from": self.merged_from,
        }


# ---------------------------------------------------------------------------
# 2D 기하 (벡터화)
# ---------------------------------------------------------------------------
def _points_in_loop(q: np.ndarray, p1: np.ndarray, p2: np.ndarray) -> np.ndarray:
    """q (Q,2) 각 점이 선분 집합 (p1,p2) 로 이루어진 닫힌 윤곽 안에 있는지 (even-odd)."""
    x = q[:, 0][:, None]
    y = q[:, 1][:, None]
    x1, y1 = p1[None, :, 0], p1[None, :, 1]
    x2, y2 = p2[None, :, 0], p2[None, :, 1]
    cond = (y1 > y) != (y2 > y)
    with np.errstate(divide="ignore", invalid="ignore"):
        xint = x1 + (y - y1) * (x2 - x1) / (y2 - y1)
    cross = cond & (x < xint)
    return (cross.sum(axis=1) % 2) == 1


def _segments_intersect_any(a1, a2, b1, b2, chunk: int = 400) -> bool:
    """선분 집합 A×B 중 하나라도 (엄격히) 교차하면 True."""
    def orient(p, q, r):
        return (q[..., 0] - p[..., 0]) * (r[..., 1] - p[..., 1]) - (q[..., 1] - p[..., 1]) * (r[..., 0] - p[..., 0])

    for s in range(0, len(a1), chunk):
        A1 = a1[s:s + chunk][:, None, :]
        A2 = a2[s:s + chunk][:, None, :]
        B1 = b1[None, :, :]
        B2 = b2[None, :, :]
        d1 = orient(A1, A2, B1)
        d2 = orient(A1, A2, B2)
        d3 = orient(B1, B2, A1)
        d4 = orient(B1, B2, A2)
        if np.any((d1 * d2 < 0) & (d3 * d4 < 0)):
            return True
    return False


def _loops_overlap(a: Component, b: Component) -> bool:
    if a.umax < b.umin or b.umax < a.umin or a.vmax < b.vmin or b.vmax < a.vmin:
        return False
    pa1, pa2 = a.points[a.segments[:, 0]], a.points[a.segments[:, 1]]
    pb1, pb2 = b.points[b.segments[:, 0]], b.points[b.segments[:, 1]]
    if np.any(_points_in_loop(a.points, pb1, pb2)):
        return True
    if np.any(_points_in_loop(b.points, pa1, pa2)):
        return True
    return _segments_intersect_any(pa1, pa2, pb1, pb2)


def _merge_components(comps: list) -> list:
    n = len(comps)
    if n <= 1:
        return comps
    parent = list(range(n))

    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    for i in range(n):
        for j in range(i + 1, n):
            if find(i) == find(j):
                continue
            if _loops_overlap(comps[i], comps[j]):
                parent[find(i)] = find(j)
    groups: dict = {}
    for i in range(n):
        groups.setdefault(find(i), []).append(i)
    out = []
    for members in groups.values():
        if len(members) == 1:
            out.append(comps[members[0]])
            continue
        pts, p3, segs, off = [], [], [], 0
        for m in members:
            c = comps[m]
            pts.append(c.points)
            if c.points3d is not None:
                p3.append(c.points3d)
            segs.append(c.segments + off)
            off += len(c.points)
        p3d = np.concatenate(p3) if len(p3) == len(members) else None
        merged = Component(np.concatenate(pts), np.concatenate(segs), points3d=p3d, merged_from=len(members)).finalize()
        out.append(merged)
    return out


def point_segment_distance(points: np.ndarray, a, b) -> np.ndarray:
    """points (N,3) 과 선분 a-b 의 거리."""
    a = np.asarray(a, dtype=np.float64)
    b = np.asarray(b, dtype=np.float64)
    ab = b - a
    L2 = float(ab @ ab)
    if L2 <= 1e-18:
        return np.linalg.norm(points - a, axis=1)
    t = np.clip(((points - a) @ ab) / L2, 0.0, 1.0)
    proj = a + t[:, None] * ab
    return np.linalg.norm(points - proj, axis=1)


# ---------------------------------------------------------------------------
# 슬라이서
# ---------------------------------------------------------------------------
class SliceMesh:
    """삼각형 메시를 임의 평면으로 잘라 닫힌 윤곽 성분을 돌려준다."""

    def __init__(self, verts: np.ndarray, tris: np.ndarray, weld: float = 1e-6):
        v = np.asarray(verts, dtype=np.float64)
        t = np.asarray(tris, dtype=np.int64)
        if len(t) == 0:
            raise ValueError("삼각형이 없는 메시")
        self.n_verts_raw = int(len(v))
        if weld and weld > 0:
            # GLB/FBX 는 UV 심·하드 엣지에서 정점이 복제돼 있어 edge 연결이 끊긴다 → 위치로 용접
            q = np.round(v / weld).astype(np.int64)
            _, first, inv = np.unique(q, axis=0, return_index=True, return_inverse=True)
            inv = inv.reshape(-1)
            v = v[first]
            t = inv[t]
            keep = (t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 2] != t[:, 0])
            t = t[keep]
        self.v = v
        self.t = t
        self.n_welded = self.n_verts_raw - int(len(v))
        nv = len(self.v)
        e = np.stack([self.t[:, [0, 1]], self.t[:, [1, 2]], self.t[:, [2, 0]]], axis=1)  # (T,3,2)
        e = np.sort(e, axis=2)
        key = e[..., 0] * nv + e[..., 1]
        uniq, inv = np.unique(key.ravel(), return_inverse=True)
        self.tri_edges = inv.reshape(-1, 3)
        self.edges = np.stack([uniq // nv, uniq % nv], axis=1)
        self.bbox_min = self.v.min(axis=0)
        self.bbox_max = self.v.max(axis=0)

    def topology_stats(self) -> dict:
        """edge 당 삼각형 수로 경계(1)·비매니폴드(>2) edge 를 센다. 용접 후 기준."""
        counts = np.bincount(self.tri_edges.ravel(), minlength=len(self.edges))
        return {"n_edges": int(len(self.edges)), "boundary_edges": int((counts == 1).sum()),
                "nonmanifold_edges": int((counts > 2).sum()), "watertight": bool((counts == 1).sum() == 0)}

    def volume_by_islands(self) -> dict:
        """아일랜드(edge 로 연결된 삼각형 묶음)별 |부호 부피|(발산 정리)의 합. 닫힌 메시에서 정확하다."""
        v0 = self.v[self.t[:, 0]]
        v1 = self.v[self.t[:, 1]]
        v2 = self.v[self.t[:, 2]]
        signed = np.einsum("ij,ij->i", v0, np.cross(v1, v2)) / 6.0
        n = len(self.t)
        parent = list(range(n))

        def find(i):
            while parent[i] != i:
                parent[i] = parent[parent[i]]
                i = parent[i]
            return i

        order = np.argsort(self.tri_edges.ravel(), kind="stable")
        eid = self.tri_edges.ravel()[order]
        tid = (np.arange(n * 3) // 3)[order]
        same = eid[1:] == eid[:-1]
        for a, b in zip(tid[:-1][same].tolist(), tid[1:][same].tolist()):
            ra, rb = find(a), find(b)
            if ra != rb:
                parent[ra] = rb
        labels = np.fromiter((find(i) for i in range(n)), dtype=np.int64, count=n)
        uniq, inv = np.unique(labels, return_inverse=True)
        per_island = np.bincount(inv, weights=signed, minlength=len(uniq))
        stats = self.topology_stats()
        stats.update({"n_islands": int(len(uniq)), "volume_m3": float(np.abs(per_island).sum()),
                      "volume_signed_total_m3": float(signed.sum()),
                      "island_volumes_m3": [float(abs(x)) for x in np.sort(np.abs(per_island))[::-1][:10]]})
        return stats

    @property
    def n_tris(self) -> int:
        return int(len(self.t))

    @property
    def n_verts(self) -> int:
        return int(len(self.v))

    def slice(self, origin, normal, u_axis, v_axis, merge_mode: str = "all", u_center: float = 0.0,
              min_points: int = 3) -> list:
        """평면으로 잘라 성분 목록을 돌려준다. merge_mode: 'all' | 'central' | 'none'."""
        origin = np.asarray(origin, dtype=np.float64)
        normal = np.asarray(normal, dtype=np.float64)
        normal = normal / np.linalg.norm(normal)
        u_axis = np.asarray(u_axis, dtype=np.float64)
        v_axis = np.asarray(v_axis, dtype=np.float64)
        d = (self.v - origin) @ normal
        da = d[self.edges[:, 0]]
        db = d[self.edges[:, 1]]
        lo = np.minimum(da, db)
        hi = np.maximum(da, db)
        cross = (lo <= 0.0) & (hi > 0.0)  # 반개구간: 꼭짓점이 평면 위에 있어도 한 번만 센다
        if not cross.any():
            return []
        tc = cross[self.tri_edges]
        sel = np.nonzero(tc.sum(axis=1) == 2)[0]
        if len(sel) == 0:
            return []
        te = self.tri_edges[sel]
        order = np.argsort(~tc[sel], axis=1, kind="stable")[:, :2]
        seg_edges = np.take_along_axis(te, order, axis=1)  # (S,2) edge ids
        used, inv = np.unique(seg_edges, return_inverse=True)
        inv = inv.reshape(-1, 2)
        ea = self.edges[used, 0]
        eb = self.edges[used, 1]
        dA = d[ea]
        dB = d[eb]
        tpar = dA / (dA - dB)
        P = self.v[ea] + tpar[:, None] * (self.v[eb] - self.v[ea])
        rel = P - origin
        uv = np.stack([rel @ u_axis, rel @ v_axis], axis=1)
        n = len(used)
        parent = list(range(n))

        def find(i):
            while parent[i] != i:
                parent[i] = parent[parent[i]]
                i = parent[i]
            return i

        for a, b in inv.tolist():
            ra, rb = find(a), find(b)
            if ra != rb:
                parent[ra] = rb
        labels = np.fromiter((find(i) for i in range(n)), dtype=np.int64, count=n)
        comps: list = []
        seg_labels = labels[inv[:, 0]]
        for lab in np.unique(labels):
            node_idx = np.nonzero(labels == lab)[0]
            if len(node_idx) < min_points:
                continue
            remap = -np.ones(n, dtype=np.int64)
            remap[node_idx] = np.arange(len(node_idx))
            segs = inv[seg_labels == lab]
            segs = remap[segs]
            comps.append(Component(uv[node_idx], segs, points3d=P[node_idx]).finalize())
        if merge_mode == "all":
            comps = _merge_components(comps)
        elif merge_mode == "central":
            central = [c for c in comps if c.contains_u(u_center)]
            others = [c for c in comps if not c.contains_u(u_center)]
            comps = _merge_components(central) + others
        return comps

    def slice_z(self, z: float, merge_mode: str = "all", u_center: float = 0.0) -> list:
        return self.slice((0.0, 0.0, z), (0.0, 0.0, 1.0), (1.0, 0.0, 0.0), (0.0, 1.0, 0.0), merge_mode, u_center)


# ---------------------------------------------------------------------------
# 성분 선택
# ---------------------------------------------------------------------------
def pick_central(comps: list, u_center: float, tol: float = 0.0):
    cands = [c for c in comps if c.contains_u(u_center, tol)]
    if not cands:
        return None
    return max(cands, key=lambda c: c.perimeter)


def pick_side(comps: list, u_center: float, side: str):
    """side='left' → 캐릭터 왼쪽(+X). 중심선을 포함하는 성분은 제외."""
    sign = 1.0 if side == "left" else -1.0
    cands = [c for c in comps if not c.contains_u(u_center) and (c.cu - u_center) * sign > 0]
    if not cands:
        return None
    return max(cands, key=lambda c: c.perimeter)


def pick_nearest(comps: list, u: float, v: float):
    if not comps:
        return None
    return min(comps, key=lambda c: (c.cu - u) ** 2 + (c.cv - v) ** 2)


# ---------------------------------------------------------------------------
# 구간 탐색
# ---------------------------------------------------------------------------
def z_range(lo: float, hi: float, step: float, offset: float = 0.0) -> np.ndarray:
    """[lo, hi] 를 step 간격으로 (양 끝 포함). offset 으로 링 높이와 정확히 겹치는 것을 피한다."""
    if hi < lo:
        lo, hi = hi, lo
    n = max(1, int(math.floor((hi - lo) / step)))
    zs = lo + offset + np.arange(n + 1) * step
    zs = zs[zs <= hi + 1e-12]
    if len(zs) == 0 or zs[-1] < hi - step * 0.5:
        zs = np.append(zs, hi)
    return zs


def scan_window(mesh: SliceMesh, lo: float, hi: float, step: float, u_center: float,
                select: str = "central", measure: str = "width", mode: str = "max", offset: float = 0.0,
                merge_mode: str = "all", split_merged: bool = False):
    """구간 [lo, hi] 를 step 으로 훑어 select 성분의 measure(width|depth|perimeter) 극값을 찾는다.

    select='left'/'right' 에서 한쪽 성분이 없고 split_merged=True 이면(허벅지 맞닿음) 중앙 성분의
    중심선 기준 반폭을 쓴다(merged=True 로 표시).
    반환 dict: value, z, component, samples[{z, value, n_components, merged}], missing, merged, n_merged_slices
    """
    best = None
    samples = []
    missing = 0
    n_merged = 0
    for z in z_range(lo, hi, step, offset):
        comps = mesh.slice_z(float(z), merge_mode=merge_mode, u_center=u_center)
        merged = False
        val = None
        if select == "central":
            c = pick_central(comps, u_center)
            if c is not None:
                val = {"width": c.width, "depth": c.depth, "perimeter": c.perimeter}[measure]
        elif select in ("left", "right"):
            cc = pick_central(comps, u_center) if (split_merged and measure == "width") else None
            if cc is not None:
                # 가랑이 아래에서 중심선을 포함하는 성분은 맞닿은 양쪽 허벅지뿐이다 → 중심선 기준 반폭.
                # (옆에 손·전완 윤곽이 있어도 그것을 '한쪽 성분'으로 고르지 않는다)
                c, val, merged = cc, cc.half_width(u_center, select), True
                n_merged += 1
            else:
                c = pick_side(comps, u_center, select)
                if c is not None:
                    val = {"width": c.width, "depth": c.depth, "perimeter": c.perimeter}[measure]
        else:
            raise ValueError(select)
        if c is None or val is None:
            missing += 1
            samples.append({"z": float(z), "value": None, "n_components": len(comps), "merged": False})
            continue
        samples.append({"z": float(z), "value": float(val), "n_components": len(comps), "merged": merged})
        if best is None or (mode == "max" and val > best[0]) or (mode == "min" and val < best[0]):
            best = (float(val), float(z), c, merged)
    return {
        "value": None if best is None else best[0],
        "z": None if best is None else best[1],
        "component": None if best is None else best[2].as_dict(),
        "merged": False if best is None else best[3],
        "n_merged_slices": n_merged,
        "samples": samples,
        "missing": missing,
        "window": [float(min(lo, hi)), float(max(lo, hi))],
        "step": float(step),
    }


def central_with_chord(mesh: SliceMesh, z: float, u_center: float, min_chord_ratio: float):
    """z 에서 중앙 성분이 있고 중심선 두께(chord) 가 성분 두께의 min_chord_ratio 이상이면 (성분, 비율) 아니면 (None, 비율)."""
    comps = mesh.slice_z(z, merge_mode="central", u_center=u_center)
    c = pick_central(comps, u_center)
    if c is None:
        return None, None
    ratio = c.chord_at_u(u_center) / max(c.depth, 1e-9)
    return (c if ratio >= min_chord_ratio else None), ratio


def find_crotch(mesh: SliceMesh, u_center: float, z_lo: float, z_hi: float, coarse: float = 0.005, fine: float = 0.001,
                min_chord_ratio: float = 0.35):
    """[z_lo, z_hi] 를 아래서 위로 훑어 '골반다운' 중앙 성분이 처음 생기는 높이(가랑이)를 찾는다.

    맞닿은 허벅지는 중심선에서 얇게 겹쳐(chord ≪ 두께) 조건을 못 넘으므로 무릎 근처로 내려가지 않는다.
    반환 (z 또는 None, 진단 dict)
    """
    prev = None
    found = None
    diag = {"min_chord_ratio": min_chord_ratio, "rejected_merged_levels": 0}
    for z in z_range(z_lo, z_hi, coarse, offset=coarse * 0.37):
        c, ratio = central_with_chord(mesh, float(z), u_center, min_chord_ratio)
        if c is not None:
            found = float(z)
            diag["chord_ratio_at_crotch"] = ratio
            break
        if ratio is not None:
            diag["rejected_merged_levels"] += 1
        prev = float(z)
    if found is None:
        return None, diag
    if prev is None:
        return found, diag
    for z in z_range(prev, found, fine, offset=fine * 0.37):
        c, ratio = central_with_chord(mesh, float(z), u_center, min_chord_ratio)
        if c is not None:
            diag["chord_ratio_at_crotch"] = ratio
            return float(z), diag
    return found, diag


def max_perimeter_along_bone(mesh: SliceMesh, head, tail, fractions=None, radius_hint: float = 0.3):
    """본 축에 수직인 단면으로 head→tail 을 훑어 축에 가장 가까운 성분의 최대 둘레·최대 지름을 돌려준다."""
    head = np.asarray(head, dtype=np.float64)
    tail = np.asarray(tail, dtype=np.float64)
    axis = tail - head
    length = float(np.linalg.norm(axis))
    if length <= 1e-9:
        return None
    axis /= length
    helper = np.array([0.0, 0.0, 1.0]) if abs(axis[2]) < 0.9 else np.array([1.0, 0.0, 0.0])
    u = np.cross(axis, helper)
    u /= np.linalg.norm(u)
    v = np.cross(axis, u)
    if fractions is None:
        fractions = np.linspace(0.12, 0.88, 20)
    best = None
    samples = []
    for f in fractions:
        origin = head + axis * (length * float(f))
        comps = mesh.slice(origin, axis, u, v, merge_mode="none")
        comps = [c for c in comps if math.hypot(c.cu, c.cv) <= radius_hint]
        c = pick_nearest(comps, 0.0, 0.0)
        if c is None:
            samples.append({"t": float(f), "perimeter": None})
            continue
        samples.append({"t": float(f), "perimeter": c.perimeter, "width": c.width, "depth": c.depth})
        if best is None or c.perimeter > best[0]:
            best = (c.perimeter, float(f))
    widths = [max(s["width"], s["depth"]) for s in samples if s.get("perimeter") is not None]
    return {"value": None if best is None else best[0], "t": None if best is None else best[1], "samples": samples,
            "bone_length": length, "max_width": (max(widths) if widths else None)}


# ---------------------------------------------------------------------------
# 합성 메시 생성 (자가 검증용, numpy 만 사용)
# ---------------------------------------------------------------------------
def loft_rings(rings, segments: int = 96, cap: bool = True, axis_dir=None):
    """rings: [(z, half_width_u, half_depth_v, cu, cv), ...] 아래→위. 타원 링을 잇는 닫힌 메시.

    axis_dir 가 주어지면 z 는 축 방향 거리로 해석되고 링은 축에 수직으로 놓인다(팔 등).
    반환 (verts (N,3), tris (M,3))
    """
    ang = np.linspace(0.0, 2.0 * math.pi, segments, endpoint=False)
    cos, sin = np.cos(ang), np.sin(ang)
    if axis_dir is None:
        ez = np.array([0.0, 0.0, 1.0])
        eu = np.array([1.0, 0.0, 0.0])
        ev = np.array([0.0, 1.0, 0.0])
        base = np.zeros(3)
    else:
        ez = np.asarray(axis_dir[1], dtype=np.float64)
        ez = ez / np.linalg.norm(ez)
        base = np.asarray(axis_dir[0], dtype=np.float64)
        helper = np.array([0.0, 0.0, 1.0]) if abs(ez[2]) < 0.9 else np.array([1.0, 0.0, 0.0])
        eu = np.cross(ez, helper)
        eu /= np.linalg.norm(eu)
        ev = np.cross(ez, eu)
    verts = []
    for (z, hw, hd, cu, cv) in rings:
        center = base + ez * z + eu * cu + ev * cv
        ring = center[None, :] + (hw * cos)[:, None] * eu[None, :] + (hd * sin)[:, None] * ev[None, :]
        verts.append(ring)
    verts = np.concatenate(verts)
    tris = []
    R = len(rings)
    for r in range(R - 1):
        a0 = r * segments
        b0 = (r + 1) * segments
        for i in range(segments):
            j = (i + 1) % segments
            tris.append((a0 + i, a0 + j, b0 + j))
            tris.append((a0 + i, b0 + j, b0 + i))
    if cap:
        cb = len(verts)
        verts = np.concatenate([verts, (base + ez * rings[0][0] + eu * rings[0][3] + ev * rings[0][4])[None, :]])
        for i in range(segments):
            j = (i + 1) % segments
            tris.append((cb, j, i))
        ct = len(verts)
        last = rings[-1]
        verts = np.concatenate([verts, (base + ez * last[0] + eu * last[3] + ev * last[4])[None, :]])
        t0 = (R - 1) * segments
        for i in range(segments):
            j = (i + 1) % segments
            tris.append((ct, t0 + i, t0 + j))
    return verts, np.asarray(tris, dtype=np.int64)


def sphere_mesh(center, radius: float, segments: int = 48, rings: int = 24):
    center = np.asarray(center, dtype=np.float64)
    ring_list = []
    for k in range(1, rings):
        phi = math.pi * k / rings
        ring_list.append((-radius * math.cos(phi), radius * math.sin(phi), radius * math.sin(phi), 0.0, 0.0))
    v, t = loft_rings(ring_list, segments=segments, cap=True)
    v = v + center
    v[-2] = center + np.array([0.0, 0.0, -radius])
    v[-1] = center + np.array([0.0, 0.0, radius])
    return v, t


def concat_meshes(parts):
    verts, tris, off = [], [], 0
    for v, t in parts:
        verts.append(v)
        tris.append(t + off)
        off += len(v)
    return np.concatenate(verts), np.concatenate(tris)


def synthetic_body_spec(stature: float = 1.80, leg_x: float = 0.110, torso_bottom: float = 0.860):
    """자가 검증용 합성 바디 명세. 모든 치수는 해석적으로 알려져 있다(정답표 포함).

    키 1.80 기준 링 높이는 폴백 비율(견봉 0.818H, C7 0.854H, 대전자 0.53H, 가슴 0.72H, 무릎 0.285H, 발목 0.04H)에
    맞춰 두어 본 없이도 창(window)이 특징을 찾게 한다. 가랑이 0.86 = 고관절 0.954 − 0.21×대퇴(0.441) (실측 비율).
    leg_x < 0.090 이면 허벅지 플래토(반폭 0.090)가 맞닿아 한 성분이 된다('허벅지 맞닿음' 사례).
    """
    H = stature
    s = H / 1.80
    torso = [
        (torso_bottom, 0.190, 0.110), (max(0.900, torso_bottom + 0.02), 0.192, 0.115),
        (0.949, 0.195, 0.120), (0.959, 0.195, 0.120),     # 엉덩이(대전자 0.53H=0.954) 플래토 → 폭 0.39
        (1.000, 0.170, 0.110), (1.080, 0.150, 0.100),
        (1.095, 0.145, 0.100), (1.105, 0.145, 0.100),     # 허리 플래토 → 폭 0.29
        (1.150, 0.160, 0.105), (1.200, 0.165, 0.110),
        (1.291, 0.190, 0.125), (1.301, 0.190, 0.125),     # 가슴(0.72H=1.296) 플래토 → 깊이 0.25
        (1.400, 0.200, 0.110), (1.420, 0.245, 0.100),
        (1.462, 0.250, 0.100), (1.482, 0.250, 0.100),     # 삼각근(견봉 0.818H=1.4724) 플래토 → 폭 0.50
        (1.490, 0.220, 0.090), (1.500, 0.100, 0.070),
        (1.505, 0.070, 0.065),                            # 목 시작
    ]
    neck = [(1.500, 0.070, 0.065), (1.640, 0.070, 0.065)]  # C7(0.854H=1.537) 폭 0.14
    head_center = (0.0, 0.0, 1.700)
    head_radius = 0.100                                    # 정수리 1.80 = H
    leg = [
        (0.000, 0.040, 0.050), (0.050, 0.040, 0.050),
        (0.300, 0.055, 0.060), (0.355, 0.065, 0.070), (0.365, 0.065, 0.070),   # 종아리 플래토 → 0.13
        (0.450, 0.055, 0.060), (0.513, 0.055, 0.060),                         # 무릎(0.285H)
        (0.640, 0.080, 0.085), (0.755, 0.090, 0.095), (0.775, 0.090, 0.095),  # 허벅지 플래토 → 0.18 (가랑이 −0.105~−0.085)
        (torso_bottom - 0.02, 0.085, 0.090), (torso_bottom + 0.03, 0.085, 0.090),   # 골반 속으로 겹침
    ]
    # 팔: 어깨 관절 (±0.16, 0, 1.4424 = 견봉 -3cm) 에서 바깥·아래 30° 로 0.62 m (A포즈). 팔 끝 z≈0.91 → 허벅지 창 위.
    arm_radius = 0.040
    arm_len = 0.620
    arm_angle = math.radians(30.0)
    arm_top = (0.160, 0.0, 1.4424)
    thigh_hw = 0.090
    touching = leg_x < thigh_hw
    spec = {
        "stature": H, "scale": s, "touching_thighs": touching,
        "torso": [(z * s, hw * s, hd * s, 0.0, 0.0) for z, hw, hd in torso],
        "neck": [(z * s, hw * s, hd * s, 0.0, 0.0) for z, hw, hd in neck],
        "head_center": tuple(c * s for c in head_center), "head_radius": head_radius * s,
        "leg": [(z * s, hw * s, hd * s) for z, hw, hd in leg], "leg_x": leg_x * s,
        "arm_radius": arm_radius * s, "arm_len": arm_len * s, "arm_angle": arm_angle,
        "arm_top": tuple(c * s for c in arm_top),
        "truth": {
            "stature": H,
            "shoulder_width": 0.500 * s,
            "waist_width": 0.290 * s,
            "hip_width": 0.390 * s,
            # 맞닿으면 '한쪽' 폭 = 중심선~바깥 가장자리 = leg_x + 반폭
            "thigh_width": ((leg_x + thigh_hw) if touching else 2 * thigh_hw) * s,
            "calf_width": 0.130 * s,
            "neck_width": 0.140 * s,
            "neck_min_width": 0.140 * s,
            "chest_depth": 0.250 * s,
            "crotch_z": torso_bottom * s,
            "forearm_circumference": 2.0 * math.pi * arm_radius * s,
        },
        "bones": {
            "Hips": ((0.0, 0.0, 1.000 * s), (0.0, 0.0, 1.080 * s)),
            "Spine": ((0.0, 0.0, 1.080 * s), (0.0, 0.0, 1.180 * s)),
            "Spine1": ((0.0, 0.0, 1.180 * s), (0.0, 0.0, 1.300 * s)),
            "Spine2": ((0.0, 0.0, 1.300 * s), (0.0, 0.0, 1.537 * s)),
            "Neck": ((0.0, 0.0, 1.537 * s), (0.0, 0.0, 1.620 * s)),
            "Head": ((0.0, 0.0, 1.620 * s), (0.0, 0.0, 1.800 * s)),
        },
    }
    for side, sx in (("Left", 1.0), ("Right", -1.0)):
        ax, ay, az = spec["arm_top"]
        dx = math.sin(arm_angle) * sx
        dz = -math.cos(arm_angle)
        elbow = (ax * sx + dx * arm_len * 0.5, ay, az + dz * arm_len * 0.5)
        wrist = (ax * sx + dx * arm_len * 0.95, ay, az + dz * arm_len * 0.95)
        spec["bones"][f"{side}Shoulder"] = ((0.03 * s * sx, 0.0, 1.50 * s), (ax * sx, ay, az))
        spec["bones"][f"{side}Arm"] = ((ax * sx, ay, az), elbow)
        spec["bones"][f"{side}ForeArm"] = (elbow, wrist)
        spec["bones"][f"{side}Hand"] = (wrist, (ax * sx + dx * arm_len, ay, az + dz * arm_len))
        spec["bones"][f"{side}UpLeg"] = ((leg_x * s * sx, 0.0, 0.954 * s), (leg_x * s * sx, 0.0, 0.513 * s))
        spec["bones"][f"{side}Leg"] = ((leg_x * s * sx, 0.0, 0.513 * s), (leg_x * s * sx, 0.0, 0.070 * s))
        spec["bones"][f"{side}Foot"] = ((leg_x * s * sx, 0.0, 0.070 * s), (leg_x * s * sx, -0.10 * s, 0.02 * s))
        spec["bones"][f"{side}ToeBase"] = ((leg_x * s * sx, -0.10 * s, 0.02 * s), (leg_x * s * sx, -0.16 * s, 0.01 * s))
    return spec


def build_synthetic_body(spec, segments: int = 96, return_parts: bool = False):
    """명세로부터 (verts, tris) 를 만든다. 부위는 서로 겹치는 별도 아일랜드다.

    return_parts=True 면 (verts, tris, parts) 로 parts=[(이름, 정점 시작, 정점 끝)] 을 함께 돌려준다
    (자가 검증 리그의 정점 그룹용: 팔 → LeftArm/RightArm, 나머지 → Hips).
    """
    parts = []
    names = []
    parts.append(loft_rings(spec["torso"], segments)); names.append("torso")
    parts.append(loft_rings(spec["neck"], segments)); names.append("neck")
    parts.append(sphere_mesh(spec["head_center"], spec["head_radius"], segments, max(12, segments // 2))); names.append("head")
    for sx, nm in ((1.0, "leg_left"), (-1.0, "leg_right")):
        rings = [(z, hw, hd, spec["leg_x"] * sx, 0.0) for z, hw, hd in spec["leg"]]
        parts.append(loft_rings(rings, segments)); names.append(nm)
    ax, ay, az = spec["arm_top"]
    r = spec["arm_radius"]
    for sx, nm in ((1.0, "arm_left"), (-1.0, "arm_right")):
        direction = (math.sin(spec["arm_angle"]) * sx, 0.0, -math.cos(spec["arm_angle"]))
        rings = [(-0.03, r, r, 0.0, 0.0), (spec["arm_len"], r, r, 0.0, 0.0)]
        parts.append(loft_rings(rings, segments, axis_dir=((ax * sx, ay, az), direction))); names.append(nm)
    verts, tris = concat_meshes(parts)
    if not return_parts:
        return verts, tris
    ranges = []
    off = 0
    for nm, (v, _) in zip(names, parts):
        ranges.append((nm, off, off + len(v)))
        off += len(v)
    return verts, tris, ranges


def split_vertices_per_triangle(verts, tris):
    """모든 삼각형이 자기만의 정점을 갖도록 복제한다 (GLB 플랫 노멀/UV 심 상황 재현, 용접 테스트용)."""
    v = verts[tris.reshape(-1)]
    t = np.arange(len(v), dtype=np.int64).reshape(-1, 3)
    return v, t
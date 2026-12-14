"""
generate_superjet.py
====================
Procedural photoreal mockup of a 10-passenger super-midsize "Superjet" concept
for Blender 4.2+ (tested on 4.5 LTS). Models, shades, lights and renders the
aircraft in one headless run, and saves an editable .blend first.

    blender --background --python generate_superjet.py                 # 1920x1080, 256 spp
    blender --background --python generate_superjet.py -- --preview    # 1280x720,  32 spp
    blender --background --python generate_superjet.py -- --final      # 3840x2160, 512 spp

Other flags (after the "--"):
    --samples N          override sample count
    --res WxH            override resolution, e.g. --res 2560x1440
    --cameras 1,4        render only these cameras (1-4)
    --outdir PATH        where renders/ and the .blend go (default: current dir)
    --no-render          build + save the .blend only
    --cpu                force CPU even when a GPU is present

Conventions
-----------
* Units are metres. Fuselage station s runs 0 (nose tip) -> 22.5 (tail).
  World X = s - 11.25, so the nose points to -X, +Y is the aircraft's right,
  +Z is up and the ground plane is Z = 0.
* Every surface is built in world space with the object origin at (0,0,0),
  so the livery shader can use Object coordinates as real metres.
* Aerodynamic surfaces: lofted bmesh/pydata cages + Subdivision Surface.
  Mechanical parts: Bevel modifier + angle-based smooth shading.
"""

import bisect
import math
import os
import sys
import time

import bpy  # noqa: E402  (import before bmesh for the pip bpy module)
import bmesh
from mathutils import Vector

# =============================================================================
# 0. CONFIGURATION
# =============================================================================

L_FUS = 22.5                    # overall length (m)
X0 = -L_FUS / 2.0               # world X of the nose tip
R_CAB = 1.30                    # cabin radius -> 2.6 m fuselage diameter
Z_CL = 2.20                     # cabin centreline height above ground

RING_N = 64                     # fuselage verts around
AIRFOIL_N = 22                  # airfoil points per surface

# ---- livery split line: (station s, Z of the red/black split) --------------
# Red sits above the line. It swoops down to the chin at the nose and climbs
# over the tail cone into the (red) fin. Editable later in the shader's
# "Livery Split" Float Curve node.
LIVERY_SPLIT = [
    (0.0, 1.55), (1.6, 1.62), (3.4, 1.80), (5.5, 1.98), (9.0, 2.06),
    (13.0, 2.12), (15.6, 2.42), (17.6, 2.95), (19.4, 3.28), (20.6, 3.40), (22.5, 3.55),
]
LIVERY_Z_RANGE = (0.5, 4.5)
PINSTRIPE_HALF = 0.014          # half-width of the chrome accent stripe (m)

# ---- colours (sRGB hex, converted to linear) -------------------------------
HEX_RED = "#A00C09"             # between #8B0000 and #B80F0A
HEX_BLACK = "#0D0D0F"


def sx(s):
    """Fuselage station -> world X."""
    return s + X0


# =============================================================================
# 1. SMALL UTILITIES
# =============================================================================

def hex_lin(h, alpha=1.0):
    h = h.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255.0
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return (*out, alpha)


def pchip(points):
    """Monotone cubic interpolant through [(x, y), ...] (no overshoot)."""
    xs = [p[0] for p in points]
    ys = [p[1] for p in points]
    n = len(xs)
    h = [xs[i + 1] - xs[i] for i in range(n - 1)]
    d = [(ys[i + 1] - ys[i]) / h[i] for i in range(n - 1)]
    m = [0.0] * n
    m[0], m[-1] = d[0], d[-1]
    for i in range(1, n - 1):
        if d[i - 1] * d[i] <= 0.0:
            m[i] = 0.0
        else:
            w1, w2 = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]
            m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])

    def f(x):
        if x <= xs[0]:
            return ys[0]
        if x >= xs[-1]:
            return ys[-1]
        i = min(bisect.bisect_right(xs, x) - 1, n - 2)
        t = (x - xs[i]) / h[i]
        t2, t3 = t * t, t * t * t
        return ((2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h[i] * m[i]
                + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h[i] * m[i + 1])
    return f


def lerp(a, b, t):
    return a + (b - a) * t


def set_input(node, names, value):
    """Set the first matching socket (Principled names changed across 4.x)."""
    if isinstance(names, str):
        names = (names,)
    for n in names:
        sock = node.inputs.get(n)
        if sock is not None:
            sock.default_value = value
            return sock
    return None


def get_input(node, names):
    if isinstance(names, str):
        names = (names,)
    for n in names:
        sock = node.inputs.get(n)
        if sock is not None:
            return sock
    raise KeyError(names)


# =============================================================================
# 2. MESH BUILDING
# =============================================================================

class MeshBuilder:
    """Accumulates verts/faces/material indices/creases, then makes an object."""

    def __init__(self):
        self.v, self.f, self.m, self.crease = [], [], [], []

    def add(self, verts, faces, mats, creases=()):
        off = len(self.v)
        self.v.extend(Vector(p) for p in verts)
        self.f.extend(tuple(i + off for i in fc) for fc in faces)
        self.m.extend(mats)
        self.crease.extend((a + off, b + off) for a, b in creases)

    def add_mirrored_y(self, verts, faces, mats, creases=()):
        """Add geometry and its mirror image across the XZ plane."""
        self.add(verts, faces, mats, creases)
        mv = [Vector((p[0], -p[1], p[2])) for p in verts]
        mf = [tuple(reversed(fc)) for fc in faces]
        self.add(mv, mf, mats, creases)

    def build(self, name, materials, collection, smooth=True):
        me = bpy.data.meshes.new(name)
        me.from_pydata([tuple(p) for p in self.v], [], self.f)
        me.polygons.foreach_set("material_index", self.m)
        for mat in materials:
            me.materials.append(mat)
        # bmesh pass: consistent outward normals
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me)
        bm.free()
        me.validate(clean_customdata=False)
        if smooth:
            me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
        if self.crease:
            set_edge_creases(me, self.crease)
        me.update()
        obj = bpy.data.objects.new(name, me)
        collection.objects.link(obj)
        return obj


def set_edge_creases(me, pairs, value=1.0):
    lookup = {tuple(sorted(e.vertices)): e.index for e in me.edges}
    idx = [lookup[tuple(sorted(p))] for p in pairs if tuple(sorted(p)) in lookup]
    if not idx:
        return
    attr = me.attributes.get("crease_edge")
    if attr is None:
        attr = me.attributes.new("crease_edge", "FLOAT", "EDGE")
    for i in idx:
        attr.data[i].value = value


def loft(rings, close_ring=True, wrap=False, cap_start=None, cap_end=None):
    """Skin a list of equal-length vertex rings.

    cap_* : None | 'ngon' | ('pole', point)
    Returns verts, faces, tags (tag = (ring_segment, column) or ('cap', end)).
    """
    n = len(rings[0])
    verts = [p for r in rings for p in r]
    faces, tags = [], []
    cols = n if close_ring else n - 1
    nr = len(rings)
    segs = nr if wrap else nr - 1
    for i in range(segs):
        i2 = (i + 1) % nr
        for j in range(cols):
            j2 = (j + 1) % n
            faces.append((i * n + j, i * n + j2, i2 * n + j2, i2 * n + j))
            tags.append((i, j))

    def cap(ring_i, spec, which):
        base = ring_i * n
        if spec == "ngon":
            faces.append(tuple(base + j for j in range(n)))
            tags.append(("cap", which))
        elif isinstance(spec, tuple) and spec[0] == "pole":
            verts.append(Vector(spec[1]))
            p = len(verts) - 1
            for j in range(cols):
                faces.append((base + j, base + (j + 1) % n, p))
                tags.append(("cap", which))

    if cap_start and not wrap:
        cap(0, cap_start, 0)
    if cap_end and not wrap:
        cap(nr - 1, cap_end, 1)
    return verts, faces, tags


def revolve(profile, origin, axis, segs=48, closed_profile=False, rscale=(1.0, 1.0)):
    """Surface of revolution. profile = [(a, r), ...] with a along `axis`.
    Profile end points with r == 0 become poles. rscale squashes the section."""
    origin, axis = Vector(origin), Vector(axis).normalized()
    helper = Vector((0, 0, 1)) if abs(axis.z) < 0.9 else Vector((1, 0, 0))
    u = axis.cross(helper).normalized()
    v = axis.cross(u).normalized()
    pts = list(profile)
    cap_s = cap_e = None
    if not closed_profile and pts[0][1] < 1e-6:
        cap_s = ("pole", origin + axis * pts[0][0])
        pts = pts[1:]
    if not closed_profile and pts[-1][1] < 1e-6:
        cap_e = ("pole", origin + axis * pts[-1][0])
        pts = pts[:-1]
    rings = []
    for a, r in pts:
        ring = []
        for k in range(segs):
            ph = 2 * math.pi * k / segs
            ring.append(origin + axis * a
                        + u * (r * rscale[0] * math.cos(ph))
                        + v * (r * rscale[1] * math.sin(ph)))
        rings.append(ring)
    return loft(rings, close_ring=True, wrap=closed_profile,
                cap_start=cap_s, cap_end=cap_e)


def rod(mb, p0, p1, r, mat, segs=20):
    p0, p1 = Vector(p0), Vector(p1)
    d = p1 - p0
    ln = d.length
    v, f, t = revolve([(0, 0), (0, r), (ln, r), (ln, 0)], p0, d, segs)
    mb.add(v, f, [mat] * len(f))


def box(mb, center, size, mat, rot_z=0.0):
    c = Vector(center)
    hx, hy, hz = (s / 2 for s in size)
    cz, sz = math.cos(rot_z), math.sin(rot_z)
    pts = []
    for (x, y, z) in [(-1, -1, -1), (1, -1, -1), (1, 1, -1), (-1, 1, -1),
                      (-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)]:
        px, py = x * hx, y * hy
        pts.append(c + Vector((px * cz - py * sz, px * sz + py * cz, z * hz)))
    faces = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4),
             (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    mb.add(pts, faces, [mat] * 6)


def add_subsurf(obj, render=2, viewport=1):
    m = obj.modifiers.new("Subdivision", "SUBSURF")
    m.levels, m.render_levels = viewport, render
    m.quality = 3
    return m


def add_bevel(obj, width=0.006, segments=3, angle=30.0):
    m = obj.modifiers.new("Bevel", "BEVEL")
    m.width, m.segments = width, segments
    m.limit_method = "ANGLE"
    m.angle_limit = math.radians(angle)
    m.harden_normals = False
    return m


def auto_smooth(obj, angle=35.0):
    """'Shade Auto Smooth' for 4.1+ (sharp-by-angle), with a <=4.0 fallback."""
    me = obj.data
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    if hasattr(me, "set_sharp_from_angle"):
        me.set_sharp_from_angle(angle=math.radians(angle))
    elif hasattr(me, "use_auto_smooth"):
        me.use_auto_smooth = True
        me.auto_smooth_angle = math.radians(angle)


# =============================================================================
# 3. FUSELAGE GEOMETRY (shared by everything that sits on the skin)
# =============================================================================

TOP = pchip([(0.0, 1.96), (0.04, 2.06), (0.14, 2.15), (0.5, 2.31), (1.0, 2.46),
             (1.7, 2.62), (2.3, 2.79), (3.0, 3.18), (3.7, 3.42), (4.4, 3.495),
             (4.8, 3.50), (14.6, 3.50), (16.5, 3.46), (18.5, 3.38), (20.5, 3.26),
             (21.8, 3.16), (22.5, 3.08)])
BOT = pchip([(0.0, 1.96), (0.04, 1.86), (0.14, 1.78), (0.5, 1.62), (1.0, 1.43),
             (1.7, 1.23), (2.5, 1.06), (3.5, 0.95), (4.4, 0.905), (4.8, 0.90),
             (14.2, 0.90), (15.5, 0.98), (17.0, 1.30), (18.5, 1.70), (20.0, 2.12),
             (21.5, 2.50), (22.5, 2.70)])
HW = pchip([(0.0, 0.0), (0.04, 0.13), (0.14, 0.25), (0.5, 0.50), (1.0, 0.70),
            (1.7, 0.90), (2.5, 1.07), (3.5, 1.22), (4.4, 1.29), (4.8, 1.30),
            (14.6, 1.30), (16.0, 1.24), (17.5, 1.08), (19.0, 0.85), (20.5, 0.60),
            (21.8, 0.38), (22.5, 0.26)])


# dorsal spine: a narrow ridge on the crown that grows into the fin root
RIDGE = pchip([(13.4, 0.0), (14.4, 0.015), (15.4, 0.07), (16.2, 0.16), (16.9, 0.29),
               (17.5, 0.45), (18.2, 0.66), (19.0, 0.62), (20.0, 0.33), (20.8, 0.0)])
RIDGE_SIGMA = math.radians(8.5)


def fus_section(s):
    t, b, w = TOP(s), BOT(s), HW(s)
    return (t + b) / 2.0, (t - b) / 2.0, w          # zc, half-height, half-width


def fus_point(s, theta, scale=1.0):
    """Skin point; theta = 0 on top, +90deg on the right (+Y) side."""
    zc, hh, w = fus_section(s)
    tw = math.atan2(math.sin(theta), math.cos(theta))
    ridge = RIDGE(s) * math.exp(-(tw / RIDGE_SIGMA) ** 2) if 13.4 < s < 20.8 else 0.0
    return Vector((sx(s), w * scale * math.sin(theta),
                   zc + (hh * math.cos(theta) + ridge) * scale))


def fus_normal(s, theta):
    e = 1e-3
    ds = fus_point(s + e, theta) - fus_point(s - e, theta)
    dt = fus_point(s, theta + e) - fus_point(s, theta - e)
    n = dt.cross(ds).normalized()
    out = Vector((0, math.sin(theta), math.cos(theta)))
    return n if n.dot(out) > 0 else -n


def theta_for_z(s, z, side=1):
    zc, hh, _ = fus_section(s)
    c = max(-1.0, min(1.0, (z - zc) / hh))
    return side * math.acos(c)


def skin_sz(s, z, side, offset):
    """Point `offset` metres proud of the skin at station s, height z."""
    th = theta_for_z(s, z, side)
    return fus_point(s, th) + fus_normal(s, th) * offset


def skin_st(s, th, offset):
    return fus_point(s, th) + fus_normal(s, th) * offset


# =============================================================================
# 4. LIFTING-SURFACE GEOMETRY
# =============================================================================

def airfoil(tc, camber=0.0, n=AIRFOIL_N):
    """Closed loop TE(upper) -> LE -> TE(lower) in chord units.
    NACA-style thickness with an aft-loaded, flat-topped (supercritical-like)
    camber line. Returns [(x, y, is_upper)]."""
    xs = [0.5 * (1 - math.cos(math.pi * k / (n - 1))) for k in range(n)]

    def yt(x):
        return 5 * tc * (0.2969 * math.sqrt(x) - 0.1260 * x - 0.3516 * x ** 2
                         + 0.2843 * x ** 3 - 0.1015 * x ** 4)

    def yc(x):
        return camber * 4.0 * x * (1 - x) * (0.35 + 0.95 * x)

    loop = []
    for x in reversed(xs):                                       # upper, TE->LE
        loop.append((x, yc(x) + yt(x) * (1 - 0.10 * math.sin(math.pi * x)), True))
    for x in xs[1:]:                                             # lower, LE->TE
        loop.append((x, yc(x) - yt(x) * (1 + 0.06 * math.sin(math.pi * x)), False))
    return loop


def lifting_surface(stations, mat_fn, le_frac=0.055, tip_cap=True, root_cap=True):
    """stations: list of dict(le=Vector, chord, up=Vector, tc, camber, span=float)
    mat_fn(station_index, xm, is_upper, is_le) -> material index.
    Returns verts, faces, mats, creases (sharp trailing edge)."""
    rings, foils = [], []
    for st in stations:
        foil = airfoil(st["tc"], st.get("camber", 0.0))
        foils.append(foil)
        X = Vector((1, 0, 0))
        ring = [st["le"] + X * (x * st["chord"]) + st["up"] * (y * st["chord"])
                for x, y, _ in foil]
        rings.append(ring)
    if tip_cap:  # flattened closing ring so the tip rounds off cleanly
        last = stations[-1]
        cen = last["le"] + Vector((0.45 * last["chord"], 0, 0))
        span_dir = last.get("span_dir", Vector((0, 1, 0)))
        up = last["up"]
        rings.append([cen + (p - cen) * 0.92 - up * ((p - cen).dot(up) * 0.62)
                      + span_dir * 0.025 for p in rings[-1]])
    verts, faces, tags = loft(rings, close_ring=True,
                              cap_start="ngon" if root_cap else None,
                              cap_end="ngon" if tip_cap else None)
    foil = foils[0]
    m_cnt = len(foil)
    mats = []
    for tag in tags:
        if tag[0] == "cap":
            mats.append(mat_fn(0 if tag[1] == 0 else len(stations) - 1, 0.5, True, False))
            continue
        i, j = tag
        j2 = (j + 1) % m_cnt
        xm = 0.5 * (foil[j][0] + foil[j2][0])
        upper = foil[j][2] and (foil[j2][2] or foil[j2][0] < 1e-6)
        is_le = foil[j][0] < le_frac and foil[j2][0] < le_frac
        mats.append(mat_fn(min(i, len(stations) - 1), xm, upper, is_le))
    creases = []
    for i in range(len(rings) - 1):
        creases.append((i * m_cnt, (i + 1) * m_cnt))
        creases.append((i * m_cnt + m_cnt - 1, (i + 1) * m_cnt + m_cnt - 1))
    return verts, faces, mats, creases


# ---- main wing planform ------------------------------------------------------
WING = dict(
    le_root_s=9.6, te_root_s=14.0, yehudi_y=3.3, main_tip_y=9.75,
    tip_te_s=16.58, le_sweep=30.0, dihedral=3.0, z_root=Z_CL - 0.85,
    arc_r=0.55, cant=75.0, winglet_len=1.15, winglet_sweep=38.0,
)


def wing_station(l):
    """Station along the wing path (arc length l from the root, right side)."""
    W = WING
    dih = math.radians(W["dihedral"])
    lm = W["main_tip_y"] / math.cos(dih)
    arc = W["arc_r"] * math.radians(W["cant"])
    tan_le = math.tan(math.radians(W["le_sweep"]))
    if l <= lm:
        ang = dih
        y, z = l * math.cos(dih), W["z_root"] + l * math.sin(dih)
        le_s = W["le_root_s"] + tan_le * y
        if y <= W["yehudi_y"]:
            te_s = W["te_root_s"]
        else:
            k = (y - W["yehudi_y"]) / (W["main_tip_y"] - W["yehudi_y"])
            te_s = lerp(W["te_root_s"], W["tip_te_s"], k)
        chord = te_s - le_s
        tc = 0.13 if y < W["yehudi_y"] else lerp(0.13, 0.095, (y - W["yehudi_y"]) / (W["main_tip_y"] - W["yehudi_y"]))
        camber = 0.022
    else:
        y0, z0 = W["main_tip_y"], W["z_root"] + lm * math.sin(dih)
        le0 = W["le_root_s"] + tan_le * W["main_tip_y"]
        c0 = W["tip_te_s"] - le0
        tan_w = math.tan(math.radians(W["winglet_sweep"]))
        if l <= lm + arc:
            a = (l - lm) / W["arc_r"]
            ang = dih + a
            cx, cz = y0 - W["arc_r"] * math.sin(dih), z0 + W["arc_r"] * math.cos(dih)
            y, z = cx + W["arc_r"] * math.sin(ang), cz - W["arc_r"] * math.cos(ang)
            chord = lerp(c0, 1.0, (l - lm) / arc)
        else:
            ang = dih + math.radians(W["cant"])
            ae = ang
            cx, cz = y0 - W["arc_r"] * math.sin(dih), z0 + W["arc_r"] * math.cos(dih)
            ye, ze = cx + W["arc_r"] * math.sin(ae), cz - W["arc_r"] * math.cos(ae)
            d = l - lm - arc
            y, z = ye + d * math.cos(ae), ze + d * math.sin(ae)
            chord = lerp(1.0, 0.45, d / W["winglet_len"])
        le_s = le0 + tan_w * (l - lm)
        tc, camber = 0.085, 0.012
    up = Vector((0, -math.sin(ang), math.cos(ang)))
    span_dir = Vector((0, math.cos(ang), math.sin(ang)))
    return dict(le=Vector((sx(le_s), y, z)), chord=chord, up=up, tc=tc,
                camber=camber, span_dir=span_dir, y=y, z=z, le_s=le_s)


def wing_lengths():
    W = WING
    dih = math.radians(W["dihedral"])
    lm = W["main_tip_y"] / math.cos(dih)
    arc = W["arc_r"] * math.radians(W["cant"])
    main = [0.0, 0.6, 1.2, 1.8, 2.4, 2.9, 3.3, 3.7, 4.5, 5.4, 6.3, 7.2, 8.0, 8.7, 9.2, 9.55]
    main = [y / math.cos(dih) for y in main] + [lm]
    arcs = [lm + arc * k for k in (0.25, 0.5, 0.75, 1.0)]
    wl = [lm + arc + W["winglet_len"] * k for k in (0.35, 0.7, 1.0)]
    return main + arcs + wl, lm


# =============================================================================
# 5. BUILDERS
# =============================================================================

def build_fuselage(M, col):
    """Lofted fuselage (with integrated dorsal spine) + belly/wing-root fairing."""
    # ---- main skin
    stations = [4.8 * (k / 22.0) ** 1.75 for k in range(1, 23)]          # nose
    stations += [5.3 + 0.5 * k for k in range(19)]                          # cabin
    stations += [14.6 + (22.5 - 14.6) * k / 18 for k in range(1, 19)]      # tail
    rings = []
    for s in stations:
        rings.append([fus_point(s, 2 * math.pi * j / RING_N) for j in range(RING_N)])
    n_outer = len(rings)
    # APU exhaust: lip -> inner tube
    rings.append([fus_point(22.47, 2 * math.pi * j / RING_N, 0.78) for j in range(RING_N)])
    rings.append([fus_point(22.20, 2 * math.pi * j / RING_N, 0.78) for j in range(RING_N)])
    tip = Vector((sx(0.0), 0.0, TOP(0.0)))
    v, f, tags = loft(rings, cap_start=("pole", tip), cap_end="ngon")
    mats = []
    for t in tags:
        if t[0] == "cap":
            mats.append(0 if t[1] == 0 else 2)
        else:
            mats.append(1 if t[0] >= n_outer - 1 else 0)
    mb = MeshBuilder()
    mb.add(v, f, mats)
    fus = mb.build("Fuselage", [M["livery"], M["titanium_hot"], M["interior"]], col)
    add_subsurf(fus, 2, 1)

    # ---- belly / wing-root fairing (follows the fuselage underside)
    s0, s1 = 7.4, 16.0
    rings = []
    for k in range(25):
        u = k / 24
        s = lerp(s0, s1, u)
        e = math.sin(math.pi * u) ** 0.6
        zc = BOT(s) + 0.70
        w = 0.80 + 0.72 * e ** 0.8
        a, b = 0.45, 0.55 + 0.27 * e
        ring = []
        for j in range(RING_N):
            th = 2 * math.pi * j / RING_N
            hh = (a + b) / 2 + (a - b) / 2 * math.cos(th)
            ring.append(Vector((sx(s), w * math.sin(th), zc + hh * math.cos(th))))
        rings.append(ring)
    v, f, _ = loft(rings, cap_start="ngon", cap_end="ngon")
    mb = MeshBuilder()
    mb.add(v, f, [0] * len(f))
    fair = mb.build("Belly_Fairing", [M["livery"]], col)
    add_subsurf(fair, 2, 1)

    return fus


def _patch(param_fn, nu, nv, offset_fn):
    """Grid patch over param (u,v) in [0,1]^2; param_fn -> surface point fn."""
    verts, faces = [], []
    for i in range(nu + 1):
        for j in range(nv + 1):
            verts.append(param_fn(i / nu, j / nv, offset_fn(i / nu, j / nv)))
    for i in range(nu):
        for j in range(nv):
            a = i * (nv + 1) + j
            faces.append((a, a + nv + 1, a + nv + 2, a + 1))
    return verts, faces


def _oval(sc, zc, a, b, side, rho0, rho1, off_fn, segs=40, rings=3, pole=False):
    """Elliptical disc/ring conformed to the skin in (s, z) space."""
    rr = [lerp(rho0, rho1, k / rings) for k in range(rings + 1)]
    if pole:
        rr = [r for r in rr if r > 1e-6]
    ring_pts = []
    for rho in rr:
        pts = []
        for k in range(segs):
            ph = 2 * math.pi * k / segs
            s = sc + a * rho * math.cos(ph)
            z = zc + b * rho * math.sin(ph)
            pts.append(skin_sz(s, z, side, off_fn(rho)))
        ring_pts.append(pts)
    cap = None
    if pole:
        cap = ("pole", skin_sz(sc, zc, side, off_fn(0.0)))
        ring_pts = list(reversed(ring_pts))
    return loft(ring_pts, cap_end=cap)


def build_glazing(M, col):
    """7 recessed oval cabin windows per side + 6-pane wrap-around windshield."""
    glass, backing, frames = MeshBuilder(), MeshBuilder(), MeshBuilder()
    a, b, zc = 0.255, 0.195, Z_CL + 0.28
    for side in (1, -1):
        for k in range(7):
            sc = 5.75 + 1.12 * k
            v, f, _ = _oval(sc, zc, a, b, side, 0.0, 1.0, lambda r: 0.004, rings=3, pole=True)
            backing.add(v, f, [0] * len(f))
            v, f, _ = _oval(sc, zc, a, b, side, 0.0, 0.985,
                            lambda r: 0.0085 + 0.004 * (1 - r * r), rings=4, pole=True)
            glass.add(v, f, [0] * len(f))
            # raised chrome bezel: inner lip sits above the glass -> reads as recessed
            prof = [(0.97, 0.006), (1.0, 0.016), (1.06, 0.019), (1.14, 0.014), (1.22, 0.002)]
            rings = []
            for rho, off in prof:
                pts = []
                for q in range(40):
                    ph = 2 * math.pi * q / 40
                    pts.append(skin_sz(sc + a * rho * math.cos(ph), zc + b * rho * math.sin(ph), side, off))
                rings.append(pts)
            v, f, _ = loft(rings)
            frames.add(v, f, [0] * len(f))

    # ---- windshield: centre panes in (s, theta), side panes in (s, z)
    def st_param(c):
        (s00, t00), (s10, t10), (s11, t11), (s01, t01) = c
        def fn(u, v, off):
            s = lerp(lerp(s00, s10, u), lerp(s01, s11, u), v)
            t = lerp(lerp(t00, t10, u), lerp(t01, t11, u), v)
            return skin_st(s, math.radians(t), off)
        return fn

    def sz_param(c, side):
        (s00, z00), (s10, z10), (s11, z11), (s01, z01) = c
        def fn(u, v, off):
            s = lerp(lerp(s00, s10, u), lerp(s01, s11, u), v)
            z = lerp(lerp(z00, z10, u), lerp(z01, z11, u), v)
            return skin_sz(s, z, side, off)
        return fn

    def grow(c, ds, dv):
        cs = sum(p[0] for p in c) / 4
        cv = sum(p[1] for p in c) / 4
        return [(p[0] + math.copysign(ds, p[0] - cs), p[1] + math.copysign(dv, p[1] - cv)) for p in c]

    panes = []
    for side in (1, -1):
        sg = side
        # centre windscreen: (s, theta deg) corners: bottom-inner, bottom-outer, top-outer, top-inner
        c = [(2.36, 1.2 * sg), (2.60, 29.0 * sg), (3.50, 29.0 * sg), (3.28, 1.2 * sg)]
        panes.append(("st", c, side))
        # side windscreen (s, z)
        c = [(2.70, 2.73), (3.42, 2.66), (3.88, 3.10), (3.62, 3.22)]
        panes.append(("sz", c, side))
        # aft side window (s, z)
        c = [(3.58, 2.66), (4.50, 2.64), (4.55, 3.02), (4.02, 3.10)]
        panes.append(("sz", c, side))

    for kind, c, side in panes:
        if kind == "st":
            fn_g = st_param(c)
            fn_b = st_param(grow(c, 0.045, 2.4))
        else:
            fn_g = sz_param(c, side)
            fn_b = sz_param(grow(c, 0.045, 0.045), side)
        v, f = _patch(fn_b, 10, 10, lambda u, v: 0.005)
        backing.add(v, f, [1] * len(f))
        v, f = _patch(fn_g, 10, 10, lambda u, v: 0.011 + 0.006 * math.sin(math.pi * u) * math.sin(math.pi * v))
        glass.add(v, f, [0] * len(f))

    g = glass.build("Glass_Cabin_Cockpit", [M["glass"]], col)
    bk = backing.build("Glass_Backing_Frames", [M["glass_backing"], M["black"]], col)
    fr = frames.build("Window_Bezels", [M["chrome"]], col)
    add_bevel(fr, 0.002, 2, 40)
    auto_smooth(fr, 50)
    return g, bk, fr


def build_wings(M, col):
    """Swept supercritical wing, blended winglets, flap-track fairings."""
    ls, lm = wing_lengths()
    sts = [wing_station(l) for l in ls]
    n_main = sum(1 for l in ls if l <= lm + 1e-6)

    def mat_fn(i, xm, upper, is_le):
        if is_le:
            return 2
        if i >= n_main - 1:          # winglet: crimson both faces
            return 0
        return 0 if upper else 1

    v, f, m, c = lifting_surface(sts, mat_fn, root_cap=True, tip_cap=True)
    mb = MeshBuilder()
    mb.add_mirrored_y(v, f, m, c)
    wing = mb.build("Wing", [M["red"], M["black"], M["titanium"]], col)
    add_subsurf(wing, 2, 1)

    # flap track fairings (canoes) under the wing
    pods = MeshBuilder()
    for y in (3.9, 6.0, 8.0):
        st = wing_station(y / math.cos(math.radians(WING["dihedral"])))
        start = st["le_s"] + 0.52 * st["chord"]
        length = 0.48 * st["chord"] + 0.32
        r = 0.075 + 0.012 * st["chord"]
        z = st["z"] - st["tc"] * st["chord"] * 0.40
        prof = [(0, 0), (0.08 * length, 0.55 * r), (0.3 * length, r), (0.65 * length, 0.92 * r),
                (0.92 * length, 0.4 * r), (length, 0)]
        v, f, _ = revolve(prof, (sx(start), y, z), (1, 0, 0), 20, rscale=(0.85, 1.35))
        pods.add_mirrored_y(v, f, [0] * len(f))
    pod = pods.build("Flap_Track_Fairings", [M["black"]], col)
    add_subsurf(pod, 2, 1)
    return wing


def build_tail(M, col):
    """Swept T-tail: vertical fin, horizontal stabiliser, bullet fairing."""
    # vertical fin
    sts = []
    H, z0 = 3.2, 2.9
    for l in (0.0, 0.4, 0.9, 1.5, 2.1, 2.6, 3.0, H):
        le_s = 17.0 + math.tan(math.radians(40)) * l
        chord = lerp(4.2, 2.1, l / H)
        sts.append(dict(le=Vector((sx(le_s), 0, z0 + l)), chord=chord, up=Vector((0, -1, 0)),
                        tc=lerp(0.11, 0.10, l / H), span_dir=Vector((0, 0, 1))))
    v, f, m, c = lifting_surface(sts, lambda i, xm, up, le: 1 if le else 0, le_frac=0.05)
    mb = MeshBuilder()
    mb.add(v, f, m, c)
    fin = mb.build("Vertical_Stabilizer", [M["red"], M["titanium"]], col)
    add_subsurf(fin, 2, 1)

    # horizontal stabiliser (T-tail, slight anhedral)
    sts = []
    z_st = z0 + H + 0.06
    anh = math.radians(-2.0)
    for l in (0.0, 0.45, 1.0, 1.7, 2.4, 3.0, 3.4):
        le_s = 19.6 + math.tan(math.radians(30)) * l
        sts.append(dict(le=Vector((sx(le_s), l, z_st + l * math.tan(anh))),
                        chord=lerp(1.9, 0.85, l / 3.4),
                        up=Vector((0, -math.sin(anh), math.cos(anh))),
                        tc=0.10, camber=-0.006, span_dir=Vector((0, 1, 0))))
    v, f, m, c = lifting_surface(sts, lambda i, xm, up, le: 2 if le else (0 if up else 1))
    mb = MeshBuilder()
    mb.add_mirrored_y(v, f, m, c)
    hs = mb.build("Horizontal_Stabilizer", [M["red"], M["black"], M["titanium"]], col)
    add_subsurf(hs, 2, 1)

    # bullet / acorn fairing at the fin-stab junction
    prof = [(0, 0), (0.12, 0.09), (0.45, 0.17), (1.0, 0.215), (2.0, 0.21), (2.55, 0.13), (2.85, 0)]
    v, f, _ = revolve(prof, (sx(19.45), 0, z_st + 0.05), (1, 0, 0), 32)
    mb = MeshBuilder()
    mb.add(v, f, [0] * len(f))
    bul = mb.build("Tail_Bullet_Fairing", [M["red"]], col)
    add_subsurf(bul, 2, 1)
    return fin


ENGINE = dict(s_front=15.8, y=2.25, z=Z_CL + 0.58)


def build_engines(M, col):
    """Twin rear-mounted high-bypass turbofans with pylons."""
    E = ENGINE
    nac, lips, core, plug, spin, blades, dark, pyl = (MeshBuilder() for _ in range(8))
    # nacelle shell: closed profile (x from intake lip, radius)
    prof = [(0.80, 0.500), (0.40, 0.506), (0.14, 0.521), (0.035, 0.547), (0.0, 0.578),
            (0.022, 0.607), (0.10, 0.627), (0.40, 0.642), (1.20, 0.646), (2.00, 0.616),
            (2.60, 0.562), (3.00, 0.512), (3.00, 0.492), (2.70, 0.486), (1.60, 0.490)]
    lip_segs, rim_segs = {2, 3, 4, 5}, {11}
    for side in (1, -1):
        o = Vector((sx(E["s_front"]), side * E["y"], E["z"]))
        X = Vector((1, 0, 0))
        v, f, tags = revolve(prof, o, X, 56, closed_profile=True)
        mats = []
        for t in tags:
            i = t[0]
            mats.append(1 if i in lip_segs else (1 if i in rim_segs else (0 if 5 < i < 11 else 2)))
        nac.add(v, f, mats)
        # fan + spinner + core backing
        v, f, _ = revolve([(0.36, 0.0), (0.42, 0.055), (0.52, 0.11), (0.66, 0.148), (0.80, 0.155),
                           (0.86, 0.155), (0.86, 0.0)], o, X, 32)
        spin.add(v, f, [0] * len(f))
        v, f, _ = revolve([(0.95, 0.0), (0.95, 0.50), (0.96, 0.50), (0.96, 0.0)], o, X, 40)
        dark.add(v, f, [0] * len(f))
        n_bl = 24
        for k in range(n_bl):
            ph = 2 * math.pi * k / n_bl
            er = Vector((0, math.cos(ph), math.sin(ph)))
            et = Vector((0, -math.sin(ph), math.cos(ph)))
            secs = []
            for r, chord, beta in ((0.15, 0.15, 58.0), (0.33, 0.18, 44.0), (0.495, 0.20, 30.0)):
                b = math.radians(beta)
                d = X * math.cos(b) + et * math.sin(b) * side
                nrm = -X * math.sin(b) + et * math.cos(b) * side
                c = o + X * 0.80 + er * r
                th = 0.010 if r < 0.3 else 0.006
                secs.append([c - d * chord / 2 - nrm * th, c + d * chord / 2 - nrm * th,
                             c + d * chord / 2 + nrm * th, c - d * chord / 2 + nrm * th])
            v, f, _ = loft(secs, cap_start="ngon", cap_end="ngon")
            blades.add(v, f, [0] * len(f))
        # core cowl / hot nozzle (metal) + exhaust plug
        v, f, tags = revolve([(2.45, 0.445), (3.00, 0.438), (3.42, 0.375), (3.58, 0.342),
                              (3.58, 0.322), (3.30, 0.335), (2.60, 0.40)], o, X, 48, closed_profile=True)
        core.add(v, f, [0 if t[0] < 3 else 1 for t in tags])
        v, f, _ = revolve([(3.20, 0.0), (3.20, 0.30), (3.45, 0.285), (3.75, 0.15), (3.98, 0.0)], o, X, 40)
        plug.add(v, f, [0] * len(f))
        # pylon (aerofoil loft from inside fuselage to inside nacelle)
        sts = []
        for l in (0.0, 0.4, 0.8, 1.15, 1.40):
            y = 0.50 + l
            k = l / 1.40
            le_s = lerp(16.05, 16.55, k)
            te_s = lerp(18.95, 18.55, k)
            sts.append(dict(le=Vector((sx(le_s), side * y, lerp(2.62, E["z"], k))),
                            chord=te_s - le_s, up=Vector((0, 0, 1)), tc=0.085,
                            span_dir=Vector((0, side, 0))))
        v, f, m, c = lifting_surface(sts, lambda i, xm, up, le: 1 if le else 0, le_frac=0.04)
        pyl.add(v, f, m, c)

    o1 = nac.build("Nacelles", [M["black"], M["chrome"], M["interior_metal"]], col)
    add_subsurf(o1, 2, 1)
    o2 = spin.build("Fan_Spinners", [M["titanium"]], col)
    add_subsurf(o2, 2, 1)
    dark.build("Fan_Core_Backing", [M["interior"]], col)
    o3 = blades.build("Fan_Blades", [M["fan"]], col)
    auto_smooth(o3, 40)
    o4 = core.build("Exhaust_Nozzles", [M["titanium_hot"], M["interior"]], col)
    add_subsurf(o4, 2, 1)
    o5 = plug.build("Exhaust_Plugs", [M["titanium_hot"]], col)
    add_subsurf(o5, 1, 1)
    o6 = pyl.build("Engine_Pylons", [M["black"], M["titanium"]], col)
    add_bevel(o6, 0.004, 2, 45)
    add_subsurf(o6, 2, 1)


def _gear_leg(mb, tires, hubs, doors, x, y, z_top, z_split, r_tire, w_tire, track, M_idx,
              housing_r, piston_r, door=None):
    """Oleo strut + torque links + axle + twin wheels (+ optional door)."""
    TI, CH, PA = M_idx
    z_axle = r_tire
    rod(mb, (x, y, z_top), (x, y, z_split), housing_r, TI)                 # upper cylinder
    rod(mb, (x, y, z_split - 0.02), (x, y, z_split + 0.05), housing_r * 1.22, TI)  # gland nut
    rod(mb, (x, y, z_split + 0.02), (x, y, z_axle + 0.03), piston_r, CH)    # chrome piston
    rod(mb, (x, y - track / 2 - 0.02, z_axle), (x, y + track / 2 + 0.02, z_axle), piston_r * 0.75, TI)  # axle
    # torque links (scissor) ahead of the strut
    zm = (z_split + z_axle) / 2
    box(mb, (x - housing_r - 0.06, y, (z_split + zm) / 2 + 0.03), (0.04, 0.05, (z_split - zm) + 0.05), TI)
    box(mb, (x - housing_r - 0.06, y, (zm + z_axle) / 2 + 0.03), (0.04, 0.05, (zm - z_axle) + 0.03), TI)
    box(mb, (x - housing_r * 0.6, y, z_axle + 0.06), (housing_r * 1.2, 0.06, 0.05), TI)
    for sgn in (-1, 1):
        cy = y + sgn * track / 2
        a = Vector((0, 1, 0))
        o = Vector((x, cy, z_axle))
        W, R = w_tire, r_tire
        rr = 0.56 * R
        prof = [(-0.44 * W, rr), (-0.50 * W, rr + 0.03), (-0.50 * W, R - 0.07), (-0.44 * W, R - 0.012),
                (-0.30 * W, R), (-0.12 * W, R), (-0.10 * W, R - 0.012), (-0.06 * W, R - 0.012),
                (-0.04 * W, R), (0.04 * W, R), (0.06 * W, R - 0.012), (0.10 * W, R - 0.012),
                (0.12 * W, R), (0.30 * W, R), (0.44 * W, R - 0.012), (0.50 * W, R - 0.07),
                (0.50 * W, rr + 0.03), (0.44 * W, rr)]
        v, f, _ = revolve(prof, o, a, 48, closed_profile=True)
        tires.add(v, f, [0] * len(f))
        hp = [(-0.47 * W, 0.0), (-0.47 * W, 0.22 * rr), (-0.42 * W, 0.30 * rr), (-0.45 * W, 0.85 * rr),
              (-0.50 * W, 0.96 * rr), (-0.42 * W, 1.0 * rr), (0.42 * W, 1.0 * rr), (0.50 * W, 0.96 * rr),
              (0.45 * W, 0.85 * rr), (0.42 * W, 0.30 * rr), (0.47 * W, 0.22 * rr), (0.47 * W, 0.0)]
        v, f, _ = revolve(hp, o, a, 32)
        hubs.add(v, f, [0] * len(f))
    if door:
        (cx, cy, cz), (lx, lz), th = door
        box(doors, (cx, cy, cz), (lx, th, lz), 0)


def build_details(M, col):
    """Nav lights, beacons, blade antennas, pitot probes."""
    ls, lm = wing_lengths()
    tip = wing_station(lm * 0.995)
    red, green, white, ant, pit = (MeshBuilder() for _ in range(5))
    lens_prof = [(0.0, 0.0), (0.02, 0.035), (0.07, 0.05), (0.14, 0.045), (0.18, 0.0)]
    for side, mb in ((1, green), (-1, red)):            # green = right (+Y), red = left
        p = tip["le"] + Vector((0.12, 0, 0))
        v, f, _ = revolve(lens_prof, (p.x - 0.05, side * (p.y - 0.02), p.z), (1, 0, 0), 16)
        mb.add(v, f, [0] * len(f))
    dome = [(0.0, 0.0), (0.0, 0.07), (0.03, 0.065), (0.06, 0.045), (0.08, 0.0)]
    v, f, _ = revolve(dome, (sx(10.2), 0, TOP(10.2) - 0.01), (0, 0, 1), 20)
    red.add(v, f, [0] * len(f))
    v, f, _ = revolve(dome, (sx(6.6), 0, BOT(6.6) + 0.01), (0, 0, -1), 20)
    red.add(v, f, [0] * len(f))
    v, f, _ = revolve([(0, 0), (0.0, 0.05), (0.06, 0.04), (0.09, 0.0)], (sx(22.28), 0, 6.21), (1, 0, 0), 16)
    white.add(v, f, [0] * len(f))
    # blade antennas (crown x2, belly x1)
    for s_, up in ((6.4, 1), (12.9, 1), (5.2, -1)):
        z0 = (TOP(s_) - 0.03) if up > 0 else (BOT(s_) + 0.03)
        sts = []
        for l in (0.0, 0.12, 0.24):
            sts.append(dict(le=Vector((sx(s_) + math.tan(math.radians(38)) * l, 0, z0 + up * l)),
                            chord=lerp(0.26, 0.12, l / 0.24), up=Vector((0, -1, 0)), tc=0.14,
                            span_dir=Vector((0, 0, up))))
        v, f, m, c = lifting_surface(sts, lambda *a: 0)
        ant.add(v, f, m, c)
    # pitot-static probes, both sides of the nose
    for side in (1, -1):
        base = skin_st(1.95, side * math.radians(98), -0.01)
        rod(pit, base, base + Vector((0.0, side * 0.09, 0.0)), 0.011, 0, 10)
        tipp = base + Vector((0.0, side * 0.09, 0.0))
        rod(pit, tipp, tipp + Vector((-0.17, 0.0, 0.0)), 0.009, 0, 10)
    red.build("Light_Nav_Red_Beacons", [M["light_red"]], col)
    green.build("Light_Nav_Green", [M["light_green"]], col)
    white.build("Light_Strobe_White", [M["light_white"]], col)
    a = ant.build("Blade_Antennas", [M["black"]], col)
    add_subsurf(a, 1, 1)
    pp = pit.build("Pitot_Probes", [M["titanium"]], col)
    add_bevel(pp, 0.002, 2, 30)
    auto_smooth(pp, 35)


def build_landing_gear(M, col):
    gear, tires, hubs, doors = MeshBuilder(), MeshBuilder(), MeshBuilder(), MeshBuilder()
    idx = (0, 1, 2)
    # nose gear (twin wheels)
    xn = sx(2.75)
    _gear_leg(gear, tires, hubs, doors, xn, 0.0, 1.25, 0.72, 0.24, 0.14, 0.30, idx, 0.062, 0.045)
    for sgn in (-1, 1):
        box(doors, (sx(3.05), sgn * 0.33, 0.80), (0.95, 0.022, 0.36), 0)
    # main gear (twin wheels each side), drag brace into the wing
    xm = sx(13.1)
    for sgn in (-1, 1):
        ym = sgn * 1.85
        _gear_leg(gear, tires, hubs, doors, xm, ym, 1.42, 0.92, 0.37, 0.20, 0.44, idx, 0.085, 0.060,
                  door=((xm + 0.02, ym + sgn * 0.13, 1.08), (0.70, 0.40), 0.025))
        rod(gear, (xm, ym, 1.05), (xm - 0.75, ym - sgn * 0.15, 1.42), 0.035, 0)
    g = gear.build("Landing_Gear_Struts", [M["titanium"], M["chrome"], M["black"]], col)
    add_bevel(g, 0.006, 3, 30)
    auto_smooth(g, 35)
    t = tires.build("Landing_Gear_Tires", [M["rubber"]], col)
    add_subsurf(t, 2, 1)
    h = hubs.build("Landing_Gear_Hubs", [M["aluminium"]], col)
    add_bevel(h, 0.004, 2, 30)
    auto_smooth(h, 35)
    d = doors.build("Landing_Gear_Doors", [M["black"]], col)
    add_bevel(d, 0.006, 3, 30)
    auto_smooth(d, 35)


# =============================================================================
# 6. MATERIALS
# =============================================================================

def _nodes(mat):
    mat.use_nodes = True
    nt = mat.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (900, 0)
    return nt, out


def principled(nt, base, metallic=0.0, rough=0.5, coat=0.0, coat_rough=0.03,
               aniso=0.0, transmission=0.0, ior=1.5, spec=0.5, loc=(0, 0)):
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    b.location = loc
    set_input(b, "Base Color", base)
    set_input(b, "Metallic", metallic)
    set_input(b, "Roughness", rough)
    set_input(b, "IOR", ior)
    set_input(b, ("Specular IOR Level", "Specular"), spec)
    set_input(b, ("Coat Weight", "Clearcoat"), coat)
    set_input(b, ("Coat Roughness", "Clearcoat Roughness"), coat_rough)
    set_input(b, ("Transmission Weight", "Transmission"), transmission)
    set_input(b, ("Anisotropic",), aniso)
    return b


def simple_material(name, **kw):
    mat = bpy.data.materials.new(name)
    nt, out = _nodes(mat)
    b = principled(nt, **kw)
    nt.links.new(b.outputs[0], out.inputs["Surface"])
    return mat, nt, b


def _flake_bump(nt, strength=0.06):
    tc = nt.nodes.new("ShaderNodeTexCoord")
    tc.location = (-1400, -700)
    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.location = (-1200, -700)
    vor.inputs["Scale"].default_value = 900.0
    nt.links.new(tc.outputs["Object"], vor.inputs["Vector"])
    bump = nt.nodes.new("ShaderNodeBump")
    bump.location = (-1000, -700)
    bump.inputs["Strength"].default_value = strength
    bump.inputs["Distance"].default_value = 0.0005
    nt.links.new(vor.outputs["Distance"], bump.inputs["Height"])
    return bump


def paint_red(nt, loc=(0, 300), normal=None):
    b = principled(nt, hex_lin(HEX_RED), metallic=0.65, rough=0.18, coat=1.0,
                   coat_rough=0.05, loc=loc)
    set_input(b, "Coat IOR", 1.5)
    flake = _flake_bump(nt)
    if normal is not None:
        nt.links.new(normal, flake.inputs["Normal"])
        nt.links.new(normal, get_input(b, ("Coat Normal", "Clearcoat Normal")))
    nt.links.new(flake.outputs["Normal"], b.inputs["Normal"])
    return b


def paint_black(nt, loc=(0, -300)):
    return principled(nt, hex_lin(HEX_BLACK), metallic=0.25, rough=0.35, coat=0.4,
                      coat_rough=0.22, loc=loc)


def chrome_stripe(nt, loc=(0, 0)):
    b = principled(nt, (0.86, 0.87, 0.89, 1), metallic=1.0, rough=0.16, aniso=0.6, loc=loc)
    return b


def _math(nt, op, a=None, b=None, loc=(0, 0), clamp=False):
    n = nt.nodes.new("ShaderNodeMath")
    n.operation = op
    n.location = loc
    n.use_clamp = clamp
    for i, v in enumerate((a, b)):
        if v is None:
            continue
        if isinstance(v, (int, float)):
            n.inputs[i].default_value = v
        else:
            nt.links.new(v, n.inputs[i])
    return n.outputs[0]


def _maprange(nt, v, fmin, fmax, tmin, tmax, loc=(0, 0)):
    n = nt.nodes.new("ShaderNodeMapRange")
    n.location = loc
    n.clamp = True
    nt.links.new(v, n.inputs[0])
    n.inputs[1].default_value, n.inputs[2].default_value = fmin, fmax
    n.inputs[3].default_value, n.inputs[4].default_value = tmin, tmax
    return n.outputs[0]


def _rounded_box_line(nt, x, z, cx, cz, hx, hz, r, half=0.0055, loc=(0, 0)):
    """1 on the outline of a rounded rectangle in the (x, z) plane."""
    px = _math(nt, "ABSOLUTE", _math(nt, "SUBTRACT", x, cx, loc), None, loc)
    pz = _math(nt, "ABSOLUTE", _math(nt, "SUBTRACT", z, cz, loc), None, loc)
    qx = _math(nt, "SUBTRACT", px, hx - r, loc)
    qz = _math(nt, "SUBTRACT", pz, hz - r, loc)
    ox = _math(nt, "MAXIMUM", qx, 0.0, loc)
    oz = _math(nt, "MAXIMUM", qz, 0.0, loc)
    outside = _math(nt, "SQRT", _math(nt, "ADD", _math(nt, "MULTIPLY", ox, ox, loc),
                                      _math(nt, "MULTIPLY", oz, oz, loc), loc), None, loc)
    inside = _math(nt, "MINIMUM", _math(nt, "MAXIMUM", qx, qz, loc), 0.0, loc)
    d = _math(nt, "SUBTRACT", _math(nt, "ADD", outside, inside, loc), r, loc)
    return _maprange(nt, _math(nt, "ABSOLUTE", d, None, loc), half, half + 0.003, 1.0, 0.0, loc)


def livery_material():
    """Crimson over black, chrome pinstripe on a curved split line, panel seams."""
    mat = bpy.data.materials.new("Livery_Crimson_Black")
    nt, out = _nodes(mat)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    tc.location = (-2200, 0)
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    sep.location = (-2000, 0)
    nt.links.new(tc.outputs["Object"], sep.inputs[0])
    x, y, z = sep.outputs[0], sep.outputs[1], sep.outputs[2]

    # --- split line Z(x) from an editable Float Curve
    xn = _maprange(nt, x, X0, -X0, 0.0, 1.0, (-1800, 200))
    fc = nt.nodes.new("ShaderNodeFloatCurve")
    fc.name = fc.label = "Livery Split"
    fc.location = (-1600, 200)
    nt.links.new(xn, fc.inputs["Value"])
    zlo, zhi = LIVERY_Z_RANGE
    pts = [(s / L_FUS, (zs - zlo) / (zhi - zlo)) for s, zs in LIVERY_SPLIT]
    curve = fc.mapping.curves[0]
    curve.points[0].location = pts[0]
    curve.points[1].location = pts[-1]
    for p in pts[1:-1]:
        curve.points.new(*p)
    for p in curve.points:
        p.handle_type = "AUTO"
    fc.mapping.update()
    zsplit = _maprange(nt, fc.outputs[0], 0.0, 1.0, zlo, zhi, (-1300, 200))
    d = _math(nt, "SUBTRACT", z, zsplit, (-1100, 200))
    w = PINSTRIPE_HALF
    red_fac = _maprange(nt, d, w - 0.0015, w + 0.0015, 0.0, 1.0, (-900, 300))
    blk_fac = _maprange(nt, d, -w + 0.0015, -w - 0.0015, 0.0, 1.0, (-900, 100))

    # --- panel lines: circumferential seams + entry door + overwing exit
    seams = [1.55, 4.05, 15.05, 19.55]
    acc = None
    for i, s in enumerate(seams):
        m = _maprange(nt, _math(nt, "ABSOLUTE", _math(nt, "SUBTRACT", x, sx(s))), 0.0045, 0.0075, 1.0, 0.0,
                      (-1500, -400 - 60 * i))
        acc = m if acc is None else _math(nt, "MAXIMUM", acc, m)
    door = _rounded_box_line(nt, x, z, sx(4.55), Z_CL - 0.12, 0.43, 0.88, 0.17)
    left = _math(nt, "LESS_THAN", y, 0.0)
    acc = _math(nt, "MAXIMUM", acc, _math(nt, "MULTIPLY", door, left))
    exit_ = _rounded_box_line(nt, x, z, sx(5.75 + 1.12 * 3), Z_CL + 0.22, 0.40, 0.52, 0.16)
    right = _math(nt, "GREATER_THAN", y, 0.0)
    acc = _math(nt, "MAXIMUM", acc, _math(nt, "MULTIPLY", exit_, right))
    bump = nt.nodes.new("ShaderNodeBump")
    bump.location = (-500, -500)
    bump.inputs["Strength"].default_value = 0.6
    bump.inputs["Distance"].default_value = 0.0015
    bump.invert = True
    nt.links.new(acc, bump.inputs["Height"])
    nrm = bump.outputs["Normal"]

    red = paint_red(nt, (-200, 500), normal=nrm)
    blk = paint_black(nt, (-200, -200))
    chr_ = chrome_stripe(nt, (-200, 150))
    for b in (blk, chr_):
        nt.links.new(nrm, b.inputs["Normal"])
        nt.links.new(nrm, get_input(b, ("Coat Normal", "Clearcoat Normal")))
    # darken the seams in the base colour of the paints
    for b, base in ((red, hex_lin(HEX_RED)), (blk, hex_lin(HEX_BLACK))):
        mix = nt.nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.location = (b.location[0] - 250, b.location[1] + 150)
        mix.inputs[6].default_value = base
        mix.inputs[7].default_value = (0.004, 0.004, 0.004, 1)
        nt.links.new(_math(nt, "MULTIPLY", acc, 0.75), mix.inputs[0])
        nt.links.new(mix.outputs[2], b.inputs["Base Color"])
    m1 = nt.nodes.new("ShaderNodeMixShader")
    m1.location = (300, 200)
    nt.links.new(red_fac, m1.inputs[0])
    nt.links.new(chr_.outputs[0], m1.inputs[1])
    nt.links.new(red.outputs[0], m1.inputs[2])
    m2 = nt.nodes.new("ShaderNodeMixShader")
    m2.location = (550, 0)
    nt.links.new(blk_fac, m2.inputs[0])
    nt.links.new(m1.outputs[0], m2.inputs[1])
    nt.links.new(blk.outputs[0], m2.inputs[2])
    nt.links.new(m2.outputs[0], out.inputs["Surface"])
    return mat


def concrete_material():
    """Polished hangar concrete floor that rolls into a matte cyclorama wall."""
    mat = bpy.data.materials.new("Studio_Polished_Concrete")
    nt, out = _nodes(mat)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(tc.outputs["Object"], sep.inputs[0])
    n1 = nt.nodes.new("ShaderNodeTexNoise")
    n1.inputs["Scale"].default_value = 0.35
    n1.inputs["Detail"].default_value = 8.0
    nt.links.new(tc.outputs["Object"], n1.inputs["Vector"])
    n2 = nt.nodes.new("ShaderNodeTexNoise")
    n2.inputs["Scale"].default_value = 6.0
    n2.inputs["Detail"].default_value = 4.0
    nt.links.new(tc.outputs["Object"], n2.inputs["Vector"])
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (0.042, 0.043, 0.045, 1)
    ramp.color_ramp.elements[1].color = (0.058, 0.058, 0.060, 1)
    nt.links.new(n1.outputs["Fac"], ramp.inputs[0])
    wall = _maprange(nt, sep.outputs[2], 0.3, 8.0, 0.0, 1.0)
    col = nt.nodes.new("ShaderNodeMix")
    col.data_type = "RGBA"
    nt.links.new(wall, col.inputs[0])
    nt.links.new(ramp.outputs[0], col.inputs[6])
    col.inputs[7].default_value = (0.040, 0.040, 0.043, 1)
    rough = _maprange(nt, n2.outputs["Fac"], 0.3, 0.7, 0.27, 0.36)
    rough_w = nt.nodes.new("ShaderNodeMix")
    rough_w.data_type = "FLOAT"
    nt.links.new(wall, rough_w.inputs[0])
    nt.links.new(rough, rough_w.inputs[2])
    rough_w.inputs[3].default_value = 0.75
    b = principled(nt, (0.05, 0.05, 0.05, 1), rough=0.25, spec=0.35, loc=(400, 0))
    # soft studio wash on the cyc wall: rises off the cove, fades toward the top
    wash_up = _maprange(nt, sep.outputs[2], 0.5, 9.0, 0.0, 1.0)
    wash_dn = _maprange(nt, sep.outputs[2], 14.0, 40.0, 1.0, 0.35)
    wash = _math(nt, "MULTIPLY", _math(nt, "MULTIPLY", wash_up, wash_dn), 0.032)
    set_input(b, ("Emission Color", "Emission"), (0.80, 0.82, 0.86, 1))
    nt.links.new(wash, b.inputs["Emission Strength"])
    nt.links.new(col.outputs[2], b.inputs["Base Color"])
    nt.links.new(rough_w.outputs[0], b.inputs["Roughness"])
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.15
    bump.inputs["Distance"].default_value = 0.002
    nt.links.new(n2.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    nt.links.new(b.outputs[0], out.inputs["Surface"])
    return mat


def setup_materials():
    M = {}
    M["livery"] = livery_material()
    mat = bpy.data.materials.new("Paint_Metallic_Crimson")
    nt, out = _nodes(mat)
    nt.links.new(paint_red(nt).outputs[0], out.inputs["Surface"])
    M["red"] = mat
    M["black"], _, _ = simple_material("Paint_Satin_Stealth_Black", base=hex_lin(HEX_BLACK),
                                       metallic=0.25, rough=0.35, coat=0.4, coat_rough=0.22)
    M["chrome"], _, _ = simple_material("Chrome_Brushed_Accent", base=(0.86, 0.87, 0.89, 1),
                                        metallic=1.0, rough=0.12, aniso=0.5)
    M["titanium"], _, _ = simple_material("Titanium_Brushed", base=(0.62, 0.60, 0.57, 1),
                                          metallic=1.0, rough=0.2, aniso=0.6)
    M["titanium_hot"], _, _ = simple_material("Titanium_Exhaust", base=(0.50, 0.46, 0.42, 1),
                                              metallic=1.0, rough=0.25, aniso=0.4)
    M["fan"], _, _ = simple_material("Titanium_Fan_Blades", base=(0.55, 0.55, 0.56, 1),
                                     metallic=1.0, rough=0.28)
    M["aluminium"], _, _ = simple_material("Aluminium_Machined_Hub", base=(0.85, 0.86, 0.88, 1),
                                           metallic=1.0, rough=0.22)
    M["rubber"], _, _ = simple_material("Tire_Rubber", base=(0.016, 0.016, 0.017, 1),
                                        rough=0.78, spec=0.35)
    M["interior"], _, _ = simple_material("Interior_Dark", base=(0.006, 0.006, 0.007, 1), rough=0.6)
    M["interior_metal"], _, _ = simple_material("Intake_Duct_Metal", base=(0.10, 0.10, 0.11, 1),
                                                metallic=0.8, rough=0.35)
    M["glass"], _, gb = simple_material("Glass_Dark_Smoke", base=(0.012, 0.015, 0.018, 1),
                                        rough=0.02, ior=1.52, transmission=0.85)
    M["glass_backing"], _, _ = simple_material("Glass_Interior_Backing",
                                               base=(0.003, 0.003, 0.004, 1), rough=0.4, spec=0.3)
    for key, rgb in (("light_red", (1.0, 0.02, 0.01)), ("light_green", (0.02, 1.0, 0.12)),
                     ("light_white", (1.0, 1.0, 1.0))):
        mat, _, b = simple_material("Light_" + key.split("_")[1].title(), base=(*rgb, 1),
                                    rough=0.1, transmission=0.6)
        set_input(b, ("Emission Color", "Emission"), (*rgb, 1))
        set_input(b, "Emission Strength", 6.0)
        M[key] = mat
    M["concrete"] = concrete_material()
    return M


# =============================================================================
# 7. STUDIO, LIGHTS, CAMERAS, RENDER
# =============================================================================

def setup_studio(M, col):
    """Infinite 360-degree cyclorama bowl + 3-point softbox rig + world."""
    floor_r, cove_r, wall_h = 70.0, 18.0, 45.0
    prof = [(0.0, 0.0)]
    for r in (2, 6, 12, 20, 30, 42, 56, floor_r):
        prof.append((r, 0.0))
    for k in range(1, 9):
        a = (math.pi / 2) * k / 8
        prof.append((floor_r + cove_r * math.sin(a), cove_r * (1 - math.cos(a))))
    prof.append((floor_r + cove_r, wall_h))
    rings = []
    segs = 96
    for r, z in prof[1:]:
        rings.append([Vector((r * math.cos(2 * math.pi * k / segs),
                              r * math.sin(2 * math.pi * k / segs), z)) for k in range(segs)])
    v, f, _ = loft(rings, cap_start=("pole", (0, 0, 0)))
    mb = MeshBuilder()
    mb.add(v, f, [0] * len(f))
    cyc = mb.build("Studio_Cyclorama", [M["concrete"]], col)

    world = bpy.data.worlds.new("Studio_World")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs[0].default_value = (0.020, 0.020, 0.023, 1)
    bg.inputs[1].default_value = 1.0

    def area(name, loc, target, size, size_y, power, color, shape="RECTANGLE"):
        ld = bpy.data.lights.new(name, "AREA")
        ld.shape = shape
        ld.size, ld.size_y = size, size_y
        ld.energy = power
        ld.color = color
        ob = bpy.data.objects.new(name, ld)
        col.objects.link(ob)
        ob.location = loc
        d = Vector(target) - Vector(loc)
        ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
        ob.visible_camera = False
        return ob

    # 1) overhead strip softbox running along the spine
    strip = area("Light_Overhead_Strip", (0.0, 0.0, 12.0), (0.0, 0.0, 0.0), 26.0, 1.4, 3200,
                 (1.0, 0.98, 0.96))
    strip.rotation_euler = (0, 0, 0)
    # 2) warm key, 45 degrees front-left
    area("Light_Key_Warm", (-15.5, -15.5, 10.5), (-2.0, 0.0, 2.4), 8.0, 5.0, 14000, (1.0, 0.88, 0.74))
    # 3) cool rim, rear-right
    area("Light_Rim_Cool", (17.0, 15.0, 5.0), (3.5, 0.0, 2.6), 11.0, 3.5, 9000, (0.55, 0.72, 1.0))
    return cyc


CAMERAS = [
    # name, location, target, lens, dof_focus, fstop
    ("01_hero_three_quarter", (-20.3, -13.0, 0.85), (-2.4, -2.5, 2.55), 35, (sx(3.0), -0.9, 2.95), 1.8),
    ("02_profile_side", (0.25, -64.0, 3.1), (0.25, 0.0, 3.1), 85, None, 8.0),
    ("03_top_down_planform", (-11.0, -23.5, 40.0), (0.3, 0.0, 1.8), 50, None, 8.0),
    ("04_rear_engine_detail", (21.5, -11.5, 5.4), (5.8, -0.6, 3.5), 38, (sx(18.9), -2.25, 2.78), 4.0),
]


def setup_cameras(col):
    cams = []
    for name, loc, tgt, lens, focus, fstop in CAMERAS:
        cd = bpy.data.cameras.new(name)
        cd.lens = lens
        cd.sensor_width = 36.0
        cd.clip_start, cd.clip_end = 0.1, 400.0
        ob = bpy.data.objects.new(name, cd)
        col.objects.link(ob)
        ob.location = loc
        ob.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        if focus:
            fe = bpy.data.objects.new(name + "_Focus", None)
            fe.empty_display_size = 0.3
            fe.location = focus
            col.objects.link(fe)
            cd.dof.use_dof = True
            cd.dof.focus_object = fe
            cd.dof.aperture_fstop = fstop
        cams.append(ob)
    return cams


def enable_gpu(scene, force_cpu=False):
    if force_cpu:
        scene.cycles.device = "CPU"
        return "CPU"
    try:
        prefs = bpy.context.preferences.addons["cycles"].preferences
    except KeyError:
        scene.cycles.device = "CPU"
        return "CPU"
    for dtype in ("OPTIX", "CUDA", "HIP", "METAL", "ONEAPI"):
        try:
            prefs.compute_device_type = dtype
        except TypeError:
            continue
        if hasattr(prefs, "refresh_devices"):
            prefs.refresh_devices()
        else:
            prefs.get_devices()
        devs = [d for d in prefs.devices if d.type == dtype]
        if devs:
            for d in prefs.devices:
                d.use = d.type in (dtype,)
            scene.cycles.device = "GPU"
            return dtype
    scene.cycles.device = "CPU"
    return "CPU"


def setup_render(opts):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    dev = enable_gpu(scene, opts["cpu"])
    c = scene.cycles
    c.samples = opts["samples"]
    c.use_adaptive_sampling = True
    c.adaptive_threshold = 0.01
    c.use_denoising = True
    c.denoiser = "OPENIMAGEDENOISE"
    if hasattr(c, "denoising_input_passes"):
        c.denoising_input_passes = "RGB_ALBEDO_NORMAL"
    if hasattr(c, "denoising_use_gpu"):
        c.denoising_use_gpu = dev != "CPU"
    c.max_bounces, c.glossy_bounces, c.diffuse_bounces = 12, 8, 4
    c.transmission_bounces, c.transparent_max_bounces = 8, 8
    c.caustics_reflective = c.caustics_refractive = False
    c.blur_glossy = 0.5
    r = scene.render
    r.resolution_x, r.resolution_y = opts["res"]
    r.resolution_percentage = 100
    r.film_transparent = False
    r.use_persistent_data = True
    r.image_settings.file_format = "PNG"
    r.image_settings.color_mode = "RGB"
    r.image_settings.color_depth = "16"
    vs = scene.view_settings
    vs.view_transform = "AgX"
    for look in ("AgX - Punchy", "Punchy"):
        try:
            vs.look = look
            break
        except TypeError:
            continue
    vs.exposure = 0.0
    scene.display_settings.display_device = "sRGB"
    scene.unit_settings.system = "METRIC"
    return dev


def render_views(cams, outdir, which):
    scene = bpy.context.scene
    rdir = os.path.join(outdir, "renders")
    os.makedirs(rdir, exist_ok=True)
    for i, cam in enumerate(cams, 1):
        if which and i not in which:
            continue
        scene.camera = cam
        scene.render.filepath = os.path.join(rdir, cam.name + ".png")
        t = time.time()
        bpy.ops.render.render(write_still=True)
        print(f"[superjet] {cam.name}.png  {time.time() - t:.1f}s")


# =============================================================================
# 8. MAIN
# =============================================================================

def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    o = dict(samples=256, res=(1920, 1080), cameras=None, outdir=os.getcwd(),
             render=True, cpu=False)
    i = 0
    while i < len(argv):
        a = argv[i]
        if a == "--preview":
            o["samples"], o["res"] = 32, (1280, 720)
        elif a == "--final":
            o["samples"], o["res"] = 512, (3840, 2160)
        elif a == "--samples":
            i += 1
            o["samples"] = int(argv[i])
        elif a == "--res":
            i += 1
            w, h = argv[i].lower().split("x")
            o["res"] = (int(w), int(h))
        elif a == "--cameras":
            i += 1
            o["cameras"] = {int(c) for c in argv[i].split(",")}
        elif a == "--outdir":
            i += 1
            o["outdir"] = os.path.abspath(argv[i])
        elif a == "--no-render":
            o["render"] = False
        elif a == "--cpu":
            o["cpu"] = True
        i += 1
    return o


def new_collection(name, parent=None):
    c = bpy.data.collections.new(name)
    (parent or bpy.context.scene.collection).children.link(c)
    return c


def main():
    opts = parse_args()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = "Superjet_Concept"

    jet = new_collection("Superjet")
    c_air = new_collection("Airframe", jet)
    c_glz = new_collection("Glazing", jet)
    c_eng = new_collection("Propulsion", jet)
    c_gear = new_collection("Landing_Gear", jet)
    c_studio = new_collection("Studio")
    c_cam = new_collection("Cameras")

    M = setup_materials()
    build_fuselage(M, c_air)
    build_wings(M, c_air)
    build_tail(M, c_air)
    build_glazing(M, c_glz)
    build_engines(M, c_eng)
    build_landing_gear(M, c_gear)
    build_details(M, c_air)
    setup_studio(M, c_studio)
    cams = setup_cameras(c_cam)

    root = bpy.data.objects.new("SUPERJET_ROOT", None)
    root.empty_display_type = "ARROWS"
    root.empty_display_size = 3.0
    jet.objects.link(root)
    for c in (c_air, c_glz, c_eng, c_gear):
        for ob in c.objects:
            ob.parent = root

    dev = setup_render(opts)
    scene.camera = cams[0]
    os.makedirs(opts["outdir"], exist_ok=True)
    blend = os.path.join(opts["outdir"], "superjet_concept.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend)
    print(f"[superjet] saved {blend}  | device={dev} samples={opts['samples']} res={opts['res']}")
    if opts["render"]:
        render_views(cams, opts["outdir"], opts["cameras"])


if __name__ == "__main__":
    main()

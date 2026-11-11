"""Internal anatomy of the Nile tilapia (specs/tilapia-internal.md, anatomy reference I-0 .. I-13).

Imported and called by build_tilapia.py:  build_internal.build(module, objs, arm)
Adds the 30 internal objects (skeleton, muscle, organ layers), each with its own Principled BSDF
material (flat colour, or a baked numpy texture for the myomeres), skinned to the existing rig.
Every internal mesh is a set of closed, manifold shells with outward normals (the web app draws
cut faces by rendering back faces), materials are single-sided.
Coordinates follow the reference: x = distance from the snout (0..1), y = height above the body
axis; Blender X = 0.5 - x, Z = y, Y = +lateral on the fish's left.
"""
import bpy, bmesh, math, os
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

T = None            # the build_tilapia module (set in build())
V = Vector


def X(x):
    return 0.5 - x


def ss(a, b, v):
    t = min(max((v - a) / (b - a), 0.0), 1.0)
    return t * t * (3 - 2 * t)


def interp(x, xs, ys):
    return float(np.interp(x, xs, ys))


# ----------------------------------------------------------------------------
# reference curves: vertebral column, body cavity, kidney
# ----------------------------------------------------------------------------
_COLX = [0.200, 0.220, 0.300, 0.375, 0.450, 0.525, 0.600, 0.700, 0.790, 0.840, 0.860]
_COLY = [0.0615, 0.060, 0.056, 0.052, 0.046, 0.040, 0.032, 0.018, 0.008, 0.003, 0.0015]
COL = None


def col_y(x):
    return COL(x)


def cen_r(x):                       # centrum radius: 0.020 diameter in the trunk -> 0.012 at x 0.80
    return interp(x, [0.22, 0.50, 0.80, 0.84], [0.0100, 0.0095, 0.0060, 0.0055])


# vertebra boundaries: 15 precaudal x 0.0215 from 0.220, 16 caudal to 0.840
V_EDGES = [0.220 + 0.0215 * i for i in range(16)]
V_EDGES += [V_EDGES[-1] + (0.840 - V_EDGES[-1]) * j / 16 for j in range(1, 17)]

CAV_X = [0.250, 0.300, 0.375, 0.450, 0.525, 0.555, 0.585]
CAV_R = [0.036, 0.034, 0.029, 0.024, 0.017, 0.015, 0.008]
CAV_F = [-0.118, -0.132, -0.138, -0.137, -0.130, -0.126, -0.120]
CAV_W = [0.040, 0.049, 0.052, 0.050, 0.044, 0.038, 0.025]


def roof(x):
    return interp(x, CAV_X, CAV_R)


def floor_(x):
    return interp(x, CAV_X, CAV_F)


def xb(z):
    """x of the sloping back wall of the cavity at height z: (0.555, +0.017) -> (0.585, -0.120)."""
    t = min(max((0.017 - z) / 0.137, 0.0), 1.0)
    return 0.555 + 0.030 * t


def egg(x, z):
    """Half-width of the body cavity at (x, z) (0 outside).  Egg section, widest 40 % up."""
    if x < 0.250 or x > 0.590:
        return 0.0
    f, r, W = floor_(x), roof(x), interp(x, CAV_X, CAV_W)
    if z <= f or z >= r:
        return 0.0
    zc = f + 0.4 * (r - f)
    if z >= zc:
        t, n = (z - zc) / (r - zc), 2.6
    else:
        t, n = (zc - z) / (zc - f), 2.2
    c = t ** (n / 2)
    s = math.sqrt(max(0.0, 1 - c * c))
    w = W * s ** (2 / n)
    g = min(max((xb(z) - x) / 0.012, 0.0), 1.0)
    return w * math.sqrt(g)


def kid_top(x):
    return col_y(x) - cen_r(x) - 0.0015


def kid_hw(x):
    """Trunk kidney half-width: narrow behind the head kidney, widest at x 0.30-0.38 (D-5)."""
    return interp(x, [0.25, 0.30, 0.35, 0.45, 0.555], [0.0115, 0.0130, 0.0135, 0.0110, 0.008])


# dorsal aorta / caudal artery and caudal vein (anatomy reference C-1): centre lines shared by the
# kidney groove, the haemal canal of the caudal vertebrae, the muscle slot and int_circ.py
def da_r(x):
    return interp(x, [0.20, 0.45, 0.60, 0.83, 0.84], [0.00225, 0.00225, 0.00175, 0.0011, 0.0011])


def da_z(x):
    """Centre of the dorsal aorta: the route of C-1 in front, then centrum bottom - 0.001 - radius."""
    # (rises to the centra by the front of the trunk kidney at x 0.2505, about 0.004 above the
    #  reference point (0.245, +0.037), so it does not pass through the kidney's front face)
    front = interp(x, [0.222, 0.232, 0.245], [0.0290, 0.0320, 0.0370])
    under = col_y(x) - cen_r(x) - 0.0014 - da_r(x)
    if x <= 0.232:
        return front
    if x >= 0.2475:
        return under
    f = ss(0.232, 0.2475, x)
    return front * (1 - f) + under * f


def cv_r(x):
    """Caudal vein radius: 0.0040 TL diameter at the kidney -> 0.0030 at the tail."""
    return interp(x, [0.548, 0.84], [0.0020, 0.0015])


def cv_z(x):
    """Centre of the caudal vein: under the caudal artery with a 0.0009 gap (C-1: >= 0.0008)."""
    under = da_z(x) - da_r(x) - 0.0009 - cv_r(x)
    front = interp(x, [0.548, 0.565], [0.0195, 0.0180])
    if x >= 0.580:
        return min(under, front) if x < 0.6 else under
    f = ss(0.548, 0.580, x)
    return front * (1 - f) + min(under, front) * f


def canal_floor(x):
    """Floor of the haemal canal (inside face of the haemal arch) of the caudal vertebrae."""
    return cv_z(x) - cv_r(x) - 0.0012


def canal_hw(x):
    return max(da_r(x), cv_r(x)) + 0.0013


ANAL_X = (0.548, 0.555, 0.583, 0.591)


def anal_hw(x, z):
    """Half-width of the anal canal through the belly wall (cavity floor -> vent), 0 elsewhere: 0.0072 at
    the cavity floor narrowing to 0.0040 at the bottom of the muscle, flat between x 0.555 and 0.583."""
    if x <= ANAL_X[0] or x >= ANAL_X[3]:
        return 0.0
    f = floor_(x)
    zb = T.YL(x) + 0.0030
    if z > f + 0.004 or z < zb:
        return 0.0
    gx = min(ss(ANAL_X[0], ANAL_X[1], x), 1 - ss(ANAL_X[2], ANAL_X[3], x))
    t = min(max((z - zb) / max(f - zb, 1e-6), 0.0), 1.0)
    return gx * (0.0040 + 0.0032 * t)


def carve(x, z):
    """Space removed from the muscle: body cavity + the retroperitoneal kidney channel + the anal canal."""
    w = max(egg(x, z), anal_hw(x, z))
    if 0.250 <= x <= 0.556 and roof(x) - 0.004 < z <= kid_top(x) + 0.0015:
        g = min(max((0.556 - x) / 0.006, 0.0), 1.0)
        w = max(w, (kid_hw(x) + 0.0015) * math.sqrt(g))
    return w


# ----------------------------------------------------------------------------
# skin helpers (analytic loft of build_tilapia, optionally shrunk by d)
# ----------------------------------------------------------------------------
def sect_in(x, d):
    zc, ht, hb, w, nt, nb = T.sect_params(x)
    return zc, max(ht - d, 1e-4), max(hb - d, 1e-4), max(w - d, 1e-4), nt, nb


def pt_in(x, th, d):
    zc, ht, hb, w, nt, nb = sect_in(x, d)
    c, s = math.cos(th), math.sin(th)
    n = nt if c >= 0 else nb
    z = zc + (ht if c >= 0 else hb) * math.copysign(abs(c) ** (2 / n), c)
    y = w * math.copysign(abs(s) ** (2 / n), s)
    return y, z


def hw_in(x, z, d):
    zc, ht, hb, w, nt, nb = sect_in(x, d)
    if z >= zc:
        r, n = (z - zc) / ht, nt
    else:
        r, n = (zc - z) / hb, nb
    if r >= 1:
        return 0.0
    c = r ** (n / 2)
    s = math.sqrt(max(0.0, 1 - c * c))
    return w * s ** (2 / n)


def th_for_z(x, z, d):
    zc, ht, hb, w, nt, nb = sect_in(x, d)
    if z >= zc:
        return math.acos(min(max((z - zc) / ht, 0.0), 1.0) ** (nt / 2))
    return math.pi - math.acos(min(max((zc - z) / hb, 0.0), 1.0) ** (nb / 2))


BODY_BVH = None


def skin_y1(x, z):
    hit = BODY_BVH.ray_cast(V((X(x), 0.5, z)), V((0, -1, 0)))
    return 0.0 if hit[0] is None else hit[0].y


def skin_y(x, z, r=0.0065):
    """Y of the real body mesh (left side) by ray casting.  Around the gill chamber (whose indent has
    sharp edges) the minimum over a small neighbourhood is used, so nothing pokes into the chamber."""
    y0 = skin_y1(x, z)
    if not (0.12 < x < 0.30 and -0.135 < z < 0.115):
        return y0
    ys = [skin_y1(x + dx, z + dz) for dx in (-r, 0.0, r) for dz in (-r, 0.0, r)]
    ys = [y for y in ys if y > 0.25 * y0]
    return min(ys) if ys else y0


# ----------------------------------------------------------------------------
# mesh builder: closed pieces, oriented by signed volume, per-vertex tags for skinning
# ----------------------------------------------------------------------------
ob_tags = {}


class Mesh:
    def __init__(self):
        self.v, self.f, self.tag, self.fuv = [], [], [], []

    def add(self, piece, tag=None, inward=False, uv=None):
        verts, faces = piece
        if uv is None:
            uv = getattr(piece, "uv", None)
        if uv is None:
            uv = [[(0.0, 0.0)] * len(f) for f in faces]
        o = len(self.v)
        self.v += [V(p) for p in verts]
        self.tag += [tag] * len(verts)
        ff = [tuple(i + o for i in f) for f in faces]
        vol = 0.0
        for f in ff:
            a = self.v[f[0]]
            for k in range(1, len(f) - 1):
                vol += a.dot(self.v[f[k]].cross(self.v[f[k + 1]]))
        flip = (vol < 0) != inward
        if flip:
            ff = [tuple(reversed(f)) for f in ff]
        self.f += ff
        self.fuv += [list(reversed(u)) for u in uv] if flip else [list(u) for u in uv]
        return o

    def obj(self, name, mat, smooth=True):
        me = bpy.data.meshes.new(name)
        me.from_pydata([tuple(p) for p in self.v], [], self.f)
        me.update()
        if self.fuv:
            uvl = me.uv_layers.new(name="UVMap")
            for poly, luv in zip(me.polygons, self.fuv):
                for li, uv in zip(poly.loop_indices, luv):
                    uvl.data[li].uv = uv
        me.materials.append(mat)
        me.polygons.foreach_set("use_smooth", [smooth] * len(me.polygons))
        me.update()
        ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
        ob_tags[name] = list(self.tag)
        return ob


def ring_faces(nr, nc):
    f = []
    for i in range(nr - 1):
        for j in range(nc):
            j2 = (j + 1) % nc
            f.append((i * nc + j, i * nc + j2, (i + 1) * nc + j2, (i + 1) * nc + j))
    return f


class Piece(tuple):
    """(verts, faces) with an optional per-face UV list in .uv (u = arc length along the loft in TL,
    v = 0..1 around each ring)."""
    uv = None


def loft(rings, a0="c", a1="c"):
    """Closed surface through rings (closed loops of equal length), ends capped with a fan to
    the ring centroid ('c') or to a given apex point.  Carries loft UVs (Piece.uv)."""
    nc = len(rings[0])
    nr = len(rings)
    verts = [V(p) for r in rings for p in r]
    faces = ring_faces(nr, nc)
    cen = [sum(r, V()) / nc for r in rings]
    su = [0.0]
    for a, b in zip(cen, cen[1:]):
        su.append(su[-1] + (b - a).length)
    uvs = []
    for i in range(nr - 1):
        for j in range(nc):
            uvs.append([(su[i], j / nc), (su[i], (j + 1) / nc), (su[i + 1], (j + 1) / nc), (su[i + 1], j / nc)])
    for idx, ap in ((0, a0), (nr - 1, a1)):
        c = cen[idx] if isinstance(ap, str) else V(ap)
        ci = len(verts)
        verts.append(c)
        ue = su[idx] + ((c - cen[idx]).length * (-1 if idx == 0 else 1))
        for j in range(nc):
            if idx == 0:
                faces.append((ci, (j + 1) % nc, j))
                uvs.append([(ue, (j + 0.5) / nc), (su[idx], (j + 1) / nc), (su[idx], j / nc)])
            else:
                faces.append((ci, idx * nc + j, idx * nc + (j + 1) % nc))
                uvs.append([(ue, (j + 0.5) / nc), (su[idx], j / nc), (su[idx], (j + 1) / nc)])
    pc = Piece((verts, faces))
    pc.uv = uvs
    return pc


def catmull(pts, ds=0.004):
    """Smooth 3D Catmull-Rom through pts, resampled to roughly constant spacing ds."""
    P = [V(p) for p in pts]
    if len(P) == 2:
        n = max(2, int((P[1] - P[0]).length / ds) + 1)
        return [P[0].lerp(P[1], k / (n - 1)) for k in range(n)]
    E = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]
    dense = []
    for i in range(1, len(E) - 2):
        p0, p1, p2, p3 = E[i - 1], E[i], E[i + 1], E[i + 2]
        for k in range(24):
            t = k / 24
            dense.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
                                + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t))
    dense.append(P[-1])
    return resample(dense, ds)


def resample(dense, ds):
    Ls = [0.0]
    for a, b in zip(dense, dense[1:]):
        Ls.append(Ls[-1] + (b - a).length)
    n = max(2, int(Ls[-1] / ds) + 1)
    out, j = [], 0
    for k in range(n):
        s = Ls[-1] * k / (n - 1)
        while j < len(Ls) - 2 and Ls[j + 1] < s:
            j += 1
        f = (s - Ls[j]) / max(Ls[j + 1] - Ls[j], 1e-12)
        out.append(dense[j].lerp(dense[j + 1], f))
    return out


def frames(path, up=V((0, 0, 1))):
    """Rotation-minimising frames (t, n, b) along a polyline."""
    tans = []
    for i in range(len(path)):
        a = path[max(i - 1, 0)]
        b = path[min(i + 1, len(path) - 1)]
        tans.append((b - a).normalized())
    n = up - tans[0] * up.dot(tans[0])
    if n.length < 1e-6:
        n = tans[0].orthogonal()
    n.normalize()
    out = []
    for t in tans:
        n = n - t * n.dot(t)
        if n.length < 1e-9:
            n = t.orthogonal()
        n.normalize()
        out.append((t, n, t.cross(n)))
    return out


def tube(path, radius, nside=8, up=V((0, 0, 1)), ry=None, tips=False):
    """Closed tube along path.  radius / ry: float or function of the arc fraction f.
    tips=True closes the ends with a small cone (rounded) instead of a flat cap."""
    fr = frames(path, up)
    rings = []
    N = len(path)
    for i, (p, (t, n, b)) in enumerate(zip(path, fr)):
        f = i / (N - 1)
        r1 = radius(f) if callable(radius) else radius
        r2 = (ry(f) if callable(ry) else ry) if ry is not None else r1
        rings.append([p + n * (r1 * math.cos(2 * math.pi * k / nside)) + b * (r2 * math.sin(2 * math.pi * k / nside))
                      for k in range(nside)])
    a0, a1 = "c", "c"
    if tips:
        r0 = radius(0.0) if callable(radius) else radius
        r9 = radius(1.0) if callable(radius) else radius
        a0 = path[0] - fr[0][0] * (0.6 * r0)
        a1 = path[-1] + fr[-1][0] * (0.6 * r9)
    return loft(rings, a0, a1)


def ellipsoid(c, r, rot=None, nu=14, nv=9):
    rot = rot or Matrix.Identity(3)
    c = V(c)
    rings = []
    for i in range(1, nv):
        ph = math.pi * i / nv
        rings.append([c + rot @ V((r[0] * math.cos(ph), r[1] * math.sin(ph) * math.cos(2 * math.pi * k / nu),
                                   r[2] * math.sin(ph) * math.sin(2 * math.pi * k / nu))) for k in range(nu)])
    return loft(rings, c + rot @ V((r[0], 0, 0)), c + rot @ V((-r[0], 0, 0)))


def blade(p0, p1, w0, w1, thick, wdir=None, side=V((0, 1, 0))):
    """Thin flat blade from p0 to p1 (width w0 -> w1 along wdir, thickness along `side`)."""
    p0, p1 = V(p0), V(p1)
    t = (p1 - p0).normalized()
    side = (side - t * side.dot(t)).normalized()
    if wdir is None:
        wdir = side.cross(t).normalized()
    rings = []
    for f in (0.0, 1.0):                  # linear taper: two rings are exact (N-5 triangle budget)
        p = p0.lerp(p1, f)
        h = max(w0 + (w1 - w0) * f, 0.0004) / 2
        rings.append([p + wdir * h + side * thick / 2, p - wdir * h + side * thick / 2,
                      p - wdir * h - side * thick / 2, p + wdir * h - side * thick / 2])
    return loft(rings, p0 - t * 0.0003, p1 + t * 0.0003)


def wloft(xs, zlo, zhi, wfun, yc=lambda x: 0.0, nz=12):
    """Loft along x: at each station the section spans z in [zlo, zhi] with half-width wfun(x, z)
    around Y = yc(x).  Gives organ shapes that hug the cavity outline."""
    rings = []
    for x in xs:
        lo, hi = zlo(x), zhi(x)
        zs = [lo + (hi - lo) * (0.5 - 0.5 * math.cos(math.pi * k / (nz - 1))) for k in range(nz)]
        ws = [max(wfun(x, z), 0.0004) for z in zs]
        ws[0] = ws[-1] = 0.0003
        ring = [V((X(x), yc(x) + w, z)) for z, w in zip(zs, ws)]
        ring += [V((X(x), yc(x) - w, z)) for z, w in reversed(list(zip(zs, ws)))][1:-1]
        rings.append(ring)
    return loft(rings, "c", "c")


def round_w(z, lo, hi, e=0.008):
    """Soft rounding factor for the top and bottom of a wloft section."""
    a = min(max((z - lo) / e, 0.0), 1.0)
    b = min(max((hi - z) / e, 0.0), 1.0)
    return math.sqrt(a) * math.sqrt(b)


# ----------------------------------------------------------------------------
# materials (Principled BSDF, flat colours from the anatomy reference)
# ----------------------------------------------------------------------------
LAYER = {}
COLORS = {
    "skull": "#EDE3CC", "vertebral_column": "#EDE3CC", "ribs_l": "#EDE3CC", "ribs_r": "#EDE3CC",
    "fin_rays": "#E4D8BC", "fin_supports": "#E6DBC2", "pectoral_girdle_l": "#EDE3CC",
    "pectoral_girdle_r": "#EDE3CC", "pelvic_girdle": "#EDE3CC",
    "red_muscle_l": "#8B1E2B", "red_muscle_r": "#8B1E2B",
    "brain": "#E9D2C4", "spinal_cord": "#F1E6DA", "sinus_venosus": "#5A2A3C", "atrium": "#7A2236",
    "ventricle": "#8E2430", "bulbus_arteriosus": "#E6C5C0", "esophagus": "#D6A9A0", "stomach": "#D8B6A6",
    "intestine": "#D9C2A8", "liver": "#8A4B3A", "gallbladder": "#3E7A3A", "spleen": "#4E1525",
    "swim_bladder": "#E4E7E6", "kidney": "#6B2424", "urinary_bladder": "#EADFB8", "gonad_l": "#E3A23A",
    "gonad_r": "#E3A23A", "pharyngeal_jaws": "#E8DDC2",
}
HEART_RIG = {"sinus_venosus": "b_heart_sv", "atrium": "b_heart_atrium", "ventricle": "b_heart_ventricle",
             "bulbus_arteriosus": "b_heart_bulbus"}
SKELETON = ["skull", "vertebral_column", "ribs_l", "ribs_r", "fin_rays", "fin_supports", "pectoral_girdle_l",
            "pectoral_girdle_r", "pelvic_girdle", "pharyngeal_jaws"]
MUSCLE = ["myomeres_l", "myomeres_r", "red_muscle_l", "red_muscle_r"]
ORGANS = ["brain", "spinal_cord", "sinus_venosus", "atrium", "ventricle", "bulbus_arteriosus", "esophagus",
          "stomach", "intestine", "liver", "gallbladder", "spleen", "swim_bladder", "kidney", "urinary_bladder",
          "gonad_l", "gonad_r"]
INTERNAL = SKELETON + MUSCLE + ORGANS
CAVITY_ORGANS = ["stomach", "intestine", "liver", "gallbladder", "spleen", "swim_bladder", "gonad_l", "gonad_r",
                 "urinary_bladder"]


def mat_solid(name, hexcol, rough=0.55, metal=0.0, alpha=None):
    m, b, nt = T.new_material(name)
    b.inputs["Base Color"].default_value = T.lin(hexcol)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    if alpha is not None:
        b.inputs["Alpha"].default_value = alpha
        try:
            m.surface_render_method = "BLENDED"
        except Exception:
            pass
    m.use_backface_culling = True
    m.diffuse_color = T.lin(hexcol)
    return m


def part_mat(n):
    kw = {}
    if n == "swim_bladder":
        kw = dict(rough=0.3, metal=0.3)
    elif n in ("gallbladder", "urinary_bladder", "atrium"):
        kw = dict(rough=0.3)
    elif n in ("liver", "spleen", "kidney", "ventricle"):
        kw = dict(rough=0.45)
    if n == "urinary_bladder":
        kw["alpha"] = 0.6
    return mat_solid("mat_" + n, COLORS[n], **kw)


# ----------------------------------------------------------------------------
# checks
# ----------------------------------------------------------------------------
def bvh_of(ob):
    me = ob.data
    return BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [tuple(p.vertices) for p in me.polygons])


def nonmanifold(ob):
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    n = sum(1 for e in bm.edges if len(e.link_faces) != 2 or not e.is_contiguous)
    bm.free()
    return n


def shrink_until_clear(ob, others, step=0.97, tries=25):
    me = ob.data
    for k in range(tries):
        b = bvh_of(ob)
        if not any(b.overlap(o) for o in others):
            return k
        c = sum((v.co for v in me.vertices), V()) / len(me.vertices)
        for v in me.vertices:
            v.co = c + (v.co - c) * step
        me.update()
    return tries


def inside_parity(bvh, p, d=V((0.0, 1.0, 0.0))):
    """Point-in-closed-mesh test by counting ray crossings (used where nearest-normal signs are ambiguous)."""
    n, o = 0, p.copy()
    for _ in range(50):
        hit = bvh.ray_cast(o, d)
        if hit[0] is None:
            break
        n += 1
        o = hit[0] + d * 1e-6
    return n % 2 == 1


def depth_in(bvh, p):
    """Signed distance of p inside the closed mesh (positive inside)."""
    loc, nrm, idx, d = bvh.find_nearest(p)
    if loc is None:
        return -1.0
    if (p - loc).dot(nrm) > 0 and not inside_parity(bvh, p):
        return -d
    return d


def run_checks(allobjs):
    print("\n=== internal anatomy checks ===")
    body = allobjs["body"]
    bb = bvh_of(body)
    bv = {n: bvh_of(allobjs[n]) for n in INTERNAL + ["eye_l", "eye_r", "gill_l", "gill_r", "mouth"]}
    problems = 0
    # 1. skin: no part crosses the body surface, every vertex >= ~0.003 inside
    for n in INTERNAL:
        if n == "fin_rays":
            continue
        ob = allobjs[n]
        hits = len(bv[n].overlap(bb))
        worst, outside, wv = 1.0, 0, None
        for v in ob.data.vertices:
            loc, nrm, idx, d = bb.find_nearest(v.co)
            if (v.co - loc).dot(nrm) > 0 and not inside_parity(bb, v.co):
                outside += 1
                d = -d
            if d < worst:
                worst, wv = d, v.co.copy()
        ok = hits == 0 and outside == 0 and worst >= 0.0025
        if n == "skull":                       # the lower jaw lies inside the mouth shell
            ok = hits == 0 or worst > -0.01
        problems += not ok
        print("  [%s] skin   %-18s cross=%4d outside=%4d min_depth=%.4f at x=%.3f y=%.3f lat=%.3f" % (
            "OK " if ok else "BAD", n, hits, outside, worst, 0.5 - wv.x, wv.z, wv.y))
    # 2. organ vs organ and organ vs bone / muscle
    organs = ORGANS + ["eye_l", "eye_r", "gill_l", "gill_r"]
    allowed = {("spinal_cord", "vertebral_column")}
    for i, a in enumerate(organs):
        for b in organs[i + 1:] + SKELETON + MUSCLE:
            if (a, b) in allowed or (b, a) in allowed or (a == "brain" and b == "skull"):
                continue
            k = len(bv[a].overlap(bv[b]))
            if k:
                problems += 1
                print("  [BAD] overlap %-18s x %-18s %d tri pairs" % (a, b, k))
    for a, b in (("red_muscle_l", "myomeres_l"), ("red_muscle_r", "myomeres_r"), ("myomeres_l", "myomeres_r")):
        pairs = bv[a].overlap(bv[b])
        if pairs:
            problems += 1
            me = allobjs[a].data
            xs = [0.5 - me.vertices[me.polygons[i].vertices[0]].co.x for i, j in pairs]
            zs = [me.vertices[me.polygons[i].vertices[0]].co.z for i, j in pairs]
            print("  [BAD] overlap %-18s x %-18s %d tri pairs at x %.3f..%.3f, y %.3f..%.3f" % (
                a, b, len(pairs), min(xs), max(xs), min(zs), max(zs)))
            if os.environ.get("OVLDBG"):
                mb = allobjs[b].data
                for i, j in pairs[:8]:
                    pa = [tuple(round(c, 4) for c in (0.5 - me.vertices[v].co.x, me.vertices[v].co.z, me.vertices[v].co.y)) for v in me.polygons[i].vertices]
                    pb = [tuple(round(c, 4) for c in (0.5 - mb.vertices[v].co.x, mb.vertices[v].co.z, mb.vertices[v].co.y)) for v in mb.polygons[j].vertices]
                    print("      ", pa, "|", pb)
    k = len(bv["brain"].overlap(bv["skull"]))
    print("  [%s] brain touches skull walls: %d tri pairs" % ("OK " if k == 0 else "BAD", k))
    problems += k > 0
    # 3. cavity containment
    for n in CAVITY_ORGANS:
        bad = 0
        for v in allobjs[n].data.vertices:
            x, z, y = 0.5 - v.co.x, v.co.z, abs(v.co.y)
            if y > carve(x, z) - 0.0015:
                bad += 1
        print("  [%s] cavity %-18s vertices outside the cavity: %d" % ("OK " if bad == 0 else "BAD", n, bad))
        problems += bad > 0
    # 4. intestine self-intersection (ignore neighbouring rings)
    me = allobjs["intestine"].data
    polys = [tuple(p.vertices) for p in me.polygons]
    pairs = bv["intestine"].overlap(bv["intestine"])
    selfx = sum(1 for i, j in pairs if abs(min(polys[i]) - min(polys[j])) > 40)
    print("  [%s] intestine self-intersections: %d   length %.2f TL" % ("OK " if selfx == 0 else "BAD", selfx,
                                                                       allobjs["intestine"]["length_TL"]))
    problems += selfx > 0
    # 5. closed meshes
    for n in INTERNAL:
        k = nonmanifold(allobjs[n])
        if k:
            problems += 1
            print("  [BAD] %-18s non-manifold edges: %d" % (n, k))
    print("=== %d problem(s) ===\n" % problems)
    return problems


# ----------------------------------------------------------------------------
def heart_weight_fn(name):
    bn = HEART_RIG[name]
    if name != "bulbus_arteriosus":
        return lambda co, i: {bn: 1.0}
    # the bulbus swells away from its ventricular end: the base ring stays on the head bone
    a, c = V((X(0.2010), 0.0, -0.0930)), V((X(0.1785), 0.0, -0.0860))
    ax = c - a

    def f(co, i):
        u = max(0.0, min(1.0, (co - a).dot(ax) / ax.length_squared))
        w = ss(0.0, 0.35, u)
        return {bn: w, "b_head": 1 - w}
    return f


def weight_fn(name):
    if name in HEART_RIG:
        return heart_weight_fn(name)
    tags = ob_tags[name]
    rigid = {"jaw": "b_jaw", "phx_lo": "b_pharyn_lower", "phx_up": "b_pharyn_upper", "pect_l": "b_pect_l", "pect_r": "b_pect_r", "pelv_l": "b_pelv_l", "pelv_r": "b_pelv_r"}

    def f(co, i):
        t = tags[i] if i < len(tags) else None
        if t in rigid:
            return {rigid[t]: 1.0}
        return T.chain_weights(0.5 - co.x)
    return f


def build(mod, objs, arm):
    global T, COL, BODY_BVH
    T = mod
    COL = T.Pchip(_COLX, _COLY)
    BODY_BVH = bvh_of(objs["body"])
    import int_skeleton as S
    import int_muscle as Mu
    import int_organs as O
    new = {}
    m = part_mat
    new["skull"] = S.build_skull(m("skull"))
    new["vertebral_column"] = S.build_vertebral_column(m("vertebral_column"))
    new["ribs_l"] = S.build_ribs(1, m("ribs_l"))
    new["ribs_r"] = S.build_ribs(-1, m("ribs_r"))
    new["fin_rays"] = S.build_fin_rays(objs, m("fin_rays"))
    new["fin_supports"] = S.build_fin_supports(m("fin_supports"))
    new["pectoral_girdle_l"] = S.build_pectoral_girdle(1, m("pectoral_girdle_l"))
    new["pectoral_girdle_r"] = S.build_pectoral_girdle(-1, m("pectoral_girdle_r"))
    new["pelvic_girdle"] = S.build_pelvic_girdle(m("pelvic_girdle"))
    new["pharyngeal_jaws"] = S.build_pharyngeal_jaws(m("pharyngeal_jaws"))

    col = Mu.make_myo_texture()
    col = 0.25 * (col[0::2, 0::2] + col[1::2, 0::2] + col[0::2, 1::2] + col[1::2, 1::2])  # 1024 x 512
    img = T.save_image("tex_myomeres", col, "myomeres.jpg", "JPEG", quality=88)
    import int_tex
    hg = Mu.MYO_HGT
    nm = int_tex.normal_map(hg, 3.0)
    nm = 0.25 * (nm[0::2, 0::2] + nm[1::2, 0::2] + nm[0::2, 1::2] + nm[1::2, 1::2])      # 1024 x 512
    nimg = T.save_image("tex_myomeres_normal", nm, "myomeres_normal.png", "PNG", colorspace="Non-Color")
    for side, sfx in ((1, "_l"), (-1, "_r")):
        new["myomeres" + sfx] = Mu.build_myomeres(side, T.mat_tex("mat_myomeres" + sfx, img, rough=0.5,
                                                                  normal_img=nimg, normal_strength=0.6))
        new["red_muscle" + sfx] = Mu.build_red_muscle(side, m("red_muscle" + sfx))

    new["brain"] = O.build_brain(m("brain"))
    new["spinal_cord"] = O.build_spinal_cord(m("spinal_cord"))
    # the heart is one S-shaped tube: each later chamber is moulded onto the one it receives from / sends
    # to (atrium -> ventricle, sinus venosus -> atrium, bulbus -> ventricle), so they sit on shared contact
    # faces joined by short necks at the openings, without intersecting (reference I-5)
    done = {}
    for n in ("ventricle", "atrium", "sinus_venosus", "bulbus_arteriosus"):
        M = Mesh()
        pc = O.HEART[n]()
        M.add(pc, uv=O.uvn(pc))
        ob = M.obj(n, m(n))
        if n in O.HEART_CONTACT:
            tgt = O.HEART_CONTACT[n]
            gap = O.HEART_GAP
            for _ in range(6):
                mv, dmin = O.snap_contact(ob, bvh_of(done[tgt]), gap, *O.HEART_SNAP[n])
                if not bvh_of(ob).overlap(bvh_of(done[tgt])):
                    break
                ob.data.vertices.foreach_set("co", [c for v in O._snap_rest for c in v])
                ob.data.update()
                gap *= 1.6
            print("  heart: %s moulded onto %s (%d verts moved, gap was %.4f, contact gap %.4f)" % (
                n, tgt, mv, dmin, gap))
        k = shrink_until_clear(ob, [bvh_of(d) for d in done.values()])
        if k:
            print("  heart: %s shrunk %d steps to clear its neighbours" % (n, k))
        done[n] = ob
        new[n] = ob
    new["esophagus"] = O.build_esophagus(m("esophagus"))
    new["stomach"] = O.build_stomach(m("stomach"))
    new["liver"] = O.build_liver(m("liver"))
    new["gallbladder"] = O.build_gallbladder(m("gallbladder"), new["liver"])
    new["spleen"] = O.build_spleen(m("spleen"))
    new["swim_bladder"] = O.build_swim_bladder(m("swim_bladder"))
    new["kidney"] = O.build_kidney(m("kidney"))
    new["urinary_bladder"] = O.build_urinary_bladder(m("urinary_bladder"))
    new["gonad_l"] = O.build_gonad(1, m("gonad_l"))
    new["gonad_r"] = O.build_gonad(-1, m("gonad_r"))
    new["intestine"] = O.build_intestine(m("intestine"))

    for n, ob in new.items():
        LAYER[n] = "skeleton" if n in SKELETON else "muscle" if n in MUSCLE else "organ"
        ob["layer"] = LAYER[n]
        T.skin(ob, arm, weight_fn(n))
    allobjs = dict(objs)
    allobjs.update(new)
    import int_circ
    circ = int_circ.build(T, allobjs, arm)
    allobjs.update(circ)
    import int_digest
    dig = int_digest.build(T, allobjs, arm)
    allobjs.update(dig)
    import int_tex
    int_tex.apply(T, allobjs)
    run_checks(allobjs)
    int_circ.run_checks(allobjs)
    int_digest.run_checks(allobjs)
    tri = {"skeleton": 0, "muscle": 0, "organ": 0}
    for n, ob in new.items():
        ob.data.calc_loop_triangles()
        tri[LAYER[n]] += len(ob.data.loop_triangles)
    print("INTERNAL TRIANGLES BY LAYER", tri)
    new.update(circ)
    new.update(dig)
    return new

"""Circulatory and respiratory detail of the Nile tilapia (specs/tilapia-systems-circ-resp.md sections 1, 2,
3 and 6; geometry from specs/tilapia-anatomy-reference.md "Circulatory and respiratory detail", C-0 .. C-5).

Called from build_internal.build():   int_circ.build(T, allobjs, arm)  -> 14 new objects
  ventral_aorta, afferent_branchial_l/_r, efferent_branchial_l/_r, dorsal_aorta, cardinal_veins,
  hepatic_portal_vein, hepatic_vein, buccal_cavity, opercular_cavity_l/_r (layer organ),
  gill_arches_l/_r (layer skeleton).
Called from build_tilapia.main() after the actions exist:   int_circ.build_paths(arm)
  -> the flow-path empties path_<path_id>_<NN>, each parented to a bone.

Vessels are closed 8-sided tubes with rounded ends along Catmull-Rom curves through the reference route
points.  Each route is then relaxed by a small clearance solver (moves of at most a few thousandths of TL,
inside the reference tolerance of 0.005) so that the tube keeps a gap to every neighbouring part, except
where the reference allows a vessel to enter or touch a part (C-0 allowed overlaps).
Coordinates: reference (x, y, Y) = (distance from the snout, height, lateral; + = left);
Blender X = 0.5 - x, Y = Y, Z = y.
"""
import bpy, bmesh, math
import numpy as np
from mathutils import Vector as V, Matrix
from mathutils.bvhtree import BVHTree
import build_internal as B
from build_internal import X, interp, Mesh, tube, catmull, resample, ss

T = None                      # build_tilapia module


def Q(x, y, Y=0.0):
    return V((X(x), Y, y))


def mir(p):
    return V((p.x, -p.y, p.z))


SIDES = ((1, "_l"), (-1, "_r"))

# ----------------------------------------------------------------------------------------------
# parts, layers, colours (C-1)
# ----------------------------------------------------------------------------------------------
COLORS = {
    "ventral_aorta": "#7B2D52", "afferent_branchial_l": "#7B2D52", "afferent_branchial_r": "#7B2D52",
    "efferent_branchial_l": "#E0283C", "efferent_branchial_r": "#E0283C", "dorsal_aorta": "#E0283C",
    "cardinal_veins": "#6A2A50", "hepatic_portal_vein": "#6E3346", "hepatic_vein": "#6A2A50",
    "buccal_cavity": "#9FD3E6", "opercular_cavity_l": "#7FC3DC", "opercular_cavity_r": "#7FC3DC",
    "gill_arches_l": "#E6CFC4", "gill_arches_r": "#E6CFC4",
}
VOLUMES = {"buccal_cavity", "opercular_cavity_l", "opercular_cavity_r"}
NEW = ["ventral_aorta", "afferent_branchial_l", "afferent_branchial_r", "efferent_branchial_l",
       "efferent_branchial_r", "dorsal_aorta", "cardinal_veins", "hepatic_portal_vein", "hepatic_vein",
       "buccal_cavity", "opercular_cavity_l", "opercular_cavity_r", "gill_arches_l", "gill_arches_r"]
# parts in or at the gill chamber: the chamber is a pocket of the `body` surface under the gill cover,
# so "inside the skin" is tested against the outer skin envelope (body with the pocket filled)
GILL_REGION = {"afferent_branchial_l", "afferent_branchial_r", "efferent_branchial_l", "efferent_branchial_r",
               "gill_arches_l", "gill_arches_r", "opercular_cavity_l", "opercular_cavity_r"}
# parts that must pass through the gill-chamber wall of `body` (the gills lie in the chamber, the
# aortae inside the head): crossings of `body` are reported, not failed
CROSS_CHAMBER_WALL = {"afferent_branchial_l", "afferent_branchial_r", "efferent_branchial_l",
                      "efferent_branchial_r", "gill_arches_l", "gill_arches_r"}

ALLOWED = set()


def allow(a, b):
    ALLOWED.add((a, b))
    ALLOWED.add((b, a))


allow("ventral_aorta", "bulbus_arteriosus")
for _s in ("_l", "_r"):
    allow("afferent_branchial" + _s, "ventral_aorta")
    for _p in ("afferent_branchial", "efferent_branchial"):         # C-0 overlap 4
        allow(_p + _s, "gill_arches" + _s)
        allow(_p + _s, "gill" + _s)
    allow("efferent_branchial" + _s, "dorsal_aorta")
allow("efferent_branchial_l", "efferent_branchial_r")              # the aortic roots unite
allow("afferent_branchial_l", "afferent_branchial_r")              # both trunks leave the ventral aorta
allow("gill_arches_l", "gill_arches_r")                            # basibranchial rod on the midline
allow("cardinal_veins", "kidney")                                  # C-0 overlap 1
allow("cardinal_veins", "sinus_venosus")
allow("dorsal_aorta", "intestine")                                 # gut artery ends on the hepatic loop
allow("hepatic_portal_vein", "liver")                              # C-0 overlap 3
allow("hepatic_portal_vein", "intestine")
allow("hepatic_vein", "liver")
allow("hepatic_vein", "sinus_venosus")
allow("buccal_cavity", "esophagus")                                # the pharynx joins the oesophagus

CENTER = {}                 # part -> list of centre lines (lists of Vector), for the flow paths
OB = {}                     # name -> BVHTree of every part (rest pose), grows as parts are built
ENV = None                  # BVH of the skin envelope
BODY = None


def mat_for(n):
    m, b, nt = T.new_material("mat_" + n)
    b.inputs["Base Color"].default_value = T.lin(COLORS[n])
    b.inputs["Roughness"].default_value = 0.35 if n not in VOLUMES else 0.15
    if n in VOLUMES:
        b.inputs["Alpha"].default_value = 0.25
        try:
            m.surface_render_method = "BLENDED"
        except Exception:
            pass
    m.use_backface_culling = True
    m.diffuse_color = T.lin(COLORS[n])[:3] + ((0.25,) if n in VOLUMES else (1.0,))
    return m


def envelope_bvh(body):
    """Outer skin: the body surface with the gill-chamber pocket under the cover filled in."""
    vs = []
    for v in body.data.vertices:
        p = v.co.copy()
        x = 0.5 - p.x
        if 0.12 < x < 0.31 and -0.15 < p.z < 0.12:
            hw = T.half_width(x, p.z)
            if abs(p.y) < hw - 1e-5:
                p.y = math.copysign(hw, p.y if abs(p.y) > 1e-9 else 1.0)
        vs.append(p)
    return BVHTree.FromPolygons(vs, [tuple(f.vertices) for f in body.data.polygons])


# ----------------------------------------------------------------------------------------------
# gill arches (C-2.1)
# ----------------------------------------------------------------------------------------------
def bar_depth(k, x, z):
    """Depth of the lateral bar of arch k under the skin: the built filament-base strip depth + 0.0015
    (reference C-2.1, option "0.0015 deeper"; the strip itself was removed from `gill`)."""
    tipgap, dbase, dtip = T.ARCHES[k]
    hw = T.half_width(x, z)
    ch = min(T.OP_DEPTH, 0.6 * hw) * T.smoothstep(0.010, 0.022, hw)
    base = dbase if ch >= T.OP_DEPTH else min(dbase, 0.9 * ch)
    return base + 0.0025 + 0.0015


def arch_pts(k, side, dd=0.0, t0=0.12, t1=0.93, n=28):
    """Points along arch k (top t0 -> bottom t1 of the gill-cover edge parameter), dd deeper than the bar."""
    tipgap = T.ARCHES[k][0]
    out = []
    for t in np.linspace(t0, t1, n):
        o2 = T.op_out_normal(t)
        L = 0.016 + 0.012 * math.sin(math.pi * (t - 0.12) / 0.81)
        b = T.OP_R.at(t) - o2 * (tipgap + L)
        S = T.surf(b.x, b.y, side)
        nn = T.surf_normal(b.x, b.y, side)
        out.append(S - nn * (bar_depth(k, b.x, b.y) + dd))
    return out


UPPER_LIMB = [[(0.193, 0.038, 0.022), (0.190, 0.012, 0.013)],
              [(0.212, 0.040, 0.024), (0.200, 0.010, 0.013)],
              [(0.232, 0.044, 0.029), (0.208, 0.009, 0.013)],
              [(0.250, 0.048, 0.033), (0.226, 0.020, 0.030), (0.214, 0.008, 0.013)]]
LOWER_LIMB = [[(0.160, -0.060, 0.012), (0.155, -0.062, 0.0)],
              [(0.172, -0.064, 0.010), (0.168, -0.062, 0.0)],
              [(0.188, -0.072, 0.012), (0.182, -0.063, 0.0)],
              [(0.203, -0.084, 0.018), (0.196, -0.068, 0.008), (0.192, -0.064, 0.0)]]


def sideP(p, side):
    return Q(p[0], p[1], side * p[2])


# ----------------------------------------------------------------------------------------------
# clearance solver
# ----------------------------------------------------------------------------------------------
def solve(pts, rad, names, ex0=(), ex1=(), L0=0.0, L1=0.0, exall=(), contain=None, cmargin=0.003,
          margin=0.0007, iters=40, maxmove=0.006, fix0=True, fix1=True):
    P = [p.copy() for p in pts]
    O = [p.copy() for p in pts]
    N = len(P)
    s = [0.0]
    for a, b in zip(P, P[1:]):
        s.append(s[-1] + (b - a).length)
    Lt = s[-1]
    act = []
    for i in range(N):
        e = set(exall)
        if s[i] < L0:
            e |= set(ex0)
        if Lt - s[i] < L1:
            e |= set(ex1)
        act.append([n for n in names if n not in e and n in OB])
    for it in range(iters):
        moved = 0.0
        for i in range(N):
            if (i == 0 and fix0) or (i == N - 1 and fix1):
                continue
            r = rad(i / (N - 1))
            p = P[i]
            d = V()
            need = r + margin
            for nm in act[i]:
                loc, nrm, _, dist = OB[nm].find_nearest(p, need + 0.003)
                if loc is None:
                    continue
                sd = (p - loc).dot(nrm)
                if sd < 0:
                    d += (loc - p) + nrm * need
                elif dist < need:
                    d += (p - loc).normalized() * (need - dist)
            if contain is not None:
                loc, nrm, _, dist = contain.find_nearest(p)
                if loc is not None:
                    nc = r + cmargin
                    if (p - loc).dot(nrm) > 0:
                        d += (loc - p) - nrm * nc
                    elif dist < nc:
                        d += -nrm * (nc - dist)
            P[i] = p + d * 0.6
            moved = max(moved, d.length)
        for i in range(1, N - 1):
            P[i] = P[i] * 0.7 + (P[i - 1] + P[i + 1]) * 0.15
        for i in range(N):
            dv = P[i] - O[i]
            if dv.length > maxmove:
                P[i] = O[i] + dv.normalized() * maxmove
        if moved < 1e-5 and it > 3:
            break
    worst = max((P[i] - O[i]).length for i in range(N))
    return P, worst


class Part:
    """One new object made of tube pieces (each solved against the parts built before it)."""

    def __init__(self, name):
        self.name = name
        self.M = Mesh()
        self.lines = []
        self.moves = []

    def piece(self, ctrl, rad, solve_kw=None, ds=0.005, nside=8, tag=None):
        pts = catmull(ctrl, 0.0015)
        if solve_kw is not None:
            kw = dict(solve_kw)
            names = kw.pop("names", None) or OBST_NAMES
            pts, worst = solve(pts, rad, names, **kw)
            self.moves.append(worst)
            pts = resample(pts, ds)
        else:
            pts = resample(pts, ds)
        self.M.add(tube(pts, rad, nside=nside, tips=True), tag=tag)
        self.lines.append(pts)
        return pts

    def done(self):
        ob = self.M.obj(self.name, mat_for(self.name))
        CENTER[self.name] = self.lines
        OB[self.name] = B.bvh_of(ob)
        if self.moves:
            print("  circ: %-22s %2d pieces, solver max move %.4f TL" % (self.name, len(self.lines), max(self.moves)))
        return ob


def taper(r0, r1):
    return lambda f: r0 + (r1 - r0) * f


def two_part(fs, r_a, r_b0, r_b1):
    """Radius r_a for the arc fraction < fs, then r_b0 -> r_b1."""
    return lambda f: r_a if f < fs else r_b0 + (r_b1 - r_b0) * (f - fs) / max(1e-6, 1 - fs)


def arc_frac(ctrl_a, ctrl_all):
    a = sum((q - p).length for p, q in zip(ctrl_a, ctrl_a[1:]))
    t = sum((q - p).length for p, q in zip(ctrl_all, ctrl_all[1:]))
    return a / max(t, 1e-9)


OBST_NAMES = []


# ----------------------------------------------------------------------------------------------
# vessel routes (C-1), left side; the right side mirrors Y and is solved on its own
# ----------------------------------------------------------------------------------------------
VA_ROUTE = [(0.1840, -0.0878, 0.0), (0.1785, -0.0860, 0.0), (0.170, -0.0835, 0.0), (0.160, -0.0790, 0.0),
            (0.150, -0.0750, 0.0), (0.145, -0.0730, 0.0)]
AFF_CONN = [[(0.150, -0.0750, 0.003), (0.155, -0.068, 0.015), (0.162, -0.060, 0.025)],
            [(0.162, -0.0800, 0.003), (0.168, -0.077, 0.012), (0.176, -0.074, 0.020)],
            [(0.183, -0.0895, 0.012), (0.190, -0.089, 0.018)],
            [(0.183, -0.0895, 0.012), (0.194, -0.096, 0.018), (0.203, -0.101, 0.020)]]
AFF34_TRUNK = [(0.1735, -0.0849, 0.000), (0.1765, -0.0856, 0.004), (0.183, -0.0895, 0.012)]
EPI = [[(0.192, 0.040, 0.022), (0.186, 0.030, 0.014), (0.182, 0.026, 0.012)],
       [(0.214, 0.045, 0.025), (0.211, 0.036, 0.018), (0.208, 0.029, 0.012)],
       [(0.232, 0.049, 0.027), (0.222, 0.038, 0.020), (0.214, 0.029, 0.010)],
       [(0.247, 0.053, 0.031), (0.234, 0.040, 0.026), (0.224, 0.033, 0.018), (0.218, 0.029, 0.006)]]
ROOT = [(0.180, 0.026, 0.012), (0.196, 0.027, 0.012), (0.208, 0.029, 0.012), (0.215, 0.028, 0.008),
        (0.2225, 0.029, 0.0005)]
CAROTID = [(0.196, 0.027, 0.012), (0.170, 0.028, 0.010), (0.146, 0.0295, 0.006), (0.132, 0.0293, 0.005)]
GUT_ART = [(0.2472, 0.031, 0.0), (0.2545, 0.0215, -0.001), (0.2640, 0.012, -0.004),
           (0.273, 0.005, -0.010), (0.282, -0.008, -0.015), (0.292, -0.020, -0.019), (0.300, -0.028, -0.022)]
PCV = [(0.548, 0.0195, 0.002), (0.530, 0.0220, 0.006), (0.450, 0.0280, 0.008), (0.375, 0.0340, 0.008),
       (0.300, 0.0390, 0.008), (0.262, 0.0370, 0.010), (0.249, 0.0280, 0.015), (0.241, 0.0150, 0.023)]
ACV = [(0.125, 0.032, 0.022), (0.150, 0.029, 0.024), (0.180, 0.028, 0.024), (0.210, 0.022, 0.025),
       (0.225, 0.019, 0.024), (0.241, 0.015, 0.023)]
DUCT = [(0.241, 0.015, 0.023), (0.243, 0.000, 0.029), (0.244, -0.020, 0.030), (0.244, -0.040, 0.026),
        (0.243, -0.055, 0.019), (0.242, -0.064, 0.012), (0.2418, -0.0680, 0.0085)]
HPV = [(0.4785, -0.0880, 0.0), (0.470, -0.0805, 0.0), (0.445, -0.0770, 0.0), (0.420, -0.0770, -0.002),
       (0.395, -0.0785, -0.004), (0.370, -0.0805, -0.005), (0.350, -0.0830, -0.004), (0.338, -0.0840, -0.002),
       (0.328, -0.0830, -0.001)]
def hpv_route():
    """Hepatic portal vein: from the gut crossing at the centre of the two intestine coils (int_organs), forward
    along the median slot between them, then to the liver."""
    import int_organs as O
    O.intestine_path()
    cx, cz = O.SEG["cross_point"]
    print("  circ: portal vein starts at the coil crossing (%.4f, %.4f)" % (cx, cz))
    return [(cx, cz, 0.0), (cx - 0.010, cz + 0.0065, 0.0), (0.428, -0.0830, 0.0), (0.408, -0.0805, 0.0),
            (0.392, -0.0790, -0.003), (0.370, -0.0805, -0.005), (0.350, -0.0830, -0.004), (0.338, -0.0840, -0.002),
            (0.328, -0.0830, -0.001)]


HV = [(0.280, -0.072, 0.0), (0.265, -0.070, 0.0), (0.2525, -0.070, 0.0), (0.2466, -0.071, 0.0)]
GUT_ART_OFF = 0.0063        # gut artery axis beside the hepatic loop: intestine radius + gap + artery radius
GUT_ART_STOP = 0.010        # the artery ends this far (arc length) before the coil entry, on the intestine


def gut_art_route():
    """Gut (coeliacomesenteric) artery, part of dorsal_aorta (QA C-2 of the digestive report): down from the
    dorsal aorta (GUT_ART) to the hepatic loop of the intestine, then along the loop on its outer side
    (horizontal normal of the loop, the right side where the loop runs back) to just before the entry of
    the proximal coil, where the capillary run of path_blood_gut begins."""
    import int_organs as O
    gut = O.intestine_path()
    S = arc(gut)
    he = O.SEG["hepatic_end"]
    i0 = next(i for i, p in enumerate(gut) if 0.5 - p.x >= 0.305 and S[i] > 0.02)
    i1 = max(i for i in range(len(gut)) if S[i] <= he - GUT_ART_STOP)
    pts = []
    for i in range(i0, i1 + 1, 3):
        a, b = gut[max(i - 1, 0)], gut[min(i + 1, len(gut) - 1)]
        t = (b - a).normalized()
        n = -t.cross(V((0, 0, 1)))
        if n.length < 1e-6:
            continue
        pts.append(gut[i] + n.normalized() * GUT_ART_OFF)
    return P3(GUT_ART[:-1]) + pts


def P3(lst, side=1):
    return [Q(a, b, side * c) for a, b, c in lst]


def build_vessels(objs):
    out = {}
    # ---- gill arches (skeleton layer), rigid to the head
    for side, sfx in SIDES:
        A = Part("gill_arches" + sfx)
        for k in range(4):
            bar = arch_pts(k, side)
            A.piece(bar, lambda f: 0.0010 + 0.0005 * math.sin(math.pi * f), ds=0.0055, nside=6)
            kw = dict(exall={"gill" + sfx}, contain=ENV, cmargin=0.0015, maxmove=0.003)
            A.piece([bar[0]] + P3(UPPER_LIMB[k], side), lambda f: 0.0010, kw, ds=0.005, nside=6)
            A.piece([bar[-1]] + P3(LOWER_LIMB[k], side), lambda f: 0.0010, kw, ds=0.005, nside=6)
        if side > 0:                         # basibranchial rod, shared (in gill_arches_l only)
            A.piece(P3([(0.150, -0.061, 0.0), (0.1725, -0.0625, 0.0), (0.195, -0.064, 0.0)]), lambda f: 0.0015,
                    dict(contain=BODY, maxmove=0.003), ds=0.006, nside=6)
        out[A.name] = A.done()

    # ---- ventral aorta
    A = Part("ventral_aorta")
    A.piece(P3(VA_ROUTE), taper(0.00225, 0.0015), dict(ex0={"bulbus_arteriosus"}, L0=0.009, contain=BODY))
    out[A.name] = A.done()

    # ---- afferent branchial arteries: connection from the ventral aorta, then up the arch, lateral
    for side, sfx in SIDES:
        A = Part("afferent_branchial" + sfx)
        gl = {"gill" + sfx, "gill_arches" + sfx}
        A.piece(P3(AFF34_TRUNK, side), lambda f: 0.00125,
                dict(ex0={"ventral_aorta"}, L0=0.006, exall=gl, contain=BODY))
        for k in range(4):
            arch = list(reversed(arch_pts(k, side, dd=-0.002, t0=0.125, t1=0.925)))
            conn = P3(AFF_CONN[k], side)
            ctrl = conn + arch
            fs = arc_frac(conn + arch[:1], ctrl)
            ex0 = {"ventral_aorta"} if k < 2 else set()
            A.piece(ctrl, two_part(fs, 0.00125, 0.00125, 0.0006),
                    dict(ex0=ex0, L0=0.006, exall=gl, contain=ENV, cmargin=0.0015, maxmove=0.004))
        out[A.name] = A.done()

    # ---- efferent branchial arteries + epibranchials, aortic root, carotid (medial)
    for side, sfx in SIDES:
        A = Part("efferent_branchial" + sfx)
        gl = {"gill" + sfx, "gill_arches" + sfx}
        other = {"efferent_branchial_l"} if side < 0 else set()
        for k in range(4):
            arch = list(reversed(arch_pts(k, side, dd=+0.002, t0=0.12 if k < 3 else 0.19, t1=0.925)))
            epi = P3(EPI[k], side)
            ctrl = arch + epi
            fs = arc_frac(arch, ctrl)
            A.piece(ctrl, lambda f, fs=fs: (0.0006 + (0.00125 - 0.0006) * f / fs) if f < fs else 0.00125,
                    dict(exall=gl, contain=ENV, cmargin=0.0015, maxmove=0.004))
        A.piece(P3(ROOT, side), taper(0.0015, 0.00175),
                dict(ex1=other | {"gill_arches_l", "gill_arches_r"}, L1=0.008, contain=BODY, maxmove=0.004))
        A.piece(P3(CAROTID, side), taper(0.0011, 0.00075), dict(contain=BODY, maxmove=0.004))
        out[A.name] = A.done()

    # ---- dorsal aorta (+ caudal artery) and the gut (coeliacomesenteric) artery
    A = Part("dorsal_aorta")
    xs = [0.2215, 0.2225, 0.232, 0.245, 0.260] + [0.28 + 0.02 * i for i in range(28)] + [0.834]
    xs = sorted(set(x for x in xs if x <= 0.834))
    ctrl = [Q(x, B.da_z(x)) for x in xs]
    A.piece(ctrl, lambda f: B.da_r(xs[0] + (xs[-1] - xs[0]) * f),
            dict(ex0={"efferent_branchial_l", "efferent_branchial_r"}, L0=0.012, contain=BODY, maxmove=0.0012,
                 margin=0.0006), ds=0.0035)
    start = Q(0.2465, B.da_z(0.2465) - 0.0004)
    A.piece([start] + gut_art_route(), taper(0.00125, 0.0008),
            dict(ex1={"intestine"}, L1=0.006, contain=BODY, maxmove=0.004))
    out[A.name] = A.done()

    # ---- cardinal veins: caudal vein, posterior and anterior cardinals, ducts of Cuvier
    A = Part("cardinal_veins")
    xs = [0.836 - 0.02 * i for i in range(14)] + [0.565]
    cv = [Q(x, B.cv_z(x)) for x in sorted(set(xs), reverse=True) if x >= 0.565] + [Q(0.548, 0.0195)]
    A.piece(cv, lambda f: B.cv_r(0.836 - (0.836 - 0.548) * f),
            dict(ex1={"kidney"}, L1=0.012, names=[n for n in OBST_NAMES if n != "dorsal_aorta"] + ["dorsal_aorta"],
                 contain=BODY, maxmove=0.0025, margin=0.0005), ds=0.007)
    for side, sfx in SIDES:
        A.piece(P3(PCV, side), lambda f: 0.0016, dict(exall={"kidney"}, contain=BODY, maxmove=0.003), ds=0.007)
        A.piece(P3(ACV, side), lambda f: 0.0015, dict(contain=BODY, maxmove=0.006))
        A.piece(P3(DUCT, side), lambda f: 0.00225, dict(ex1={"sinus_venosus"}, L1=0.008, contain=BODY, maxmove=0.006))
    out[A.name] = A.done()

    # ---- hepatic portal vein, hepatic vein
    A = Part("hepatic_portal_vein")
    A.piece(P3(hpv_route()), lambda f: 0.00175, dict(ex0={"intestine"}, L0=0.010, ex1={"liver"}, L1=0.016,
                                              contain=BODY, maxmove=0.008, margin=0.0006))
    out[A.name] = A.done()
    A = Part("hepatic_vein")
    A.piece(P3(HV), lambda f: 0.0020, dict(ex0={"liver"}, L0=0.030, ex1={"sinus_venosus"}, L1=0.005,
                                            contain=BODY, maxmove=0.004))
    out[A.name] = A.done()
    return out


# ----------------------------------------------------------------------------------------------
# buccal cavity (C-2.2): lofted sections, two lateral pockets, a notch for the pharyngeal jaws,
# merged with a voxel remesh, then shrunk locally until it clears its neighbours
# ----------------------------------------------------------------------------------------------
BUCCAL = [(0.010, -0.003, -0.016, 0.006), (0.030, 0.004, -0.027, 0.013), (0.060, 0.010, -0.040, 0.019),
          (0.090, 0.013, -0.050, 0.023), (0.120, 0.018, -0.056, 0.027), (0.150, 0.020, -0.057, 0.030),
          (0.180, 0.018, -0.055, 0.032), (0.205, 0.012, -0.050, 0.034)]
POCKET = [(0.192, 0.014, -0.052, 0.008, 0.034), (0.205, 0.012, -0.050, 0.012, 0.034),
          (0.225, 0.008, -0.040, 0.012, 0.036), (0.238, 0.004, -0.030, 0.020, 0.038)]


def ring(x, top, bot, yc, hw, n=24, e=2.4, widest=0.55):
    zc = bot + widest * (top - bot)
    out = []
    for k in range(n):
        a = 2 * math.pi * k / n
        c, s = math.cos(a), math.sin(a)
        h = (top - zc) if s >= 0 else (zc - bot)
        out.append(V((X(x), yc + hw * math.copysign(abs(c) ** (2 / e), c), zc + h * math.copysign(abs(s) ** (2 / e), s))))
    return out


def eval_mesh(ob):
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    print("    eval %-14s %s -> %d faces" % (ob.name, [m.type for m in ob.modifiers], len(me.polygons)))
    old = ob.data
    ob.modifiers.clear()
    ob.data = me
    nm = old.name
    bpy.data.meshes.remove(old)
    me.name = nm


def push_clear(ob, names, margins, contain, cmargin, iters=60, step=0.0004):
    """Shrink a closed volume locally (vertices move along their inward normals) until no vertex is
    within `margin` of a neighbour, no face crosses one, and every vertex is `cmargin` inside `contain`."""
    me = ob.data
    names = [n for n in names if n in OB]
    near = {}

    def refresh():
        near.clear()
        for v in me.vertices:
            near[v.index] = [n for n in names if OB[n].find_nearest(v.co, 0.010)[0] is not None]
    refresh()
    used = sorted({n for l in near.values() for n in l})
    for it in range(iters):
        if it and it % 25 == 0:
            refresh()
            used = sorted({n for l in near.values() for n in l})
        me.update()
        bad = 0
        for v in me.vertices:
            p = v.co
            hit = 0.0
            for nm in near[v.index]:
                mg = margins.get(nm, margins["*"])
                loc, nrm, _, d = OB[nm].find_nearest(p, mg + 0.004)
                if loc is not None and ((p - loc).dot(nrm) < 0 or d < mg):
                    inside = (p - loc).dot(nrm) < 0
                    hit = max(hit, min(0.002, (d + mg) if inside else (mg - d + 0.0002)))
            if contain is not None:
                loc, nrm, _, d = contain.find_nearest(p, cmargin + 0.004)
                if loc is not None and ((p - loc).dot(nrm) > 0 or d < cmargin):
                    hit = max(hit, step)
            if hit:
                v.co = p - v.normal * max(step, hit)
                bad += 1
        bv = B.bvh_of(ob)
        marked = set()
        for nm in used + (["_contain"] if contain is not None else []):
            tree = contain if nm == "_contain" else OB[nm]
            for i, j in bv.overlap(tree):
                marked.update(me.polygons[i].vertices)
        for vi in marked:
            me.vertices[vi].co -= me.vertices[vi].normal * step
        bad += len(marked)
        if it % 4 == 3:                                   # light smoothing keeps the shell even
            bm = bmesh.new()
            bm.from_mesh(me)
            bmesh.ops.smooth_vert(bm, verts=bm.verts, factor=0.25, use_axis_x=True, use_axis_y=True, use_axis_z=True)
            bm.to_mesh(me)
            bm.free()
        if it % 10 == 0:
            print("    clearance pass %3d: %d vertices moved" % (it, bad), flush=True)
        if bad == 0 and it > 2:
            break
    me.update()
    return it


def ray_ring(c, targets, names, margins, dflt=0.0012):
    """Clip each target point of a section ring to the first part hit on the ray from the centre c."""
    out = []
    for t in targets:
        d = t - c
        L = d.length
        if L < 1e-9:
            out.append(L)
            continue
        d = d / L
        r = L
        for nm in names:
            hit = OB[nm].ray_cast(c, d, L + 0.01)
            if hit[0] is not None:
                r = min(r, hit[3] - margins.get(nm, dflt))
        out.append(max(r, 0.0006))
    return out


def clipped_loft(stations, names, margins, nr=28, round_ends=(True, True), passes=40):
    """stations: list of (centre, [target ring points]).  Each ring is clipped by ray casts from its
    centre, the radii are smoothed (never above the clipped value) and lofted into a closed shell.  Then,
    while any face of the shell still cuts a neighbour (faces span between the rays), the radii at that
    face's vertices are reduced."""
    cs = [c for c, _ in stations]
    dirs = [[(t - c).normalized() if (t - c).length > 1e-9 else V((0, 0, 1)) for t in tg] for c, tg in stations]
    R = [ray_ring(c, tg, names, margins) for c, tg in stations]
    raw = [list(r) for r in R]
    for _ in range(2):                                   # smooth along x and around, keep the clearance
        S = []
        for i in range(len(R)):
            row = []
            for k in range(nr):
                v = (2 * R[i][k] + R[i][(k - 1) % nr] + R[i][(k + 1) % nr]
                     + R[max(i - 1, 0)][k] + R[min(i + 1, len(R) - 1)][k]) / 6
                row.append(min(v, raw[i][k]))
            S.append(row)
        R = S
    near = [n for n in names if any(OB[n].find_nearest(c, 0.06)[0] is not None for c in cs)]

    def make():
        rings = [[c + d * r for d, r in zip(ds, rr)] for c, ds, rr in zip(cs, dirs, R)]
        idx = [(i, k) for i in range(len(rings)) for k in range(nr)]

        def shrink(ring, f, dx):
            c = sum(ring, V()) / nr
            return [c + (q - c) * f + V((dx, 0, 0)) for q in ring]
        pre, post = [], []
        if round_ends[0]:
            pre = [shrink(rings[0], 0.45, 0.0025), shrink(rings[0], 0.8, 0.0012)]
        if round_ends[1]:
            post = [shrink(rings[-1], 0.8, -0.0012), shrink(rings[-1], 0.45, -0.0025)]
        idx = [(0, k) for _ in pre for k in range(nr)] + idx + [(len(rings) - 1, k) for _ in post for k in range(nr)]
        return B.loft(pre + rings + post, "c", "c"), idx
    for it in range(passes):
        (verts, faces), idx = make()
        bv = BVHTree.FromPolygons(verts, faces)
        hitv = set()
        for n in near:
            for i, j in bv.overlap(OB[n]):
                hitv.update(v for v in faces[i] if v < len(idx))
        if not hitv:
            break
        for v in hitv:
            i, k = idx[v]
            R[i][k] *= 0.88
    return verts, faces


def build_buccal(objs):
    """C-2.2: median loft through the reference sections (mouth to pharynx, x 0.010-0.205) and two lateral
    pharyngeal pockets (x 0.207-0.238).  Every ring is clipped by rays from its centre against all
    neighbours (skull, jaws, eyes, gill arches, aortic roots, cardinal veins, heart, skin ...), so the
    notch around the pharyngeal jaws and the 0.002 gap medial to the gill arches follow from the parts."""
    nr = 22
    names = [n for n in OB if n not in ("buccal_cavity", "opercular_cavity_l", "opercular_cavity_r")]
    margins = {"gill_arches_l": 0.0020, "gill_arches_r": 0.0020, "body": 0.0020, "esophagus": 0.0006}
    tx = [r[0] for r in BUCCAL]
    st = []
    for i in range(34):
        x = 0.010 + (0.205 - 0.010) * i / 33
        top, bot, hw = (interp(x, tx, [r[k] for r in BUCCAL]) for k in (1, 2, 3))
        zc = 0.5 * (top + bot)
        if x > 0.170:                                     # between the pharyngeal jaws
            zc = zc + (-0.019 - zc) * ss(0.170, 0.185, x)
        c = V((X(x), 0.0, zc))
        st.append((c, ring(x, top, bot, 0.0, hw, n=nr, e=2.6, widest=0.5)))
    M = Mesh()
    M.add(clipped_loft(st, names, margins, nr, (False, True)))
    px = [r[0] for r in POCKET[1:]]
    for side in (1, -1):
        st = []
        for i in range(10):
            x = 0.207 + (0.236 - 0.207) * i / 9
            top, bot, y0, y1 = (interp(x, px, [r[k] for r in POCKET[1:]]) for k in (1, 2, 3, 4))
            yc = side * 0.5 * (y0 + y1)
            c = V((X(x), yc, 0.5 * (top + bot)))
            st.append((c, ring(x, top, bot, yc, 0.5 * (y1 - y0), n=nr, e=2.6, widest=0.5)))
        M.add(clipped_loft(st, names, margins, nr, (True, True)))
    ob = M.obj("buccal_cavity", mat_for("buccal_cavity"))
    OB["buccal_cavity"] = B.bvh_of(ob)
    print("  circ: buccal_cavity %d tris" % len(ob.data.polygons))
    return ob


def T_box(c, size):
    sx, sy, sz = (s / 2 for s in size)
    vs = [V((c.x + a * sx, c.y + b * sy, c.z + d * sz)) for a in (-1, 1) for b in (-1, 1) for d in (-1, 1)]
    fs = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    return vs, fs


# ----------------------------------------------------------------------------------------------
# opercular cavity (C-2.3): thin lens between the filament tips and the inner face of the operculum
# ----------------------------------------------------------------------------------------------
OUTER_D = 0.0017          # outer wall under the skin (operculum inner face at 0.0010, + 0.0005, + 0.0002 slack)


def tip_depth(e):
    """Sheet through the filament tips (built tip depths 0.011, 0.0085, 0.0055, 0.0024 at distances
    0.067, 0.045, 0.023, 0.001 in front of the free edge), 0.0005 outward."""
    return interp(e, [0.001, 0.023, 0.045, 0.067], [0.0024, 0.0055, 0.0085, 0.011]) - 0.0005


def build_opercular(side, sfx, objs):
    body = OB["body"]
    gill = OB["gill" + sfx]
    NT, NS = 20, 15

    def frame(s, t):
        q = T.patch(s, t)
        return q, T.surf(q.x, q.y, side), T.surf_normal(q.x, q.y, side)

    def wall(S, n):
        h = body.ray_cast(S + n * 0.0006, -n, 0.05)
        return (h[0] - S).length if h[0] is not None else 0.0

    def width(t):
        tt = min(max(t, 0.0), 1.0)
        return (T.OP_R.at(tt) - T.OP_F.at(tt)).length

    # footprint: per row t, the s-interval behind OP_F + 0.012 where the pocket is deep enough
    rows = []
    for t in np.linspace(0.02, 0.965, 60):
        s0 = 0.012 / width(t)
        ss_ = np.linspace(s0, 0.998, 70)
        ok = []
        for s in ss_:
            q, S, n = frame(s, t)
            ok.append(q.y <= 0.095 and wall(S, n) >= OUTER_D + 0.0030)
        best, cur = None, None
        for i, o in enumerate(ok):
            if o and cur is None:
                cur = i
            if (not o or i == len(ok) - 1) and cur is not None:
                j = i if o else i - 1
                if best is None or j - cur > best[1] - best[0]:
                    best = (cur, j)
                cur = None
        if best and best[1] - best[0] >= 4:
            rows.append((t, ss_[best[0]], ss_[best[1]]))
    ts = np.array([r[0] for r in rows])
    sa = np.array([r[1] for r in rows])
    sb = np.array([r[2] for r in rows])
    k = np.ones(5) / 5
    sa = np.convolve(np.pad(sa, 2, mode="edge"), k, mode="valid") + 0.010
    sb = np.convolve(np.pad(sb, 2, mode="edge"), k, mode="valid") - 0.006
    tq = np.linspace(ts[0] + 0.015, ts[-1] - 0.01, NT)
    saq, sbq = np.interp(tq, ts, sa), np.interp(tq, ts, sb)
    outer, inner, wts = [], [], []
    for t, a, b in zip(tq, saq, sbq):
        for u in np.linspace(0.0, 1.0, NS):
            s = a + (b - a) * u
            q, S, n = frame(s, t)
            wd = wall(S, n)
            e = (T.OP_R.at(min(max(t, 0.0), 1.0)) - q).length
            d_in = tip_depth(e)
            # round off to the outer wall along the front edge (ahead of arch 1) and the rim
            fr = ss(0.0, 0.012, (s - a) * width(t))
            d_in = OUTER_D + 0.0006 + (d_in - OUTER_D - 0.0006) * fr
            # the shallowest gill surface under this point (a small cross of rays bridges the comb gaps)
            gmin = 1.0
            q2 = T.patch(s, min(t + 0.01, 1.0))
            tn = (T.surf(q2.x, q2.y, side) - S).normalized()
            for off in (V((0, 0, 0)), tn * 0.003, -tn * 0.003, tn * 0.0015, -tn * 0.0015):
                h = gill.ray_cast(S + off + n * 0.0006, -n, 0.05)
                if h[0] is not None:
                    gmin = min(gmin, (h[0] - (S + off)).length)
            d_in = min(d_in, gmin - 0.0009, wd - 0.0016)
            d_in = max(d_in, OUTER_D + 0.0003)
            outer.append(S - n * OUTER_D)
            inner.append(S - n * d_in)
            wts.append(T.smoothstep(0.0, 0.28, t))
    nv = NT * NS
    verts = outer + inner
    faces = []
    for i in range(NT - 1):
        for j in range(NS - 1):
            a = i * NS + j
            faces.append((a, a + 1, a + NS + 1, a + NS))
            faces.append(tuple(reversed((a + nv, a + 1 + nv, a + NS + 1 + nv, a + NS + nv))))
    border = ([j for j in range(NS)] + [i * NS + NS - 1 for i in range(1, NT)]
              + [(NT - 1) * NS + j for j in range(NS - 2, -1, -1)] + [i * NS for i in range(NT - 2, 0, -1)])
    for kk in range(len(border)):
        p, q = border[kk], border[(kk + 1) % len(border)]
        faces.append((p, p + nv, q + nv, q))
    M = Mesh()
    M.add((verts, faces))
    name = "opercular_cavity" + sfx
    ob = M.obj(name, mat_for(name))
    # outer wall follows the gill cover (same weights as `operculum`), inner wall stays on the head
    B.ob_tags[name] = [("opw", w) for w in wts] + [None] * nv
    OB[name] = B.bvh_of(ob)
    return ob


# ----------------------------------------------------------------------------------------------
def build(mod, allobjs, arm):
    global T, ENV, BODY, OBST_NAMES
    T = mod
    print("\n=== circulatory / respiratory parts (anatomy reference C-1 .. C-2) ===")
    BODY = B.bvh_of(allobjs["body"])
    ENV = envelope_bvh(allobjs["body"])
    OB["body"] = BODY
    skip = {"body", "fin_rays"}
    for n, ob in allobjs.items():
        if ob.type == "MESH" and n not in skip and not n.startswith("fin_"):
            OB[n] = B.bvh_of(ob)
    OBST_NAMES = [n for n in OB if n != "body"]
    new = build_vessels(allobjs)
    OBST_NAMES += [n for n in new if n not in OBST_NAMES]
    for side, sfx in SIDES:
        new["opercular_cavity" + sfx] = build_opercular(side, sfx, allobjs)
    new["buccal_cavity"] = build_buccal(allobjs)
    for n, ob in new.items():
        B.LAYER[n] = "skeleton" if n.startswith("gill_arches") else "organ"
        ob["layer"] = B.LAYER[n]
        T.skin(ob, arm, weight_fn(n))
    return new


def weight_fn(n):
    tags = B.ob_tags[n]
    head_rigid = n in GILL_REGION or n in ("ventral_aorta", "buccal_cavity")
    sfx = n[-2:]

    def f(co, i):
        t = tags[i] if i < len(tags) else None
        if isinstance(t, tuple) and t[0] == "opw":
            w = t[1]
            return {"b_operc" + sfx: w, "b_head": 1 - w}
        if head_rigid:
            return {"b_head": 1.0}
        return T.chain_weights(0.5 - co.x)
    return f


# ----------------------------------------------------------------------------------------------
# checks (rest pose)
# ----------------------------------------------------------------------------------------------
def run_checks(allobjs):
    print("\n=== circulatory / respiratory checks ===")
    problems = 0
    env = envelope_bvh(allobjs["body"])
    body = B.bvh_of(allobjs["body"])
    bv = {n: B.bvh_of(ob) for n, ob in allobjs.items() if ob.type == "MESH" and n != "fin_rays"}
    others = [n for n in bv if n != "body" and not n.startswith("fin_")]
    for n in NEW:
        ob = allobjs[n]
        worst, outside = 1.0, 0
        for v in ob.data.vertices:
            loc, nrm, idx, d = env.find_nearest(v.co)
            if (v.co - loc).dot(nrm) > 0 and not B.inside_parity(env, v.co):
                outside += 1
                d = -d
            worst = min(worst, d)
        cpairs = bv[n].overlap(body)
        cross = len(cpairs)
        if cross and n not in CROSS_CHAMBER_WALL:
            me = ob.data
            pts = [me.vertices[me.polygons[i].vertices[0]].co for i, j in cpairs]
            print("        crossings at x %.3f..%.3f y %.3f..%.3f" % (min(0.5 - p.x for p in pts), max(0.5 - p.x for p in pts),
                                                                   min(p.z for p in pts), max(p.z for p in pts)))
        okc = cross == 0 or n in CROSS_CHAMBER_WALL
        ok = outside == 0 and okc
        problems += not ok
        print("  [%s] skin   %-22s outside=%d min_depth=%.4f  body-crossings=%d%s" % (
            "OK " if ok else "BAD", n, outside, worst, cross,
            " (gill-chamber wall, expected)" if cross and n in CROSS_CHAMBER_WALL else ""))
    done = set()
    for n in NEW:
        for m in others:
            if m == n or (m, n) in done:
                continue
            done.add((n, m))
            k = len(bv[n].overlap(bv[m]))
            if not k:
                continue
            if (n, m) in ALLOWED:
                print("  [ok ] allowed contact %-22s x %-20s %d tri pairs" % (n, m, k))
            elif (n in VOLUMES or m in VOLUMES) and k <= 40:
                print("  [ok ] cavity touch (C-0 overlap 5) %-22s x %-20s %d tri pairs" % (n, m, k))
            else:
                problems += 1
                me = allobjs[n].data
                pr = bv[n].overlap(bv[m])
                xs = [0.5 - me.vertices[me.polygons[i].vertices[0]].co.x for i, j in pr]
                zs = [me.vertices[me.polygons[i].vertices[0]].co.z for i, j in pr]
                ys = [me.vertices[me.polygons[i].vertices[0]].co.y for i, j in pr]
                print("  [BAD] overlap %-22s x %-20s %d tri pairs at x %.3f..%.3f y %.3f..%.3f Y %.3f..%.3f" % (
                    n, m, k, min(xs), max(xs), min(zs), max(zs), min(ys), max(ys)))
    for n in NEW:
        k = B.nonmanifold(allobjs[n])
        if k:
            problems += 1
            print("  [BAD] %-22s non-manifold edges: %d" % (n, k))
    print("=== %d circulatory/respiratory problem(s) ===\n" % problems)
    return problems


# ----------------------------------------------------------------------------------------------
# flow paths (C-3)
# ----------------------------------------------------------------------------------------------
PATHS = {
    # (QA C-1) every point well inside its chamber, through the openings (sinus venosus -> atrium at
    # x 0.235, atrium -> ventricle at y -0.0935, ventricle -> bulbus at x 0.211), resampled at HEART_SPACING:
    # points on a chamber's rim were all settled onto one spot after the chambers were moulded together
    "blood_heart": [
        (0.2420, -0.0720, 0.000, "sinus_venosus"), (0.2410, -0.0745, 0.003, "sinus_venosus"),
        (0.2375, -0.0740, 0.005, "sinus_venosus"),
        (0.2320, -0.0745, 0.008, "atrium"), (0.2250, -0.0730, 0.008, "atrium"), (0.2190, -0.0745, 0.008, "atrium"),
        (0.2175, -0.0810, 0.007, "atrium"), (0.2195, -0.0870, 0.005, "atrium"),
        (0.2215, -0.0975, 0.003, "ventricle"), (0.2235, -0.1040, 0.000, "ventricle"),
        (0.2190, -0.1065, 0.000, "ventricle"), (0.2140, -0.1030, 0.000, "ventricle"),
        (0.2080, -0.0965, 0.000, "bulbus_arteriosus"), (0.2000, -0.0930, 0.000, "bulbus_arteriosus"),
        (0.1900, -0.0900, 0.000, "bulbus_arteriosus"), (0.1810, -0.0870, 0.000, "bulbus_arteriosus")],
    "blood_to_gills": [
        (0.1810, -0.0870, 0.000, "bulbus_arteriosus"), (0.1720, -0.0840, 0.000, "ventral_aorta"),
        (0.1620, -0.0800, 0.000, "ventral_aorta"), (0.1680, -0.0770, 0.012, "afferent_branchial"),
        (0.1760, -0.0740, 0.020, "afferent_branchial"), (0.1820, -0.0700, 0.026, "afferent_branchial"),
        (0.1870, -0.0580, 0.031, "afferent_branchial"), (0.1910, -0.0470, 0.034, "afferent_branchial"),
        (0.1950, -0.0360, 0.036, "afferent_branchial"), (0.1980, -0.0260, 0.038, "afferent_branchial"),
        (0.2010, -0.0160, 0.039, "afferent_branchial"), (0.2040, -0.0060, 0.040, "afferent_branchial"),
        (0.2110, -0.0080, 0.043, "gill"), (0.2180, -0.0100, 0.045, "gill")],
    "blood_from_gills": [
        (0.2180, -0.0060, 0.045, "gill"), (0.2100, -0.0020, 0.041, "gill"),
        (0.2070, 0.0040, 0.040, "efferent_branchial"), (0.2100, 0.0140, 0.039, "efferent_branchial"),
        (0.2130, 0.0240, 0.038, "efferent_branchial"), (0.2150, 0.0340, 0.037, "efferent_branchial"),
        (0.2160, 0.0450, 0.034, "efferent_branchial"), (0.2170, 0.0540, 0.031, "efferent_branchial"),
        (0.2140, 0.0450, 0.025, "efferent_branchial"), (0.2110, 0.0360, 0.018, "efferent_branchial"),
        (0.2080, 0.0290, 0.012, "efferent_branchial"), (0.2150, 0.0280, 0.008, "efferent_branchial"),
        (0.2220, 0.0290, 0.000, "dorsal_aorta"), (0.2320, 0.0320, 0.000, "dorsal_aorta"),
        (0.2450, 0.0370, 0.000, "dorsal_aorta"), (0.2600, 0.0410, 0.000, "dorsal_aorta")],
    "blood_head": [
        (0.2080, 0.0290, 0.012, "efferent_branchial"), (0.1960, 0.0270, 0.012, "efferent_branchial"),
        (0.1830, 0.0270, 0.011, "efferent_branchial"), (0.1700, 0.0280, 0.010, "efferent_branchial"),
        (0.1570, 0.0290, 0.008, "efferent_branchial"), (0.1460, 0.0310, 0.006, "efferent_branchial"),
        (0.1500, 0.0440, 0.004, "brain"), (0.1620, 0.0550, 0.006, "brain"), (0.1760, 0.0600, 0.008, "brain"),
        (0.1860, 0.0520, 0.012, "brain"), (0.1830, 0.0400, 0.019, "-cardinal_veins"),
        (0.1800, 0.0280, 0.024, "cardinal_veins"), (0.1950, 0.0240, 0.025, "cardinal_veins"),
        (0.2100, 0.0220, 0.025, "cardinal_veins"), (0.2250, 0.0190, 0.024, "cardinal_veins"),
        (0.2400, 0.0150, 0.023, "cardinal_veins"), (0.2430, 0.0000, 0.029, "cardinal_veins"),
        (0.2440, -0.0180, 0.030, "cardinal_veins"), (0.2440, -0.0360, 0.027, "cardinal_veins"),
        (0.2430, -0.0520, 0.020, "cardinal_veins"), (0.2420, -0.0640, 0.012, "cardinal_veins"),
        (0.2420, -0.0710, 0.004, "sinus_venosus")],
    "blood_trunk": [
        (0.2600, 0.0410, 0.0, "dorsal_aorta"), (0.3000, 0.0425, 0.0, "dorsal_aorta"),
        (0.3400, 0.0410, 0.0, "dorsal_aorta"), (0.3750, 0.0385, 0.0, "dorsal_aorta"),
        (0.4500, 0.0325, 0.0, "dorsal_aorta"), (0.5250, 0.0265, 0.0, "dorsal_aorta"),
        (0.5700, 0.0225, 0.0, "dorsal_aorta"), (0.6250, 0.0165, 0.0, "dorsal_aorta"),
        (0.7000, 0.0075, 0.0, "dorsal_aorta"), (0.7600, 0.0015, 0.0, "dorsal_aorta"),
        (0.8100, -0.0025, 0.0, "dorsal_aorta"), (0.8340, -0.0045, 0.0, "dorsal_aorta"),
        (0.8360, -0.0065, 0.0, "-cardinal_veins"), (0.8260, -0.0085, 0.0, "cardinal_veins"),
        (0.7800, -0.0045, 0.0, "cardinal_veins"), (0.7000, 0.0030, 0.0, "cardinal_veins"),
        (0.6250, 0.0120, 0.0, "cardinal_veins"), (0.5650, 0.0180, 0.0, "cardinal_veins"),
        (0.5300, 0.0220, 0.006, "cardinal_veins"), (0.4500, 0.0280, 0.008, "cardinal_veins"),
        (0.3750, 0.0340, 0.008, "cardinal_veins"), (0.3000, 0.0390, 0.008, "cardinal_veins"),
        (0.2620, 0.0370, 0.010, "cardinal_veins"), (0.2490, 0.0280, 0.015, "cardinal_veins"),
        (0.2410, 0.0150, 0.023, "cardinal_veins"), (0.2430, 0.0000, 0.029, "cardinal_veins"),
        (0.2440, -0.0250, 0.029, "cardinal_veins"), (0.2430, -0.0500, 0.021, "cardinal_veins"),
        (0.2420, -0.0640, 0.012, "cardinal_veins"), (0.2420, -0.0710, 0.004, "sinus_venosus")],
    # (QA C-2, digestive report) the dorsal_aorta and intestine rows only give the part order: the arterial
    # run follows the built gut artery and the capillary run follows the intestine coils (gut_blood_head());
    # the route from the portal vein on is built from these rows as before
    "blood_gut": [
        (0.2450, 0.0370, 0.000, "dorsal_aorta"), (0.2465, 0.0366, 0.000, "dorsal_aorta"),
        (0.4300, -0.0620, 0.0255, "intestine"), (0.4598, -0.0939, 0.000, "hepatic_portal_vein"),
        (0.4500, -0.0880, 0.000, "hepatic_portal_vein"),
        (0.4350, -0.0850, 0.000, "hepatic_portal_vein"), (0.4200, -0.0820, 0.000, "hepatic_portal_vein"),
        (0.4000, -0.0795, -0.002, "hepatic_portal_vein"), (0.3800, -0.0795, -0.004, "hepatic_portal_vein"),
        (0.3600, -0.0815, -0.0045, "hepatic_portal_vein"), (0.3450, -0.0835, -0.003, "hepatic_portal_vein"),
        # (the liver is two lobes joined dorsally; the run goes through the right lobe, clear of the notch
        #  on the midline, so the settled empties stay 1.5-5 mm apart)
        (0.3270, -0.0795, -0.005, "liver"), (0.3220, -0.0770, -0.010, "liver"), (0.3100, -0.0720, -0.014, "liver"),
        (0.2980, -0.0700, -0.012, "liver"), (0.2900, -0.0690, -0.008, "liver"),
        (0.2580, -0.0700, 0.000, "hepatic_vein"), (0.2500, -0.0700, 0.000, "hepatic_vein"),
        (0.2455, -0.0710, 0.000, "sinus_venosus"), (0.2420, -0.0720, 0.000, "sinus_venosus")],
    "water": [
        (-0.0100, -0.0100, 0.000, "outside_front"), (0.0040, -0.0100, 0.000, "mouth"),
        (0.0200, -0.0120, 0.002, "buccal_cavity"), (0.0400, -0.0160, 0.005, "buccal_cavity"),
        (0.0600, -0.0190, 0.008, "buccal_cavity"), (0.0800, -0.0210, 0.010, "buccal_cavity"),
        (0.1000, -0.0220, 0.012, "buccal_cavity"), (0.1200, -0.0210, 0.015, "buccal_cavity"),
        (0.1400, -0.0190, 0.018, "buccal_cavity"), (0.1600, -0.0160, 0.022, "buccal_cavity"),
        (0.1780, -0.0130, 0.027, "buccal_cavity"), (0.1950, -0.0110, 0.032, "buccal_cavity"),
        (0.2100, -0.0110, 0.037, "gill_arches"), (0.2190, -0.0100, 0.044, "gill"),
        (0.2300, -0.0090, 0.050, "opercular_cavity"), (0.2450, -0.0090, 0.054, "opercular_cavity"),
        (0.2600, -0.0100, 0.058, "opercular_cavity"), (0.2730, -0.0110, 0.061, "opercular_cavity"),
        (0.2840, -0.0120, 0.072, "outside_slit"), (0.2980, -0.0130, 0.080, "outside_slit")],
}
SIDED = {"blood_to_gills", "blood_from_gills", "water"}
VESSELS = {"ventral_aorta", "afferent_branchial", "efferent_branchial", "dorsal_aorta", "cardinal_veins",
           "hepatic_portal_vein", "hepatic_vein"}
HEAD_PARTS = {"gill", "gill_arches", "afferent_branchial", "efferent_branchial", "ventral_aorta", "buccal_cavity",
              "brain", "outside_front"}
HEART_PART_BONE = {"sinus_venosus": "b_heart_sv", "atrium": "b_heart_atrium", "ventricle": "b_heart_ventricle",
                   "bulbus_arteriosus": "b_heart_bulbus"}
PATH_MAX_GAP = 0.02         # spec section 2
SPACING = 0.0175          # resampling target (spec: <= 0.02 TL between consecutive empties)
PATH_SPACING = {"blood_heart": 0.0035,   # the heart is short: 2-5 mm between empties (QA C-1)
                "blood_gut": 0.0045}     # the capillary run follows the coils (turns 0.009 apart)
MIN_PATH_GAP = 0.0015     # empties nearer than this to the previous one are dropped (QA C-1; check >= 0.0005)


def nearest_on(lines, p):
    best, bd = None, 1e9
    for ln in lines:
        for a, b in zip(ln, ln[1:]):
            ab = b - a
            f = max(0.0, min(1.0, (p - a).dot(ab) / max(ab.length_squared, 1e-12)))
            c = a + ab * f
            d = (c - p).length
            if d < bd:
                bd, best = d, c
    return best, bd


LINE_PARTS = {"dorsal_aorta", "cardinal_veins", "ventral_aorta", "hepatic_portal_vein", "hepatic_vein",
              "afferent_branchial", "efferent_branchial", "intestine"}
WATER_PARTS = {"mouth", "buccal_cavity", "gill_arches", "gill", "opercular_cavity", "outside_front", "outside_slit"}
DEBUG = bool(__import__("os").environ.get("CIRC_DEBUG"))
STICK = 0.003             # a route point stays on the previous point's centre line if it is this close to it
WALK = 0.004              # a route follows a centre line to its end when that end is this close to the next line


def line_key(part, vsfx):
    if part in ("dorsal_aorta", "cardinal_veins", "ventral_aorta", "hepatic_portal_vein", "hepatic_vein",
                "intestine"):
        return part
    return part + vsfx if part in VESSELS else None


def arc(line):
    s = [0.0]
    for a, b in zip(line, line[1:]):
        s.append(s[-1] + (b - a).length)
    return s


def project(line, S, p):
    """(arc length, point, distance) of the point on the polyline nearest to p."""
    best = (0.0, line[0], 1e9)
    for i, (a, b) in enumerate(zip(line, line[1:])):
        ab = b - a
        f = max(0.0, min(1.0, (p - a).dot(ab) / max(ab.length_squared, 1e-12)))
        c = a + ab * f
        d = (c - p).length
        if d < best[2]:
            best = (S[i] + f * ab.length, c, d)
    return best


def at(line, S, s):
    s = max(0.0, min(S[-1], s))
    for i in range(len(S) - 1):
        if S[i + 1] >= s:
            f = (s - S[i]) / max(S[i + 1] - S[i], 1e-12)
            return line[i].lerp(line[i + 1], f)
    return line[-1].copy()


def along(line, S, s0, s1, step=0.001):
    """Points of the centre line from arc s0 to s1 (either direction), ends included."""
    n = max(2, int(abs(s1 - s0) / step) + 1)
    return [at(line, S, s0 + (s1 - s0) * k / (n - 1)) for k in range(n)]


def cr_segment(A, i, n=24):
    """Catmull-Rom between anchors i and i+1 (end tangents mirrored), n points, start included."""
    p1, p2 = A[i], A[i + 1]
    p0 = A[i - 1] if i > 0 else 2 * p1 - p2
    p3 = A[i + 2] if i + 2 < len(A) else 2 * p2 - p1
    out = []
    for k in range(n):
        t = k / n
        out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
                          + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t))
    return out


def route(ctrl, parts, transit, vsfx, gut_line, depth=None):
    """Dense polyline of the flow path with a label per point (part, transit).  Points in a vessel (and in
    the intestine) are moved onto the vessel's built centre line, and the route between two points on the same
    centre line follows that line, so every resampled empty lies on its own vessel's axis.  Between different
    lines the route follows the first line to its end and joins the next line at its end when those ends
    are near (vessel junctions); otherwise it is a short straight connector, labelled half and half."""
    N = len(ctrl)
    lines = {}
    info = []                         # per control point: (line id or None, arc, anchor)
    prev = None
    for i in range(N):
        key = None if transit[i] else line_key(parts[i], vsfx)
        if key == "intestine":            # (snap): onto the nearest intestine centre-line point
            info.append((None, 0.0, nearest_on(gut_line, ctrl[i])[0]))
            prev = None
            continue
        cand = CENTER.get(key, []) if key else []
        if not cand:
            info.append((None, 0.0, ctrl[i]))
            prev = None
            continue
        best = None
        for li, ln in enumerate(cand):
            lid = (key, li)
            if lid not in lines:
                lines[lid] = (ln, arc(ln))
            s, q, d = project(ln, lines[lid][1], ctrl[i])
            if best is None or d < best[3]:
                best = (lid, s, q, d)
        if prev is not None and prev[0] == key:
            ln, S = lines[prev]
            s, q, d = project(ln, S, ctrl[i])
            if d < STICK:
                best = (prev, s, q, d)
        info.append(best[:3])
        prev = best[0]
        if DEBUG:
            print("    ctrl %02d %-20s line %s d %.4f" % (i, parts[i], best[0], best[3]))
    anchors = [q for _, _, q in info]
    dense = []

    def add(pts, lab):
        for p in pts:
            if dense and (dense[-1][0] - p).length < 1e-7:
                continue
            dense.append((p.copy(), lab))

    lab = [(parts[i], transit[i]) for i in range(N)]
    for i in range(N - 1):
        la, sa, qa = info[i]
        lb, sb, qb = info[i + 1]
        if la is not None and la == lb:
            ln, S = lines[la]
            add(along(ln, S, sa, sb), lab[i])
            continue
        # walk to the end of the current line if that end is closer to the next point's line
        head, tail = [qa], [qb]
        if la is not None:
            ln, S = lines[la]
            for se in (0.0, S[-1]):
                e = at(ln, S, se)
                tgt = lines[lb][0] if lb is not None else [qb]
                de = min((e - t).length for t in tgt)
                lim = WALK if lb is not None else 0.012        # a vessel ending at an organ point
                if de < lim and de < min((qa - t).length for t in tgt) - 1e-6 and (e - qa).dot(qb - qa) > 0:
                    head = along(ln, S, sa, se)
                    break
        if lb is not None:
            ln, S = lines[lb]
            for se in (0.0, S[-1]):
                e = at(ln, S, se)
                src = lines[la][0] if la is not None else [head[-1]]
                de = min((e - t).length for t in src)
                lim = WALK if la is not None else 0.012        # a vessel starting at an organ point
                if de < lim and de < min((qb - t).length for t in src) - 1e-6 and (qb - e).dot(qb - qa) > 0                         and (e - qa).dot(qb - qa) > 0:
                    tail = along(ln, S, se, sb)
                    break
        add(head, lab[i])
        a, b = head[-1], tail[0]
        if la is None and lb is None:
            seg = cr_segment(anchors, i)
        else:
            n = max(2, int((b - a).length / 0.001) + 1)
            seg = [a.lerp(b, k / (n - 1)) for k in range(n)]
        # connector: each point takes the part it lies in (the next one if in both), else half and half
        h = len(seg) // 2
        for k, p in enumerate(seg):
            pick = lab[i] if k < h else lab[i + 1]
            if depth is not None and lab[i] != lab[i + 1]:
                da, db = depth(lab[i][0], p), depth(lab[i + 1][0], p)
                if db is not None and db > 0.0003:
                    pick = lab[i + 1]           # inside the next part: it takes over (a vessel leaving an organ)
                elif da is not None and da > 0.0003:
                    pick = lab[i]
                elif da is not None and db is not None and max(da, db) > -0.0005:
                    pick = lab[i] if da >= db else lab[i + 1]
                elif da is not None and db is not None and not {lab[i][0], lab[i + 1][0]} & WATER_PARTS:
                    pick = (pick[0], True)      # in neither (the carotid's jump into the brain): a connector
            add([p], pick)
        add(tail, lab[i + 1])
    add([anchors[-1]], lab[-1])
    return dense


def resample_labelled(dense, spacing):
    S = [0.0]
    for (a, _), (b, _) in zip(dense, dense[1:]):
        S.append(S[-1] + (b - a).length)
    n = max(2, int(math.ceil(S[-1] / spacing)) + 1)
    out, j = [], 0
    for k in range(n):
        s = S[-1] * k / (n - 1)
        while j < len(S) - 2 and S[j + 1] < s:
            j += 1
        f = (s - S[j]) / max(S[j + 1] - S[j], 1e-12)
        p = dense[j][0].lerp(dense[j + 1][0], f)
        out.append((p, dense[j if f < 0.5 else j + 1][1]))
    return out


SIDED_PART_NAMES = {"afferent_branchial", "efferent_branchial", "gill", "gill_arches", "opercular_cavity"}
SETTLE_PARTS = {"sinus_venosus", "atrium", "ventricle", "bulbus_arteriosus", "brain", "liver", "gill",
                "buccal_cavity"}
SETTLE_DEPTH = 0.0015      # how far inside its chamber or organ a moved point is put


CAP_WALL = 0.6              # capillary empties: this fraction of the intestine radius out from its axis
CAP_REVS = 1.0              # revolutions of the capillary run around the proximal and the distal coil


def gut_blood_head(gut, vsfx, depth):
    """(QA C-2, digestive report) Dense labelled route of path_blood_gut up to the hepatic portal vein:
    1. arterial run: from the dorsal aorta along the axis of the built gut artery (2nd piece of dorsal_aorta)
       down to the hepatic loop and along it to the entry of the proximal coil;
    2. capillary run on the intestine (gut capillary bed): one revolution along the outermost layer of the
       proximal coil (left side), across the coil stack ("transit": between the layers) to the outermost
       layer of the distal coil (right side), one revolution along it;
    3. gathering: from there to the start of the hepatic portal vein at the coil crossing ("transit").
    The coil empties lie between the intestine axis and its outer wall (CAP_WALL of the radius, outward
    from the stack), inside the intestine, so they show on the coil surface."""
    import int_organs as O
    S = arc(gut)
    he, pe, de = O.SEG["hepatic_end"], O.SEG["proximal_end"], O.SEG["distal_end"]
    c0 = Q(O.CX, O.CZ)

    def ang(p):
        return math.atan2(p.z - c0.z, p.x - c0.x)

    def rev_end(i):
        acc, a = 0.0, ang(gut[i])
        for j in range(i + 1, len(gut)):
            b = ang(gut[j])
            d = (b - a + math.pi) % (2 * math.pi) - math.pi
            acc += d
            a = b
            if abs(acc) >= 2 * math.pi * CAP_REVS:
                return j
        return None

    def cap(i, j, side):
        r = O.R_PROX if side > 0 else O.R_DIST
        return [(gut[k] + V((0, side * CAP_WALL * r, 0)), ("intestine", False)) for k in range(i, j + 1)]

    def straight(a, b, lab):
        n = max(2, int((b - a).length / 0.001) + 1)
        return [(a.lerp(b, k / (n - 1)), lab) for k in range(n)]

    i0 = min(range(len(gut)), key=lambda k: abs(S[k] - he))
    i1 = rev_end(i0)
    yr = -O.LAYERS_R[2]
    r3 = [k for k in range(len(gut)) if pe < S[k] <= de and abs(gut[k].y - yr) < 0.0012]
    cand = []
    for k in r3:
        e = rev_end(k)
        if e is not None and S[e] <= de and abs(gut[e].y - yr) < 0.0012:
            cand.append(k)
    j0 = min(cand, key=lambda k: (V((gut[k].x, 0, gut[k].z)) - V((gut[i1].x, 0, gut[i1].z))).length)
    j1 = rev_end(j0)
    # arterial run on the gut artery axis
    art = CENTER["dorsal_aorta"][1]
    da = CENTER["dorsal_aorta"][0]
    p_da = nearest_on([da], Q(0.2450, 0.0370))[0]
    dense = [(p_da, ("dorsal_aorta", False))] + [(p, ("dorsal_aorta", False)) for p in art]
    prox = cap(i0, i1, 1)
    h = straight(art[-1], prox[0][0], None)
    for p, _ in h[1:-1]:            # artery end -> coil entry: in the artery, else on the gut, else a connector
        if depth("dorsal_aorta", p) > 0.0:
            dense.append((p, ("dorsal_aorta", False)))
        else:
            dense.append((p, ("intestine", depth("intestine", p) < 0.0003)))
    dist = cap(j0, j1, -1)
    dense += prox
    dense += straight(prox[-1][0], dist[0][0], ("intestine", True))[1:-1]
    dense += dist
    cx, cz = O.SEG["cross_point"]
    hpv0 = CENTER["hepatic_portal_vein"][0][0]
    dense += straight(dist[-1][0], hpv0, ("intestine", True))[1:-1]
    print("  path blood_gut: capillary run on the intestine s %.3f-%.3f (proximal coil, %d pts) and %.3f-%.3f "
          "(distal coil, %d pts); gathers to the portal vein start (%.4f, %.4f)" % (
              S[i0], S[i1], i1 - i0 + 1, S[j0], S[j1], j1 - j0 + 1, cx, cz))
    return dense


def snap_gut_run(out, gut, avoid):
    """Intestine points (snap, C-3) onto intestine centre-line points.  The curve through the reference points
    cuts across the coils, so the plain nearest point jumps from coil to coil; instead, among the centre-line
    points about as near as the nearest one, take the one that best continues the previous step, and never one
    inside the portal vein (which starts inside the distal coil)."""
    res = list(out)
    prev = prevraw = None
    for i, (p, part, tr) in enumerate(res):
        if part != "intestine":
            prev = prevraw = None
            continue
        ds = [(g - p).length for g in gut]
        dmin = min(ds)
        cand = [g for g, d in zip(gut, ds) if d <= dmin + 0.004
                and all(b is None or signed_depth(b, g) < -0.0030 for b in avoid)]
        if not cand:
            cand = [gut[ds.index(dmin)]]
        if prev is None:
            c = min(cand, key=lambda g: (g - p).length)
        else:
            tgt = prev + (p - prevraw)
            c = min(cand, key=lambda g: (g - tgt).length)
        res[i] = (c, part, tr)
        prev, prevraw = c, p
    return res


def settle(p, part, depth, gut_line, side=1, need=SETTLE_DEPTH):
    if part == "intestine":
        return nearest_on(gut_line, p)[0]
    if part == "outside_slit":
        return outside_skin(p, side)
    if part == "opercular_cavity":
        return mid_cavity(p, side, depth, part)
    if part not in SETTLE_PARTS:
        return p
    d = depth(part, p)
    if d is None or d >= need:
        return p
    # step towards the inside along the nearest-surface direction until deep enough
    q = p.copy()
    for _ in range(60):
        d = depth(part, q)
        if d >= need:
            break
        e = 0.0004
        g = V((depth(part, q + V((e, 0, 0))) - depth(part, q - V((e, 0, 0))),
               depth(part, q + V((0, e, 0))) - depth(part, q - V((0, e, 0))),
               depth(part, q + V((0, 0, e))) - depth(part, q - V((0, 0, e)))))
        if g.length < 1e-9:
            break
        q = q + g.normalized() * max(0.0003, min(0.002, need - d))
    return q


def mid_cavity(p, side, depth, part):
    """Water point in the opercular cavity (rest pose).  The reference gives the open pose; undoing the
    half-open helper bone puts it medial of the closed cavity, which behind x 0.25 is a sliver only
    0.001-0.003 thick and ends at x 0.275.  So: cast lateral rays through the closed cavity near the point
    (forward and up/down a little) and take the middle of the nearest crossing that is at least
    MIN_SLIVER thick."""
    d0 = depth(part, p)
    if d0 is not None and d0 >= 0.0006:
        return p
    bvh = depth.bvh(part)
    if bvh is None:
        return p
    d = V((0.0, float(side), 0.0))
    best = None
    for k in range(13):                         # forward (towards the head) only: the cavity ends behind
        dx = 0.0015 * k
        for j in range(-12, 13):
            dy = 0.002 * j
            o = V((p.x + dx, side * 0.015, p.z + dy))
            hits = []
            for _ in range(20):
                h = bvh.ray_cast(o, d, 0.12)
                if h[0] is None:
                    break
                hits.append(h[0])
                o = h[0] + d * 1e-6
            for e0, e1 in zip(hits[0::2], hits[1::2]):
                th = (e1 - e0).length
                if th < MIN_SLIVER:
                    continue
                q = (e0 + e1) * 0.5
                cost = (q - p).length
                if best is None or cost < best[0]:
                    best = (cost, q)
    return best[1] if best else p


MIN_SLIVER = 0.0012
RAY_DIRS = tuple(V(d).normalized() for d in ((0.31, 1.0, 0.17), (-0.23, 0.29, 1.0), (0.27, -0.37, -1.0),
                                              (1.0, 0.21, 0.33), (-1.0, -0.33, 0.19)))


def signed_depth(bvh, p, strict=False):
    """Distance to the surface, positive inside: inside by the nearest face's side, or by ray parity in three
    of five oblique directions (the same rule as the path check in check_anim.py)."""
    loc, nrm, _, d = bvh.find_nearest(p)
    if loc is None:
        return -1.0
    side = (p - loc).dot(nrm) <= 0
    if side and not strict:
        return d
    votes = 0
    for dr in RAY_DIRS:
        n, o = 0, p.copy()
        for _ in range(64):
            h = bvh.ray_cast(o, dr)
            if h[0] is None:
                break
            n += 1
            o = h[0] + dr * 1e-6
        votes += n % 2
    if strict:              # (used to place points: both tests must agree, so the check cannot flip)
        return d if side and votes >= 4 else -d
    return d if votes >= 3 else -d


SLIT_CLEAR = 0.0025        # water exit points: at least this far outside the closed-pose skin envelope


def outside_skin(p, side):
    """Move an exit point sideways until it is outside the rest-pose (closed cover) skin envelope, so the
    water that leaves through the opercular slit never sits under the skin while the cover is shut."""
    env = ENV
    if env is None:
        return p
    q = p.copy()
    for _ in range(240):
        loc, nrm, _, d = env.find_nearest(q)
        if loc is None:
            break
        out = (q - loc).dot(nrm) > 0 and not B.inside_parity(env, q)
        if out and d >= SLIT_CLEAR:
            break
        q.y += side * 0.0005
    return q


def dominant_bone(x):
    w = T.chain_weights(x)
    return max(w.items(), key=lambda kv: kv[1])[0]


def build_paths(arm):
    """Empties path_<id>_<NN> (C-3), each parented to the bone of the part it sits in.
    The route is built from the *built* vessel centre lines (route()): control points in a vessel are put on
    that vessel's centre line and the route between two of them follows the line, so the outbound leg of
    blood_trunk runs on the axis of dorsal_aorta / the caudal artery and the return leg on the axis of the
    caudal vein and the left posterior cardinal vein (QA S-2).  Elsewhere: Catmull-Rom through the control
    points; points in a chamber, the brain, the liver, the gill or the buccal cavity are moved inside it;
    intestine points go onto intestine centre-line points, clear of the portal vein; water points in the
    opercular cavity go to the middle of the closed cavity, exit points just outside the closed skin and
    behind the gill-cover edge (QA S-7).  Resampled to <= 0.0175 TL, gaps <= 0.02 TL at rest.
    Every empty gets "sits_in" (and "transit" for the "-" connector points); check_anim.py verifies them."""
    global T
    if T is None:
        import build_tilapia
        T = build_tilapia
    import int_organs
    gut_line = [int_organs.intestine_path()]
    # half-open pose of the opercular helper bones: the water points in the opercular cavity are given
    # for the open pose (t = 1.0 s), so their rest position is that pose undone
    ad = arm.animation_data
    ad.action = bpy.data.actions["breathe"]
    try:
        ad.action_slot = ad.action.slots[0]
    except Exception:
        pass
    bpy.context.scene.frame_set(24)
    D = {}
    for sfx in ("_l", "_r"):
        pb = arm.pose.bones["b_operc_half" + sfx]
        D[sfx] = (pb.matrix @ pb.bone.matrix_local.inverted())
    ad.action = None
    bpy.context.scene.frame_set(0)
    for pb in arm.pose.bones:
        pb.rotation_quaternion = (1, 0, 0, 0)
        pb.scale = (1, 1, 1)
        pb.location = (0, 0, 0)
    bpy.context.view_layer.update()

    bvh_cache = {}

    def obj_name(part, vsfx):
        return part + vsfx if part in SIDED_PART_NAMES else part

    def depth_fn(vsfx):
        def get(part):
            n = obj_name(part, vsfx)
            if n not in bpy.data.objects or bpy.data.objects[n].type != "MESH":
                return None
            if n not in bvh_cache:
                bvh_cache[n] = B.bvh_of(bpy.data.objects[n])      # rest pose (mesh data)
            return bvh_cache[n]

        def depth(part, p):
            bvh = get(part)
            # (the gill is a stack of open filament sheets: there only the lenient test means anything)
            return None if bvh is None else signed_depth(bvh, p, strict=part != "gill")
        depth.bvh = get
        return depth

    report = []
    made = []
    for pid, pts in PATHS.items():
        for side, sfx in (SIDES if pid in SIDED else ((1, ""),)):
            name = pid + ("_l" if sfx == "_l" else "_r" if sfx == "_r" else "")
            vsfx = sfx or "_l"
            ctrl = [Q(x, y, side * Y) for x, y, Y, part in pts]
            parts = [part.lstrip("-") for x, y, Y, part in pts]
            transit = [part.startswith("-") for x, y, Y, part in pts]
            depth = depth_fn(vsfx)
            if pid == "blood_gut":          # (QA C-2) arterial + capillary run built on the gut artery and coils
                k0 = parts.index("hepatic_portal_vein")
                dense = gut_blood_head(gut_line[0], vsfx, depth) + route(ctrl[k0:], parts[k0:], transit[k0:],
                                                                         vsfx, gut_line, depth)
            else:
                dense = route(ctrl, parts, transit, vsfx, gut_line, depth)
            res = resample_labelled(dense, PATH_SPACING.get(pid, SPACING))
            # intestine points (snap, C-3): blood runs in the gut wall, so each empty goes onto the nearest
            # intestine centre-line point rather than following the coils of the lumen; points in a heart
            # chamber, the brain, the liver, the gill or the buccal cavity that the curve leaves just outside
            # are moved in
            # (blood_gut: the liver run passes the thin dorsal bridge between the lobes to the hepatic vein;
            #  points already inside stay put there, or settling throws them apart)
            need = {"liver": 0.0003} if pid == "blood_gut" else {}
            out = [(settle(p, part, depth, gut_line, side, need.get(part, SETTLE_DEPTH))
                    if part not in ("opercular_cavity", "outside_slit", "intestine") else p, part, tr)
                   for p, (part, tr) in res]
            if pid != "blood_gut":          # (the blood_gut coil run is already on the intestine)
                out = snap_gut_run(out, gut_line[0], [depth.bvh(n) for n in ("hepatic_portal_vein",)])
            # parent bone; the opercular-cavity points are given for the open pose -> undo the half-open
            # pose of their helper bone to get the rest position
            placed = []
            for p, part, tr in out:
                if part in HEART_PART_BONE:
                    bn = HEART_PART_BONE[part]
                elif part == "mouth":
                    bn = "b_jaw"
                elif part in ("opercular_cavity", "outside_slit"):
                    bn = "b_operc_half" + vsfx
                    p = settle(D[vsfx].inverted() @ p, part, depth, gut_line, side)
                elif part in HEAD_PARTS:
                    bn = "b_head"
                else:
                    bn = dominant_bone(0.5 - p.x)
                placed.append((p, part, bn, tr))
            # keep the spacing rule (rest pose) after snapping and un-posing: insert points where needed
            # the first exit point: if it is too far from the last cavity point (the closed cavity ends at
            # x 0.275), slide it forward along the skin, but only while it stays behind the rear edge of the
            # closed gill cover (a point lateral of the cover would be swept by the cover as it opens)
            for i in range(1, len(placed)):
                if placed[i][1] == "outside_slit" and placed[i - 1][1] == "opercular_cavity":
                    a, q = placed[i - 1][0], placed[i][0]
                    if (q - a).length > 0.0185:
                        opb = B.bvh_of(bpy.data.objects["operculum" + vsfx])
                        for k in range(1, 21):
                            c = q + V((0.0008 * k, 0.0, 0.0))
                            c = outside_skin(V((c.x, side * 0.02, c.z)), side)
                            if opb.ray_cast(V((c.x, side * 0.15, c.z)), V((0, -side, 0)), 0.13)[0] is not None:
                                break                       # reached the cover: keep the last good one
                            placed[i] = (c, placed[i][1], placed[i][2], placed[i][3])
                            if (c - a).length <= 0.0185:
                                break
                    break
            # (an inserted point takes the label and bone of the nearer neighbour and is settled like it;
            #  repeat, since settling can open a gap again)
            for _ in range(4):
                fixed = [placed[0]]
                for q in placed[1:]:
                    prev = fixed[-1]
                    gap = (q[0] - prev[0]).length
                    if gap > 0.0190:
                        k = int(math.ceil(gap / 0.0170))
                        for j in range(1, k):
                            src = prev if j / k < 0.5 else q
                            if {prev[1], q[1]} == {"opercular_cavity", "outside_slit"}:
                                src = prev if prev[1] == "outside_slit" else q    # the closed slit: stay out
                            if src[1] == "intestine":     # a point of the gut line between the two
                                r = min(gut_line[0], key=lambda g: max((g - prev[0]).length / j,
                                                                       (g - q[0]).length / (k - j)))
                            else:
                                r = settle(prev[0].lerp(q[0], j / k), src[1], depth, gut_line, side)
                            fixed.append((r, src[1], src[2], src[3]))
                    fixed.append(q)
                if len(fixed) == len(placed):
                    break
                placed = fixed
            if pid == "blood_gut":          # even out the spacing in the liver run (relax towards the
                for _ in range(40):         # neighbours' midpoint while the point stays in its part)
                    for i in range(1, len(placed) - 1):
                        p, part, bn, tr = placed[i]
                        if part != "liver":
                            continue
                        q = p * 0.5 + (placed[i - 1][0] + placed[i + 1][0]) * 0.25
                        dq = depth(part, q)
                        # (check_anim: PATH_TOL 0.001, TRANSIT_TOL 0.006; a point that leaves the liver
                        #  over the thin bridge between the lobes becomes a connector point)
                        if dq is None:
                            continue
                        if dq >= min(-0.0006, depth(part, p)):
                            placed[i] = (q, part, bn, tr)
                        elif dq >= -0.0040:
                            placed[i] = (q, part, bn, True)
            # (QA C-1) drop near-coincident empties (settling can pull neighbours onto one spot); the last
            # one stays (it joins the next path)
            out = [placed[0]]
            for k, q in enumerate(placed[1:], 1):
                if (q[0] - out[-1][0]).length < MIN_PATH_GAP:
                    if k == len(placed) - 1:
                        out[-1] = q
                    continue
                out.append(q)
            if len(out) < len(placed):
                print("  path %s: dropped %d near-coincident empties" % (name, len(placed) - len(out)))
            for i, (p, part, bn, tr) in enumerate(out):
                ob = bpy.data.objects.new("path_%s_%02d" % (name, i), None)
                ob.empty_display_type = "SPHERE"
                ob.empty_display_size = 0.0015
                bpy.context.scene.collection.objects.link(ob)
                bone = arm.data.bones[bn]
                Mr = arm.matrix_world @ bone.matrix_local @ Matrix.Translation((0, bone.length, 0))
                ob.parent = arm
                ob.parent_type = "BONE"
                ob.parent_bone = bn
                ob.matrix_parent_inverse = Mr.inverted()
                ob.matrix_basis = Matrix.Translation(p)
                ob["sits_in"] = part
                if tr:
                    ob["transit"] = 1          # connector point the reference marks with "-" (C-3 notes)
                made.append(ob)
            if pid == "blood_gut":          # arc-length t of the stages (content o2_profile / stage_profile)
                L = [0.0]
                for a, b in zip(out, out[1:]):
                    L.append(L[-1] + (b[0] - a[0]).length)
                first = lambda f: next(i for i, q in enumerate(out) if f(q))
                last = lambda f: max(i for i, q in enumerate(out) if f(q))
                marks = [("capillary start", first(lambda q: q[1] == "intestine")),
                         ("capillary end (last intestine)", last(lambda q: q[1] == "intestine")),
                         ("portal vein start", first(lambda q: q[1] == "hepatic_portal_vein")),
                         ("liver entry", first(lambda q: q[1] == "liver")),
                         ("liver exit", last(lambda q: q[1] == "liver")),
                         ("hepatic vein start", first(lambda q: q[1] == "hepatic_vein")),
                         ("sinus venosus", first(lambda q: q[1] == "sinus_venosus"))]
                print("  path blood_gut: length %.3f TL, %d empties; t: %s" % (L[-1], len(out), ", ".join(
                    "%s %.3f (#%d)" % (n, L[i] / L[-1], i) for n, i in marks)))
            gaps = [(b[0] - a[0]).length for a, b in zip(out, out[1:])]
            for i, g in enumerate(gaps):
                if g > PATH_MAX_GAP:
                    a, b = out[i][0], out[i + 1][0]
                    print("  [BAD gap > 0.02] path_%s_%02d (%s) -> %02d (%s): %.4f at x %.3f y %.3f lat %.3f" % (
                        name, i, out[i][1], i + 1, out[i + 1][1], g, 0.5 - a.x, a.z, a.y))
            report.append((name, len(out), max(gaps)))
    bpy.context.view_layer.update()
    print("\n=== flow paths (C-3) ===")
    for name, n, g in report:
        print("  path_%-18s %3d empties, max gap %.4f TL" % (name, n, g))
    print("  total empties:", len(made))
    return made

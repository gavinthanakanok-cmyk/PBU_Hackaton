"""Organ layer (anatomy reference I-4 .. I-11): brain, spinal_cord, heart (4 chambers), digestive
tract, liver, gallbladder, spleen, swim_bladder, kidney, urinary_bladder, gonads."""
import math
import numpy as np
from mathutils import Vector as V, Matrix
import build_internal as B
from build_internal import X, interp, Mesh, tube, ellipsoid, wloft, catmull, round_w, resample
import int_skeleton as S


def P(x, z, y=0.0):
    return V((X(x), y, z))


# ----------------------------------------------------------------------------
# shape helpers (organ shape detail D-1 .. D-7)
# ----------------------------------------------------------------------------
def ss01(a, b, v):
    t = min(max((v - a) / (b - a), 0.0), 1.0)
    return t * t * (3 - 2 * t)


def revol(Pf, prof, nr=24, nside=20, up=V((0, 0, 1))):
    """Closed body along the curve Pf(f), f in 0..1 (rings denser at the ends).  prof(f, th) returns the
    (n, b) offsets of a section point in the rotation-minimising frame (n starts as `up`).  The ends
    close on apex points Pf(0) and Pf(1)."""
    fs = [0.5 - 0.5 * math.cos(math.pi * k / (nr + 1)) for k in range(1, nr + 1)]
    pts = [V(Pf(f)) for f in fs]
    fr = B.frames(pts, up)
    rings = []
    for f, p, (t, n, b) in zip(fs, pts, fr):
        ring = []
        for k in range(nside):
            th = 2 * math.pi * k / nside
            a, c = prof(f, th)
            ring.append(p + n * a + b * c)
        rings.append(ring)
    return B.loft(rings, V(Pf(0.0)), V(Pf(1.0)))


def circ(r1, r2=None):
    r2 = r1 if r2 is None else r2
    return lambda th: (r1 * math.cos(th), r2 * math.sin(th))


def sblob(c, r, e=2.0, disp=None, nu=24, nv=14, rot=None):
    """Super-ellipsoid (exponent e: 2 = ellipsoid, > 2 boxier) around centre c with half axes r (x, y, z),
    polar axis x; disp(dir) -> radial scale (dents, bulges) from the unit direction."""
    rot = rot or Matrix.Identity(3)
    c = V(c)

    def sp(v, ex):
        return math.copysign(abs(v) ** (2.0 / ex), v)
    rings = []
    for i in range(1, nv):
        ph = math.pi * i / nv
        ring = []
        for k in range(nu):
            th = 2 * math.pi * k / nu
            d = V((sp(math.cos(ph), e), sp(math.sin(ph), e) * sp(math.cos(th), e), sp(math.sin(ph), e) * sp(math.sin(th), e)))
            s = disp(d) if disp else 1.0
            ring.append(c + rot @ V((r[0] * d.x * s, r[1] * d.y * s, r[2] * d.z * s)))
        rings.append(ring)
    s0 = disp(V((1, 0, 0))) if disp else 1.0
    s1 = disp(V((-1, 0, 0))) if disp else 1.0
    return B.loft(rings, c + rot @ V((r[0] * s0, 0, 0)), c + rot @ V((-r[0] * s1, 0, 0)))


def uvn(pc, rect=(0.0, 1.0, 0.0, 1.0), ku=None, kv=1.0):
    """UVs of a loft piece: u normalised to the piece (or tiled: (u - u_min) * ku), v * kv, then placed in
    the atlas rectangle (u0, u1, v0, v1)."""
    uv = pc.uv
    us = [p[0] for f in uv for p in f]
    a, b = min(us), max(us)
    u0, u1, v0, v1 = rect
    out = []
    for f in uv:
        if ku is None:
            out.append([(u0 + (u1 - u0) * (p[0] - a) / max(b - a, 1e-9), v0 + (v1 - v0) * p[1] * kv) for p in f])
        else:
            out.append([((p[0] - a) * ku, p[1] * kv) for p in f])
    return out


def dent(ob, caps, margin=0.0012):
    """Push the vertices of ob out of capsules [(p0, p1, r0, r1)] (radius r0 at p0 -> r1 at p1) to their
    surface + margin: a cup moulded around the neighbour."""
    me = ob.data
    n = 0
    for v in me.vertices:
        for p0, p1, r0, r1 in caps:
            ax = p1 - p0
            L2 = max(ax.length_squared, 1e-12)
            t = min(max((v.co - p0).dot(ax) / L2, 0.0), 1.0)
            q = p0 + ax * t
            r = r0 + (r1 - r0) * t + margin
            d = v.co - q
            if d.length < r:
                dd = d.normalized() if d.length > 1e-9 else V((0, 0, 1))
                v.co = q + dd * r
                n += 1
    me.update()
    return n


# ----------------------------------------------------------------------------
# brain (D-4): olfactory bulbs, telencephalon, optic tectum (largest), cerebellum, inferior lobes,
# pituitary, medulla with vagal swellings.  Atlas: u < 0.5 pale brain tissue, u > 0.5 tectum tint.
# ----------------------------------------------------------------------------
BR_PALE, BR_TECT = (0.0, 0.5, 0.0, 1.0), (0.5, 1.0, 0.0, 1.0)


def build_brain(mat):
    M = Mesh()

    def add(pc, rect=BR_PALE):
        M.add(pc, uv=uvn(pc, rect))

    def tel(f, th):
        e = math.sin(math.pi * f) ** 0.62 * (0.85 + 0.25 * f)
        return circ(0.0098 * e, 0.0040 * e)(th)
    for s in (1, -1):
        add(sblob(P(0.1338, 0.0555, s * 0.0040), (0.0040, 0.0037, 0.0039), nu=14, nv=9))                 # olfactory bulb
        add(revol(lambda f, s=s: P(0.1335 + 0.0205 * f, 0.0565 + 0.0015 * f, s * 0.0044), tel, nr=14, nside=16))
        add(sblob(P(0.1640, 0.0670, s * 0.0068), (0.0170, 0.0064, 0.0150), e=2.0,                          # optic tectum
                  disp=lambda d, s=s: (1.0 - 0.18 * max(0.0, -d.z) ** 2) * (1.0 + 0.06 * max(0.0, d.y * s)),
                  nu=24, nv=14), BR_TECT)
        add(sblob(P(0.1610, 0.0457, s * 0.0034), (0.0098, 0.0031, 0.0048), nu=14, nv=9))                  # inferior lobe
        add(sblob(P(0.1880, 0.0710, s * 0.0043), (0.0042, 0.0024, 0.0026), nu=12, nv=8))                  # vagal lobe
    # cerebellum: tongue rising behind the tectum and tipping forward over it
    rot = Matrix.Rotation(math.radians(-58), 3, "Y")
    add(sblob(P(0.1845, 0.0775, 0.0), (0.0110, 0.0068, 0.0062), rot=rot,
              disp=lambda d: 1.0 + 0.10 * max(0.0, d.x), nu=20, nv=12))
    add(sblob(P(0.1605, 0.0420, 0.0), (0.0030, 0.0020, 0.0024), nu=10, nv=7))                              # pituitary
    med = catmull([P(0.1770, 0.0650), P(0.1960, 0.0680), P(0.2135, 0.0725)], 0.0025)
    add(tube(med, lambda f: 0.0066 - 0.0031 * f, nside=14, tips=False))                                    # medulla
    return M.obj("brain", mat)


def build_spinal_cord(mat):
    # from the medulla back to the last vertebra (0.840, reference I-4); the rounded tip ends at 0.8394
    X0, X1 = 0.2205, 0.8385
    pts = [P(x, B.col_y(x) + S.cord_dy(x)) for x in [X0 + (X1 - X0) * k / 60 for k in range(61)]]
    M = Mesh()
    M.add(tube(pts, lambda f: S.cord_r(X0 + (X1 - X0) * f), nside=6, tips=True))
    return M.obj("spinal_cord", mat)


# ----------------------------------------------------------------------------
# heart (D-1): sinus venosus = flat transverse collecting bag with horns; atrium = floppy dented pouch,
# widest at the top; ventricle = rounded pyramid, base up/forward, apex down/back; bulbus = pale pear
# with a valve ring at the ventricle end.
# ----------------------------------------------------------------------------
def _sv():
    def Pf(f):
        g = 2 * f - 1
        return P(0.2422 - 0.0010 * g * g, -0.0738 + 0.0085 * g * g, -0.0168 + 0.0336 * f)

    def prof(f, th):
        g = abs(2 * f - 1)
        e = max(0.0, 1 - g ** 7) ** 0.5
        hz = 0.0108 * (1 - 0.55 * g * g) * e + 0.0002
        hx = 0.0046 * (1 - 0.30 * g * g) * e + 0.0002
        c, s = math.cos(th), math.sin(th)
        bend = 0.0028 * c * c * e                        # top and bottom edges curl: a crescent from the side
        return hz * c, hx * s - bend
    return revol(Pf, prof, nr=22, nside=20, up=V((0, 0, 1)))


def _atrium():
    c = P(0.2215, -0.0762, 0.0080)

    def disp(d):
        top = 1.0 + 0.10 * d.z                               # widest at the top
        dents = 1.0 - 0.055 * math.sin(3.1 * d.x + 0.7) * math.sin(2.3 * d.y + 1.9 * d.z) \
            - 0.04 * math.cos(4.2 * d.z + 1.3 * d.x)
        return top * dents
    return sblob(c, (0.0148, 0.0077, 0.0128), e=2.35, disp=disp, nu=26, nv=16)


VB, VA = (0.2178, -0.0975), (0.2300, -0.1188)                 # ventricle base centre and apex (x, y)


def _ventricle():
    b, a = P(*VB), P(*VA)

    def Pf(f):
        return b.lerp(a, f) - (a - b).normalized() * 0.0035 * (1 - f) ** 6

    def prof(f, th):
        base = math.sin(math.pi / 2 * min(1.0, f / 0.20)) ** 0.55
        tail = max(0.0, 1 - max(0.0, (f - 0.38) / 0.62) ** 1.7) ** 0.62
        R = 0.0128 * base * tail + 0.0002
        tri = 0.13 * (1 - min(1.0, f / 0.75))            # rounded triangle near the base -> round at the apex
        r = R * (1 + tri * math.cos(3 * th))
        return r * math.cos(th), r * math.sin(th) * 0.84
    return revol(Pf, prof, nr=24, nside=24, up=V((1, 0, 0)))


def _bulbus():
    p0, p1 = P(0.2062, -0.0950), P(0.1785, -0.0860)

    def prof(f, th):
        r = 0.0023 + 0.0055 * (1 - f) ** 1.25
        r *= math.sqrt(min(1.0, f / 0.07 + 0.05))
        r *= 1 - 0.13 * math.exp(-((f - 0.09) / 0.025) ** 2)          # valve ring at the ventricle end
        return r * math.cos(th), r * math.sin(th)
    return revol(lambda f: p0.lerp(p1, f), prof, nr=22, nside=18)


HEART_CONTACT = {"atrium": "ventricle", "sinus_venosus": "atrium", "bulbus_arteriosus": "ventricle"}
HEART_GAP = 0.00025
# (full, reach): width of the contact face and of the fillet / neck around it
HEART_SNAP = {"atrium": (0.0040, 0.0100), "sinus_venosus": (0.0025, 0.0070), "bulbus_arteriosus": (0.0030, 0.0095)}
_snap_rest = []


def snap_contact(ob, bvh, gap=HEART_GAP, full=0.0016, reach=0.0050):
    """Mould ob onto the closed mesh in bvh: vertices within `full` of ob's closest approach are pulled onto
    the neighbour's surface (+ gap), fading out by `reach` beyond it.  The pulled patch becomes a contact
    face; where the chambers were apart it stretches into a short neck.  Distances stay monotonic, so the
    surface keeps its order and never passes through the neighbour.  Returns (moved count, old gap)."""
    global _snap_rest
    me = ob.data
    _snap_rest = [v.co.copy() for v in me.vertices]
    near = []
    for v in me.vertices:
        loc, nrm, idx, d = bvh.find_nearest(v.co)
        near.append((loc, d))
    dmin = min(d for loc, d in near if loc is not None)
    n = 0
    for v, (q, d) in zip(me.vertices, near):
        if q is None:
            continue
        w = 1.0 - ss01(full, reach, d - dmin)
        if w <= 0.0 or d <= gap:
            continue
        nd = gap + (d - gap) * (1.0 - w)
        v.co = q + (v.co - q).normalized() * nd
        n += 1
    me.update()
    return n, dmin


HEART = {"sinus_venosus": _sv, "atrium": _atrium, "ventricle": _ventricle, "bulbus_arteriosus": _bulbus}


# ----------------------------------------------------------------------------
# digestive tract (D-3)
# ----------------------------------------------------------------------------
def build_esophagus(mat):
    path = catmull([P(0.2105, -0.0010), P(0.2370, -0.0020), P(0.2620, -0.0045), P(0.2650, -0.0045, 0.0015)], 0.0025)
    M = Mesh()
    pc = tube(path, lambda f: 0.0072 * (1 + 0.10 * ss01(0.75, 1.0, f)),
              ry=lambda f: 0.0083 * (1 + 0.10 * ss01(0.75, 1.0, f)), nside=18, tips=False)
    M.add(pc, uv=uvn(pc))
    return M.obj("esophagus", mat)


STOMACH = [P(0.2725, -0.0040, 0.0090), P(0.300, -0.0120, 0.0200), P(0.330, -0.0240, 0.0240), P(0.355, -0.0360, 0.0230),
           P(0.374, -0.0500, 0.0190), P(0.376, -0.0640, 0.0120), P(0.360, -0.0660, 0.0070), P(0.336, -0.0520, 0.0050),
           P(0.312, -0.0360, 0.0050), P(0.3045, -0.0310, 0.0050)]


def stomach_r(f):
    """Cardiac limb ~0.0088, fundus (blind sac) up to 0.0136, narrower pyloric limb, raised pyloric ring
    just before the intestine (D-3)."""
    r = 0.0086 + 0.0050 * math.exp(-((f - 0.53) / 0.14) ** 2) - 0.0018 * ss01(0.68, 0.93, f)
    r += 0.0013 * math.exp(-((f - 0.955) / 0.012) ** 2)
    return r


def build_stomach(mat):
    M = Mesh()
    pc = tube(catmull(STOMACH, 0.0028), stomach_r, nside=22, tips=True)
    M.add(pc, uv=uvn(pc))
    return M.obj("stomach", mat)


def sb_bot(x):
    return interp(x, [0.275, 0.300, 0.330, 0.355, 0.380, 0.450, 0.500, 0.530, 0.555],
                  [0.014, 0.000, -0.011, -0.020, -0.0235, -0.0235, -0.017, -0.006, 0.008])


def build_swim_bladder(mat):
    """D-6: blunt front, widest and deepest at x 0.36-0.40, long taper to a rounded point; flattened oval
    section (top follows the roof under the kidney).  Gas gland, rete and oval are painted (int_tex)."""
    xs = [0.2755 + (0.5545 - 0.2755) * (0.5 - 0.5 * math.cos(math.pi * k / 47)) for k in range(48)]
    top = lambda x: B.roof(x) - 0.0012

    def w(x, z):
        tp = min(1.0, (x - 0.2750) / 0.012) ** 0.45 * min(1.0, (0.5550 - x) / 0.030) ** 0.65
        wmax = interp(x, [0.275, 0.300, 0.330, 0.370, 0.400, 0.470, 0.520, 0.555],
                      [0.017, 0.031, 0.036, 0.038, 0.037, 0.033, 0.024, 0.008])
        return max(0.0, min(wmax, B.egg(x, z) - 0.003)) * round_w(z, sb_bot(x), top(x), 0.010) * tp
    M = Mesh()
    pc = wloft(xs, sb_bot, top, w, nz=16)
    M.add(pc, uv=uvn(pc))
    return M.obj("swim_bladder", mat)


def build_kidney(mat):
    """D-5: trunk kidney = flat ribbon tight under the centra (median groove for the dorsal aorta, C-7),
    widest at x 0.30-0.38, its side edges dipping once per vertebra; two rounded head-kidney lobes.
    Atlas: u < 0.75 trunk kidney, u > 0.75 head kidney (darker, more purple)."""
    xs = [0.2505 + (0.5450 - 0.2505) * k / 71 for k in range(72)]
    MS = 21
    rings = []
    for x in xs:
        lo, hi = B.roof(x) + 0.0004, B.kid_top(x)
        tp = min(1.0, (0.5455 - x) / 0.010) ** 0.5
        dip = 1 - 0.13 * max(math.exp(-((x - e) / 0.0028) ** 2) for e in B.V_EDGES)
        hw = max(B.kid_hw(x) * tp * dip, 0.0006)
        zc, h = 0.5 * (lo + hi), max(0.5 * (hi - lo) * (0.35 + 0.65 * tp), 0.0004)
        zg = B.da_z(x) - B.da_r(x) - 0.0010 - 0.0010 * (x < 0.258)   # groove floor under the aorta
        gd = min(max(0.0, zc + h - zg), 1.3 * h)
        gw = B.da_r(x) + 0.0024
        top, bot = [], []
        for k in range(MS):
            Y = -hw * math.cos(math.pi * k / (MS - 1))
            fr = min(abs(Y) / hw, 1.0)
            zo = h * max(0.0, 1 - fr ** 2.6) ** (1 / 2.6)
            g = gd * math.exp(-(Y / gw) ** 4) * min(1.0, zo / max(h, 1e-9) * 3)
            top.append(V((X(x), Y, zc + zo - g)))
            bot.append(V((X(x), Y, zc - zo)))
        rings.append(top + list(reversed(bot))[1:-1])
    M = Mesh()
    pc = B.loft(rings, "c", "c")
    M.add(pc, uv=uvn(pc, (0.0, 0.75, 0.0, 1.0)))
    for s in (1, -1):                                                    # head kidney lobes
        pc = sblob(P(0.2365, 0.0275, s * 0.0115), (0.0135, 0.0075, 0.0160),
                   disp=lambda d, s=s: 1.0 - 0.10 * max(0.0, -d.y * s) ** 2, nu=18, nv=12)
        M.add(pc, uv=uvn(pc, (0.75, 1.0, 0.0, 1.0)))
    return M.obj("kidney", mat)


LIVER_X1 = 0.400          # back tip of the left lobe (reference I-6: x 0.25-0.40)


def mould(ob, x0=0.2532, gap=0.0034):
    """Press an organ against the cavity: in front of the transverse septum (x0) and inside the cavity
    outline (lateral |Y| <= cavity half-width - gap), like a soft organ moulded by its neighbours."""
    me = ob.data
    for v in me.vertices:
        x, z, y = 0.5 - v.co.x, v.co.z, v.co.y
        x = max(x, x0)
        ym = max(B.egg(x, z) - gap, 0.0004)
        if abs(y) > ym:
            y = math.copysign(ym, y)
        v.co = V((X(x), y, z))
    me.update()


def _tongue(pts, hz, hy, ds=0.003, nside=22, scallop=0.0):
    """Lobe along a curve: elliptic section (hz vertical, hy lateral, functions of f), rounded ends, an
    optionally scalloped free edge toward the back."""
    path = catmull(pts, ds)
    N = len(path)
    L = sum((q - p).length for p, q in zip(path, path[1:]))
    fr = B.frames(path, V((0, 0, 1)))
    rings = []
    for i, (p, (t, n, b)) in enumerate(zip(path, fr)):
        f = i / (N - 1)
        e = math.sin(math.pi * min(1.0, f / 0.12) / 2) ** 0.6 * math.cos(math.pi * max(0.0, (f - 0.80) / 0.20) / 2) ** 0.55
        ring = []
        for k in range(nside):
            th = 2 * math.pi * k / nside
            c, s_ = math.cos(th), math.sin(th)
            sc_ = 1 - scallop * (0.5 + 0.5 * math.cos(5 * th + 9 * f)) * ss01(0.55, 1.0, f)
            sz = math.copysign(abs(c) ** 0.85, c)
            sy = math.copysign(abs(s_) ** 0.85, s_)
            ring.append(p + n * (hz(f) * e * sz * sc_ + 0.0002) + b * (hy(f) * e * sy * sc_ + 0.0002))
        rings.append(ring)
    t0, t1 = fr[0][0], fr[-1][0]
    return B.loft(rings, path[0] - t0 * 0.0015, path[-1] + t1 * 0.0015)


def build_liver(mat):
    """D-3 liver: a short median bridge behind the septum, a large left lobe running back along the lower
    left of the cavity as a flattened tongue with a thin, scalloped free edge (to x 0.40), a shorter, thicker
    right lobe whose upper surface is cupped around the gallbladder (cup made in build_gallbladder).  The
    lobes are smooth lofts, then moulded against the septum and the cavity wall."""
    M = Mesh()
    # bridge: a transverse bar under the oesophagus-stomach junction, its front pressed flat on the septum
    pc = _tongue([P(0.2700, -0.0790, -0.0330), P(0.2690, -0.0760, 0.0), P(0.2700, -0.0790, 0.0330)],
                 lambda f: 0.0290 - 0.006 * (2 * f - 1) ** 2, lambda f: 0.0175, ds=0.003)
    M.add(pc, uv=uvn(pc))
    # right lobe: shorter and thicker
    pc = _tongue([P(0.2640, -0.0740, -0.0120), P(0.2900, -0.0690, -0.0170), P(0.3200, -0.0710, -0.0160),
                  P(0.3480, -0.0860, -0.0140)],
                 lambda f: 0.0240 - 0.0120 * f, lambda f: 0.0150 - 0.0040 * f, scallop=0.10)
    M.add(pc, uv=uvn(pc))
    # left lobe: long flattened tongue along the lower left wall, thin scalloped free edge
    pc = _tongue([P(0.2640, -0.0800, 0.0120), P(0.2950, -0.0880, 0.0170), P(0.3300, -0.0960, 0.0220),
                  P(0.3650, -0.1050, 0.0270), P(LIVER_X1 - 0.002, -0.1110, 0.0300)],
                 lambda f: 0.0250 - 0.0185 * f ** 0.8, lambda f: 0.0200 - 0.0120 * f, scallop=0.14)
    M.add(pc, uv=uvn(pc))
    ob = M.obj("liver", mat)
    mould(ob)
    return ob


GB_P0, GB_P1 = P(0.3168, -0.0505, -0.0262), P(0.3040, -0.0408, -0.0163)    # fundus end -> neck


def gb_r(f):
    if f < 0.40:
        return 0.0076 * math.sqrt(max(0.0, 1 - ((0.40 - f) / 0.40) ** 2)) + 0.0002
    return 0.0013 + 0.0063 * (1 - (f - 0.40) / 0.60) ** 1.6


def build_gallbladder(mat, liver=None):
    """D-3: pear-shaped bead, round body with a neck pointing forward and to the midline (the bile duct
    leaves it).  The liver's right lobe is moulded into a cup around it."""
    M = Mesh()
    pc = revol(lambda f: GB_P0.lerp(GB_P1, f), lambda f, th: circ(gb_r(f))(th), nr=18, nside=18)
    M.add(pc, uv=uvn(pc))
    ob = M.obj("gallbladder", mat)
    if liver is not None:
        caps = []
        for k in range(8):
            f0, f1 = k / 8, (k + 1) / 8
            caps.append((GB_P0.lerp(GB_P1, f0), GB_P0.lerp(GB_P1, f1), gb_r(f0), gb_r(f1)))
        n = dent(liver, caps, 0.0012)
        print("  liver: %d vertices moulded into the gallbladder cup" % n)
    return ob


def build_spleen(mat):
    """D-7: elongated, slightly flattened bean; the face toward the stomach (medial) is concave, the
    edges fairly sharp."""
    def Pf(f):
        g = 2 * f - 1
        return P(0.3905 + 0.0290 * f, -0.0400 - 0.0006 * g, 0.0300 + 0.0024 * (1 - g * g))

    def prof(f, th):
        e = math.sin(math.pi * f) ** 0.62
        c, s = math.cos(th), math.sin(th)
        lens = math.copysign(abs(s) ** 0.75, s)
        return 0.0047 * e * c * (1 - 0.25 * s * s) ** 0.5, 0.0068 * e * lens
    M = Mesh()
    pc = revol(Pf, prof, nr=18, nside=18, up=V((0, 0, 1)))
    M.add(pc, uv=uvn(pc))
    return M.obj("spleen", mat)


def build_gonad(side, mat):
    """D-7 ovary: tapered spindle, pointed in front, narrowing behind toward the oviduct; left and right
    slightly unequal.  Egg bumps and vessels are painted (int_tex)."""
    R = 0.0090 if side > 0 else 0.0082
    pts = catmull([P(0.402, -0.0350, side * 0.0180), P(0.450, -0.0350, side * 0.0180),
                   P(0.500, -0.0335, side * 0.0170), P(0.553, -0.0310, side * 0.0120)], 0.004)

    def r(f):
        a = (min(f, 0.52) / 0.52) ** 0.65
        b = max(0.0, 1 - max(0.0, (f - 0.52) / 0.48) ** 1.2) ** 0.8
        return max(0.0012, R * a * b)
    M = Mesh()
    pc = tube(pts, r, nside=16, tips=True)
    M.add(pc, uv=uvn(pc))
    return M.obj("gonad_l" if side > 0 else "gonad_r", mat)


def build_urinary_bladder(mat):
    """D-7: teardrop, rounded upper body tapering below into the short urinary duct."""
    p0, p1 = P(0.5578, -0.0472), P(0.5622, -0.0905)

    def prof(f, th):
        if f < 0.35:
            r = 0.0074 * math.sqrt(max(0.0, 1 - ((0.35 - f) / 0.35) ** 2)) + 0.0002
        else:
            r = 0.0014 + 0.0060 * (1 - (f - 0.35) / 0.65) ** 1.35
        return r * math.cos(th), r * math.sin(th)
    M = Mesh()
    pc = revol(lambda f: p0.lerp(p1, f), prof, nr=18, nside=16)
    M.add(pc, uv=uvn(pc))
    return M.obj("urinary_bladder", mat)


# ----------------------------------------------------------------------------
# intestine (I-6, D-3), lengthened toward 5 x SL = 4.2 TL:
#   hepatic loop (right, over the liver) -> proximal major coil (left half, 3 layers) -> crossing at the
#   coil centre (short gastric connection, under the portal vein) -> distal major coil (right half,
#   3 layers) -> terminal segment (rectum, widening) -> anal canal through the body wall -> vent.
# Each coil layer is a flat stadium-shaped spiral parallel to the median plane; the layers alternate
# inward (centripetal) and outward (centrifugal) and are joined at the centre or at the rim, so every
# outward turn lies beside an inward one (the nested cone of Smith et al. 2000, simplified).
# ----------------------------------------------------------------------------
R_HEP, R_PROX, R_DIST, R_RECT = 0.0047, 0.0043, 0.0040, 0.0055     # radii (D-3 diameters 0.0094 .. 0.011)
GAP = 0.00115                                                        # between neighbouring loops (>= 0.001)
PITCH_L, PITCH_R = 2 * R_PROX + GAP, 2 * R_DIST + GAP
LAYERS_L = [PITCH_L * (k + 0.5) + 0.0024 for k in range(3)]          # |Y| of the left layers (outer last)
LAYERS_R = [PITCH_R * (k + 0.5) + 0.0024 for k in range(3)]
CX, CZ, SL, TILT = 0.4745, -0.0858, 0.0260, math.radians(4.0)        # stadium centre, half straight, tilt
RMIN = 0.0076
PHI_IN = math.radians(135.0)                                          # entry of the left coil (front, top)
X_FRONT, X_BACK, Z_TOP = 0.4075, 0.5405, -0.0458
VENT_X = 0.5737


def _sig(c):
    return math.tanh(3.0 * c) / math.tanh(3.0)


def stadium(R, phi):
    """(x, z) of the stadium spiral point at radius R and angle phi (reference coordinates)."""
    c, s = math.cos(phi), math.sin(phi)
    dx, dz = SL * _sig(c) + R * c, R * s
    ct, st = math.cos(TILT), math.sin(TILT)
    return CX + dx * ct + dz * st, CZ - dx * st + dz * ct


def _ok(x, z, Y, r):
    if B.egg(x, z) - abs(Y) - r < 0.0028:
        return False
    if z + r > Z_TOP or x - r < X_FRONT or x + r > X_BACK:
        return False
    return True


def fit_r0(Y, r):
    """Largest rim radius whose whole turn (with tube radius r) fits the cavity at layer |Y|."""
    lo, hi = RMIN, 0.050
    for _ in range(16):
        R = 0.5 * (lo + hi)
        if all(_ok(*stadium(R, 2 * math.pi * k / 96), Y, r) for k in range(96)):
            lo = R
        else:
            hi = R
    return lo


def _seg(side, phi, Ra, Rb, Ya, Yb, pitch, trans=0.12, Rt=None, step=0.0025):
    """Spiral segment from radius Ra to Rb (radius linear in angle, |dR| = pitch per turn; phi decreasing).
    During the last `trans` turns the layer shifts from Ya to Yb (smoothstep) and the radius blends toward
    Rt (the next layer's start radius, default Rb).  Returns points (first excluded) and the end angle."""
    total = 2 * math.pi * abs(Ra - Rb) / pitch
    Rt = Rb if Rt is None else Rt
    t0 = max(0.0, total - 2 * math.pi * trans)
    pts, done = [], 0.0
    while done < total:
        R_now = Ra + (Rb - Ra) * done / max(total, 1e-9)
        d = step / max(R_now + SL * 0.6, 0.004)
        done = min(total, done + d)
        u = done / max(total, 1e-9)
        R = Ra + (Rb - Ra) * u
        g = 0.0 if done <= t0 else ss01(0.0, 1.0, (done - t0) / max(total - t0, 1e-9))
        R += (Rt - Rb) * g * (done - t0) / max(total - t0, 1e-9)
        x, z = stadium(R, phi - done)
        pts.append(P(x, z, side * (Ya + (Yb - Ya) * g)))
    return pts, phi - total


def _land(phi_s, Ra, Rlo, Rhi, pitch, target):
    """End radius in [Rlo, Rhi] (one pitch wide) so that a spiral from Ra starting at phi_s ends at the angle
    `target` (mod 2 pi)."""
    best = None
    for k in range(-8, 9):
        tgt = target + 2 * math.pi * k
        dphi = phi_s - tgt
        if dphi <= 0:
            continue
        Rb = Ra - pitch * dphi / (2 * math.pi) if Ra > Rlo else Ra + pitch * dphi / (2 * math.pi)
        if Rlo - 1e-9 <= Rb <= Rhi + 1e-9:
            best = Rb
    return best


SEG = {}             # segment boundaries (arc length along the intestine centre line), filled by intestine_path


def intestine_path():
    if "path" in SEG:
        return SEG["path"]
    st = catmull(STOMACH, 0.004)
    t_end = (st[-1] - st[-2]).normalized()
    p0 = st[-1] + t_end * (stomach_r(1.0) * 0.6 + 0.0015 + R_HEP)
    RL = [fit_r0(Y, R_PROX) for Y in LAYERS_L]
    RR = [fit_r0(Y, R_DIST) for Y in LAYERS_R]
    print("  intestine: rim radii left %s right %s" % (["%.4f" % v for v in RL], ["%.4f" % v for v in RR]))
    YL_, YR_ = LAYERS_L, [-y for y in LAYERS_R]
    pl, pr = PITCH_L, PITCH_R
    xe, ze = stadium(RL[2], PHI_IN)
    hepatic = [p0, P(0.292, -0.0315, -0.0060), P(0.277, -0.0300, -0.0180), P(0.282, -0.0330, -0.0280),
               P(0.305, -0.0340, -0.0310), P(0.330, -0.0370, -0.0300), P(0.352, -0.0470, -0.0270),
               P(0.374, -0.0580, -0.0200), P(0.3895, -0.0612, -0.0080), P(0.3965, -0.0612, 0.0090),
               P(0.4010, -0.0600, LAYERS_L[2] - 0.0010), P(xe - 0.006, ze - 0.0008, LAYERS_L[2])]
    hep = catmull(hepatic, 0.0025)
    phi = PHI_IN
    left = [P(xe, ze, YL_[2])]
    # L1 (outer, inward) -> L2 (middle, outward) -> L3 (inner, inward) -> crossing to R1
    sp, phi = _seg(1, phi, RL[2], RMIN, YL_[2], YL_[1], pl)
    left += [V((q.x, q.y, q.z)) for q in sp]
    R3s = min(RL[0], RL[1])
    sp, phi = _seg(1, phi, RMIN, RL[1], YL_[1], YL_[0], pl, Rt=R3s)
    left += sp
    # inner layer: end radius chosen so the crossing (last 0.3 turn) is centred on the bottom run
    target = math.radians(-100.0) - 2 * math.pi * 0.08
    Rb = _land(phi, R3s, RMIN, RMIN + pl, pl, target) or RMIN
    sp, phi = _seg(1, phi, R3s, Rb, YL_[0], YR_[0], pl, trans=0.16)
    # (the Y sign flips inside the segment: side * (Ya + (Yb - Ya) g) with side = 1 runs + 0.0073 -> -0.0070)
    left += sp
    SEG["cross_point"] = stadium(Rb + pl * 0.08, math.radians(-100.0))
    n_cross = int(2 * math.pi * 0.3 * (Rb + SL * 0.6) / 0.0025)
    # R1 (inner, outward) -> R2 (middle, inward) -> R3 (outer, outward, exits at the back end)
    R2s = min(RR[0], RR[1])
    sp, phi = _seg(1, phi, Rb, R2s, YR_[0], YR_[1], pr)
    right = sp
    sp, phi = _seg(1, phi, R2s, RMIN, YR_[1], YR_[2], pr)
    right += sp
    Rx = _land(phi, RMIN, RR[2] - pr, RR[2], pr, math.radians(5.0)) or RR[2]
    sp, phi = _seg(1, phi, RMIN, Rx, YR_[2], YR_[2], pr, trans=0.0)
    right += sp
    xb, zb = stadium(Rx, phi)
    vz = B.T.YL(VENT_X)
    terminal = [right[-1], P(xb + 0.0050, zb - 0.0120, YR_[2] - 0.0010), P(0.5470, -0.1050, -0.0200),
                P(0.5560, -0.1090, -0.0090), P(0.5625, -0.1130, -0.0015), P(0.5680, -0.1185, 0.0),
                P(0.5718, -0.1265, 0.0), P(VENT_X, vz + 0.0040, 0.0)]
    term = catmull(terminal, 0.0025)
    pts = hep[:-1] + left + right + term[1:]
    sm = [pts[0]] + [(pts[i - 1] + 2 * pts[i] + pts[i + 1]) / 4 for i in range(1, len(pts) - 1)] + [pts[-1]]
    path = resample(sm, 0.0030)
    S = [0.0]
    for p, q in zip(path, path[1:]):
        S.append(S[-1] + (q - p).length)

    def s_near(p):
        i = min(range(len(path)), key=lambda k: (path[k] - p).length)
        return S[i]
    cx, cz = SEG["cross_point"]
    SEG["hepatic_end"] = s_near(P(xe, ze, YL_[2]))
    SEG["proximal_end"] = s_near(P(cx, cz, 0.0))
    SEG["distal_end"] = s_near(right[-1])
    SEG["rectum_start"] = s_near(terminal[2])
    SEG["anal_canal_start"] = s_near(terminal[5])
    SEG["length"] = S[-1]
    SEG["path"] = path
    print("  intestine: length %.3f TL; hepatic end %.3f, proximal coil end (crossing) %.3f, distal coil end %.3f, "
          "rectum start %.3f, anal canal %.3f" % (S[-1], SEG["hepatic_end"], SEG["proximal_end"],
                                                  SEG["distal_end"], SEG["rectum_start"], SEG["anal_canal_start"]))
    return path


def int_r(s, L):
    """Radius by arc length s (D-3): hepatic loop widest, proximal coil 0.0043, distal coil 0.0040, the rectum
    widening to 0.0055 over its last 0.04 before the anal sphincter ring, the anus constricted."""
    he, pe, de = SEG["hepatic_end"], SEG["proximal_end"], SEG["distal_end"]
    r = R_HEP + (R_PROX - R_HEP) * ss01(he - 0.03, he, s)
    r += (R_DIST - R_PROX) * ss01(pe - 0.01, pe + 0.01, s)
    r += (R_RECT - R_DIST) * ss01(L - 0.060, L - 0.030, s)
    a0 = SEG["anal_canal_start"]
    if s > a0:                                     # anal canal through the belly wall: narrows to the anus,
        r = min(r, float(np.interp(s, [a0, L - 0.0045, L - 0.0030, L - 0.0018, L],    # sphincter ring
                                   [R_RECT * 0.95, 0.0031, 0.0025, 0.0024, 0.0013])))
    return r


def build_intestine(mat):
    path = intestine_path()
    L = SEG["length"]
    S = [0.0]
    for p, q in zip(path, path[1:]):
        S.append(S[-1] + (q - p).length)
    M = Mesh()
    pc = tube(path, lambda f: int_r(f * L, L), nside=10, tips=True)
    M.add(pc, uv=uvn(pc, ku=1.0 / 0.06, kv=1.0))
    ob = M.obj("intestine", mat)
    ob["length_TL"] = L
    for k in ("hepatic_end", "proximal_end", "distal_end", "rectum_start", "anal_canal_start"):
        ob["s_" + k] = SEG[k]
    return ob

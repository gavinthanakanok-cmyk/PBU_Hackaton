"""Organ layer (anatomy reference I-4 .. I-11): brain, spinal_cord, heart (4 chambers), digestive
tract, liver, gallbladder, spleen, swim_bladder, kidney, urinary_bladder, gonads."""
import math
from mathutils import Vector as V, Matrix
import build_internal as B
from build_internal import X, interp, Mesh, tube, ellipsoid, wloft, catmull, round_w, resample
import int_skeleton as S


def P(x, z, y=0.0):
    return V((X(x), y, z))


# ----------------------------------------------------------------------------
def build_brain(mat):
    M = Mesh()
    for s in (1, -1):
        M.add(ellipsoid(P(0.1340, 0.0555, s * 0.0038), (0.0045, 0.0034, 0.0042), nu=10, nv=7))   # olfactory
        M.add(ellipsoid(P(0.1450, 0.0570, s * 0.0045), (0.0088, 0.0041, 0.0102), nu=12, nv=8))   # cerebrum
        M.add(ellipsoid(P(0.1640, 0.0660, s * 0.0068), (0.0170, 0.0062, 0.0155), nu=14, nv=9))   # optic lobes
    M.add(ellipsoid(P(0.1820, 0.0765, 0.0), (0.0095, 0.0066, 0.0098), nu=12, nv=8))             # cerebellum
    M.add(ellipsoid(P(0.1610, 0.0455, 0.0), (0.0100, 0.0054, 0.0048), nu=12, nv=7))             # hypothalamus
    med = catmull([P(0.177, 0.0650), P(0.196, 0.0680), P(0.2135, 0.0725)], 0.004)
    M.add(tube(med, lambda f: 0.0068 - 0.0033 * f, nside=10, tips=False))                        # medulla
    return M.obj("brain", mat)


def build_spinal_cord(mat):
    # from the medulla back to the last vertebra (0.840, reference I-4); the rounded tip ends at 0.8394
    X0, X1 = 0.2205, 0.8385
    pts = [P(x, B.col_y(x) + S.cord_dy(x)) for x in [X0 + (X1 - X0) * k / 60 for k in range(61)]]
    M = Mesh()
    M.add(tube(pts, lambda f: S.cord_r(X0 + (X1 - X0) * f), nside=6, tips=True))
    return M.obj("spinal_cord", mat)


# ----------------------------------------------------------------------------
HEART = {
    "sinus_venosus": lambda: ellipsoid(P(0.2420, -0.0725), (0.0052, 0.0155, 0.0115)),
    "atrium": lambda: ellipsoid(P(0.2210, -0.0760, 0.0075), (0.0150, 0.0085, 0.0128)),
    "ventricle": lambda: ellipsoid(P(0.2190, -0.1010), (0.0175, 0.0110, 0.0135), nu=16, nv=10),
    "bulbus_arteriosus": lambda: tube(catmull([P(0.2010, -0.0930), P(0.1900, -0.0890), P(0.1785, -0.0860)], 0.003),
                                      lambda f: 0.0075 - 0.0042 * f, nside=10, tips=True),
}


def build_esophagus(mat):
    M = Mesh()
    M.add(tube(catmull([P(0.2105, -0.0010), P(0.2370, -0.0020), P(0.2620, -0.0045)], 0.004), 0.0078, nside=12,
               tips=False))
    return M.obj("esophagus", mat)


STOMACH = [P(0.2725, -0.0040, 0.0090), P(0.300, -0.0120, 0.0200), P(0.330, -0.0240, 0.0240), P(0.355, -0.0360, 0.0230),
           P(0.374, -0.0500, 0.0190), P(0.376, -0.0640, 0.0120), P(0.360, -0.0660, 0.0070), P(0.336, -0.0520, 0.0050),
           P(0.312, -0.0360, 0.0050), P(0.3045, -0.0310, 0.0050)]


def stomach_r(f):
    return 0.0080 + 0.0030 * math.exp(-((f - 0.55) / 0.16) ** 2) - 0.0012 * (f > 0.9) * (f - 0.9) * 10


def build_stomach(mat):
    M = Mesh()
    M.add(tube(catmull(STOMACH, 0.004), stomach_r, nside=12, tips=True))
    return M.obj("stomach", mat)


def sb_bot(x):
    return interp(x, [0.275, 0.300, 0.330, 0.355, 0.380, 0.450, 0.500, 0.530, 0.555],
                  [0.014, 0.000, -0.011, -0.020, -0.0235, -0.0235, -0.017, -0.006, 0.008])


def build_swim_bladder(mat):
    xs = [0.2755 + (0.5545 - 0.2755) * k / 31 for k in range(32)]
    top = lambda x: B.roof(x) - 0.0012

    def w(x, z):
        tp = min(1.0, (x - 0.2750) / 0.014) ** 0.5 * min(1.0, (0.5550 - x) / 0.025) ** 0.6
        wmax = interp(x, [0.275, 0.300, 0.330, 0.380, 0.470, 0.520, 0.555], [0.016, 0.030, 0.035, 0.037, 0.034, 0.024, 0.008])
        return max(0.0, min(wmax, B.egg(x, z) - 0.003)) * round_w(z, sb_bot(x), top(x), 0.010) * tp
    M = Mesh()
    M.add(wloft(xs, sb_bot, top, w, nz=14))
    return M.obj("swim_bladder", mat)


def build_kidney(mat):
    """Trunk kidney strip tight under the centra, with a median groove on top that holds the dorsal
    aorta (anatomy reference C-0 overlap 2, C-7), and the two head-kidney lobes at Y +-0.0115."""
    xs = [0.2505 + (0.5450 - 0.2505) * k / 29 for k in range(30)]
    MS = 21
    rings = []
    for x in xs:
        lo, hi = B.roof(x) + 0.0004, B.kid_top(x)
        tp = min(1.0, (0.5455 - x) / 0.010) ** 0.5
        hw = max(B.kid_hw(x) * tp, 0.0006)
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
    M.add(B.loft(rings, "c", "c"))
    for s in (1, -1):                                                    # head kidney lobes
        M.add(ellipsoid(P(0.2365, 0.0275, s * 0.0115), (0.0135, 0.0075, 0.0160), nu=12, nv=8))
    return M.obj("kidney", mat)


LIVER_X1 = 0.400          # back tip of the left lobe (reference I-6: x 0.25-0.40)


def build_liver(mat):
    """Wedge behind the septum; behind x 0.34 only the left lobe continues, low on the left side
    of the cavity, outside the hepatic loop and the first coil of the intestine, to x 0.40."""
    xs = [0.2525 + (LIVER_X1 - 0.2525) * k / 23 for k in range(24)]
    hi = lambda x: interp(x, [0.2525, 0.280, 0.300, 0.320, 0.345, 0.372, LIVER_X1],
                          [-0.040, -0.042, -0.050, -0.0565, -0.080, -0.095, -0.104])
    yc = lambda x: interp(x, [0.2525, 0.300, 0.330, 0.372, LIVER_X1], [0.0, 0.003, 0.012, 0.024, 0.032])
    hwl = lambda x: interp(x, [0.2525, 0.300, 0.330, 0.372, LIVER_X1], [0.030, 0.038, 0.026, 0.009, 0.0065])

    def lo(x):                       # lowest z where the cavity is wide enough for the (offset) lobe
        z = B.floor_(x) + 0.002
        while z < hi(x) - 0.01 and B.egg(x, z) - 0.004 < abs(yc(x)) + 0.006:
            z += 0.0005
        return z

    def w(x, z):
        tp = min(1.0, (x - 0.2515) / 0.018) ** 0.5 * min(1.0, (LIVER_X1 + 0.0005 - x) / 0.025) ** 0.5
        return max(0.0, min(hwl(x), B.egg(x, z) - 0.003 - abs(yc(x)))) * round_w(z, lo(x), hi(x), 0.016) * tp
    M = Mesh()
    M.add(wloft(xs, lo, hi, w, yc=yc, nz=16))
    return M.obj("liver", mat)


def build_gallbladder(mat):
    M = Mesh()
    M.add(ellipsoid(P(0.311, -0.0460, -0.022), (0.0078, 0.0068, 0.0068), nu=12, nv=8))
    return M.obj("gallbladder", mat)


def build_spleen(mat):
    M = Mesh()
    M.add(ellipsoid(P(0.405, -0.0400, 0.0300), (0.0145, 0.0048, 0.0068), nu=12, nv=8))
    return M.obj("spleen", mat)


def build_gonad(side, mat):
    pts = [P(0.402, -0.0350, side * 0.0180), P(0.450, -0.0350, side * 0.0180), P(0.500, -0.0335, side * 0.0170),
           P(0.553, -0.0310, side * 0.0120)]
    M = Mesh()
    M.add(tube(catmull(pts, 0.005), lambda f: max(0.0015, 0.0090 * math.sin(math.pi * f) ** 0.6), nside=10, tips=True))
    return M.obj("gonad_l" if side > 0 else "gonad_r", mat)


def build_urinary_bladder(mat):
    rot = Matrix.Rotation(math.radians(-12), 3, "Y")
    M = Mesh()
    M.add(ellipsoid(P(0.5595, -0.0680), (0.0072, 0.0068, 0.0205), rot=rot, nu=12, nv=9))
    return M.obj("urinary_bladder", mat)


# ----------------------------------------------------------------------------
# intestine: hepatic loop -> proximal major coil (left) -> gastric loop -> distal major coil (right)
# -> terminal segment (rectum)
# ----------------------------------------------------------------------------
INT_R = 0.0042
CX, CZ = 0.440, -0.087
R0, RMIN = 0.036, 0.011


def coil(side, turns_in, turns_out, y_in, y_out, phi0=math.pi):
    """Double (in, then out) spiral in two layers parallel to the median plane."""
    pts = []
    nper = 72
    tot = turns_in + 0.25 + turns_out
    n = int(tot * nper)
    for k in range(n + 1):
        u = k / n * tot
        ph = phi0 - 2 * math.pi * u
        if u <= turns_in:
            r = R0 - (R0 - RMIN) * u / turns_in
            y = y_in
        elif u <= turns_in + 0.25:
            r = RMIN
            f = (u - turns_in) / 0.25
            y = y_in + (y_out - y_in) * (0.5 - 0.5 * math.cos(math.pi * f))
        else:
            r = RMIN + (R0 - RMIN) * (u - turns_in - 0.25) / turns_out
            y = y_out
        x = CX + r * math.cos(ph)
        z = CZ + r * math.sin(ph)
        pts.append(P(x, z, side * y))
    return pts


def intestine_path():
    st = catmull(STOMACH, 0.004)
    t_end = (st[-1] - st[-2]).normalized()
    p0 = st[-1] + t_end * (stomach_r(1.0) * 0.6 + 0.0015 + INT_R)
    hepatic = [p0, P(0.292, -0.0315, -0.0060), P(0.277, -0.0300, -0.0180), P(0.282, -0.0330, -0.0280),
               P(0.305, -0.0340, -0.0310), P(0.330, -0.0370, -0.0300), P(0.355, -0.0500, -0.0260),
               P(0.374, -0.0680, -0.0150), P(0.386, -0.0760, 0.0000), P(0.394, -0.0860, 0.0150)]
    L = coil(1, 2.625, 2.625, 0.0210, 0.0105)
    R = coil(-1, 2.5, 2.5, 0.0210, 0.0105)
    gastric = [P(0.488, -0.0890, 0.0105), P(0.4915, -0.0925, 0.0050), P(0.487, -0.0900, 0.0000),
               P(0.460, -0.0870, 0.0), P(0.420, -0.0870, 0.0), P(0.400, -0.0920, 0.0), P(0.393, -0.1000, -0.0080),
               P(0.394, -0.0980, -0.0170)]
    terminal = [P(0.470, -0.0560, -0.0105), P(0.500, -0.0700, -0.0080), P(0.530, -0.0900, -0.0040),
                P(0.555, -0.1040, 0.0), P(0.5665, -0.1100, 0.0)]
    pts = (catmull(hepatic, 0.004)[:-1] + L + catmull(gastric, 0.004)[1:-1] + R + catmull(terminal, 0.004)[1:])
    # smooth the joins a little and resample evenly
    sm = [pts[0]] + [(pts[i - 1] + 2 * pts[i] + pts[i + 1]) / 4 for i in range(1, len(pts) - 1)] + [pts[-1]]
    return resample(sm, 0.0065)


def int_r(f, L):
    s = f * L                                    # arc length from the pylorus
    return INT_R + (0.0055 - INT_R) * min(1.0, max(0.0, (s - (L - 0.10)) / 0.06))


def build_intestine(mat):
    path = intestine_path()
    L = sum((b - a).length for a, b in zip(path, path[1:]))
    M = Mesh()
    M.add(tube(path, lambda f: int_r(f, L), nside=7, tips=True))
    ob = M.obj("intestine", mat)
    ob["length_TL"] = L
    return ob

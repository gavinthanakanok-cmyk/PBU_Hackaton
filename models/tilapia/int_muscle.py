"""Muscle layer: myomeres_l/_r and red_muscle_l/_r (anatomy reference I-3).

Each myomere half is one object made of two closed solids that meet at the horizontal septum
(the level of the vertebral column): the epaxial mass (x 0.17 -> 0.845, over the skull at the front)
and the hypaxial mass (x 0.285 -> 0.845, behind the pectoral girdle and the gill chamber).
Inner faces lie on the median plane (Y = +-0.0002), around the body cavity + kidney, and leave a
narrow slot for the vertebral column / spinal cord.  The W-shaped myosepta are a baked texture.
"""
import math
import numpy as np
from mathutils import Vector as V
import build_internal as B
from build_internal import X, interp, Mesh, hw_in, pt_in, th_for_z, ss

D_MYO = 0.0046          # myomere outer surface below the skin
D_RED = 0.0036          # red muscle outer surface below the skin (gap 0.001 to the white muscle)
MYO_X0, MYO_X1, HYP_X0 = 0.170, 0.845, 0.285
N_ST = 62                        # stations along x (spacing 0.011; the myosepta are a texture)
N_TH_E, N_TH_H = 18, 18          # outer samples by section angle (epaxial / hypaxial)
N_HB = 4                         # extra outer samples across each half of the red-muscle band
N_IN_E, N_IN_H = 12, 24          # inner samples
RED_X0 = 0.242                   # red muscle starts behind the skull (reference I-3: 0.240)
MID = 0.0002                     # half gap between the left and right halves on the median plane
SLOT = 0.0058                    # half width of the slot left for the neural canal / spinal cord
CAV_GAP = 0.0025                 # muscle inner surface outside the nominal cavity outline
UVX0, UVXS, UVZ0, UVZS = 0.15, 0.75, -0.17, 0.36
MYO_HGT = None
PERI_UV = ((0.158 - UVX0) / UVXS, 0.5 + 0.5 * ((-0.162 - UVZ0) / UVZS))


def stations():
    """Shared x stations of the epaxial, hypaxial and red muscle lofts (each loft interpolates
    linearly between them, so they must all break at the same x)."""
    xs = [MYO_X0 + (MYO_X1 - MYO_X0) * k / (N_ST - 1) for k in range(N_ST)]
    for xe in (RED_X0, HYP_X0):
        xs = [x for x in xs if abs(x - xe) > 0.003] + [xe]
    return sorted(xs)


def hyp_stations():
    return [HYP_X0] + [s for s in stations() if s > HYP_X0 + 0.003]


def red_edges(x):
    """Bottom and top of the red-muscle band.  In front of the hypaxial muscle (x < 0.285: gill
    chamber, pectoral girdle) only the epaxial half exists; the lower half grows in from x ~0.29."""
    if x < RED_X0 or x > 0.84:
        return None
    c = B.col_y(x)
    h = interp(x, [RED_X0, 0.29, 0.40, 0.70, 0.84], [0.020, 0.022, 0.032, 0.032, 0.020])
    x0 = hyp_stations()[1]             # first full hypaxial station: both muscles share it, so the
    f = ss(x0 - 1e-6, x0 + 0.022, x)  # band and the recess in the hypaxial interpolate identically
    return c - max(0.5 * h * f, 0.0004), c + 0.5 * h


def red_rows(x):
    """Heights of the red-muscle rows, top -> bottom: N_HB steps from the top edge to the septum,
    N_HB steps from the septum to the bottom edge.  outer_path() samples the epaxial and hypaxial
    surfaces at the same heights, so the recess and the band stay parallel between stations."""
    zl, zu = red_edges(x)
    c = B.col_y(x)
    return [zu - (zu - c) * k / N_HB for k in range(N_HB + 1)] + [c - (c - zl) * k / N_HB for k in range(1, N_HB + 1)]


def red_params(x):
    e = red_edges(x)
    if e is None:
        return None
    # thin at the very front, so the first ring (between two myomere stations) stays clear of the epaxial
    t = interp(x, [RED_X0, RED_X0 + 0.007, 0.29, 0.55, 0.80, 0.84], [0.0005, 0.0015, 0.0020, 0.0050, 0.0050, 0.0025])
    return 0.5 * (e[0] + e[1]), e[1] - e[0], t


def band_b(z, c, h):
    u = (z - c) / (h / 2)
    return max(0.0, 1 - u * u) ** 0.8


def z_sep(x):
    """Lower boundary of the epaxial mass: the horizontal septum, raised over the skull at the front."""
    return max(B.col_y(x), interp(x, [0.17, 0.20, 0.215, 0.232], [0.117, 0.100, 0.085, 0.0]))


def z_top(x):
    zc, ht = B.sect_in(x, D_MYO)[:2]
    return zc + ht


def z_bot(x):
    zc, ht, hb = B.sect_in(x, D_MYO)[:3]
    return zc - hb


def y_out(x, z, d):
    """Outer surface Y at height z: analytic loft shrunk by d, never outside the real body mesh."""
    return max(min(hw_in(x, z, d), B.skin_y(x, z) - d), MID)


def recess(x, z):
    rp = red_params(x)
    if rp is None:
        return 0.0
    c, h, t = rp
    return t * band_b(z, c, h)


def outer_path(x, upper):
    """Outer samples [(Y, z)]: epaxial top -> septum, hypaxial septum -> belly."""
    c = z_sep(x)
    e = red_edges(x)
    hh = 0.010 if e is None else ((e[1] - c) if upper else (c - e[0]))
    hh = min(hh, 0.45 * ((z_top(x) - c) if upper else (c - z_bot(x))))
    if upper:
        ths = [th_for_z(x, c, D_MYO) * k / (N_TH_E - 1) for k in range(N_TH_E)]
        extra = [c + hh * k / N_HB for k in range(1, N_HB + 1)]
    else:
        t0 = th_for_z(x, c, D_MYO)
        ths = [t0 + (math.pi - t0) * k / (N_TH_H - 1) for k in range(N_TH_H)]
        extra = [c - hh * k / N_HB for k in range(1, N_HB + 1)]
    pts = [(th, None) for th in ths] + [(th_for_z(x, z, D_MYO), z) for z in extra]
    pts.sort(key=lambda p: p[0])
    out = []
    for th, zf in pts:
        y, z = pt_in(x, th, D_MYO)
        if zf is not None:
            z = zf
        if out and z >= out[-1][1] - 1e-5:
            z = out[-1][1] - 1e-5
        out.append([y_out(x, z, D_MYO) - recess(x, z), z])
    if upper:
        out[0][0] = MID
        out[-1][1] = c
    else:
        out[0][1] = c
        out[-1][0] = MID
        ah = B.anal_hw(x, out[-1][1])
        if ah > 0:                       # the anal canal opens through the bottom of the belly muscle
            out[-1][0] = min(ah + 0.0010, out[-2][0] - 0.0004)
    for p in out:
        p[0] = max(p[0], MID)
    return out


def inner_zs(x, zlo, zhi, upper):
    if upper:
        ct = B.col_y(x) + 0.016 + 0.0025 + 0.003
        us, zs = [0.0, 0.25, 1.0], [zlo, min(max(ct, zlo + 0.003), zhi - 0.003), zhi]
        n = N_IN_E
    elif x >= 0.592:
        # behind the body cavity: half of the samples between the haemal-canal slot floor and the
        # septum, so the slot that holds the caudal artery and vein is cut cleanly
        cb = min(max(slot_floor(x) - 0.0015, zlo + 0.002), zhi - 0.004)
        us, zs = [0.0, 0.5, 1.0], [zlo, cb, zhi]
        n = N_IN_H
    else:
        f, rf, kt = B.floor_(x), B.roof(x) - 0.005, B.kid_top(x) + 0.003
        bp = [min(max(v, zlo + 0.002), zhi - 0.002) for v in (f - 0.003, rf, kt)]
        bp = sorted(bp)
        us, zs = [0.0, 0.07, 0.68, 0.86, 1.0], [zlo] + bp + [zhi]
        n = N_IN_H
    return [float(np.interp((k + 1) / (n + 1), us, zs)) for k in range(n)]


def slot_floor(x):
    """Bottom of the median slot left for the caudal artery and vein (haemal canal), x >= 0.54."""
    return B.cv_z(x) - B.cv_r(x) - 0.004


def inner_y(x, z, upper, ylim):
    cv = B.carve(x, z)
    if cv > 0:
        ah = B.anal_hw(x, z)
        gap = 0.0010 if ah >= B.egg(x, z) and ah > 0 else CAV_GAP     # anal canal: tight slot
        return min(cv + gap, max(ylim, MID)), "c"
    if 0.54 <= x <= 0.85 and slot_floor(x) <= z <= B.col_y(x):
        return min(SLOT, max(ylim, MID)), "m"
    if 0.215 <= x <= 0.85 and B.col_y(x) - 0.012 <= z <= B.col_y(x) + 0.0215:
        return min(SLOT, max(ylim, MID)), "m"
    return MID, "m"


def piece(side, upper):
    xs = stations() if upper else hyp_stations()
    rings, kinds, uvs = [], [], []
    for x in xs:
        out = outer_path(x, upper)
        ring, kind, uv = [], [], []
        for y, z in out:
            ring.append(V((X(x), side * y, z)))
            kind.append("o")
            uv.append(((x - UVX0) / UVXS, 0.5 * (z - UVZ0) / UVZS))
        oz = [p[1] for p in out][::-1]
        oy = [p[0] for p in out][::-1]
        zlo, zhi = (out[-1][1], out[0][1])
        zz = inner_zs(x, zlo, zhi, upper)
        for z in zz:
            ylim = float(np.interp(z, oz, oy)) - 0.003
            y, k = inner_y(x, z, upper, ylim)
            ring.append(V((X(x), side * y, z)))
            kind.append(k)
            uv.append(((x - UVX0) / UVXS, 0.5 + 0.5 * (z - UVZ0) / UVZS))
        rings.append(ring)
        kinds.append(kind)
        uvs.append(uv)
    nc = len(rings[0])
    verts = [p for r in rings for p in r]
    kf = [k for r in kinds for k in r]
    uf = [u for r in uvs for u in r]

    def cut_uv(v):
        return (uf[v][0], uf[v][1] + (0.5 if kf[v] == "o" else 0.0))
    faces, fuv = [], []
    for i in range(len(rings) - 1):
        for j in range(nc):
            j2 = (j + 1) % nc
            f = (i * nc + j, i * nc + j2, (i + 1) * nc + j2, (i + 1) * nc + j)
            ks = {kf[v] for v in f}
            if ks == {"o"}:
                fuv.append([uf[v] for v in f])
            elif ks == {"c"}:
                fuv.append([PERI_UV] * 4)
            else:
                fuv.append([cut_uv(v) for v in f])
            faces.append(f)
    for idx in (0, len(rings) - 1):            # n-gon end caps (concave outline is fine)
        f = tuple(idx * nc + j for j in range(nc))
        if idx == 0:
            f = tuple(reversed(f))
        faces.append(f)
        fuv.append([cut_uv(v) for v in f])
    return verts, faces, fuv


def build_myomeres(side, mat):
    M = Mesh()
    for upper in (True, False):
        v, f, uv = piece(side, upper)
        M.add((v, f), uv=uv)
    return M.obj("myomeres_l" if side > 0 else "myomeres_r", mat)


def build_red_muscle(side, mat):
    rings = []
    for x in [RED_X0] + [s for s in stations() if s > RED_X0 + 0.003]:
        rp = red_params(x)
        if rp is None:
            continue
        c, h, t = rp
        zs = red_rows(x)                                                       # top -> bottom
        outer = [(y_out(x, z, D_RED), z) for z in zs]
        inner = [(y_out(x, z, D_RED) - t * band_b(z, c, h) + 0.0001, z) for z in zs][1:-1]
        ring = [V((X(x), side * y, z)) for y, z in outer] + [V((X(x), side * y, z)) for y, z in reversed(inner)]
        rings.append(ring)
    M = Mesh()
    M.add(B.loft(rings, "c", "c"))
    return M.obj("red_muscle_l" if side > 0 else "red_muscle_r", mat)


def make_myo_texture(W=2048, H=1024):
    T = B.T
    u = (np.arange(W) + 0.5) / W
    v = (np.arange(H // 2) + 0.5) / (H // 2)
    x = UVX0 + u * UVXS
    z = UVZ0 + v * UVZS
    xg, zg = np.meshgrid(x, z)
    c = B.COL(np.clip(xg, 0.2, 0.86))
    yu, yl = T.YU(xg), T.YL(xg)
    hu = np.clip((zg - c) / np.maximum(yu - c, 1e-3), 0, 1)
    hl = np.clip((c - zg) / np.maximum(c - yl, 1e-3), 0, 1)
    A = np.interp(xg, [0.3, 0.8], [0.030, 0.040])
    h = np.where(zg >= c, hu, hl)
    off = A * (0.65 * (1 - np.abs(2 * h - 1)) + 0.35 * np.sin(np.pi * h)) + 0.008 * h * h
    xp = xg - off
    edges = np.array([0.170, 0.1875, 0.205] + B.V_EDGES)
    d = np.min(np.abs(xp[..., None] - edges[None, None, :]), axis=-1)
    line = 1 - np.clip((d - 0.0006) / 0.0006, 0, 1)
    groove = (1 - np.clip((d - 0.0012) / 0.0018, 0, 1)) * (1 - line)
    hs = (1 - np.clip((np.abs(zg - c) - 0.0005) / 0.0007, 0, 1)) * (xg > 0.215)
    global MYO_HGT
    fib = np.random.default_rng(7).standard_normal(xg.shape)
    fib = np.real(np.fft.ifft2(np.fft.fft2(fib) * np.exp(-2 * np.pi ** 2 * (
        (np.fft.fftfreq(xg.shape[0])[:, None] * 1.5) ** 2 + (np.fft.fftfreq(xg.shape[1])[None, :] * 30) ** 2))))
    fib /= fib.std() + 1e-9
    hg = -1.0 * line - 0.6 * groove - 0.5 * hs + 0.04 * fib            # W-septa grooves, fibre striations
    MYO_HGT = np.concatenate([hg, hg], 0)
    out = []
    for base in ("#EAC9BE", "#F0D6CC"):
        col = np.empty(xg.shape + (3,))
        col[:] = T.hexc(base)
        col = T.mix(col, T.hexc("#C99A8E"), 0.35 * groove)
        col = T.mix(col, T.hexc("#F6EFE7"), np.maximum(line, 0.8 * hs))
        out.append(col)
    img = np.concatenate(out, 0)
    pu, pv = PERI_UV                       # peritoneum swatch (dark lining of the body cavity)
    ii, jj = int(pv * H), int(pu * W)
    img[max(ii - 10, 0):ii + 10, max(jj - 10, 0):jj + 10] = T.hexc("#2A2626")
    return img

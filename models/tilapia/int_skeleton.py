"""Skeleton layer: skull, vertebral_column, ribs_l/_r, fin_rays, fin_supports, pectoral_girdle_l/_r,
pelvic_girdle (anatomy reference I-2)."""
import math
from mathutils import Vector as V, Matrix
import build_internal as B
from build_internal import X, interp, Mesh, tube, blade, ellipsoid, wloft, catmull, round_w, hw_in


def prism(poly, thick, normal=V((0, 1, 0))):
    """Closed prism from a convex polygon (list of Vectors), extruded by `thick` along -normal."""
    n = len(poly)
    top = [V(p) for p in poly]
    bot = [V(p) - normal * thick for p in poly]
    verts = top + bot
    faces = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))]
    for k in range(n):
        k2 = (k + 1) % n
        faces.append((k, n + k, n + k2, k2))
    return verts, faces


# ----------------------------------------------------------------------------
def dorsal_rays():
    return list(zip(list(__import__("numpy").linspace(0.275, 0.575, 17)) +
                    list(__import__("numpy").linspace(0.588, 0.700, 12)), [True] * 17 + [False] * 12))


def pteryg_len(x):
    return interp(x, [0.275, 0.33, 0.45, 0.58, 0.70], [0.045, 0.062, 0.062, 0.050, 0.035])


def pteryg_bottom(x):
    """Lowest z of the dorsal pterygiophores near x (None outside the dorsal fin)."""
    if x < 0.262 or x > 0.705:
        return None
    return B.T.YU(x) - 0.009 - pteryg_len(x)


def build_vertebral_column(mat):
    M = Mesh()
    T = B.T
    tips = []
    for i in range(31):
        x0, x1 = B.V_EDGES[i] + 0.00075, B.V_EDGES[i + 1] - 0.00075
        xm = 0.5 * (x0 + x1)
        r = B.cen_r(xm)
        path = [V((X(x), 0.0, B.col_y(x))) for x in (x0, xm, x1)]
        M.add(tube(path, lambda f, r=r: r * (1 - 0.22 * math.sin(math.pi * f)), nside=8))
        c = B.col_y(xm)
        cd, cr = cord_dy(xm), cord_r(xm)
        ztop = c + cd + cr + 0.0028
        yp = cr + 0.0020
        wv = 0.0045 if i < 28 else 0.0035
        for s in (1, -1):                       # neural arch pillars on each side of the cord
            M.add(blade(V((X(xm), s * yp, c + 0.6 * r)), V((X(xm), s * yp, ztop)), wv, wv, 0.0012,
                        wdir=V((1, 0, 0))))
        M.add(blade(V((X(xm), -yp - 0.0006, ztop)), V((X(xm), yp + 0.0006, ztop)), wv, wv, 0.0016,
                    wdir=V((1, 0, 0)), side=V((0, 0, 1))))
        # neural spine: up and back ~32 deg
        tip_y = interp(xm, [0.22, 0.27, 0.30, 0.45, 0.60, 0.70, 0.80, 0.84],
                       [0.090, 0.110, 0.125, 0.125, 0.100, 0.075, 0.042, 0.032])
        a = math.radians(32 if i > 2 else 18)
        L = (tip_y - ztop) / math.cos(a)
        xt = xm + L * math.sin(a)
        pb = pteryg_bottom(xt)
        lim = min(T.YU(xt) - 0.012, (pb - 0.008) if pb is not None else 9)
        if tip_y > lim:
            tip_y = lim
            L = (tip_y - ztop) / math.cos(a)
            xt = xm + L * math.sin(a)
        w0 = 0.007 if i < 3 else 0.004
        M.add(blade(V((X(xm), 0.0, ztop - 0.001)), V((X(xt), 0.0, tip_y)), w0, 0.0008, 0.0018))
        tips.append((xt, tip_y))
        # haemal spines on the 16 caudal vertebrae (16..31)
        if i >= 15:
            # haemal arch: two pillars around the canal that holds the caudal artery and vein
            # (anatomy reference C-1), joined under it by a bar, then the median haemal spine
            zf = B.canal_floor(xm)
            ya = B.canal_hw(xm) + 0.0006
            x0 = xm
            if i <= 16:                        # first two: long, along the cavity back wall
                zt = -0.080
                xpm = B.xb(-0.02) + 0.006 + 0.012 * (i - 15)
                pm = V((X(xpm), 0.0, -0.02))
                pt = V((X(B.xb(zt) + 0.006 + 0.012 * (i - 15)), 0.0, zt))
                z0 = c - 0.6 * r                 # keep the original slant: start where it crosses the floor
                x0 = xm + (xpm - xm) * (z0 - zf) / (z0 + 0.02)
            for s in (1, -1):
                M.add(blade(V((X(xm), s * ya, c - 0.55 * r)), V((X(x0), s * ya, zf - 0.0006)), wv, wv, 0.0012,
                            wdir=V((1, 0, 0))))
            M.add(blade(V((X(x0), -ya - 0.0006, zf - 0.0008)), V((X(x0), ya + 0.0006, zf - 0.0008)), wv, wv, 0.0016,
                        wdir=V((1, 0, 0)), side=V((0, 0, 1))))
            zb = zf - 0.0020
            if i <= 16:
                M.add(blade(V((X(x0), 0.0, zb)), pm, 0.004, 0.003, 0.0018))
                M.add(blade(pm, pt, 0.003, 0.0008, 0.0018))
            else:
                zt = interp(xm, [0.58, 0.65, 0.72, 0.80, 0.84], [-0.072, -0.068, -0.055, -0.040, -0.033])
                zt = max(zt, T.YL(xm) + 0.014, anal_top(xm + 0.02) + 0.005)
                a = math.radians(32)
                L = (zb - zt) / math.cos(a)
                M.add(blade(V((X(xm), 0.0, zb)), V((X(xm + L * math.sin(a)), 0.0, zt)), 0.004, 0.0008,
                            0.0018))
    return M.obj("vertebral_column", mat)


def cord_dy(x):
    return interp(x, [0.21, 0.60, 0.84], [0.016, 0.0145, 0.011])


def cord_r(x):
    return interp(x, [0.21, 0.84], [0.0025, 0.0015])


def build_ribs(side, mat):
    M = Mesh()
    T = B.T
    for k in range(12):                        # precaudal vertebrae 3..14
        i = k + 2
        x0 = 0.5 * (B.V_EDGES[i] + B.V_EDGES[i + 1])
        r = B.cen_r(x0)
        z0 = B.col_y(x0) - 0.55 * r
        # rib 1 0.055 -> ribs 4-8 longest -> last 0.06; 25 deg behind vertical; the longest end at
        # y -0.061 .. -0.066, halfway down the cavity wall (reference I-2: -0.06 to -0.08).  Lengths are
        # projected (x, z); the true 3D length is ~5 % more because the rib bows out around the cavity.
        L = interp(k, [0, 3, 7, 11], [0.058, 0.118, 0.118, 0.066])
        a = math.radians(25)
        pts = []
        n = 12
        for j in range(n):
            s = j / (n - 1)
            z = z0 - 0.004 - s * L * math.cos(a)
            z = max(z, -0.080)
            x = x0 + 0.002 + s * L * math.sin(a)
            y = max(B.carve(x, z) + 0.0045, 0.0165)
            y = min(y, hw_in(x, z, 0.0065))
            pts.append(V((X(x), side * y, z)))
        # parapophysis: from the centrum out to the rib head
        para = [V((X(x0), side * (r * 0.6), z0)), pts[0]]
        M.add(tube(catmull(para, 0.003), 0.0013, nside=5))
        path = catmull(pts, 0.006)
        M.add(tube(path, lambda f: 0.00125 * (1 - 0.7 * f), nside=5, tips=True))
    return M.obj("ribs_l" if side > 0 else "ribs_r", mat)


# ----------------------------------------------------------------------------
def anal_rays():
    import numpy as np
    return list(zip([0.607, 0.619, 0.631] + list(np.linspace(0.643, 0.718, 10)), [True] * 3 + [False] * 10))


def anal_top(x):
    if x < 0.600 or x > 0.725:
        return -9.0
    return B.T.YL(x) + 0.009 + 0.036


def build_fin_supports(mat):
    M = Mesh()
    T = B.T
    a = math.radians(10)
    for x, sp in dorsal_rays():                # 29 dorsal pterygiophores
        L = pteryg_len(x)
        p0 = V((X(x), 0.0, T.YU(x) - 0.009))
        p1 = p0 + V((math.sin(a), 0.0, -math.cos(a))) * L      # down and slightly forward
        M.add(blade(p0, p1, 0.0034, 0.0012, 0.0016))
    for j, (x, sp) in enumerate(anal_rays()):  # 13 anal pterygiophores
        p0 = V((X(x), 0.0, T.YL(x) + 0.009))
        if j == 0:                             # long stout first one, part of the cavity back wall
            p1 = V((X(B.xb(-0.070) + 0.0065), 0.0, -0.070))
            M.add(blade(p0, p1, 0.0060, 0.0030, 0.0025))
        else:
            p1 = p0 + V((math.sin(a), 0.0, math.cos(a))) * 0.036
            M.add(blade(p0, p1, 0.0034, 0.0012, 0.0016))
    # caudal skeleton: upper and lower hypural plates, parhypural, epurals, from the urostyle
    xu = 0.823
    zu = B.col_y(xu)
    th = 0.0020
    # upper plate: its lower edge runs just above the spinal cord, which ends at the last vertebra (0.840)
    ctop = lambda x: B.col_y(x) + cord_dy(x) + cord_r(x) + 0.0012
    up = [V((X(xu), th / 2, ctop(xu))), V((X(0.849), th / 2, ctop(0.840) - 0.0004)), V((X(0.849), th / 2, 0.054)),
          V((X(0.838), th / 2, 0.040))]
    lo = [V((X(xu), th / 2, zu - 0.002)), V((X(0.838), th / 2, -0.036)), V((X(0.849), th / 2, -0.052)),
          V((X(0.849), th / 2, zu - 0.003))]
    M.add(prism(up, th))
    M.add(prism(lo, th))
    M.add(blade(V((X(0.812), 0.0, zu - 0.010)), V((X(0.846), 0.0, -0.058)), 0.003, 0.0015, 0.0016))   # parhypural
    for k, (x0, z1) in enumerate(((0.812, 0.056), (0.818, 0.059))):                                    # epurals
        M.add(blade(V((X(x0), 0.0, zu + 0.021)), V((X(0.840 + 0.003 * k), 0.0, z1)), 0.0025, 0.0012, 0.0014))
    return M.obj("fin_supports", mat)


# ----------------------------------------------------------------------------
FIN_GRID = {  # fin object: (K, R, N rays, n spines, tag)
    "fin_dorsal": (3, 9, 29, 17, None), "fin_anal": (3, 8, 13, 3, None), "fin_caudal": (2, 12, 24, 0, None),
    "fin_pectoral_l": (2, 10, 15, 0, "pect_l"), "fin_pectoral_r": (2, 10, 15, 0, "pect_r"),
    "fin_pelvic_l": (3, 9, 6, 1, "pelv_l"), "fin_pelvic_r": (3, 9, 6, 1, "pelv_r"),
}


def build_fin_rays(objs, mat):
    """One rod along every ray ridge of the external fin meshes (same vertices, so they line up)."""
    M = Mesh()
    for name, (K, R, N, nsp, tag) in FIN_GRID.items():
        vs = objs[name].data.vertices
        assert len(vs) == ((N - 1) * (K + 1) + 1) * (R + 1), name
        for i in range(N):
            ci = i * (K + 1)
            pts = [vs[ci * (R + 1) + r].co.copy() for r in range(R + 1)]
            pts = pts[::2] if R % 2 == 0 else pts[::2] + [pts[-1]]
            spine = i < nsp
            r0 = 0.0015 if spine else 0.00075
            M.add(tube(pts, lambda f, r0=r0: r0 * (1 - 0.7 * f), nside=3, tips=True), tag=tag)
    return M.obj("fin_rays", mat)


# ----------------------------------------------------------------------------
CLEITHRUM = [(0.215, 0.095), (0.255, 0.070), (0.272, 0.020), (0.276, -0.030), (0.265, -0.085), (0.245, -0.115),
             (0.232, -0.127)]


def ribbon(path, width, thick):
    """Flat band along path: width in the XZ plane (perpendicular to the path), thickness along Y."""
    rings = []
    N = len(path)
    for i, p in enumerate(path):
        t = (path[min(i + 1, N - 1)] - path[max(i - 1, 0)]).normalized()
        wd = V((0, 1, 0)).cross(t).normalized()
        f = i / (N - 1)
        w = width(f) / 2
        h = thick / 2
        sd = V((0, 1, 0))
        rings.append([p + wd * w + sd * h, p - wd * w + sd * h, p - wd * w - sd * h, p + wd * w - sd * h])
    return B.loft(rings, "c", "c")


def build_pectoral_girdle(side, mat):
    M = Mesh()
    pts = []
    n = len(CLEITHRUM)
    for k, (x, z) in enumerate(CLEITHRUM):
        y = max(0.0030, B.skin_y(x, z, 0.007) - 0.0075)
        if k == n - 1:
            y = 0.0022
        pts.append(V((X(x), side * y, z)))
    path = catmull(pts, 0.005)
    M.add(ribbon(path, lambda f: 0.013 - 0.006 * f, 0.003))
    # scapula / coracoid plate on the inner side at the fin base + 4 radials to the ray bases
    pa, pb = (0.279, -0.019), (0.283, -0.071)
    ya = B.skin_y(*pa, 0.008) - 0.0080
    yb = B.skin_y(*pb, 0.008) - 0.0080
    M.add(blade(V((X(pa[0]), side * ya, pa[1])), V((X(pb[0]), side * yb, pb[1])), 0.007, 0.006, 0.0022,
                wdir=V((1, 0, 0)), side=V((0, 1, 0))))
    for k in range(4):
        f = (k + 0.5) / 4
        x0, z0 = 0.2805 + 0.004 * f, -0.024 - 0.042 * f
        x1, z1 = 0.2845 + 0.004 * f, -0.023 - 0.043 * f
        y0 = B.skin_y(x0, z0, 0.008) - 0.0075
        y1 = B.skin_y(x1, z1, 0.008) - 0.0045
        M.add(tube([V((X(x0), side * y0, z0)), V((X(x1), side * y1, z1))], 0.0009, nside=5))
    return M.obj("pectoral_girdle_l" if side > 0 else "pectoral_girdle_r", mat)


def build_pelvic_girdle(mat):
    M = Mesh()
    th = 0.0024
    for s in (1, -1):
        zt = -0.1415
        yo = min(0.0115, hw_in(0.297, zt - th, 0.0045))
        poly = [V((X(0.236), s * 0.0018, -0.1275)), V((X(0.297), s * 0.0012, zt)), V((X(0.297), s * yo, zt)),
                V((X(0.262), s * 0.0060, -0.1345))]
        M.add(prism(poly, th, normal=V((0, 0, 1))))
    return M.obj("pelvic_girdle", mat)


# ----------------------------------------------------------------------------
def jaw_open(p):
    """Where a lower-jaw point is at full mouth opening in `breathe` (rigid on b_jaw).  The body skin
    does not follow the jaw (only the `mouth` shell does), so the dentary must fit inside the body
    both closed and open (QA N-9)."""
    h = V((X(B.T.JAW_HINGE[0]), 0.0, B.T.JAW_HINGE[1]))
    return h + Matrix.Rotation(math.radians(B.T.JAW_OPEN_DEG), 3, "Y") @ (p - h)


def fit_jaw(path, rad, d_rest=0.0030, d_open=0.0015, gap_slit=0.0030):
    """Lift each sample of the dentary path (never closer than gap_slit + radius to the mouth slit)
    until the tube is d_rest inside the body closed and d_open inside it fully open.  Returns the
    smoothed path, or None if some sample cannot be fitted."""
    bvh = B.BODY_BVH
    n = len(path)
    lift = []
    for i, p in enumerate(path):
        r = rad(i / (n - 1))
        zmax = B.T.slit_z(0.5 - p.x) - gap_slit - r
        k = 0
        while True:
            q = V((p.x, p.y, p.z + 0.0004 * k))
            if q.z > zmax:
                return None
            if B.depth_in(bvh, q) >= r + d_rest and B.depth_in(bvh, jaw_open(q)) >= r + d_open:
                break
            k += 1
        lift.append(k)
    sm = [max(lift[max(0, i - 2):i + 3]) for i in range(n)]
    out = [V((p.x, p.y, p.z + 0.0004 * k)) for p, k in zip(path, sm)]
    if any(q.z > B.T.slit_z(0.5 - q.x) - gap_slit - rad(i / (n - 1)) for i, q in enumerate(out)):
        return None
    return out


def lower_jaw(rad):
    """Dentaries meeting at the chin, hinge at the b_jaw head.  The chin is moved back from the lip
    (x 0.0075) only as far as needed for the open jaw to stay inside the body (QA N-9)."""
    T = B.T
    xc = 0.0075
    while xc < 0.035:
        pts = []
        for x, dz in ((0.053, -0.0125), (0.045, -0.0100), (0.034, -0.0085), (0.020, -0.0075), (0.011, -0.007)):
            if x < xc + 0.0035:
                continue
            z = T.slit_z(min(x, 0.055)) + dz
            pts.append(V((X(x), max(hw_in(x, z, 0.0060), 0.0015), z)))
        zc = T.slit_z(xc) - 0.0075
        pts = pts + [V((X(xc), 0.0, zc))] + [V((p.x, -p.y, p.z)) for p in reversed(pts)]
        out = fit_jaw(catmull(pts, 0.004), rad)
        if out is not None:
            lift = max(q.z - p.z for p, q in zip(catmull(pts, 0.004), out))
            print("  lower jaw: chin at x %.4f (lip 0.0075), max lift %.4f" % (xc, lift))
            return out
        xc += 0.001
    raise RuntimeError("lower jaw cannot fit inside the body when open")


def build_skull(mat):
    M = Mesh()
    T = B.T

    def zlo(x):
        return interp(x, [0.035, 0.070, 0.120, 0.190, 0.208, 0.2195], [0.016, 0.028, 0.032, 0.032, 0.046, 0.051])

    def zhi(x):
        return min(T.YU(x) - 0.005, interp(x, [0.150, 0.200, 0.2195], [1.0, 0.118, 0.074]))

    def hwmax(x):
        return interp(x, [0.035, 0.058, 0.068, 0.124, 0.136, 0.170, 0.200, 0.2195],
                      [0.006, 0.008, 0.005, 0.005, 0.016, 0.0215, 0.018, 0.0115])

    xs = [0.035 + (0.2195 - 0.035) * k / 27 for k in range(28)]
    M.add(wloft(xs, zlo, zhi, lambda x, z: min(hwmax(x), hw_in(x, z, 0.005)) * round_w(z, zlo(x), zhi(x), 0.006),
                nz=12), tag=None)
    # cranial cavity (holds the brain): an inward-facing shell inside the braincase
    cxs = [0.127 + (0.2155 - 0.127) * k / 13 for k in range(14)]
    chw = lambda x: interp(x, [0.127, 0.136, 0.200, 0.2155], [0.0035, 0.0150, 0.0150, 0.0075])
    M.add(wloft(cxs, lambda x: 0.0365, lambda x: min(0.0905, zhi(x) - 0.004),
                lambda x, z: chw(x) * round_w(z, 0.0365, 0.0905, 0.012), nz=10), inward=True)
    # supraoccipital crest
    crest = [V((X(0.140), 0.0008, zhi(0.140) - 0.004)), V((X(0.190), 0.0008, zhi(0.190) - 0.004)),
             V((X(0.222), 0.0008, 0.085)), V((X(0.235), 0.0008, 0.140)), V((X(0.200), 0.0008, 0.125))]
    M.add(prism(crest, 0.0016))
    # upper jaw (premaxilla + maxilla) along the upper lip, with a short ascending process
    def lip(x, dz, d):
        z = T.slit_z(x) + dz
        return z, max(hw_in(x, z, d), 0.0012)
    pts = []
    for x in (0.057, 0.045, 0.032, 0.020, 0.012, 0.008):
        z, y = lip(x, 0.0065, 0.0052)
        pts.append(V((X(x), y, z)))
    pts = pts + [V((X(0.0068), 0.0, lip(0.0068, 0.0065, 0.0052)[0]))] + [V((p.x, -p.y, p.z)) for p in reversed(pts)]
    M.add(tube(catmull(pts, 0.004), 0.0017, nside=6, tips=True))
    M.add(tube([V((X(0.012), 0.0, 0.004)), V((X(0.022), 0.0, 0.014)), V((X(0.034), 0.0, 0.024))], 0.0016,
               nside=6, tips=True))
    # lower jaw (dentaries meeting at the chin) -> weighted to b_jaw
    jr = lambda f: 0.0016 + 0.0006 * math.sin(math.pi * f)
    M.add(tube(lower_jaw(jr), jr, nside=6, tips=True), tag="jaw")
    # suspensorium cheek plates and the preopercle bar
    for s in (1, -1):
        poly = []
        for x, z in ((0.064, -0.031), (0.138, 0.028), (0.143, 0.004), (0.157, -0.070)):
            poly.append(V((X(x), s * hw_in(x, z, 0.0065), z)))
        M.add(prism(poly, 0.0015 * s))
        bar = []
        for k in range(9):
            q = T.OP_F.at(k / 8)
            bar.append(T.surf(q.x, q.y, s) - T.surf_normal(q.x, q.y, s) * 0.0044)
        M.add(tube(catmull(bar, 0.005), 0.0013, nside=6, tips=True))
    # (the pharyngeal jaws are their own part since the digestive spec: build_pharyngeal_jaws)
    return M.obj("skull", mat)


def build_pharyngeal_jaws(mat):
    """Cichlid pharyngeal jaws (anatomy reference I-2 item 5): fused triangular lower plate on the throat
    floor behind the gills (apex forward) with a few blunt teeth on top, and the paired upper plates under
    the braincase.  Same plates as were in `skull` before; tagged to b_pharyn_lower / b_pharyn_upper."""
    M = Mesh()
    lpj = [V((X(0.181), 0.0, -0.0345)), V((X(0.214), 0.0115, -0.0375)), V((X(0.214), -0.0115, -0.0375))]
    M.add(prism(lpj, 0.0045, normal=V((0, 0, 1))), tag="phx_lo")
    for x, Y in ((0.192, 0.0), (0.200, 0.004), (0.200, -0.004), (0.208, 0.0075), (0.208, 0.0), (0.208, -0.0075)):
        z0 = -0.0345 + (-0.0375 + 0.0345) * (x - 0.181) / 0.033
        M.add(tube([V((X(x), Y, z0 - 0.0006)), V((X(x), Y, z0 + 0.0018))], lambda f: 0.0011 * (1 - 0.6 * f),
                   nside=5, tips=True), tag="phx_lo")
    for s in (1, -1):
        M.add(blade(V((X(0.186), s * 0.0075, -0.0035)), V((X(0.204), s * 0.0075, -0.0035)), 0.007, 0.005, 0.003,
                    wdir=V((0, 1, 0)), side=V((0, 0, 1))), tag="phx_up")
    return M.obj("pharyngeal_jaws", mat)

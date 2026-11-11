"""Build the Nile tilapia (Oreochromis niloticus) external-features model from scratch.

Run (from the project root):
  "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" --background --factory-startup \
      --python models/tilapia/build_tilapia.py

Outputs
  models/tilapia/tilapia.blend          editable scene (textures packed)
  models/tilapia/textures/*.png|jpg     baked image textures (generated with numpy)
  models/tilapia/tilapia.raw.glb        uncompressed export (float attributes, JPEG/PNG; git-ignored)
  web/public/models/tilapia.glb         web file (+Y up, head +X, TL = 1): the raw export after
                                        models/tools/compress_glb.mjs (KHR_mesh_quantization +
                                        EXT_meshopt_compression + WebP textures; no Draco)

The post-export step needs Node.js; its packages are installed from models/tools/package-lock.json
(npm ci) on the first run.  Pass `-- --no-compress` to skip it (the web file is then not updated).

All proportions come from specs/tilapia-anatomy-reference.md.
Reference coordinates: x = distance from snout (0..1), y = height above the body axis,
w = half width.  Blender: X = 0.5 - x, Z = y, Y = +w on the fish's left side.
"""
import bpy, bmesh, math, os, sys
import numpy as np
from mathutils import Vector, Quaternion, Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
TEX_DIR = os.path.join(HERE, "textures")
GLB_PATH = os.path.join(ROOT, "web", "public", "models", "tilapia.glb")
RAW_GLB_PATH = os.path.join(HERE, "tilapia.raw.glb")
TOOLS_DIR = os.path.join(ROOT, "models", "tools")
BLEND_PATH = os.path.join(HERE, "tilapia.blend")
FPS = 24
os.makedirs(TEX_DIR, exist_ok=True)
os.makedirs(os.path.dirname(GLB_PATH), exist_ok=True)


# ----------------------------------------------------------------------------
# small helpers
# ----------------------------------------------------------------------------
def X(x):
    return 0.5 - x


def smoothstep(a, b, v):
    t = np.clip((np.asarray(v, float) - a) / (b - a), 0.0, 1.0)
    r = t * t * (3 - 2 * t)
    return float(r) if np.ndim(v) == 0 else r


def hexc(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)])


def lin(h):
    c = hexc(h)
    return tuple(np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)) + (1.0,)


def mix(col, c2, f):
    f = np.asarray(f)[..., None]
    return col * (1 - f) + np.asarray(c2) * f


class Pchip:
    """Monotone cubic (Fritsch-Carlson) interpolation; works on scalars and numpy arrays."""

    def __init__(self, xs, ys):
        self.xs = np.asarray(xs, float)
        self.ys = np.asarray(ys, float)
        h = np.diff(self.xs)
        d = np.diff(self.ys) / h
        n = len(xs)
        m = np.zeros(n)
        m[0], m[-1] = d[0], d[-1]
        for i in range(1, n - 1):
            if d[i - 1] * d[i] <= 0:
                m[i] = 0.0
            else:
                w1, w2 = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]
                m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])
        self.m, self.h = m, h

    def __call__(self, x):
        xa = np.asarray(x, float)
        xc = np.clip(xa, self.xs[0], self.xs[-1])
        i = np.clip(np.searchsorted(self.xs, xc) - 1, 0, len(self.xs) - 2)
        h = self.h[i]
        t = (xc - self.xs[i]) / h
        t2, t3 = t * t, t * t * t
        r = ((2 * t3 - 3 * t2 + 1) * self.ys[i] + (t3 - 2 * t2 + t) * h * self.m[i]
             + (-2 * t3 + 3 * t2) * self.ys[i + 1] + (t3 - t2) * h * self.m[i + 1])
        return float(r) if np.ndim(x) == 0 else r


# ----------------------------------------------------------------------------
# anatomy tables (anatomy reference section 2; the first 3 rows round the snout)
# ----------------------------------------------------------------------------
TAB = [  # x, y_upper, y_lower, half-width
    (0.000, 0.0050, -0.0120, 0.0035),
    (0.002, 0.0085, -0.0155, 0.0055),
    (0.006, 0.0130, -0.0200, 0.0085),
    (0.020, 0.028, -0.033, 0.015),
    (0.050, 0.058, -0.060, 0.029),
    (0.095, 0.088, -0.083, 0.041),
    (0.150, 0.120, -0.110, 0.051),
    (0.210, 0.148, -0.133, 0.060),
    (0.275, 0.168, -0.148, 0.067),
    (0.300, 0.172, -0.152, 0.069),
    (0.375, 0.178, -0.155, 0.070),
    (0.450, 0.173, -0.153, 0.067),
    (0.525, 0.158, -0.147, 0.061),
    (0.600, 0.132, -0.135, 0.053),
    (0.700, 0.092, -0.088, 0.036),
    (0.720, 0.085, -0.075, 0.032),
    (0.790, 0.058, -0.058, 0.022),
    (0.850, 0.065, -0.065, 0.020),
    (0.866, 0.067, -0.067, 0.0150),     # body tapers over the caudal fin base (scaled base)
    (0.880, 0.064, -0.064, 0.0070),
    (0.890, 0.058, -0.058, 0.0022),
]
_tx = [r[0] for r in TAB]
YU = Pchip(_tx, [r[1] for r in TAB])
YL = Pchip(_tx, [r[2] for r in TAB])
WW = Pchip(_tx, [r[3] for r in TAB])
X_END = 0.890

# cross-section shape: f = height of widest point above belly (fraction of depth),
# superellipse exponents for the upper / lower half (n<2 pointed, n>2 boxy)
SEC = [
    (0.00, 0.50, 2.00, 2.00),
    (0.05, 0.50, 2.10, 1.90),
    (0.12, 0.50, 2.25, 1.75),
    (0.22, 0.47, 2.00, 1.80),
    (0.30, 0.42, 1.75, 2.20),
    (0.60, 0.42, 1.75, 2.20),
    (0.72, 0.48, 1.90, 2.00),
    (0.80, 0.50, 2.00, 2.00),
    (0.890, 0.50, 2.00, 2.00),
]
_sx = [r[0] for r in SEC]
FF = Pchip(_sx, [r[1] for r in SEC])
NT = Pchip(_sx, [r[2] for r in SEC])
NB = Pchip(_sx, [r[3] for r in SEC])


def sect_params(x):
    yu, yl, w = YU(x), YL(x), WW(x)
    zc = yl + FF(x) * (yu - yl)
    return zc, yu - zc, zc - yl, w, NT(x), NB(x)


def sect_point(x, th):
    """Cross-section point (Y, Z) at angle th (0 = top, pi/2 = left side, pi = belly)."""
    zc, ht, hb, w, nt, nb = sect_params(x)
    c, s = math.cos(th), math.sin(th)
    n = nt if c >= 0 else nb
    z = zc + (ht if c >= 0 else hb) * math.copysign(abs(c) ** (2 / n), c)
    y = w * math.copysign(abs(s) ** (2 / n), s)
    return y, z


def theta_for_z(x, z):
    zc, ht, hb, w, nt, nb = sect_params(x)
    if z >= zc:
        r = min((z - zc) / ht, 1.0)
        return math.acos(r ** (nt / 2))
    r = min((zc - z) / hb, 1.0)
    return math.pi - math.acos(r ** (nb / 2))


def half_width(x, z):
    zc, ht, hb, w, nt, nb = sect_params(x)
    if z >= zc:
        r, n = (z - zc) / ht, nt
    else:
        r, n = (zc - z) / hb, nb
    if r >= 1:
        return 0.0
    c = r ** (n / 2)
    s = math.sqrt(max(0.0, 1 - c * c))
    return w * s ** (2 / n)


def surf(x, z, side=1):
    return Vector((X(x), side * half_width(x, z), z))


def surf_normal(x, z, side=1, e=4e-4):
    gx = (half_width(x + e, z) - half_width(x - e, z)) / (2 * e)
    gz = (half_width(x, z + e) - half_width(x, z - e)) / (2 * e)
    n = Vector((gx, 1.0, -gz)).normalized()
    if side < 0:
        n.y = -n.y
    return n


def slit_z(x):
    """Mouth slit: snout tip back and down to the mouth corner (0.055, -0.020)."""
    return -0.004 - 0.016 * min(max(x, 0.0), 0.055) / 0.055


# ----------------------------------------------------------------------------
# 2D curves (Catmull-Rom, arc-length parameterised) for the operculum outline
# ----------------------------------------------------------------------------
class Curve2:
    def __init__(self, pts, n_per=16):
        P = [Vector(p) for p in pts]
        E = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]
        out = []
        for i in range(1, len(E) - 2):
            p0, p1, p2, p3 = E[i - 1], E[i], E[i + 1], E[i + 2]
            for k in range(n_per):
                t = k / n_per
                out.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t
                                  + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t))
        out.append(P[-1].copy())
        self.p = out
        L = [0.0]
        for a, b in zip(out, out[1:]):
            L.append(L[-1] + (b - a).length)
        self.length = L[-1]
        self.L = np.array(L) / L[-1]

    def at(self, t):
        if t <= 0:
            d = (self.p[1] - self.p[0]).normalized()
            return self.p[0] + d * (t * self.length)
        if t >= 1:
            d = (self.p[-1] - self.p[-2]).normalized()
            return self.p[-1] + d * ((t - 1) * self.length)
        i = int(np.searchsorted(self.L, t)) - 1
        i = max(0, min(i, len(self.p) - 2))
        f = (t - self.L[i]) / (self.L[i + 1] - self.L[i])
        return self.p[i] + (self.p[i + 1] - self.p[i]) * f

    def tangent(self, t, e=1e-3):
        return (self.at(t + e) - self.at(t - e)).normalized()

    def nearest(self, q):
        best, bd = None, 1e9
        for a, b in zip(self.p, self.p[1:]):
            ab = b - a
            f = max(0.0, min(1.0, (q - a).dot(ab) / ab.length_squared))
            c = a + ab * f
            d = (q - c).length
            if d < bd:
                bd, best = d, c
        return best


# operculum: front (hinge, preopercle margin) and rear free edge, top -> bottom
OP_F = Curve2([(0.138, 0.040), (0.141, 0.005), (0.148, -0.035), (0.158, -0.070), (0.172, -0.098)])
OP_R = Curve2([(0.268, 0.100), (0.278, 0.065), (0.282, 0.030), (0.278, -0.010), (0.266, -0.050),
               (0.248, -0.085), (0.226, -0.112), (0.205, -0.128)])


def patch(s, t):
    a, b = OP_F.at(t), OP_R.at(t)
    return a + (b - a) * s


def patch_inv(q):
    s, t = 0.5, 0.5
    e = 1e-4
    for _ in range(40):
        r = patch(s, t) - q
        ps = (patch(s + e, t) - patch(s - e, t)) / (2 * e)
        pt = (patch(s, t + e) - patch(s, t - e)) / (2 * e)
        det = ps.x * pt.y - ps.y * pt.x
        if abs(det) < 1e-12:
            return None
        ds = (r.x * pt.y - r.y * pt.x) / det
        dt = (ps.x * r.y - ps.y * r.x) / det
        s, t = s - ds, t - dt
        s, t = max(-1.0, min(2.0, s)), max(-1.0, min(2.0, t))
        if abs(ds) < 1e-7 and abs(dt) < 1e-7:
            break
    if (patch(s, t) - q).length > 1e-5:
        return None
    return s, t


def op_out_normal(t):
    """2D outward normal of the operculum rear edge (pointing out of the gill cover)."""
    tan = OP_R.tangent(t)
    c = Vector((tan.y, -tan.x))
    if c.dot(patch(0.5, t) - OP_R.at(t)) > 0:
        c = -c
    return c


OP_DEPTH = 0.022          # depth of the gill chamber under the gill cover


def op_mask(s, t):
    width = (OP_R.at(max(0.0, min(1.0, t))) - OP_F.at(max(0.0, min(1.0, t)))).length
    return smoothstep(0.014, 0.034, s * width) * smoothstep(0.04, 0.15, t)


# ----------------------------------------------------------------------------
# textures (generated with numpy, saved as image files)
# ----------------------------------------------------------------------------
XR, YMIN, YMAX = 1.00, -0.18, 0.20     # planar side-projection UV window for body parts
JAW_UOFF = 0.90                        # the lower jaw samples a copy of the head drawn at x + 0.90
# flat colour swatches in an unused corner of the body texture, so small parts need only one material
SWATCHES = ["chamber", "mouth_floor", "nostril_pit", "nostril_rim", "vent_pit", "vent_papilla"]
SWATCH_HEX = {"chamber": "#3A3D3B", "mouth_floor": "#B98A85", "nostril_pit": "#1E2420",
              "nostril_rim": "#8E9A92", "vent_pit": "#3B2A2A", "vent_papilla": "#B58F86"}


def swatch_xy(name):
    return 0.9625, 0.105 + 0.015 * SWATCHES.index(name)


def body_uv(x, z):
    return (x / XR, (z - YMIN) / (YMAX - YMIN))


def swatch_uv(name):
    return body_uv(*swatch_xy(name))


def save_image(name, arr, fname, fmt, colorspace="sRGB", quality=90):
    h, w = arr.shape[:2]
    rgba = np.ones((h, w, 4), np.float32)
    rgba[..., :arr.shape[2]] = np.clip(arr, 0, 1)
    img = bpy.data.images.new(name, w, h, alpha=(arr.shape[2] == 4))
    img.pixels.foreach_set(rgba.ravel())
    path = os.path.join(TEX_DIR, fname)
    img.file_format = fmt
    sc = bpy.context.scene
    sc.render.image_settings.quality = quality
    try:
        img.save(filepath=path, quality=quality)
    except TypeError:
        img.filepath_raw = path
        img.save()
    img.filepath = path
    img.source = "FILE"
    img.reload()
    img.colorspace_settings.name = colorspace
    return img


def make_body_texture(W=1024, H=512):
    u = (np.arange(W) + 0.5) / W
    v = (np.arange(H) + 0.5) / H
    xg, yg = np.meshgrid(u * XR, YMIN + v * (YMAX - YMIN))
    col, hgt = paint_body(xg, yg, mouth_band=True)
    jaw = xg[0] >= JAW_UOFF - 0.005
    col2, hgt2 = paint_body(xg[:, jaw] - JAW_UOFF, yg[:, jaw], mouth_band=False)
    col[:, jaw], hgt[:, jaw] = col2, hgt2
    for name in SWATCHES:
        sx_, sy_ = swatch_xy(name)
        m = (np.abs(xg - sx_) < 0.032) & (np.abs(yg - sy_) < 0.0072)
        col[m] = hexc(SWATCH_HEX[name])
        hgt[m] = 0.0
    gy, gx = np.gradient(hgt)
    k = 1.6
    n = np.stack([-k * gx, -k * gy, np.ones_like(gx)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return np.clip(col, 0, 1), n * 0.5 + 0.5


def paint_body(xg, yg, mouth_band=True):
    yu, yl = YU(xg), YL(xg)
    h = np.clip((yg - yl) / np.maximum(yu - yl, 1e-4), 0, 1)

    def grad(stops):
        hs = [s[0] for s in stops]
        cs = np.array([hexc(s[1]) for s in stops])
        return np.stack([np.interp(h, hs, cs[:, k]) for k in range(3)], -1)

    trunk = grad([(0.0, "#E8E8E0"), (0.16, "#E3E4DC"), (0.30, "#C9D0CC"), (0.47, "#A8B2AE"),
                  (0.63, "#8A988D"), (0.75, "#76857A"), (0.88, "#4B5A47"), (1.0, "#43513E")])
    head = grad([(0.0, "#E8E8E0"), (0.22, "#D9DDD6"), (0.42, "#9AA59F"), (0.64, "#8E9A92"),
                 (0.80, "#64725C"), (1.0, "#56644F")])
    hm = (1 - smoothstep(0.20, 0.32, xg))[..., None]
    col = trunk * (1 - hm) + head * hm
    # lips
    lm = (1 - smoothstep(0.014, 0.030, xg)) * (1 - smoothstep(0.012, 0.03, np.abs(yg + 0.004)))
    col = mix(col, hexc("#D8DDD0"), lm)

    # eye surround (scale-free) + subtle dark orbit rim
    de = np.hypot(xg - 0.095, yg - 0.043)
    eye_free = 1 - smoothstep(0.034, 0.046, de)
    col = mix(col, hexc("#56614f"), 0.35 * (smoothstep(0.026, 0.030, de) * (1 - smoothstep(0.032, 0.038, de))))

    # imbricated cycloid scales: staggered lattice, the most anterior covering scale is on top
    sx, sy = 0.0178, 0.0122
    R = 0.70 * sx
    best_cx = np.full(xg.shape, np.inf)
    best_d = np.ones(xg.shape)
    j0 = np.floor(yg / sy).astype(int)
    for dj in (-1, 0, 1):
        j = j0 + dj
        off = (j % 2) * 0.5 * sx
        cy = j * sy
        i0 = np.floor((xg - off) / sx).astype(int)
        for di in (-1, 0, 1, 2):
            cx = (i0 + di) * sx + off
            d = np.hypot((xg - cx) / R, (yg - cy) / (R * 0.95))
            cov = (d < 1) & (cx < best_cx)
            best_cx = np.where(cov, cx, best_cx)
            best_d = np.where(cov, d, best_d)
    smask = smoothstep(0.105, 0.135, xg) * (1 - eye_free) * (1 - smoothstep(0.85, 0.88, xg) * 0.5)
    contrast = (0.55 + 0.45 * smoothstep(0.10, 0.50, h)) * (1 - 0.6 * smoothstep(0.92, 1.0, h))
    flat = smoothstep(0.02, 0.14, h) * (1 - smoothstep(0.90, 0.99, h))
    rim = smoothstep(0.70, 0.97, best_d)
    centre = 1 - smoothstep(0.15, 0.80, best_d)
    col = mix(col, hexc("#5E6B60"), 0.42 * rim * smask * contrast)
    col = col + (0.055 * centre * smask)[..., None]

    # 8 faint vertical bars, x 0.30 .. 0.80, ~0.03 wide, fading toward the belly
    bars = np.zeros_like(xg)
    for k in range(8):
        xk = 0.30 + k * (0.50 / 7)
        bars = np.maximum(bars, 1 - smoothstep(0.009, 0.017, np.abs(xg - xk)))
    bar_a = 0.30 * bars * smoothstep(0.18, 0.55, h)
    col = mix(col, hexc("#3F4B41"), bar_a)

    # gill-cover margins: dark rear edge, faint preopercle line, optional opercular spot
    def dist_to(curve):
        d = np.full(xg.shape, 1.0)
        box = (xg > 0.12) & (xg < 0.31) & (yg > -0.15) & (yg < 0.12)
        px, py = xg[box], yg[box]
        dm = np.full(px.shape, 1.0)
        for a, b in zip(curve.p, curve.p[1:]):
            abx, aby = b.x - a.x, b.y - a.y
            f = np.clip(((px - a.x) * abx + (py - a.y) * aby) / (abx * abx + aby * aby), 0, 1)
            dm = np.minimum(dm, np.hypot(px - (a.x + abx * f), py - (a.y + aby * f)))
        d[box] = dm
        return d
    dR = dist_to(OP_R)
    col = mix(col, hexc("#3A423B"), 0.55 * (1 - smoothstep(0.0008, 0.0022, dR)))
    dF = dist_to(OP_F)
    col = mix(col, hexc("#5c675d"), 0.25 * (1 - smoothstep(0.0006, 0.0018, dF)))
    dsp = np.hypot(xg - 0.255, (yg - 0.080) * 1.2)
    col = mix(col, hexc("#2B302C"), 0.60 * (1 - smoothstep(0.004, 0.009, dsp)))

    # mouth interior: dark band just under the slit, hidden by the lower jaw when it is closed
    if mouth_band:
        sl = -0.004 - 0.016 * np.clip(xg, 0, 0.055) / 0.055
        band = ((1 - smoothstep(0.050, 0.058, xg)) * smoothstep(-0.0165, -0.0145, yg - sl)
                * (1 - smoothstep(0.0, 0.0012, yg - sl)))
        col = mix(col, hexc("#4A2E2E"), band)
    # height field for the normal map (each scale rises toward its free rear edge)
    hgt = best_d * smask * flat
    for _ in range(2):
        hgt = (hgt + np.roll(hgt, 1, 0) + np.roll(hgt, -1, 0) + np.roll(hgt, 1, 1) + np.roll(hgt, -1, 1)) / 5
    return col, hgt


def make_fin_texture(W, H, N, nsp, mem, mem_a, ray, ray_a, spine=None, margin=None, margin_v=0.92,
                     spots=None, spot_rows=(), stripes=None, stripe_hw=0.024, stripe_fade=(),
                     base=None, base_v=0.08, unbranched=()):
    u = (np.arange(W) + 0.5) / W
    v = (np.arange(H) + 0.5) / H
    U, V = np.meshgrid(u, v)
    col = np.empty((H, W, 3))
    col[:] = hexc(mem)
    a = np.full((H, W), float(mem_a))
    rp = U * (N - 1)
    ri = np.clip(np.round(rp), 0, N - 1)
    d = rp - ri
    is_sp = ri < nsp
    if spots is not None:
        sp = np.full((H, W), 9.0)
        for row in spot_rows:
            sp = np.minimum(sp, np.hypot((np.abs(d) - 0.5) / 0.14, (V - row) / 0.035))
        sm = (1 - smoothstep(0.55, 1.0, sp)) * (~is_sp)
        col = mix(col, hexc(spots), 0.8 * sm)
    unb = np.isin(ri, list(unbranched)) | is_sp
    br = np.where(unb, 0.0, 0.17 * smoothstep(0.6, 1.0, V))
    lw = np.where(is_sp, 0.085, 0.06)
    I = np.maximum(np.exp(-((d - br) / lw) ** 2), np.exp(-((d + br) / lw) ** 2))
    seg = np.where(is_sp, 1.0, np.where(np.cos(V * 2 * np.pi * 14) > -0.6, 1.0, 0.8))
    I = I * seg
    rc = np.where(is_sp[..., None], hexc(spine or ray), hexc(ray))
    col = col * (1 - I[..., None]) + rc * I[..., None]
    a = np.maximum(a, ray_a * I)
    if stripes is not None:
        fade = np.ones_like(U)
        for f in stripe_fade:
            fade = np.where(ri == f, 0.35, fade)
        Ve = V - 0.015 * (1 - (2 * U - 1) ** 2)
        st = np.zeros_like(U)
        for vk in stripes:
            st = np.maximum(st, 1 - smoothstep(stripe_hw * 0.55, stripe_hw, np.abs(Ve - vk)))
        col = mix(col, hexc("#2A2E2B"), st * fade)
        a = np.maximum(a, 0.95 * st * fade)
    if margin is not None:
        m = smoothstep(margin_v, 1.0, V)
        col = mix(col, hexc(margin), m)
        a = np.maximum(a, 0.9 * m)
    if base is not None:
        bm = 1 - smoothstep(base_v * 0.4, base_v, V)
        col = mix(col, hexc(base), bm)
        a = np.maximum(a, bm)
    return np.concatenate([np.clip(col, 0, 1), np.clip(a, 0, 1)[..., None]], -1)


def make_eye_texture(S=256):
    u = (np.arange(S) + 0.5) / S
    U, V = np.meshgrid(u, u)
    r = np.hypot(U - 0.5, V - 0.5) / 0.5
    ang = np.arctan2(V - 0.5, U - 0.5)
    col = np.empty((S, S, 3))
    col[:] = hexc("#8F9690")
    iris = hexc("#A88A45") * (0.85 + 0.15 * np.cos(ang * 37)[..., None])
    iris = mix(iris, hexc("#6F5A2C"), 1 - smoothstep(0.34, 0.46, r))
    col = np.where((r < 0.82)[..., None], iris, col)
    col = mix(col, hexc("#3A3A30"), (smoothstep(0.76, 0.82, r) * (1 - smoothstep(0.86, 0.92, r))))
    col = mix(col, hexc("#0B0B0B"), 1 - smoothstep(0.32, 0.345, r))
    hl = np.hypot(U - 0.43, V - 0.58)     # small catch-light
    col = mix(col, hexc("#E8EEF0"), 0.6 * (1 - smoothstep(0.015, 0.035, hl)))
    return col


GILL_U = 0.45                                     # filaments use u in [0, 0.45]
GILL_ARCH_UV = (0.75, 0.5)                        # pale arch colour swatch


def make_gill_texture(W=64, H=256):
    """One gill filament (D-2): u across the blade, v from the arch (0) to the tip (1).  Secondary lamellae
    are fine stripes across the filament, denser and darker toward the base; the edges and the gaps between
    lamellae are shaded darker.  Returns (colour, normal map)."""
    u = (np.arange(W) + 0.5) / W
    v = (np.arange(H) + 0.5) / H
    U, V = np.meshgrid(u, v)
    e = np.abs(2 * U - 1)
    ph = 2 * math.pi * (46 * V + 6 * V * V)                     # lamellae, a little denser near the base
    lam = 0.5 + 0.5 * np.cos(ph)
    col = mix(np.broadcast_to(hexc("#7E1C26"), (H, W, 3)), hexc("#C0323C"), smoothstep(0.0, 0.35, V))
    col = mix(col, hexc("#D24B52"), smoothstep(0.75, 1.0, V))
    col = mix(col, hexc("#7E1C26"), (0.45 - 0.25 * V) * (1 - lam))
    col = mix(col, hexc("#6A1720"), 0.7 * smoothstep(0.55, 1.0, e))
    hgt = (0.6 * lam + 0.4) * (1 - e ** 2.5) - 0.3 * smoothstep(0.7, 1.0, e)
    gy, gx = np.gradient(hgt)
    k = 2.2
    n = np.stack([-k * gx * 0.5, -k * gy, np.ones_like(gx)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return np.clip(col, 0, 1), n * 0.5 + 0.5


def make_lateral_texture(W=64, H=32):
    u = (np.arange(W) + 0.5) / W
    v = (np.arange(H) + 0.5) / H
    U, V = np.meshgrid(u, v)
    col = np.empty((H, W, 3))
    col[:] = hexc("#AEB8B1")
    col = mix(col, hexc("#8B968F"), smoothstep(0.55, 1.0, np.abs(2 * V - 1)))
    col = mix(col, hexc("#6F7A73"), 1 - smoothstep(0.02, 0.07, np.minimum(U, 1 - U)))
    pore = np.hypot((U - 0.55) * 4, (V - 0.5) * 2)
    col = mix(col, hexc("#3E4843"), 1 - smoothstep(0.25, 0.45, pore))
    return col


# ----------------------------------------------------------------------------
# materials (Principled BSDF + image textures only)
# ----------------------------------------------------------------------------
def new_material(name):
    m = bpy.data.materials.new(name)
    try:
        m.use_nodes = True
    except Exception:
        pass
    return m, m.node_tree.nodes.get("Principled BSDF"), m.node_tree


def mat_solid(name, hexcol, rough=0.5, double=False):
    m, b, nt = new_material(name)
    b.inputs["Base Color"].default_value = lin(hexcol)
    b.inputs["Roughness"].default_value = rough
    m.use_backface_culling = not double
    m.diffuse_color = lin(hexcol)
    return m


def mat_tex(name, img, alpha=False, rough=0.45, normal_img=None, normal_strength=1.0, double=False):
    m, b, nt = new_material(name)
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    tex.location = (-500, 200)
    nt.links.new(tex.outputs["Color"], b.inputs["Base Color"])
    if alpha:
        nt.links.new(tex.outputs["Alpha"], b.inputs["Alpha"])
        tex.extension = "EXTEND"
        try:
            m.surface_render_method = "BLENDED"
        except Exception:
            pass
        try:
            m.use_transparent_shadow = True
        except Exception:
            pass
    b.inputs["Roughness"].default_value = rough
    if normal_img is not None:
        nt2 = nt.nodes.new("ShaderNodeTexImage")
        nt2.image = normal_img
        nt2.location = (-700, -250)
        nm = nt.nodes.new("ShaderNodeNormalMap")
        nm.location = (-300, -250)
        nm.inputs["Strength"].default_value = normal_strength
        nt.links.new(nt2.outputs["Color"], nm.inputs["Color"])
        nt.links.new(nm.outputs["Normal"], b.inputs["Normal"])
    m.use_backface_culling = not double
    return m


# ----------------------------------------------------------------------------
# mesh helpers
# ----------------------------------------------------------------------------
def make_obj(name, verts, faces, uvs=None, mats=(), face_mat=None, smooth=True, recalc=False, swatch=None):
    """swatch: optional list (per material index) of a UV point or None.  Faces whose material index
    has a swatch get all their loops mapped to that point and the object keeps only material 0,
    so every part exports as a single glTF primitive."""
    if uvs is None and swatch is not None:
        uvs = [(0.0, 0.0)] * len(verts)
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], [tuple(f) for f in faces])
    me.update()
    if uvs is not None:
        uvl = me.uv_layers.new(name="UVMap")
        vi = np.zeros(len(me.loops), dtype=np.int64)
        me.loops.foreach_get("vertex_index", vi)
        uva = np.asarray(uvs, dtype=np.float64)[vi]
        uvl.data.foreach_set("uv", uva.ravel())
    if swatch is not None:
        uvl = me.uv_layers[0]
        for poly, fi in zip(me.polygons, face_mat):
            if swatch[fi] is not None:
                for li in poly.loop_indices:
                    uvl.data[li].uv = swatch[fi]
        mats, face_mat = mats[:1], None
    for m in mats:
        me.materials.append(m)
    if face_mat is not None:
        me.polygons.foreach_set("material_index", list(face_mat))
    me.polygons.foreach_set("use_smooth", [smooth] * len(me.polygons))
    if recalc:
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me)
        bm.free()
    me.update()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def grid_faces(nu, nv, off=0):
    """Quads for a grid of nu columns x nv rows, vertex index = off + i*nv + j."""
    f = []
    for i in range(nu - 1):
        for j in range(nv - 1):
            f.append((off + i * nv + j, off + (i + 1) * nv + j, off + (i + 1) * nv + j + 1, off + i * nv + j + 1))
    return f


# ----------------------------------------------------------------------------
# body
# ----------------------------------------------------------------------------
def build_body(mats):
    NR, NC = 132, 64
    half = NC // 2
    xs = [X_END * (i / (NR - 1)) ** 1.22 for i in range(NR)]
    SX = np.zeros((NR, NC))
    SZ = np.zeros((NR, NC))
    SY = np.zeros((NR, NC))
    for i, x in enumerate(xs):
        for j in range(NC):
            y, z = sect_point(x, 2 * math.pi * j / NC)
            SX[i, j], SY[i, j], SZ[i, j] = x, y, z

    # --- gill chamber under the gill cover (left half, mirrored later)
    ST = {}
    for i in range(NR):
        for j in range(1, half):
            x, z = SX[i, j], SZ[i, j]
            if 0.125 < x < 0.30 and -0.145 < z < 0.115:
                r = patch_inv(Vector((x, z)))
                if r is not None:
                    ST[(i, j)] = r

    def inside(key):
        r = ST.get(key)
        return r is not None and 0 <= r[0] < 1 and 0 <= r[1] <= 1

    # snap the first vertices outside the open (rear / lower) edge exactly onto that edge so the
    # chamber wall stays hidden under the gill cover when it is closed
    snapped = set()
    for (i, j), (s, t) in list(ST.items()):
        if inside((i, j)):
            continue
        nb = [(i + a, j + b) for a in (-1, 0, 1) for b in (-1, 0, 1) if a or b]
        if not any(inside(k) for k in nb):
            continue
        q = Vector((SX[i, j], SZ[i, j]))
        if s >= 1 and -0.02 <= t <= 1.02:
            p = OP_R.nearest(q)
            tt = max(0.0, min(1.0, t))
            p = p + op_out_normal(tt) * 0.0004
        elif t > 1 and 0 <= s <= 1:
            a, b = OP_F.at(1.0), OP_R.at(1.0)
            ab = b - a
            f = max(0.0, min(1.0, (q - a).dot(ab) / ab.length_squared))
            p = a + ab * f
            p.y -= 0.0004
        elif s >= 1 and t > 1:
            p = OP_R.at(1.0) + op_out_normal(1.0) * 0.0004
        else:
            continue
        SX[i, j], SZ[i, j] = p.x, p.y
        SY[i, j] = half_width(p.x, p.y)
        snapped.add((i, j))

    M = np.zeros((NR, NC))
    for (i, j), (s, t) in ST.items():
        if inside((i, j)) and (i, j) not in snapped:
            hw = half_width(SX[i, j], SZ[i, j])
            m = op_mask(s, t) * smoothstep(0.010, 0.022, hw)     # no chamber at the ventral keel
            M[i, j] = m
            SY[i, j] = hw - min(OP_DEPTH, 0.6 * hw) * m
    # mirror the left half onto the right half
    for j in range(1, half):
        jj = NC - j
        SX[:, jj], SZ[:, jj], SY[:, jj], M[:, jj] = SX[:, j], SZ[:, j], -SY[:, j], M[:, j]

    verts, uvs, info = [], [], []
    for i in range(NR):
        for j in range(NC):
            verts.append(Vector((X(SX[i, j]), SY[i, j], SZ[i, j])))
            uvs.append(body_uv(SX[i, j], SZ[i, j]))
            info.append((SX[i, j], SZ[i, j], M[i, j]))
    faces = []
    for i in range(NR - 1):
        for j in range(NC):
            j2 = (j + 1) % NC
            faces.append((i * NC + j, i * NC + j2, (i + 1) * NC + j2, (i + 1) * NC + j))
    # snout & tail caps
    zc0 = sect_params(0.0)[0]
    tip = len(verts)
    verts.append(Vector((X(-0.0022), 0.0, zc0)))
    uvs.append(body_uv(0.0, zc0))
    info.append((0.0, zc0, 0.0))
    for j in range(NC):
        faces.append((tip, (j + 1) % NC, j))
    zce = sect_params(X_END)[0]
    end = len(verts)
    verts.append(Vector((X(X_END + 0.002), 0.0, zce)))
    uvs.append(body_uv(X_END, zce))
    info.append((X_END, zce, 0.0))
    o = (NR - 1) * NC
    for j in range(NC):
        faces.append((end, o + j, o + (j + 1) % NC))
    # material per face: 0 skin, 1 gill-chamber wall
    fm = []
    for f in faces:
        if max(info[k][2] for k in f) > 0.3:
            fm.append(1)
        else:
            fm.append(0)
    return make_obj("body", verts, faces, uvs, mats, fm, smooth=True, recalc=True,
                    swatch=[None, swatch_uv("chamber")])


# ----------------------------------------------------------------------------
# mouth (lower jaw shell, hinged at the mouth corner)
# ----------------------------------------------------------------------------
def build_mouth(mats):
    """Lower jaw shell: covers the head surface below the mouth slit; its rear outline slants back
    toward the throat.  Shares the body texture (planar UVs) so it is seamless when closed."""
    NU, MSEG = 16, 22
    rings, uvs = [], []
    for iu in range(NU):
        u = iu / (NU - 1)
        pts = []
        for k in range(MSEG):
            a = k / (MSEG - 1)                                  # 0 left slit, 0.5 chin, 1 right slit
            x = u * (0.062 + 0.026 * math.sin(math.pi * a))
            ths = theta_for_z(x, slit_z(x))
            th = ths + (2 * math.pi - 2 * ths) * a
            zc = sect_params(x)[0]
            y, z = sect_point(x, th)
            y2, z2 = sect_point(x, th + 1e-3)
            tn = Vector((y2 - y, z2 - z))
            if tn.length < 1e-9:
                n2 = Vector((0, -1))
            else:
                tn.normalize()
                n2 = Vector((tn.y, -tn.x))
                if n2.dot(Vector((y, z - zc))) < 0:
                    n2 = -n2
            off = 0.0002 + 0.0014 * (1 - smoothstep(0.55, 1.0, u))
            if iu == NU - 1:
                off = -0.0015
            pts.append(Vector((X(x), y + n2.x * off, z + n2.y * off)))
            uvs.append(body_uv(x + JAW_UOFF, z))
        rings.append(pts)
    verts = [p for r in rings for p in r]
    faces, fm = [], []
    nr = len(rings)
    for i in range(nr - 1):
        for k in range(MSEG):
            k2 = (k + 1) % MSEG
            faces.append((i * MSEG + k, i * MSEG + k2, (i + 1) * MSEG + k2, (i + 1) * MSEG + k))
            fm.append(1 if k == MSEG - 1 else 0)
    for idx, dx in ((0, 0.0025), (nr - 1, 0.0)):
        c = sum(rings[idx], Vector()) / MSEG
        c.x += dx
        ci = len(verts)
        verts.append(c)
        uvs.append(body_uv(max(0.0, 0.5 - c.x) + JAW_UOFF, c.z))
        for k in range(MSEG):
            faces.append((ci, idx * MSEG + k, idx * MSEG + (k + 1) % MSEG))
            fm.append(1 if (k == MSEG - 1 and idx > 0) else 0)
    return make_obj("mouth", verts, faces, uvs, mats, fm, smooth=True, recalc=True,
                    swatch=[None, swatch_uv("mouth_floor")])


# ----------------------------------------------------------------------------
# eyes, nostrils, vent
# ----------------------------------------------------------------------------
EYE_X, EYE_Y, EYE_R = 0.095, 0.043, 0.0275


def build_eye(side, mat):
    S = surf(EYE_X, EYE_Y, side)
    a = Vector((0.28, side * 1.0, 0.05)).normalized()
    Tz = 0.011
    C = S + a * (0.005 - Tz)
    b1 = a.cross(Vector((0, 0, 1))).normalized()
    b2 = a.cross(b1).normalized()
    NP, NA = 14, 28
    verts, uvs = [], []
    for ip in range(NP + 1):
        ph = math.pi * ip / NP
        for ia in range(NA):
            be = 2 * math.pi * ia / NA
            p = C + a * (Tz * math.cos(ph)) + (b1 * math.cos(be) + b2 * math.sin(be)) * (EYE_R * math.sin(ph))
            verts.append(p)
            r = 0.5 * min(ph / (math.pi / 2), 1.0)
            uvs.append((0.5 + r * math.cos(be) * side, 0.5 + r * math.sin(be)))
    faces = []
    for ip in range(NP):
        for ia in range(NA):
            ia2 = (ia + 1) % NA
            if ip == 0:
                faces.append((ia, (ip + 1) * NA + ia2, (ip + 1) * NA + ia))
            elif ip == NP - 1:
                faces.append((ip * NA + ia, ip * NA + ia2, (ip + 1) * NA + ia))
            else:
                faces.append((ip * NA + ia, ip * NA + ia2, (ip + 1) * NA + ia2, (ip + 1) * NA + ia))
    ob = make_obj("eye_l" if side > 0 else "eye_r", verts, faces, uvs, [mat], smooth=True)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(ob.data)
    bm.free()
    return ob


def disc_frame(n):
    t1 = n.cross(Vector((1, 0, 0)))
    if t1.length < 1e-4:
        t1 = n.cross(Vector((0, 0, 1)))
    t1.normalize()
    return t1, n.cross(t1).normalized()


def build_nostril(side, mats):
    x0, z0 = 0.050, 0.045
    S = surf(x0, z0, side)
    n = surf_normal(x0, z0, side)
    t1, t2 = disc_frame(n)
    radii = [0.0, 0.0016, 0.0027, 0.0036, 0.0046]
    hts = [-0.0012, -0.0009, 0.0007, 0.0005, -0.0004]
    NA = 16
    verts = [S + n * hts[0]]
    for r, hh in zip(radii[1:], hts[1:]):
        for k in range(NA):
            be = 2 * math.pi * k / NA
            verts.append(S + n * hh + (t1 * math.cos(be) + t2 * math.sin(be) * 0.8) * r)
    faces, fm = [], []
    for k in range(NA):
        faces.append((0, 1 + k, 1 + (k + 1) % NA))
        fm.append(0)
    for ring in range(len(radii) - 2):
        o1, o2 = 1 + ring * NA, 1 + (ring + 1) * NA
        for k in range(NA):
            k2 = (k + 1) % NA
            faces.append((o1 + k, o2 + k, o2 + k2, o1 + k2))
            fm.append(0 if ring == 0 else 1)
    # orient faces outward (along n)
    v0, v1, v2 = verts[faces[0][0]], verts[faces[0][1]], verts[faces[0][2]]
    if (v1 - v0).cross(v2 - v0).dot(n) < 0:
        faces = [tuple(reversed(f)) for f in faces]
    return make_obj("nostril_l" if side > 0 else "nostril_r", verts, faces, None, mats, fm,
                    swatch=[swatch_uv("nostril_pit"), swatch_uv("nostril_rim")])


def build_vent(mats):
    verts, faces, fm = [], [], []

    def dome(xc, rx, ry, depth, mat_i, NA=14, rings=3):
        o = len(verts)
        zb = YL(xc)
        verts.append(Vector((X(xc), 0.0, zb + depth)))
        for r in range(1, rings + 1):
            f = r / rings
            for k in range(NA):
                be = 2 * math.pi * k / NA
                h = depth * (1 - f * f) - 0.0004 * f
                verts.append(Vector((X(xc) + rx * f * math.cos(be), ry * f * math.sin(be), zb + h)))
        for k in range(NA):
            faces.append((o, o + 1 + (k + 1) % NA, o + 1 + k))
            fm.append(mat_i)
        for r in range(rings - 1):
            a, b = o + 1 + r * NA, o + 1 + (r + 1) * NA
            for k in range(NA):
                k2 = (k + 1) % NA
                faces.append((a + k, a + k2, b + k2, b + k))
                fm.append(mat_i)
    dome(0.575, 0.0042, 0.0026, 0.0010, 0)     # anus: shallow oval pit
    dome(0.590, 0.0030, 0.0026, -0.0030, 1)    # genital papilla: small bump
    ob = make_obj("vent", verts, faces, None, mats, fm,
                  swatch=[swatch_uv("vent_pit"), swatch_uv("vent_papilla")])
    # make every face point down (outward from the belly)
    for p in ob.data.polygons:
        if p.normal.z > 0:
            p.flip()
    ob.data.update()
    return ob


# ----------------------------------------------------------------------------
# operculum (gill cover) shells and gills
# ----------------------------------------------------------------------------
def build_operculum(side, mat):
    NS, NTT = 16, 28
    SMAX = 1.03
    outer, inner, uvs, st = [], [], [], []
    for a in range(NS):
        s = SMAX * a / (NS - 1)
        for b in range(NTT):
            t = 1.02 * b / (NTT - 1)
            p = patch(s, t)
            S = surf(p.x, p.y, side)
            n = surf_normal(p.x, p.y, side)
            outer.append(S + n * 0.0013)
            inner.append(S - n * 0.0010)
            uvs.append(body_uv(p.x, p.y))
            st.append((s, t))
    nv = NS * NTT
    verts = outer + inner
    uvs = uvs + uvs
    faces = grid_faces(NS, NTT)
    faces += [tuple(reversed([k + nv for k in f])) for f in grid_faces(NS, NTT)]

    def idx(a, b):
        return a * NTT + b
    border = ([idx(a, 0) for a in range(NS)] + [idx(NS - 1, b) for b in range(1, NTT)]
              + [idx(a, NTT - 1) for a in range(NS - 2, -1, -1)] + [idx(0, b) for b in range(NTT - 2, 0, -1)])
    for k in range(len(border)):
        p, q = border[k], border[(k + 1) % len(border)]
        faces.append((p, p + nv, q + nv, q))
    ob = make_obj("operculum_l" if side > 0 else "operculum_r", verts, faces, uvs, [mat], smooth=True,
                  recalc=True)
    return ob, st + st


# arch 1..4: (gap between filament tips and the free edge, filament depth at base / tip)
ARCHES = [(0.067, 0.016, 0.011), (0.045, 0.0135, 0.0085), (0.023, 0.0105, 0.0055), (0.001, 0.0065, 0.0024)]


def build_gills(side, mats):
    """4 arches per side.  Filament tips run parallel to the gill-cover edge; the last arch ends just
    inside it so its filaments show in the slit when the cover opens.  The arch bar is '<' shaped."""
    verts, uvs, faces, fm = [], [], [], []

    def P3(q, depth):
        hw = half_width(q.x, q.y)
        chamber = min(OP_DEPTH, 0.6 * hw) * smoothstep(0.010, 0.022, hw)
        depth = min(depth, 0.9 * chamber) if chamber < OP_DEPTH else depth
        return surf(q.x, q.y, side) - surf_normal(q.x, q.y, side) * depth

    NF = 58                                             # filaments per hemibranch (D-2: 60-80 stripes)
    WF = [(0.0, 0.62), (0.18, 0.92), (0.36, 1.0), (0.62, 0.70), (0.84, 0.36)]   # lance-shaped blade
    for ai, (tipgap, dbase, dtip) in enumerate(ARCHES):
        ts = np.linspace(0.12, 0.93, NF)
        rows = []
        for t in ts:
            tt = (t - 0.12) / 0.81
            o2 = op_out_normal(t)
            L = 0.016 + 0.012 * math.sin(math.pi * tt)          # 0.016 at the ends, 0.028 mid-arch
            if ai == 3:
                L *= 0.92                                        # arch 4 a little shorter (clears the cleithrum)
            tip = OP_R.at(t) - o2 * tipgap
            b = tip - o2 * L
            st = patch_inv(b)
            ok = st is not None and op_mask(*st) >= 0.8     # keep the arch inside the chamber
            rows.append((b, tip, OP_R.tangent(t), o2, ok))
        # two hemibranchs per arch (front and rear row of filaments) leave the arch in a V and point back
        # toward the free edge; their filaments are staggered by half a spacing
        spacing = (rows[-1][0] - rows[0][0]).length / (NF - 1)
        wmax = 0.92 * spacing
        for b, tip, tn, o2, ok in rows:
            if not ok:
                continue
            for sh, spread in ((0.25, 0.0), (-0.25, 0.0020)):
                o = len(verts)
                for f, wf in WF:
                    q = b.lerp(tip, f) + tn * (sh * spacing)
                    w_ = wmax * wf
                    dep = dbase + (dtip - dbase) * f + spread * math.sin(0.5 * math.pi * min(1.0, f / 0.6))
                    verts.append(P3(q - tn * (w_ / 2), dep))
                    verts.append(P3(q + tn * (w_ / 2), dep + 0.00030 * wf))     # slight keel: not flat
                    uvs.append((0.0, f))
                    uvs.append((1.0, f))
                for r_ in range(len(WF) - 1):
                    a0 = o + 2 * r_
                    faces.append((a0, a0 + 1, a0 + 3, a0 + 2))
                    fm.append(0)
                tipv = len(verts)
                verts.append(P3(tip + tn * (sh * spacing), dtip + spread))
                uvs.append((0.5, 1.0))
                a0 = o + 2 * (len(WF) - 1)
                faces.append((a0, a0 + 1, tipv))
                fm.append(0)
    return make_obj("gill_l" if side > 0 else "gill_r", verts, faces, uvs, mats, fm, smooth=True,
                    swatch=[None, GILL_ARCH_UV])


# ----------------------------------------------------------------------------
# lateral line (2 segments per side, one object)
# ----------------------------------------------------------------------------
LL_UP = Pchip([0.29, 0.375, 0.45, 0.55, 0.66], [0.105, 0.115, 0.110, 0.090, 0.065])


def build_lateral_line(side, mat):
    verts, uvs, faces = [], [], []
    segs = [((0.29, 0.66), LL_UP, 22), ((0.57, 0.85), lambda x: 0.005 - 0.005 * (x - 0.57) / 0.28, 15)]
    offs = [-0.0028, -0.0014, 0.0, 0.0014, 0.0028]
    hts = [-0.0002, 0.0008, 0.0013, 0.0008, -0.0002]
    for (x0, x1), fy, npores in segs:
        n_s = int((x1 - x0) / 0.005) + 1
        xs = np.linspace(x0, x1, n_s)
        pts = [Vector((x, fy(x))) for x in xs]
        L = [0.0]
        for a, b in zip(pts, pts[1:]):
            L.append(L[-1] + (b - a).length)
        o = len(verts)
        for k, (x, q) in enumerate(zip(xs, pts)):
            taper = 0.35 + 0.65 * min(1.0, k / 2.0, (n_s - 1 - k) / 2.0)
            for c, (dy, hh) in enumerate(zip(offs, hts)):
                y = q.y + dy * taper
                verts.append(surf(x, y, side) + surf_normal(x, y, side) * (hh * taper))
                uvs.append((L[k] / L[-1] * npores, c / (len(offs) - 1)))
        faces += grid_faces(n_s, len(offs), off=o)
    ob = make_obj("lateral_line_l" if side > 0 else "lateral_line_r", verts, faces, uvs, [mat], smooth=True)
    for p in ob.data.polygons:
        if p.normal.y * side < 0:
            p.flip()
    ob.data.update()
    return ob


# ----------------------------------------------------------------------------
# fins
# ----------------------------------------------------------------------------
def fin_mesh(rays, K=3, R=8, pleat_n=Vector((0, 1, 0)), pleat=0.0012, spine_dip=0.24, soft_dip=0.03):
    """rays: list of (base, tip, is_spine).  Membrane with K in-between columns per gap; the spiny
    part dips between spine tips (lappets).  UV u = ray coordinate / (N-1), v = base (0) -> tip (1).
    Rays are ridges and the membrane between them sags (pleat)."""
    N = len(rays)
    cols = []
    for i in range(N - 1):
        B0, T0, s0 = rays[i]
        B1, T1, s1 = rays[i + 1]
        for k in range(K + 1):
            f = k / (K + 1)
            B = B0.lerp(B1, f)
            T = T0.lerp(T1, f)
            if k > 0:
                dip = (spine_dip if (s0 and s1) else (0.12 if s0 else soft_dip)) * math.sin(math.pi * f)
                T = B + (T - B) * (1 - dip)
            cols.append((B, T, i + f))
    cols.append((rays[-1][0], rays[-1][1], N - 1))
    verts, uvs = [], []
    for B, T, cp in cols:
        for r in range(R + 1):
            v = r / R
            p = B.lerp(T, v) + pleat_n * (pleat * (v ** 0.7) * math.cos(2 * math.pi * cp))
            verts.append(p)
            uvs.append((cp / (N - 1), v))
    faces = grid_faces(len(cols), R + 1)
    return verts, faces, uvs


def build_dorsal(mat):
    sp_x = np.linspace(0.275, 0.575, 17)                 # XVII spines
    sp_L = [0.035, 0.052, 0.068, 0.082, 0.093, 0.098, 0.100, 0.101, 0.102, 0.103, 0.104, 0.105, 0.105,
            0.106, 0.107, 0.108, 0.110]
    sp_a = np.linspace(22, 38, 17)
    so_x = np.linspace(0.588, 0.700, 12)                 # 12 soft rays
    so_L = [0.118, 0.130, 0.142, 0.152, 0.159, 0.163, 0.164, 0.162, 0.156, 0.147, 0.135, 0.120]
    so_a = np.linspace(40, 72, 12)
    rays = []
    for xs, Ls, angs, spine in ((sp_x, sp_L, sp_a, True), (so_x, so_L, so_a, False)):
        for x, L, a in zip(xs, Ls, angs):
            B = Vector((X(x), 0.0, YU(x) - 0.006))
            a = math.radians(a)
            T = B + Vector((-math.sin(a), 0.0, math.cos(a))) * (L + 0.006)
            rays.append((B, T, spine))
    v, f, uv = fin_mesh(rays, K=3, R=9, pleat=0.0013, spine_dip=0.14)
    return make_obj("fin_dorsal", v, f, uv, [mat], smooth=True)


def build_anal(mat):
    sp_x = [0.607, 0.619, 0.631]                          # III spines
    sp_L = [0.035, 0.055, 0.075]
    sp_a = [28, 31, 34]
    so_x = np.linspace(0.643, 0.718, 10)                 # 10 soft rays
    so_L = [0.098, 0.112, 0.124, 0.133, 0.138, 0.139, 0.136, 0.128, 0.116, 0.100]
    so_a = np.linspace(38, 70, 10)
    rays = []
    for xs, Ls, angs, spine in ((sp_x, sp_L, sp_a, True), (so_x, so_L, so_a, False)):
        for x, L, a in zip(xs, Ls, angs):
            B = Vector((X(x), 0.0, YL(x) + 0.006))
            a = math.radians(a)
            T = B + Vector((-math.sin(a), 0.0, -math.cos(a))) * (L + 0.006)
            rays.append((B, T, spine))
    v, f, uv = fin_mesh(rays, K=3, R=8, pleat=0.0011, spine_dip=0.14)
    return make_obj("fin_anal", v, f, uv, [mat], smooth=True)


def build_caudal(mat):
    rays = []
    tip_top = Vector((X(0.988), 0.0, 0.122))
    tip_bot = Vector((X(0.988), 0.0, -0.122))
    m0 = Vector((X(0.812), 0.0, YU(0.812) + 0.002))
    for j in range(4):                                   # upper procurrent rays
        xb = 0.806 + 0.009 * j
        lam = 0.10 + 0.09 * j
        rays.append((Vector((X(xb), 0.0, YU(xb) - 0.003)), m0.lerp(tip_top, lam), False))
    for k in range(16):                                  # 16 principal rays, truncate edge
        f = k / 15
        B = Vector((X(0.842), 0.0, 0.056 - 0.112 * f))
        xt = 1.0 - 0.012 * abs(2 * f - 1) ** 4
        T = Vector((X(xt), 0.0, 0.122 - 0.244 * f))
        rays.append((B, T, False))
    m1 = Vector((X(0.812), 0.0, YL(0.812) - 0.002))
    for j in reversed(range(4)):                         # lower procurrent rays
        xb = 0.806 + 0.009 * j
        lam = 0.10 + 0.09 * j
        rays.append((Vector((X(xb), 0.0, YL(xb) + 0.003)), m1.lerp(tip_bot, lam), False))
    v, f, uv = fin_mesh(rays, K=2, R=12, pleat=0.0004, soft_dip=0.004)   # truncate edge
    return make_obj("fin_caudal", v, f, uv, [mat], smooth=True)


def rot_points(pts, pivot, axis, ang):
    Mx = Matrix.Rotation(ang, 3, axis)
    return [pivot + Mx @ (p - pivot) for p in pts]


def outward_sign(pivot, axis, test_pt, side, ang=0.2):
    p = rot_points([test_pt], pivot, axis, ang)[0]
    return 1.0 if p.y * side > test_pt.y * side else -1.0


PECT_TOP, PECT_BOT = (0.280, -0.022), (0.296, -0.066)


def pectoral_base(side):
    Bt = surf(*PECT_TOP, side) + surf_normal(*PECT_TOP, side) * 0.0008
    Bb = surf(*PECT_BOT, side) + surf_normal(*PECT_BOT, side) * 0.0008
    return Bt, Bb


def build_pectoral(side, mat):
    Bt, Bb = pectoral_base(side)
    L = [0.170, 0.200, 0.225, 0.238, 0.240, 0.235, 0.225, 0.210, 0.195, 0.178, 0.160, 0.142, 0.125, 0.108,
         0.092]                                          # 15 soft rays, upper-middle longest
    rays = []
    for i in range(15):
        f = i / 14
        B = Bt.lerp(Bb, f)
        a = math.radians(30 - 36 * f)
        T = B + Vector((-math.cos(a), 0.0, math.sin(a))) * L[i]
        rays.append((B, T, False))
    v, fc, uv = fin_mesh(rays, K=2, R=10, pleat_n=Vector((0, side, 0)), pleat=0.0008)
    axis = (Bb - Bt).normalized()
    sgn = outward_sign(Bt, axis, rays[4][1], side)
    v = rot_points(v, Bt, axis, sgn * math.radians(12))
    return make_obj("fin_pectoral_l" if side > 0 else "fin_pectoral_r", v, fc, uv, [mat], smooth=True)


def pelvic_base(side):
    Bf = Vector((X(0.290), side * 0.0055, YL(0.290) + 0.002))
    Bk = Vector((X(0.308), side * 0.0055, YL(0.308) + 0.002))
    return Bf, Bk


def build_pelvic(side, mat):
    Bf, Bk = pelvic_base(side)
    L = [0.100, 0.165, 0.155, 0.140, 0.120, 0.095]       # I spine + 5 soft rays
    ang = [27, 21, 18, 15, 12, 9]
    rays = []
    for i in range(6):
        B = Bf.lerp(Bk, i / 5)
        a = math.radians(ang[i])
        T = B + Vector((-math.cos(a), 0.0, -math.sin(a))) * L[i]
        rays.append((B, T, i == 0))
    v, fc, uv = fin_mesh(rays, K=3, R=9, pleat_n=Vector((0, side, 0)), pleat=0.0008, spine_dip=0.1)
    axis = (Bk - Bf).normalized()
    sgn = outward_sign(Bf, axis, rays[1][1], side)
    v = rot_points(v, Bf, axis, sgn * math.radians(28))
    zaxis = Vector((0, 0, 1))
    sgn2 = outward_sign(Bf, zaxis, rays[1][1], side)
    v = rot_points(v, Bf, zaxis, sgn2 * math.radians(6))
    return make_obj("fin_pelvic_l" if side > 0 else "fin_pelvic_r", v, fc, uv, [mat], smooth=True)


# ----------------------------------------------------------------------------
# armature, skinning
# ----------------------------------------------------------------------------
CHAIN = [("b_spine1", 0.30, 0.45), ("b_spine2", 0.45, 0.60), ("b_spine3", 0.60, 0.73),
         ("b_spine4", 0.73, 0.85), ("b_caudal", 0.85, 1.00)]
NODES = [(0.24, "b_head"), (0.375, "b_spine1"), (0.525, "b_spine2"), (0.665, "b_spine3"),
         (0.79, "b_spine4"), (0.905, "b_caudal")]
SPINE_Z = 0.010


def chain_weights(x):
    if x <= NODES[0][0]:
        return {NODES[0][1]: 1.0}
    if x >= NODES[-1][0]:
        return {NODES[-1][1]: 1.0}
    for (x0, b0), (x1, b1) in zip(NODES, NODES[1:]):
        if x0 <= x <= x1:
            f = smoothstep(x0, x1, x)
            return {b0: 1 - f, b1: f}


def build_armature():
    ad = bpy.data.armatures.new("rig")
    arm = bpy.data.objects.new("rig", ad)
    bpy.context.scene.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    arm.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    eb = ad.edit_bones

    def bone(name, h, t, parent=None, deform=True, connect=False):
        b = eb.new(name)
        b.head, b.tail = Vector(h), Vector(t)
        b.roll = 0.0
        b.use_deform = deform
        if parent:
            b.parent = eb[parent]
            b.use_connect = connect
        return b

    bone("b_root", (X(0.30), 0, SPINE_Z - 0.06), (X(0.30), 0, SPINE_Z - 0.02), deform=False)
    bone("b_head", (X(0.30), 0, SPINE_Z), (X(0.03), 0, SPINE_Z), "b_root")
    prev = "b_root"
    for i, (n, x0, x1) in enumerate(CHAIN):
        bone(n, (X(x0), 0, SPINE_Z), (X(x1), 0, SPINE_Z), prev, connect=(i > 0))
        prev = n
    bone("b_jaw", (X(JAW_HINGE[0]), 0, JAW_HINGE[1]), (X(0.004), 0, -0.012), "b_head")
    for side, sfx in ((1, "_l"), (-1, "_r")):
        f0, f1 = OP_F.at(0.0), OP_F.at(1.0)
        bone("b_operc" + sfx, surf(f0.x, f0.y, side), surf(f1.x, f1.y, side), "b_head")
        Bt, Bb = pectoral_base(side)
        bone("b_pect" + sfx, Bt, Bb, "b_head")
        Bf, Bk = pelvic_base(side)
        bone("b_pelv" + sfx, Bf, Bk, "b_head")
        # helper (non-deforming) bone that follows the gill cover half-way in `breathe`: parent of the
        # water-path empties inside the opercular cavity (anatomy reference C-3)
        bone("b_operc_half" + sfx, surf(f0.x, f0.y, side), surf(f1.x, f1.y, side), "b_head", deform=False)
    # heart bones (anatomy reference C-4): keyed only by `heartbeat`; children of the head bone
    for n, (h, t) in HEART_BONES.items():
        bone(n, (X(h[0]), h[2], h[1]), (X(t[0]), t[2], t[1]), "b_head")
    # pharyngeal-jaw bones (specs/tilapia-systems-digestive.md): keyed only by `feed`
    for n, (h, t) in PHARYNX_BONES.items():
        bone(n, (X(h[0]), h[2], h[1]), (X(t[0]), t[2], t[1]), "b_head")
    bpy.ops.object.mode_set(mode="OBJECT")
    for pb in arm.pose.bones:
        pb.rotation_mode = "QUATERNION"
    return arm


def skin(ob, arm, wfn):
    me = ob.data
    groups = {}
    for v in me.vertices:
        for bn, w in wfn(v.co, v.index).items():
            if w <= 1e-4:
                continue
            if bn not in groups:
                groups[bn] = ob.vertex_groups.new(name=bn)
            groups[bn].add([v.index], w, "REPLACE")
    mod = ob.modifiers.new("Armature", "ARMATURE")
    mod.object = arm
    ob.parent = arm


def by_x(co, i):
    return chain_weights(0.5 - co.x)


def rigid(bn):
    return lambda co, i: {bn: 1.0}


# ----------------------------------------------------------------------------
# animation: swim (1 s), breathe (2 s), hover (1.5 s) key every bone except the heart bones;
# heartbeat (1 s) keys only the heart bones
# ----------------------------------------------------------------------------
BREATHE_OPEN_TIME = 1.0      # seconds into `breathe` where the operculum is fully open (frame 24)
OP_OPEN_DEG = 18.0           # peak abduction of the gill cover about its front (preopercle) hinge
OP_SHORTEN = 0.14            # peak front-back shortening of the cover so the slit reads from the side
JAW_OPEN_DEG = 18.0          # peak lower-jaw opening in `breathe` (about world Y through the b_jaw head)
JAW_HINGE = (0.055, -0.020)  # reference (x, y) of the b_jaw head = the jaw joint


# heart bones: head = pivot of the chamber's size change, tail = direction of the bone's local Y axis
# (reference coordinates (x, y, Y)).  The atrium pivots on the atrioventricular opening, the bulbus
# on its ventricular end (its long axis is the bone's Y axis).
HEART_BONES = {
    "b_heart_sv": ((0.2420, -0.0725, 0.0), (0.2420, -0.0625, 0.0)),
    "b_heart_atrium": ((0.2110, -0.0810, 0.0060), (0.2210, -0.0760, 0.0075)),
    "b_heart_ventricle": ((0.2190, -0.1010, 0.0), (0.2190, -0.0910, 0.0)),
    "b_heart_bulbus": ((0.2010, -0.0930, 0.0), (0.1785, -0.0860, 0.0)),
}
HEART_PREFIX = "b_heart"
# pharyngeal jaws (anatomy reference I-2 item 5): lower plate x 0.181-0.214, upper plates x 0.186-0.204
PHARYNX_BONES = {
    "b_pharyn_lower": ((0.214, -0.0360, 0.0), (0.181, -0.0360, 0.0)),
    "b_pharyn_upper": ((0.204, -0.0035, 0.0), (0.186, -0.0035, 0.0)),
}
PHARYNX_PREFIX = "b_pharyn"
# `feed` (1.5 s, specs/tilapia-systems-digestive.md section 3): keys only b_jaw and the pharyngeal bones
FEED_T = 1.5
FEED_JAW_DEG = 26.0          # peak lower-jaw opening
FEED_PROTRUDE = 0.004        # forward slide of the jaw/mouth at peak opening (TL)
FEED_GRIND = 0.0022          # fore-aft travel of each pharyngeal plate (TL)


def feed_keys(t):
    """(mouth opening 0..1, lower-plate shift, upper-plate shift) at time t of the 1.5 s feed loop.
    Mouth opens 0-0.30 s, holds, closes by 0.75 s; the plates grind in opposite phase after the bite."""
    e = smoothstep
    m = e(0.0, 0.30, t) * (1 - e(0.45, 0.75, t))
    g = math.sin(2 * math.pi * 2.0 * t / FEED_T)            # two grinding strokes per loop
    return m, FEED_GRIND * g, -FEED_GRIND * g


def heart_keys(t):
    """Key values (0..1) of the four chambers at time t of the 1.0 s beat (anatomy reference C-4)."""
    e = smoothstep
    sv = e(0.00, 0.08, t) * (1 - e(0.08, 0.20, t))                       # contract 0-0.08, relax by 0.20
    if t <= 0.20:
        at = e(0.06, 0.20, t)                                            # contract 0.06-0.20
    elif t <= 0.40:
        at = 1 - 0.75 * e(0.20, 0.40, t)                                 # relax by 0.40 ...
    else:
        at = 0.25 * (1 - e(0.40, 1.00, t))                               # ... then slow refill to 1.00
    vc = e(0.28, 0.45, t) * (1 - e(0.50, 0.70, t))                       # 0.28-0.45, hold, relax by 0.70
    if t <= 0.48:
        bu = e(0.30, 0.48, t)                                            # expands 0.30-0.48
    else:
        bu = (1 - (t - 0.48) / 0.52) ** 1.75                             # slow recoil, half gone by 0.65
    return sv, at, vc, bu


def heart_scales(t):
    """Scale of each heart bone along its local (X, Y, Z) axes; Y = the bone axis."""
    sv, at, vc, bu = heart_keys(t)
    s_sv = 1 - 0.07 * sv                                                 # -20 % volume
    s_v = 1 - 0.18 * vc                                                  # -45 %
    return {"b_heart_sv": (s_sv, s_sv, s_sv),
            "b_heart_atrium": (1 - 0.30 * at, 1 - 0.18 * at, 1 - 0.30 * at),   # -60 %, mostly height/width
            "b_heart_ventricle": (s_v, s_v, s_v),
            "b_heart_bulbus": (1 + 0.16 * bu, 1 + 0.02 * bu, 1 + 0.16 * bu)}   # +35 %: radius 1.16, length 1.02


def build_actions(arm, hinge_axes):
    pbs = arm.pose.bones

    def Q(bn, axis, ang):
        R = pbs[bn].bone.matrix_local.to_3x3()
        a = (R.inverted() @ Vector(axis)).normalized()
        return Quaternion(a, ang)

    rad = math.radians
    Z = (0, 0, 1)

    def pect(sfx, abduct, paddle):
        ax, sg = hinge_axes["pect" + sfx]
        side = 1 if sfx == "_l" else -1
        return Q("b_pect" + sfx, Z, side * paddle) @ Q("b_pect" + sfx, ax, sg * abduct)

    def pose_swim(t):
        w = 2 * math.pi * t / 1.0
        q = {}
        for bn, A, ph in (("b_spine1", 2.5, 0.0), ("b_spine2", 4.5, 0.8), ("b_spine3", 7.0, 1.6),
                          ("b_spine4", 12.0, 2.4), ("b_caudal", 18.0, 3.2)):
            q[bn] = Q(bn, Z, rad(A) * math.sin(w - ph))
        q["b_head"] = Q("b_head", Z, rad(2.5) * math.sin(w + 0.6))
        for sfx, ph in (("_l", 0.0), ("_r", math.pi)):
            q["b_pect" + sfx] = pect(sfx, rad(3 + 3 * math.sin(w + ph)), 0.0)
        return q

    # local bone axis of each gill-cover bone that points front-back (used for a slight shortening)
    ap_axis = {}
    for sfx in ("_l", "_r"):
        R = pbs["b_operc" + sfx].bone.matrix_local.to_3x3()
        ap_axis[sfx] = 0 if abs(R.col[0].x) > abs(R.col[2].x) else 2

    def op_scale(sfx, f):
        sc = [1.0, 1.0, 1.0]
        sc[ap_axis[sfx]] = 1.0 - OP_SHORTEN * f
        return Vector(sc)

    def pose_breathe(t):
        m = 0.5 + 0.5 * math.cos(math.pi * t)     # mouth: open at t=0 s, closed at t=1 s (period 2 s)
        q = {"b_jaw": Q("b_jaw", (0, 1, 0), rad(JAW_OPEN_DEG) * m)}
        sc = {}
        for sfx in ("_l", "_r"):
            ax, sg = hinge_axes["op" + sfx]
            q["b_operc" + sfx] = Q("b_operc" + sfx, ax, sg * rad(OP_OPEN_DEG) * (1 - m))   # open at t=1 s
            sc["b_operc" + sfx] = op_scale(sfx, 1 - m)
            q["b_operc_half" + sfx] = Q("b_operc_half" + sfx, ax, sg * rad(OP_OPEN_DEG) * 0.5 * (1 - m))
            sc["b_operc_half" + sfx] = op_scale(sfx, 0.5 * (1 - m))
        return q, sc

    def pose_hover(t):
        w = 2 * math.pi * t / 1.5
        q = {}
        for sfx, ph in (("_l", 0.0), ("_r", math.pi)):
            ab = rad(10 + 34 * (0.5 - 0.5 * math.cos(w + ph)))
            pad = rad(14) * math.sin(w + ph)
            q["b_pect" + sfx] = pect(sfx, ab, pad)
            ax, sg = hinge_axes["pelv" + sfx]
            q["b_pelv" + sfx] = Q("b_pelv" + sfx, ax, sg * rad(4 + 4 * math.sin(w + ph + 1.0)))
        q["b_caudal"] = Q("b_caudal", Z, rad(2.0) * math.sin(w))
        q["b_spine4"] = Q("b_spine4", Z, rad(0.8) * math.sin(w - 0.7))
        return q

    adata = arm.animation_data_create()
    acts = []
    # swim, breathe and hover key every bone except the heart bones; heartbeat keys only the heart
    # bones (scale), so the web app can play heartbeat together with any of the others.
    for name, T, fn in (("swim", 1.0, pose_swim), ("breathe", 2.0, pose_breathe), ("hover", 1.5, pose_hover),
                        ("heartbeat", 1.0, None)):
        act = bpy.data.actions.new(name)
        act.use_fake_user = True
        adata.action = act
        nf = int(round(T * FPS))
        prev = {}
        for f in range(nf + 1):
            t = (f % nf) / FPS            # last key == first key -> seamless loop
            if fn is None:
                for bn, scl in heart_scales(t).items():
                    pbs[bn].scale = scl
                    pbs[bn].keyframe_insert("scale", frame=f, group=bn)
                continue
            poses = fn(t)
            scales = {}
            if isinstance(poses, tuple):
                poses, scales = poses
            for pb in pbs:
                if pb.name.startswith(HEART_PREFIX) or pb.name.startswith(PHARYNX_PREFIX):
                    continue
                q = poses.get(pb.name, Quaternion((1, 0, 0, 0)))
                if pb.name in prev and prev[pb.name].dot(q) < 0:
                    q = -q
                prev[pb.name] = q
                pb.rotation_quaternion = q
                pb.keyframe_insert("rotation_quaternion", frame=f, group=pb.name)
                if pb.name.startswith("b_operc"):
                    pb.scale = scales.get(pb.name, Vector((1, 1, 1)))
                    pb.keyframe_insert("scale", frame=f, group=pb.name)
        for pb in pbs:
            pb.rotation_quaternion = Quaternion((1, 0, 0, 0))
            pb.scale = (1, 1, 1)
        acts.append(act)
    # feed: keys only the jaw and the pharyngeal-jaw bones (rotation + location), so the web app can
    # play it with swim / heartbeat; it replaces breathe on b_jaw when both are on
    act = bpy.data.actions.new("feed")
    act.use_fake_user = True
    adata.action = act
    nf = int(round(FEED_T * FPS))
    fwd = Vector((1.0, 0.0, 0.0))                           # world +X = towards the snout

    def loc_local(bn, v):
        return pbs[bn].bone.matrix_local.to_3x3().inverted() @ v
    prevq = None
    for f in range(nf + 1):
        t = (f % nf) / FPS
        m, lo, up = feed_keys(t)
        q = Q("b_jaw", (0, 1, 0), rad(FEED_JAW_DEG) * m)
        if prevq is not None and prevq.dot(q) < 0:
            q = -q
        prevq = q
        pbs["b_jaw"].rotation_quaternion = q
        pbs["b_jaw"].location = loc_local("b_jaw", fwd * (FEED_PROTRUDE * m))
        pbs["b_jaw"].keyframe_insert("rotation_quaternion", frame=f, group="b_jaw")
        pbs["b_jaw"].keyframe_insert("location", frame=f, group="b_jaw")
        for bn, d, tilt in (("b_pharyn_lower", lo, 1.0), ("b_pharyn_upper", up, -1.0)):
            pbs[bn].location = loc_local(bn, fwd * d)
            pbs[bn].rotation_quaternion = Q(bn, (0, 1, 0), tilt * rad(4.0) * d / FEED_GRIND)
            pbs[bn].keyframe_insert("location", frame=f, group=bn)
            pbs[bn].keyframe_insert("rotation_quaternion", frame=f, group=bn)
    for pb in pbs:
        pb.rotation_quaternion = Quaternion((1, 0, 0, 0))
        pb.scale = (1, 1, 1)
        pb.location = (0, 0, 0)
    acts.append(act)
    adata.action = None
    for act in acts:
        tr = adata.nla_tracks.new()
        tr.name = act.name
        tr.strips.new(act.name, 0, act)
        tr.mute = True
    for pb in pbs:
        pb.rotation_quaternion = Quaternion((1, 0, 0, 0))
        pb.scale = (1, 1, 1)
    return acts


# ----------------------------------------------------------------------------
# post-export compression (models/tools/compress_glb.mjs, gltf-transform + meshoptimizer)
# ----------------------------------------------------------------------------
def compress(src, dst):
    import shutil, subprocess
    node, npm = shutil.which("node"), shutil.which("npm")
    if node is None or npm is None:
        raise RuntimeError("Node.js (node, npm) is needed for the post-export compression step")
    if not os.path.isdir(os.path.join(TOOLS_DIR, "node_modules", "@gltf-transform")):
        subprocess.run([npm, "ci", "--no-audit", "--no-fund"], cwd=TOOLS_DIR, check=True)
    r = subprocess.run([node, os.path.join(TOOLS_DIR, "compress_glb.mjs"), src, dst], cwd=TOOLS_DIR)
    if r.returncode != 0:
        raise RuntimeError("compress_glb.mjs failed (exit %d)" % r.returncode)
    print("COMPRESSED", dst, os.path.getsize(dst), "bytes")


# ----------------------------------------------------------------------------
# main
# ----------------------------------------------------------------------------
def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.fps = FPS
    sc.frame_start, sc.frame_end = 0, 48

    # textures
    body_col, body_nrm = make_body_texture()
    img_body = save_image("tex_body", body_col, "body_color.jpg", "JPEG", quality=90)
    img_bnrm = save_image("tex_body_normal", body_nrm, "body_normal.jpg", "JPEG", colorspace="Non-Color",
                          quality=92)
    img_dorsal = save_image("tex_fin_dorsal", make_fin_texture(
        1024, 256, 29, 17, "#7D847F", 0.85, "#4F5651", 0.97, spine="#A2A9A3", margin="#2E3330", margin_v=0.90,
        spots="#C4CBC5", spot_rows=(0.22, 0.38, 0.54, 0.70), base="#56634F"), "fin_dorsal.png", "PNG")
    img_anal = save_image("tex_fin_anal", make_fin_texture(
        512, 256, 13, 3, "#7D847F", 0.85, "#535A55", 0.97, spine="#A2A9A3", margin="#3A403C", margin_v=0.93,
        spots="#B4BBB5", spot_rows=(0.30, 0.50, 0.70), base="#C9D0CC"), "fin_anal.png", "PNG")
    img_caudal = save_image("tex_fin_caudal", make_fin_texture(
        512, 256, 24, 0, "#8D948D", 0.80, "#6A716B", 0.95, stripes=[0.22 + 0.09 * k for k in range(9)],
        stripe_fade=(0, 1, 2, 3, 20, 21, 22, 23), base="#8E978F", base_v=0.10,
        unbranched=(0, 1, 2, 3, 20, 21, 22, 23)), "fin_caudal.png", "PNG")
    img_pect = save_image("tex_fin_pectoral", make_fin_texture(
        512, 256, 15, 0, "#C8CCC8", 0.45, "#8E968F", 0.88, base="#B5BCB6", base_v=0.06, unbranched=(0,)),
        "fin_pectoral.png", "PNG")
    img_pelv = save_image("tex_fin_pelvic", make_fin_texture(
        256, 256, 6, 1, "#6A716C", 0.85, "#4A504C", 0.95, spine="#949B95", base="#C9D0CC", base_v=0.06),
        "fin_pelvic.png", "PNG")
    img_eye = save_image("tex_eye", make_eye_texture(), "eye.png", "PNG")
    gill_col, gill_nrm = make_gill_texture()
    img_gill = save_image("tex_gill", gill_col, "gill.png", "PNG")
    img_gnrm = save_image("tex_gill_normal", gill_nrm, "gill_normal.png", "PNG", colorspace="Non-Color")
    img_ll = save_image("tex_lateral_line", make_lateral_texture(), "lateral_line.png", "PNG")

    # materials
    m_body = mat_tex("mat_body", img_body, rough=0.38, normal_img=img_bnrm, normal_strength=0.8)
    m_eye = mat_tex("mat_eye", img_eye, rough=0.12)
    m_gill = mat_tex("mat_gill_filament", img_gill, rough=0.25, normal_img=img_gnrm, normal_strength=0.9, double=True)
    m_ll = mat_tex("mat_lateral_line", img_ll, rough=0.35)
    m_dorsal = mat_tex("mat_fin_dorsal", img_dorsal, alpha=True, rough=0.5, double=True)
    m_anal = mat_tex("mat_fin_anal", img_anal, alpha=True, rough=0.5, double=True)
    m_caudal = mat_tex("mat_fin_caudal", img_caudal, alpha=True, rough=0.5, double=True)
    m_pect = mat_tex("mat_fin_pectoral", img_pect, alpha=True, rough=0.4, double=True)
    m_pelv = mat_tex("mat_fin_pelvic", img_pelv, alpha=True, rough=0.5, double=True)

    # geometry
    objs = {}
    objs["body"] = build_body([m_body, None])
    objs["mouth"] = build_mouth([m_body, None])
    op_st = {}
    for side, sfx in ((1, "_l"), (-1, "_r")):
        objs["eye" + sfx] = build_eye(side, m_eye)
        objs["nostril" + sfx] = build_nostril(side, [m_body, None])
        objs["operculum" + sfx], op_st[sfx] = build_operculum(side, m_body)
        objs["gill" + sfx] = build_gills(side, [m_gill, None])
        objs["lateral_line" + sfx] = build_lateral_line(side, m_ll)
        objs["fin_pectoral" + sfx] = build_pectoral(side, m_pect)
        objs["fin_pelvic" + sfx] = build_pelvic(side, m_pelv)
    objs["fin_dorsal"] = build_dorsal(m_dorsal)
    objs["fin_anal"] = build_anal(m_anal)
    objs["fin_caudal"] = build_caudal(m_caudal)
    objs["vent"] = build_vent([m_body, None])

    # every part gets its own material (textures stay shared) so the web app can tint one part safely
    for ob in list(sc.objects):
        if ob.type == "MESH":
            src = ob.data.materials[0]
            m = src.copy()
            m.name = "mat_" + ob.name
            ob.data.materials[0] = m
    for m in list(bpy.data.materials):
        if m.users == 0:
            bpy.data.materials.remove(m)
    for ob in sc.objects:
        if ob.type == "MESH":
            ob.data.materials[0].name = "mat_" + ob.name

    # rig
    arm = build_armature()
    hinge = {}
    for side, sfx in ((1, "_l"), (-1, "_r")):
        f0, f1 = OP_F.at(0.0), OP_F.at(1.0)
        a0, a1 = surf(f0.x, f0.y, side), surf(f1.x, f1.y, side)
        ax = (a1 - a0).normalized()
        r = OP_R.at(0.5)
        hinge["op" + sfx] = (ax, outward_sign(a0, ax, surf(r.x, r.y, side), side))
        Bt, Bb = pectoral_base(side)
        ax = (Bb - Bt).normalized()
        tipv = max(objs["fin_pectoral" + sfx].data.vertices, key=lambda v: (Bt - v.co).length).co.copy()
        hinge["pect" + sfx] = (ax, outward_sign(Bt, ax, tipv, side))
        Bf, Bk = pelvic_base(side)
        ax = (Bk - Bf).normalized()
        tipv = max(objs["fin_pelvic" + sfx].data.vertices, key=lambda v: (Bf - v.co).length).co.copy()
        hinge["pelv" + sfx] = (ax, outward_sign(Bf, ax, tipv, side))

    skin(objs["body"], arm, by_x)
    for n in ("fin_dorsal", "fin_anal", "fin_caudal", "vent", "lateral_line_l", "lateral_line_r"):
        skin(objs[n], arm, by_x)
    skin(objs["mouth"], arm, rigid("b_jaw"))
    for sfx in ("_l", "_r"):
        for n in ("eye", "nostril", "gill"):
            skin(objs[n + sfx], arm, rigid("b_head"))
        skin(objs["fin_pectoral" + sfx], arm, rigid("b_pect" + sfx))
        skin(objs["fin_pelvic" + sfx], arm, rigid("b_pelv" + sfx))
        st = op_st[sfx]
        bn = "b_operc" + sfx

        def wop(co, i, st=st, bn=bn):
            w = smoothstep(0.0, 0.28, st[i][1])     # upper corner stays attached to the head
            return {bn: w, "b_head": 1 - w}
        skin(objs["operculum" + sfx], arm, wop)

    # internal anatomy (specs/tilapia-internal.md): skeleton, muscle and organ layers
    if HERE not in sys.path:
        sys.path.insert(0, HERE)
    import build_internal
    objs.update(build_internal.build(sys.modules[__name__], objs, arm))

    build_actions(arm, hinge)
    # flow-path empties (specs/tilapia-systems-circ-resp.md section 2), parented to bones
    import int_circ
    int_circ.build_paths(arm)
    # digestive paths (specs/tilapia-systems-digestive.md section 2)
    import int_digest
    int_digest.build_paths(arm)

    # stats
    tris = 0
    for ob in sorted(sc.objects, key=lambda o: o.name):
        if ob.type == "MESH":
            me = ob.data
            me.calc_loop_triangles()
            tris += len(me.loop_triangles)
            print("  %-16s %6d tris" % (ob.name, len(me.loop_triangles)))
    print("TOTAL TRIANGLES", tris)

    # export the raw glb (no Draco), then quantise + meshopt-compress it for the web
    bpy.ops.export_scene.gltf(
        filepath=RAW_GLB_PATH, export_format="GLB", use_selection=False, export_yup=True, export_apply=False,
        export_texcoords=True, export_normals=True, export_attributes=True, export_materials="EXPORT", export_image_format="AUTO",
        export_animations=True, export_animation_mode="ACTIONS", export_force_sampling=True,
        export_optimize_animation_size=False, export_optimize_animation_keep_anim_armature=False,
        export_reset_pose_bones=True, export_skins=True,
        export_morph=False, export_def_bones=False, export_cameras=False, export_lights=False,
        export_draco_mesh_compression_enable=False)
    print("EXPORTED", RAW_GLB_PATH, os.path.getsize(RAW_GLB_PATH), "bytes")
    if "--no-compress" not in sys.argv:
        out = sys.argv[sys.argv.index("--out") + 1] if "--out" in sys.argv else GLB_PATH
        compress(RAW_GLB_PATH, out)

    for img in bpy.data.images:
        if img.source == "FILE" and not img.packed_file:
            img.pack()
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    print("SAVED", BLEND_PATH)


if __name__ == "__main__":
    main()

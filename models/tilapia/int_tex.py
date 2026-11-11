"""Procedural textures for the internal organs (specs/tilapia-internal-detail.md section 2, anatomy reference
"Organ shape detail" D-1 .. D-10).

Every map is painted with numpy on the organ's loft UVs (int_organs.uvn: u along the organ, v around it) and
saved as PNG under models/tilapia/textures/; models/tools/compress_glb.mjs re-encodes them as WebP.  Repeating
detail (secondary lamellae, egg bumps, liver lobules, intestinal rings) is built from periodic noise, so the maps
tile without seams.  Each part keeps its own Principled BSDF material (base colour + normal map, roughness and
metallic factors, constant alpha where the reference asks for a see-through wall).

Called from build_internal.build():  int_tex.apply(T, objs)
"""
import math
import numpy as np

T = None


def hexc(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)])


def mix(a, b, f):
    f = np.asarray(f)[..., None] if np.ndim(f) else f
    return a * (1 - f) + b * f


def ss(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def grid(h, w):
    u = (np.arange(w) + 0.5) / w
    v = (np.arange(h) + 0.5) / h
    return np.meshgrid(u, v)          # U[row, col], V[row, col]; row = v (Blender images: row 0 = bottom)


def fnoise(h, w, sy, sx, seed):
    """Periodic gaussian-filtered noise (std 1); sy, sx = feature size in pixels."""
    rng = np.random.default_rng(seed)
    n = rng.standard_normal((h, w))
    fy = np.fft.fftfreq(h)[:, None]
    fx = np.fft.fftfreq(w)[None, :]
    g = np.exp(-2 * (math.pi ** 2) * ((fy * sy) ** 2 + (fx * sx) ** 2))
    r = np.real(np.fft.ifft2(np.fft.fft2(n) * g))
    return (r - r.mean()) / (r.std() + 1e-9)


def worley(h, w, ny, nx, seed, jitter=0.85):
    """Periodic cellular noise: F1, F2 (in cell units) on an ny x nx jittered grid."""
    rng = np.random.default_rng(seed)
    pts = (rng.random((ny, nx, 2)) - 0.5) * jitter + 0.5
    U, V = grid(h, w)
    cu, cv = U * nx, V * ny
    iu, iv = np.floor(cu).astype(int), np.floor(cv).astype(int)
    F1 = np.full((h, w), 9.0)
    F2 = np.full((h, w), 9.0)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            jy, jx = (iv + dy) % ny, (iu + dx) % nx
            p = pts[jy, jx]
            d = np.hypot(cu - (iu + dx + p[..., 0]), cv - (iv + dy + p[..., 1]))
            F2 = np.where(d < F1, F1, np.minimum(F2, d))
            F1 = np.minimum(F1, d)
    return F1, F2


def ridged(n, width=0.08):
    """Thin lines along the zero set of a noise field (vessel-like networks)."""
    return 1 - ss(0.0, width, np.abs(n))


def normal_map(hgt, k):
    gy = (np.roll(hgt, -1, 0) - np.roll(hgt, 1, 0)) * 0.5
    gx = (np.roll(hgt, -1, 1) - np.roll(hgt, 1, 1)) * 0.5
    n = np.stack([-k * gx, -k * gy, np.ones_like(gx)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return n * 0.5 + 0.5


def wrap_dist(a, b):
    d = np.abs(a - b) % 1.0
    return np.minimum(d, 1 - d)


# ----------------------------------------------------------------------------------------------
# painters: each returns (colour HxWx3, height HxW, normal gain)
# ----------------------------------------------------------------------------------------------
def p_esophagus(h=256, w=256):
    U, V = grid(h, w)
    wob = 0.04 * fnoise(h, w, 30, 60, 1)
    folds = 0.5 + 0.5 * np.cos(2 * math.pi * (8 * V + wob))            # 8 lengthwise folds show through
    hgt = 0.7 * folds ** 2 + 0.15 * fnoise(h, w, 4, 12, 2)
    col = mix(np.broadcast_to(hexc("#D6A9A0"), (h, w, 3)), hexc("#BF8F86"), 0.45 * (1 - folds))
    col = col * (1 + 0.03 * fnoise(h, w, 10, 10, 3))[..., None]
    return col, hgt, 6.0


def p_stomach(h=512, w=512):
    U, V = grid(h, w)
    fund = ss(0.30, 0.45, U) * (1 - ss(0.66, 0.80, U))                 # fundus region along the U
    wob = 0.025 * fnoise(h, w, 40, 80, 11)
    rugae = 0.5 + 0.5 * np.cos(2 * math.pi * (10 * V + wob))           # 10 lengthwise gastric folds
    n1 = fnoise(h, w, 18, 6, 12)                                        # vessels run around the wall
    n2 = fnoise(h, w, 7, 3, 13)
    vess = np.maximum(ridged(n1, 0.07), 0.6 * ridged(n2, 0.06) * ss(-0.3, 0.6, n1))
    vess *= ss(-0.2, 0.8, fnoise(h, w, 60, 60, 14))                     # branching, uneven tree
    col = np.broadcast_to(hexc("#D8B6A6"), (h, w, 3)).copy()
    col = mix(col, hexc("#C9A08E"), 0.35 * (1 - rugae) * (0.4 + 0.6 * fund))
    col = mix(col, hexc("#B56A6A"), 0.5 * vess)
    pyl = np.exp(-((U - 0.955) / 0.02) ** 2)                            # muscular pyloric ring: firmer, paler
    col = mix(col, hexc("#E2C3B4"), 0.5 * pyl)
    col = col * (1 + 0.025 * fnoise(h, w, 12, 12, 15))[..., None]
    hgt = 0.6 * rugae * (0.3 + 0.7 * fund) + 0.35 * vess + 0.08 * fnoise(h, w, 5, 5, 16)
    return col, hgt, 5.0


def p_intestine(h=256, w=256):
    """One tile = 0.06 TL of gut (u) x the circumference (v)."""
    U, V = grid(h, w)
    rings = 0.5 + 0.5 * np.cos(2 * math.pi * 15 * U)                    # peristaltic rings every 0.004
    vs = np.zeros((h, w))
    for k in range(5):                                                  # mesenteric vessels every 0.012
        uc = (k + 0.5) / 5 + 0.012 * np.sin(2 * math.pi * (V * 2 + 0.3 * k))
        vs = np.maximum(vs, 1 - ss(0.003, 0.010, wrap_dist(U, uc)))
    br = ridged(fnoise(h, w, 8, 4, 21), 0.05) * ss(0.2, 1.0, fnoise(h, w, 30, 30, 22))
    vess = np.maximum(vs * (0.6 + 0.4 * ss(-1, 1, fnoise(h, w, 20, 5, 23))), 0.5 * br)
    content = ss(-0.2, 1.2, fnoise(h, w, 40, 25, 24))
    col = np.broadcast_to(hexc("#D9C2A8"), (h, w, 3)).copy()
    col = mix(col, hexc("#A8A070"), 0.35 * content)                     # plant food showing through
    col = mix(col, hexc("#C7AE94"), 0.25 * (1 - rings))
    col = mix(col, hexc("#B0645A"), 0.55 * vess)
    hgt = 0.25 * rings + 0.5 * vess + 0.05 * fnoise(h, w, 4, 4, 25)
    return col, hgt, 4.0


def p_liver(h=512, w=512):
    F1, F2 = worley(h, w, 40, 40, 31)
    border = (1 - ss(0.0, 0.12, F2 - F1)) * 0.6
    blot = fnoise(h, w, 40, 40, 32)
    port = ridged(fnoise(h, w, 30, 30, 33), 0.05) * ss(0.0, 1.0, fnoise(h, w, 80, 80, 34))
    U, V = grid(h, w)
    edge = ss(0.80, 1.0, U)                                             # thin free edge slightly lighter
    col = np.broadcast_to(hexc("#8A4B3A"), (h, w, 3)).copy()
    col = mix(col, hexc("#7A3E30"), 0.55 * border + 0.15 * ss(-1, 2, blot))
    col = mix(col, hexc("#5E2C24"), 0.45 * port)
    col = mix(col, hexc("#A0614D"), 0.35 * edge)
    hgt = -0.25 * border + 0.15 * fnoise(h, w, 20, 20, 35) - 0.1 * port
    return col, hgt, 2.0


def p_gallbladder(h=128, w=128):
    U, V = grid(h, w)
    bile = ss(-1, 1.5, fnoise(h, w, 20, 20, 41))
    vess = ridged(fnoise(h, w, 16, 6, 42), 0.05) * ss(0.3, 1.0, fnoise(h, w, 40, 40, 43))
    col = mix(np.broadcast_to(hexc("#3E7A3A"), (h, w, 3)), hexc("#2A5A2A"), 0.5 * bile)
    col = mix(col, hexc("#7A4A3A"), 0.45 * vess)
    return col, 0.4 * vess, 2.0


def p_sinus(h=256, w=256):
    U, V = grid(h, w)
    wr = fnoise(h, w, 3, 9, 51)
    streak = ss(0.3, 1.2, fnoise(h, w, 30, 3, 52))                      # veins running into the horns (along u)
    col = np.broadcast_to(hexc("#5A2A3C"), (h, w, 3)).copy()
    col = mix(col, hexc("#3E1828"), 0.55 * streak)
    col = col * (1 + 0.05 * wr)[..., None]
    return col, 0.35 * wr + 0.3 * streak, 3.0


def p_atrium(h=256, w=256):
    F1, F2 = worley(h, w, 24, 24, 61, 0.95)
    warp = 0.5 + 0.5 * ss(-1, 1, fnoise(h, w, 25, 25, 64))
    net = (1 - ss(0.0, 0.05, F2 - F1)) * warp                          # pectinate trabeculae: a loose raised web
    blot = ss(-0.3, 1.5, fnoise(h, w, 30, 30, 62))
    col = np.broadcast_to(hexc("#7A2236"), (h, w, 3)).copy()
    col = mix(col, hexc("#5E1A2B"), 0.65 * blot)
    col = mix(col, hexc("#93334A"), 0.35 * net)
    return col, 0.6 * net + 0.1 * fnoise(h, w, 6, 6, 63), 3.0


def p_ventricle(h=256, w=256):
    m = fnoise(h, w, 18, 18, 71)
    col = mix(np.broadcast_to(hexc("#8E2430"), (h, w, 3)), hexc("#7C1E29"), 0.3 * ss(-1, 2, m))
    return col, 0.15 * fnoise(h, w, 8, 8, 72), 2.0


def p_bulbus(h=256, w=256):
    U, V = grid(h, w)
    st = 0.5 + 0.5 * np.cos(2 * math.pi * (36 * V + 0.15 * fnoise(h, w, 40, 10, 81)))   # elastic fibre bundles
    col = mix(np.broadcast_to(hexc("#E6C5C0"), (h, w, 3)), hexc("#F2DCD8"), 0.5 * st)
    ring = np.exp(-((U - 0.09) / 0.03) ** 2)
    col = mix(col, hexc("#D3A9A3"), 0.4 * ring)
    return col, 0.4 * st, 2.5


def p_brain(h=256, w=512):
    U, V = grid(h, w)
    vess = ridged(fnoise(h, w, 14, 14, 91), 0.05) * ss(0.0, 1.0, fnoise(h, w, 40, 40, 92))
    dimp = fnoise(h, w, 10, 10, 93)
    col = np.where((U < 0.5)[..., None], hexc("#E9D2C4"), hexc("#DCC6BA"))
    col = mix(col, hexc("#C99A92"), 0.35 * vess)
    col = col * (1 + 0.02 * dimp)[..., None]
    return col, 0.08 * vess + 0.10 * dimp, 2.0


def p_kidney(h=256, w=512):
    U, V = grid(h, w)
    F1, F2 = worley(h, w, 24, 64, 101)
    gran = 1 - ss(0.0, 0.5, F1)                                         # spongy nephron tissue
    head = U > 0.75
    ed = np.minimum(np.minimum(wrap_dist(V, 0.0), wrap_dist(V, 0.5)), 1.0)
    streak = (1 - ss(0.02, 0.07, ed)) * (~head)                         # posterior cardinal veins along the edges
    col = np.where(head[..., None], hexc("#5E2028"), hexc("#6B2424"))
    col = mix(col, hexc("#4E1A28"), 0.35 * (1 - gran) + 0.6 * streak)
    return col, 0.6 * gran + 0.2 * streak, 4.0


def p_swim_bladder(h=256, w=512):
    U, V = grid(h, w)
    x = 0.2755 + U * (0.5545 - 0.2755)                                  # u ~ x along the bladder
    vess = ridged(fnoise(h, w, 22, 22, 111), 0.035) * ss(0.4, 1.2, fnoise(h, w, 60, 60, 112))
    col = np.broadcast_to(hexc("#E4E7E6"), (h, w, 3)).copy()
    col = col * (1 + 0.025 * fnoise(h, w, 30, 30, 113))[..., None]
    col = mix(col, hexc("#C8A3A6"), 0.45 * vess)
    # gas gland with its rete mirabile: lower front wall (v ~ 0 = bottom), x 0.29-0.33
    dv = wrap_dist(V, 0.0)
    gg = np.exp(-(((x - 0.310) / 0.016) ** 4 + (dv / 0.075) ** 4))
    rete = 0.5 + 0.5 * np.cos(2 * math.pi * (70 * V + 2.0 * fnoise(h, w, 20, 40, 114) * 0.05))
    spong = fnoise(h, w, 2.5, 2.5, 115)
    col = mix(col, mix(np.broadcast_to(hexc("#B8323E"), (h, w, 3)), hexc("#7E1C26"), 0.5 * rete), 0.9 * gg)
    # oval: upper rear wall (v ~ 0.5 = top), x 0.48-0.52
    ov = np.exp(-(((x - 0.500) / 0.010) ** 2 + ((V - 0.5) / 0.035) ** 2))
    ovr = np.exp(-((np.sqrt(((x - 0.500) / 0.010) ** 2 + ((V - 0.5) / 0.035) ** 2) - 1.3) / 0.25) ** 2)
    col = mix(col, hexc("#C98A90"), 0.6 * ov * (0.5 + 0.5 * ridged(fnoise(h, w, 3, 3, 116), 0.3)))
    col = mix(col, hexc("#9A6A70"), 0.6 * ovr)
    hgt = 0.25 * vess + gg * (0.8 + 0.25 * spong + 0.2 * rete) + 0.15 * ov
    return col, hgt, 3.0


def p_spleen(h=128, w=128):
    F1, F2 = worley(h, w, 18, 18, 121)
    dots = 1 - ss(0.08, 0.16, F1)                                       # melano-macrophage centres
    col = mix(np.broadcast_to(hexc("#4E1525"), (h, w, 3)), hexc("#2E0C16"), 0.8 * dots)
    col = col * (1 + 0.04 * fnoise(h, w, 12, 12, 122))[..., None]
    return col, 0.1 * fnoise(h, w, 5, 5, 123) - 0.1 * dots, 2.0


def p_gonad(h=192, w=512):
    """Ovary: packed yolky eggs (18 along x 7 around), lengthwise vessels."""
    U, V = grid(h, w)
    F1, F2 = worley(h, w, 7, 18, 131, 0.55)
    egg = np.sqrt(np.clip(1 - (F1 / 0.55) ** 2, 0, 1))
    vs = np.zeros((h, w))
    for k, v0 in enumerate((0.12, 0.45, 0.78)):
        vc = v0 + 0.02 * np.sin(2 * math.pi * (U * 3 + 0.4 * k))
        vs = np.maximum(vs, 1 - ss(0.004, 0.012, wrap_dist(V, vc)))
    br = ridged(fnoise(h, w, 6, 10, 132), 0.05) * ss(0.4, 1.2, fnoise(h, w, 20, 40, 133))
    vess = np.maximum(vs, 0.6 * br)
    col = mix(np.broadcast_to(hexc("#E3A23A"), (h, w, 3)), hexc("#F0BE5C"), egg)
    col = mix(col, hexc("#FBDA8C"), 0.35 * egg ** 6)
    col = mix(col, hexc("#B5473A"), 0.6 * vess)
    return col, 1.0 * egg + 0.2 * vess, 4.0


def p_urinary(h=128, w=128):
    vess = ridged(fnoise(h, w, 14, 6, 141), 0.05) * ss(0.3, 1.0, fnoise(h, w, 40, 40, 142))
    col = mix(np.broadcast_to(hexc("#EADFB8"), (h, w, 3)), hexc("#C98C7A"), 0.5 * vess)
    return col, 0.3 * vess, 2.0


def p_bone(h=256, w=256):
    """Matte ivory bone (D-8): faint lengthwise ridges and pitting, slightly darker sutures/cup rims."""
    U, V = grid(h, w)
    ridges = 0.5 + 0.5 * np.cos(2 * math.pi * (4 * V + 0.1 * fnoise(h, w, 30, 30, 151)))
    F1, F2 = worley(h, w, 20, 20, 152)
    pits = 1 - ss(0.05, 0.18, F1)
    sut = ridged(fnoise(h, w, 40, 40, 153), 0.03)
    col = np.broadcast_to(hexc("#EDE3CC"), (h, w, 3)).copy()
    col = col * (1 + 0.035 * fnoise(h, w, 16, 16, 154))[..., None]
    col = mix(col, hexc("#C9BB98"), 0.5 * sut + 0.15 * pits)
    return col, 0.3 * ridges - 0.25 * pits - 0.3 * sut, 2.5


def p_pharyngeal(h=256, w=256):
    """Pharyngeal jaws: bone with a dense pad of fine teeth (tiny cones)."""
    F1, F2 = worley(h, w, 40, 40, 161, 0.5)
    cone = np.clip(1 - F1 / 0.45, 0, 1) ** 1.5
    col = mix(np.broadcast_to(hexc("#E8DDC2"), (h, w, 3)), hexc("#F6F0E2"), 0.6 * cone)
    col = mix(col, hexc("#B9AA86"), 0.4 * (1 - ss(0.0, 0.3, cone)))
    return col, cone, 4.0


# ----------------------------------------------------------------------------------------------
# part -> (painter, roughness, metallic, alpha, normal strength)
# ----------------------------------------------------------------------------------------------
PARTS = {
    "esophagus": (p_esophagus, 0.40, 0.0, None, 0.35),
    "stomach": (p_stomach, 0.35, 0.0, None, 0.6),
    "intestine": (p_intestine, 0.35, 0.0, None, 0.4),
    "liver": (p_liver, 0.22, 0.0, None, 0.3),
    "gallbladder": (p_gallbladder, 0.15, 0.0, 0.68, 0.3),
    "sinus_venosus": (p_sinus, 0.35, 0.0, 0.92, 0.3),
    "atrium": (p_atrium, 0.30, 0.0, 0.85, 0.35),
    "ventricle": (p_ventricle, 0.45, 0.0, None, 0.25),
    "bulbus_arteriosus": (p_bulbus, 0.25, 0.0, None, 0.3),
    "brain": (p_brain, 0.35, 0.0, None, 0.3),
    "kidney": (p_kidney, 0.50, 0.0, None, 0.6),
    "swim_bladder": (p_swim_bladder, 0.20, 0.40, None, 0.5),
    "spleen": (p_spleen, 0.25, 0.0, None, 0.3),
    "gonad_l": (p_gonad, 0.35, 0.0, None, 0.8),
    "gonad_r": (p_gonad, 0.35, 0.0, None, 0.8),
    "urinary_bladder": (p_urinary, 0.20, 0.0, 0.6, 0.3),
    "skull": (p_bone, 0.60, 0.0, None, 0.4),
    "vertebral_column": (p_bone, 0.60, 0.0, None, 0.4),
    "ribs_l": (p_bone, 0.55, 0.0, None, 0.3),
    "ribs_r": (p_bone, 0.55, 0.0, None, 0.3),
    "pectoral_girdle_l": (p_bone, 0.60, 0.0, None, 0.4),
    "pectoral_girdle_r": (p_bone, 0.60, 0.0, None, 0.4),
    "pelvic_girdle": (p_bone, 0.60, 0.0, None, 0.4),
    "fin_supports": (p_bone, 0.60, 0.0, None, 0.3),
    "pharyngeal_jaws": (p_pharyngeal, 0.55, 0.0, None, 0.7),
}
SHARED = {"gonad_r": "gonad_l", "vertebral_column": "skull", "ribs_l": "skull", "ribs_r": "skull",
          "pectoral_girdle_l": "skull", "pectoral_girdle_r": "skull", "pelvic_girdle": "skull", "fin_supports": "skull"}
UV_TILE = {"skull": 25.0, "vertebral_column": 25.0, "ribs_l": 25.0, "ribs_r": 25.0, "pectoral_girdle_l": 25.0,
           "pectoral_girdle_r": 25.0, "pelvic_girdle": 25.0, "fin_supports": 25.0, "pharyngeal_jaws": 40.0}


def make_material(name, col_img, nrm_img, rough, metal, alpha, nstr):
    m = T.mat_tex(name, col_img, rough=rough, normal_img=nrm_img, normal_strength=nstr)
    b = m.node_tree.nodes.get("Principled BSDF")
    b.inputs["Metallic"].default_value = metal
    if alpha is not None:
        b.inputs["Alpha"].default_value = alpha
        try:
            m.surface_render_method = "BLENDED"
        except Exception:
            pass
    return m


def apply(mod, objs):
    global T
    T = mod
    imgs = {}
    for part, (fn, rough, metal, alpha, nstr) in PARTS.items():
        if part not in objs:
            continue
        key = SHARED.get(part, part)
        if key not in imgs:
            col, hgt, k = fn()
            base = key.replace("_l", "") if key.startswith("gonad") else ("bone" if key == "skull" else key)
            ci = T.save_image("tex_%s" % base, np.clip(col, 0, 1), "organ_%s.png" % base, "PNG")
            ni = T.save_image("tex_%s_normal" % base, normal_map(hgt, k), "organ_%s_normal.png" % base, "PNG",
                              colorspace="Non-Color")
            imgs[key] = (ci, ni, col.reshape(-1, 3).mean(0))
        ci, ni, mean = imgs[key]
        ob = objs[part]
        if part in UV_TILE and ob.data.uv_layers:                    # raw loft UVs (u in TL): tile them
            uvl = ob.data.uv_layers[0]
            a = np.zeros(2 * len(uvl.data))
            uvl.data.foreach_get("uv", a)
            a[0::2] *= UV_TILE[part]
            uvl.data.foreach_set("uv", a)
        old = ob.data.materials[0]
        m = make_material("tmp_" + part, ci, ni, rough, metal, alpha, nstr)
        m.diffuse_color = T.lin("#%02X%02X%02X" % tuple(int(c * 255) for c in mean))
        ob.data.materials[0] = m
        nm = old.name
        if old.users == 0:
            import bpy
            bpy.data.materials.remove(old)
        m.name = nm
    print("  textures: %d organ maps (colour + normal)" % (2 * len(imgs)))

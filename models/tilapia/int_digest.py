"""Digestive-system detail of the Nile tilapia (specs/tilapia-systems-digestive.md), prototype.

Called from build_internal.build() after int_circ.build():
  - gill_rakers_l / gill_rakers_r (layer skeleton): short pale points on the inner (pharyngeal) side of
    the four built gill arches, rigid to b_head (anatomy reference section 3: 27-33 rakers on arch 1;
    simplified to 11 per arch).
  - bile_duct (layer organ): thin tube from the gallbladder to the start of the intestine by the pylorus.
  - vertex attribute _GUT_T (0..1 along the gut centre line) on esophagus, stomach and intestine, for the
    web app's peristalsis wave (exported with export_attributes=True; three.js names it `_gut_t`).
(pharyngeal_jaws is built in int_skeleton.build_pharyngeal_jaws, before the buccal cavity is clipped.)

Called from build_tilapia.main() after int_circ.build_paths():
  - build_paths(arm): empties path_food_main_NNN and path_bile_NN on the real centre lines (mouth ->
    buccal cavity -> between the pharyngeal jaws -> esophagus -> stomach U -> pylorus -> every intestine
    loop in order -> vent; gallbladder -> bile_duct -> intestine start), spacing <= 0.0175 TL.
"""
import bpy, math
from mathutils import Vector as V, Matrix
from mathutils.kdtree import KDTree
import build_internal as B
from build_internal import X, Mesh, tube, catmull, resample

T = None

NEW = ["gill_rakers_l", "gill_rakers_r", "bile_duct"]
GILL_REGION = {"gill_rakers_l", "gill_rakers_r"}       # tested against the skin envelope (gill chamber)
COLORS = {"gill_rakers_l": "#F0E6D2", "gill_rakers_r": "#F0E6D2", "bile_duct": "#4F8A3C"}
SPACING = 0.0175
# parts along each path in order (check_anim.py order check); "pharyngeal_jaws": food passes between
# the plates, so check_anim allows PART_TOL there
PATH_PARTS = {
    "food_main": ["mouth", "buccal_cavity", "pharyngeal_jaws", "esophagus", "stomach", "intestine", "vent"],
    "bile": ["gallbladder", "bile_duct", "intestine"],
}


def Q(x, y, Y=0.0):
    return V((X(x), Y, y))


def esophagus_line():
    return catmull([Q(0.2105, -0.0010), Q(0.2370, -0.0020), Q(0.2620, -0.0045)], 0.002)


def stomach_line():
    import int_organs as O
    return catmull(O.STOMACH, 0.002)


def intestine_line():
    import int_organs as O
    return O.intestine_path()


def arclen(line):
    s = [0.0]
    for a, b in zip(line, line[1:]):
        s.append(s[-1] + (b - a).length)
    return s


def mat_for(n):
    m = B.mat_solid("mat_" + n, COLORS[n], rough=0.5)
    return m


# ----------------------------------------------------------------------------------------------
def build_rakers(side, sfx):
    import int_circ as C
    M = Mesh()
    mid_t = []
    for k in range(4):
        pts = C.arch_pts(k, side, t0=0.20, t1=0.86, n=11)
        for p in pts:
            inward = V((0.0, -p.y, 0.0)).normalized()             # towards the pharynx (medial) ...
            fwd = V((1.0, 0.0, 0.0))
            d = (inward + fwd * 0.45).normalized()                 # ... and a little forward
            a = p + fwd * 0.0018                                   # on the front (inner) face of the bar,
            b = a + d * 0.0040                                     # clear of the efferent artery behind it
            M.add(tube([a, a.lerp(b, 0.5), b], lambda f: 0.00065 * (1 - 0.75 * f), nside=4, tips=True))
    ob = M.obj("gill_rakers" + sfx, mat_for("gill_rakers" + sfx))
    return ob


BILE_CTRL = [(0.3080, -0.0420, -0.0190), (0.3040, -0.0375, -0.0140), (0.2990, -0.0340, -0.0090)]


def bile_line():
    gut = intestine_line()
    end = gut[2]                                                   # just past the intestine's first ring
    pts = [Q(x, y, Y) for x, y, Y in BILE_CTRL] + [end]
    return catmull(pts, 0.0015)


def build_bile_duct():
    M = Mesh()
    M.add(tube(resample(bile_line(), 0.002), 0.0010, nside=6, tips=True))
    return M.obj("bile_duct", mat_for("bile_duct"))


# ----------------------------------------------------------------------------------------------
def gut_segments():
    """[(part, line, s_offset)] with the arc length running on through the junction gaps."""
    segs = []
    off = 0.0
    prev = None
    for part, line in (("esophagus", esophagus_line()), ("stomach", stomach_line()), ("intestine", intestine_line())):
        if prev is not None:
            off += (line[0] - prev).length
        segs.append((part, line, off))
        off += arclen(line)[-1]
        prev = line[-1]
    return segs, off


def add_gut_t(objs):
    segs, total = gut_segments()
    for part, line, off in segs:
        me = objs[part].data
        s = arclen(line)
        kd = KDTree(len(line))
        for i, p in enumerate(line):
            kd.insert(p, i)
        kd.balance()
        vals = []
        for v in me.vertices:
            co, i, d = kd.find(v.co)
            vals.append(min(1.0, max(0.0, (off + s[i]) / total)))
        if "_GUT_T" in me.attributes:
            me.attributes.remove(me.attributes["_GUT_T"])
        at = me.attributes.new("_GUT_T", "FLOAT", "POINT")
        at.data.foreach_set("value", vals)
        print("  digest: _GUT_T on %-10s %.3f .. %.3f" % (part, min(vals), max(vals)))
    print("  digest: gut centre line %.2f TL (esophagus + stomach + intestine)" % total)


def build(mod, allobjs, arm):
    global T
    T = mod
    print("\n=== digestive parts (specs/tilapia-systems-digestive.md section 1) ===")
    import int_circ as C
    for sfx in ("_l", "_r"):
        C.allow("gill_rakers" + sfx, "gill_arches" + sfx)          # rakers sit on the arch bars
        C.allow("gill_rakers" + sfx, "buccal_cavity")               # and point into the pharynx
    new = {}
    for side, sfx in ((1, "_l"), (-1, "_r")):
        new["gill_rakers" + sfx] = build_rakers(side, sfx)
    new["bile_duct"] = build_bile_duct()
    for n, ob in new.items():
        B.LAYER[n] = "skeleton" if n.startswith("gill_rakers") else "organ"
        ob["layer"] = B.LAYER[n]
        B.ob_tags[n] = [None] * len(ob.data.vertices)
        if n.startswith("gill_rakers"):
            T.skin(ob, arm, lambda co, i: {"b_head": 1.0})
        else:
            T.skin(ob, arm, lambda co, i: T.chain_weights(0.5 - co.x))
    add_gut_t(allobjs)
    return new


def run_checks(allobjs):
    import int_circ as C
    print("\n=== digestive checks ===")
    env = C.envelope_bvh(allobjs["body"])
    bv = {n: B.bvh_of(ob) for n, ob in allobjs.items() if ob.type == "MESH" and n != "fin_rays"}
    problems = 0
    for n in NEW + ["pharyngeal_jaws"]:
        ob = allobjs[n]
        outside, worst = 0, 1.0
        for v in ob.data.vertices:
            loc, nrm, idx, d = env.find_nearest(v.co)
            if (v.co - loc).dot(nrm) > 0 and not B.inside_parity(env, v.co):
                outside += 1
                d = -d
            worst = min(worst, d)
        problems += outside > 0
        print("  [%s] skin   %-18s outside=%d min_depth=%.4f" % ("OK " if not outside else "BAD", n, outside, worst))
        hits = []
        for m in bv:
            if m in (n, "body") or m.startswith("fin_"):
                continue
            k = len(bv[n].overlap(bv[m]))
            if k:
                hits.append("%s(%d)" % (m, k))
        print("         touches: %s" % (", ".join(hits) or "-"))
        k = B.nonmanifold(ob)
        if k:
            problems += 1
            print("  [BAD] %s non-manifold edges: %d" % (n, k))
    print("=== %d digestive problem(s) ===\n" % problems)
    return problems


# ----------------------------------------------------------------------------------------------
FRONT = [(0.0040, -0.0100, "mouth"), (0.0150, -0.0090, "mouth"), (0.0300, -0.0090, "buccal_cavity"),
         (0.0450, -0.0080, "buccal_cavity"), (0.0620, -0.0110, "buccal_cavity"), (0.0800, -0.0210, "buccal_cavity"), (0.1000, -0.0220, "buccal_cavity"),
         (0.1200, -0.0215, "buccal_cavity"), (0.1400, -0.0205, "buccal_cavity"), (0.1600, -0.0195, "buccal_cavity"),
         (0.1750, -0.0190, "buccal_cavity"), (0.1880, -0.0190, "pharyngeal_jaws"),
         (0.1980, -0.0175, "pharyngeal_jaws"), (0.2060, -0.0120, "pharyngeal_jaws")]


def run(line, ds=SPACING):
    """Even resampling with every step <= ds (build_internal.resample can step up to 2 ds)."""
    if len(line) < 2:
        return list(line)
    s = arclen(line)
    n = max(2, int(math.ceil(s[-1] / ds)) + 1)
    return resample(line, s[-1] / (n - 1) * 0.999)


def densify(pts, ds=SPACING):
    """Insert straight-line points where two consecutive (point, part) entries are more than ds apart;
    an inserted point takes the part of the nearer neighbour."""
    out = [pts[0]]
    for q in pts[1:]:
        a = out[-1]
        g = (q[0] - a[0]).length
        k = int(math.ceil(g / ds))
        for j in range(1, k):
            f = j / k
            out.append((a[0].lerp(q[0], f), a[1] if f < 0.5 else q[1]))
        out.append(q)
    return out


def food_points():
    out = []
    for i, (x, y, part) in enumerate(FRONT):
        out.append((Q(x, y), part))
    eso = esophagus_line()
    s = arclen(eso)
    eso = [p for p, si in zip(eso, s) if 0.0015 <= si <= s[-1] - 0.0010]
    out += [(p, "esophagus") for p in run(eso)]
    st = stomach_line()
    s = arclen(st)
    st = [p for p, si in zip(st, s) if 0.0010 <= si <= s[-1] - 0.0010]
    out += [(p, "stomach") for p in run(st)]
    gut = intestine_line()
    # the rectum and the anal canal run through the belly wall to the vent: every point up to the anus
    # lies in the intestine, the last one in the vent pit
    s = arclen(gut)
    gut = [p for p, si in zip(gut, s) if 0.0010 <= si <= s[-1] - 0.0012]
    out += [(p, "intestine") for p in run(gut)]
    vz = T.YL(0.575)
    end = Q(0.5730, vz + 0.0015)
    out.append((end, "vent"))
    return densify(out)


def bile_points():
    line = bile_line()
    gb = Q(0.311, -0.0460, -0.022)
    out = [(gb, "gallbladder")]
    out += [(p, "bile_duct") for p in run(line[1:-2], 0.006)]
    out.append((line[-1], "intestine"))
    return densify(out)


def build_paths(arm):
    global T
    if T is None:
        import build_tilapia
        T = build_tilapia
    import int_circ as C
    for pb in arm.pose.bones:
        pb.rotation_quaternion = (1, 0, 0, 0)
        pb.scale = (1, 1, 1)
        pb.location = (0, 0, 0)
    arm.animation_data.action = None
    bpy.context.scene.frame_set(0)
    bpy.context.view_layer.update()
    print("\n=== digestive flow paths ===")
    for pid, pts, fmt in (("food_main", food_points(), "path_%s_%03d"), ("bile", bile_points(), "path_%s_%02d")):
        for i, (p, part) in enumerate(pts):
            if part == "mouth":
                bn = "b_jaw"
            elif part in ("buccal_cavity", "pharyngeal_jaws"):
                bn = "b_head"
            else:
                bn = C.dominant_bone(0.5 - p.x)
            ob = bpy.data.objects.new(fmt % (pid, i), None)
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
            if part == "vent":
                ob["transit"] = 1           # the anal opening: the vent part is an open skin patch
        gaps = [(b[0] - a[0]).length for a, b in zip(pts, pts[1:])]
        L = sum(gaps)
        for i, g in enumerate(gaps):
            if g > 0.02:
                print("  [BAD gap] path_%s %d (%s) -> %d (%s) %.4f at x %.3f" % (pid, i, pts[i][1], i + 1, pts[i + 1][1], g,
                                                                          0.5 - pts[i][0].x))
        print("  path_%-12s %3d empties, length %.3f TL, max gap %.4f TL%s" % (
            pid, len(pts), L, max(gaps), "  [BAD > 0.02]" if max(gaps) > 0.02 else ""))
    bpy.context.view_layer.update()

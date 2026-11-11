"""Animated containment test (QA N-9, specs/tilapia-systems-circ-resp.md section 6): every vertex of every
internal part stays inside the skinned skin surface at every sampled frame of swim, breathe, hover and
heartbeat, and of heartbeat played together with each of the other three (fin_rays excluded: they lie in
the fins).

  "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" --background --factory-startup \
      --python models/tilapia/check_anim.py [-- --step N]

Opens models/tilapia/tilapia.blend, plays each action through the armature, evaluates the deformed meshes
and tests each vertex against the deformed body (nearest-face side, confirmed by ray parity).
Parts in the gill chamber (gill arches, branchial arteries, opercular cavities) are tested against the
outer skin envelope (the body with the gill-chamber pocket under the cover filled in, skinned the same
way).  The outer wall of each opercular cavity moves with the gill cover: those vertices are instead
required not to cross the deformed operculum.
During heartbeat, the heart chambers must also not cut into any neighbour (contacts the anatomy reference
allows, e.g. the ventral aorta leaving the bulbus, are listed in int_circ.ALLOWED).
Prints, per action, the number of vertices outside and the smallest depth inside the skin per part.
Path containment (QA S-2, S-7): every flow-path empty path_<id>_<NN> must lie inside the part its
"sits_in" property names (the "sits in" column of the anatomy reference C-3; sided parts take the path's
side, unsided paths use the left vessels), within PATH_TOL, at rest and at sampled frames of swim and
breathe.  "Inside" = inside the evaluated (deformed) mesh by nearest-face side or ray parity, or within the
tolerance of its surface.  Water points marked outside_front / outside_slit must be outside the skin
envelope and the operculum.  Connector points the reference marks with "-" (property "transit": the
capillary turn in the tail, the vein through the skull wall) need only lie within TRANSIT_TOL of their own
part, of the part of the empty before or after them, or of the skull (C-3: particles may cross bone there).
An empty in a vessel (or the intestine) must also not lie inside another vessel of its own path (deeper than
EXCL_DEPTH); junctions with a chamber or organ (bulbus -> ventral aorta, liver -> hepatic vein) and the
contacts int_circ.ALLOWED lists (the portal vein starting inside the intestine) are allowed; the dorsal aorta
and the cardinal veins are not.  The parts along each path must also come in the
reference order, each once (this catches a leg that zig-zags between two vessels).  Consecutive empties of
any path must be at least MIN_GAP apart at every sampled pose (QA C-1: near-coincident empties make the
web's Hermite curve loop).  Each violation is listed.  Pass `-- --paths-only` to run only this check.
Exits with code 1 if any vertex is outside at any frame, a heart chamber cuts a neighbour, or a path empty
is outside its part.
"""
import bpy, os, re, sys, math
from mathutils import Vector
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
STEP = int(argv[argv.index("--step") + 1]) if "--step" in argv else 2
bpy.ops.wm.open_mainfile(filepath=os.path.join(HERE, "tilapia.blend"))
sys.path.insert(0, HERE)
import build_internal as B   # noqa: E402  (lists only; build() is not called)
import build_tilapia as T    # noqa: E402  (analytic skin; main() is not called)
import int_circ as C         # noqa: E402
import int_digest as D       # noqa: E402

sc = bpy.context.scene
arm = bpy.data.objects["rig"]
PARTS = [n for n in B.INTERNAL if n != "fin_rays"] + C.NEW + D.NEW
DIRS = (Vector((0.0, 1.0, 0.0)), Vector((0.0, 0.0, 1.0)), Vector((0.0, 0.0, -1.0)))
HEART = ["sinus_venosus", "atrium", "ventricle", "bulbus_arteriosus"]

# skin envelope: a copy of `body` with the gill-chamber pocket filled, same vertex groups and armature
body = bpy.data.objects["body"]
env = body.copy()
env.data = body.data.copy()
env.name = "_envelope"
sc.collection.objects.link(env)
for v in env.data.vertices:
    x = 0.5 - v.co.x
    if 0.12 < x < 0.31 and -0.15 < v.co.z < 0.12:
        hw = T.half_width(x, v.co.z)
        if abs(v.co.y) < hw - 1e-5:
            v.co.y = math.copysign(hw, v.co.y if abs(v.co.y) > 1e-9 else 1.0)
env.data.update()

# vertices of each opercular cavity that follow the gill cover
OPW = {}
for n in ("opercular_cavity_l", "opercular_cavity_r"):
    ob = bpy.data.objects[n]
    g = ob.vertex_groups.get("b_operc" + n[-2:])
    s = set()
    if g:
        for v in ob.data.vertices:
            for ge in v.groups:
                if ge.group == g.index and ge.weight > 0.01:
                    s.add(v.index)
    OPW[n] = s


def world_mesh(ob, dg):
    ev = ob.evaluated_get(dg)
    me = ev.to_mesh()
    mw = ev.matrix_world
    vs = [mw @ v.co for v in me.vertices]
    ps = [tuple(p.vertices) for p in me.polygons]
    ev.to_mesh_clear()
    return vs, ps


def parity_inside(bvh, p):
    votes = 0
    for d in DIRS:
        n, o = 0, p.copy()
        for _ in range(64):
            hit = bvh.ray_cast(o, d)
            if hit[0] is None:
                break
            n += 1
            o = hit[0] + d * 1e-6
        votes += n % 2
    return votes >= 2


def set_action(name, with_heart=False, nf=24):
    ad = arm.animation_data
    for tr in ad.nla_tracks:
        tr.mute = True
    ad.action = bpy.data.actions[name]
    try:
        ad.action_slot = ad.action.slots[0]
    except Exception:
        pass
    if with_heart:
        tr = ad.nla_tracks["heartbeat"]
        st = tr.strips[0]
        st.repeat = max(1.0, math.ceil(nf / 24.0))
        tr.mute = False


NEIGH = [o.name for o in bpy.data.objects if o.type == "MESH" and o.name not in HEART + ["body", "_envelope", "fin_rays"]
         and not o.name.startswith("fin_")]

# ---------------------------------------------------------------------------------------------------------
# path containment
# ---------------------------------------------------------------------------------------------------------
MIN_GAP = 0.0005                      # TL; consecutive path empties at least this far apart (QA C-1)
PATH_TOL = 0.0010                     # TL; vessel radii are 0.0006 .. 0.0023
TRANSIT_TOL = 0.0060                  # "-" connector points: within this of their own part or a neighbour's
PART_TOL = {"gill_arches": 0.0060,    # water crosses the gill slit *between* the arch bars (half the gap)
            "mouth": 0.0030,          # water passes between the lips, in the mouth opening
            "pharyngeal_jaws": 0.0150}  # food passes *between* the lower and upper plates (gap 0.027)
VESSEL_PARTS = {"ventral_aorta", "afferent_branchial", "efferent_branchial", "dorsal_aorta", "cardinal_veins",
                "hepatic_portal_vein", "hepatic_vein", "intestine"}
EXCL_DEPTH = 0.0003                   # inside another vessel of the path by more than this = wrong vessel
SIDED_PARTS = {"afferent_branchial", "efferent_branchial", "gill", "gill_arches", "opercular_cavity"}
PATH_RUNS = [("rest", None, [0]), ("swim", "swim", list(range(0, 24, 3))), ("breathe", "breathe", list(range(0, 48, 4)))]
PATH_RX = re.compile(r"^path_(.+)_(\d\d+)$")


def path_target(e):
    m = PATH_RX.match(e.name)
    pid = m.group(1)
    side = pid[-2:] if pid[-2:] in ("_l", "_r") else "_l"
    part = e.get("sits_in", "")
    if part.startswith("outside"):
        return part
    return part + side if part in SIDED_PARTS else part


def inside_or_near(bvh, p, tol):
    """(inside or within tol, signed distance): inside by the nearest face's side or by ray parity in three
    of five oblique directions (int_circ.signed_depth, the rule the build uses to place the empties)."""
    sd = C.signed_depth(bvh, p)
    return (sd >= 0 or -sd <= tol), -sd


def path_check():
    empties = sorted((o for o in bpy.data.objects if o.type == "EMPTY" and PATH_RX.match(o.name)),
                     key=lambda o: (PATH_RX.match(o.name).group(1), int(PATH_RX.match(o.name).group(2))))
    by_path = {}
    for e in empties:
        by_path.setdefault(PATH_RX.match(e.name).group(1), []).append(e)
    targets = {e.name: path_target(e) for e in empties}
    need = sorted(set(t for t in targets.values() if not t.startswith("outside")) | {"operculum_l", "operculum_r", "skull"})
    missing = [n for n in need if n not in bpy.data.objects]
    viol = []
    checked = 0
    gap_bad, gmin = [], {}
    path_vessels = {pid: sorted(set(targets[e.name] for e in es if targets[e.name].rsplit("_", 1)[0] in VESSEL_PARTS
                                    or targets[e.name] in VESSEL_PARTS)) for pid, es in by_path.items()}
    for label, act, frames in PATH_RUNS:
        if act is None:
            ad = arm.animation_data
            for tr in ad.nla_tracks:
                tr.mute = True
            ad.action = None
            for pb in arm.pose.bones:
                pb.rotation_quaternion = (1, 0, 0, 0)
                pb.scale = (1, 1, 1)
                pb.location = (0, 0, 0)
        else:
            set_action(act)
        for f in frames:
            sc.frame_set(f)
            dg = bpy.context.evaluated_depsgraph_get()
            bvh = {}
            for n in need:
                if n in bpy.data.objects:
                    vs, ps = world_mesh(bpy.data.objects[n], dg)
                    bvh[n] = BVHTree.FromPolygons(vs, ps)
            ev_, ep = world_mesh(env, dg)
            ebvh = BVHTree.FromPolygons(ev_, ep)
            for pid, es in by_path.items():
                ps = [e.evaluated_get(dg).matrix_world.translation.copy() for e in es]
                for k in range(len(ps) - 1):
                    g = (ps[k + 1] - ps[k]).length
                    gmin[pid] = min(gmin.get(pid, 1.0), g)
                    if g < MIN_GAP:
                        gap_bad.append((label, f, es[k].name, es[k + 1].name, g))
                for k, e in enumerate(es):
                    p = e.evaluated_get(dg).matrix_world.translation.copy()
                    t = targets[e.name]
                    checked += 1
                    if t.startswith("outside"):
                        sfx = pid[-2:] if pid[-2:] in ("_l", "_r") else "_l"
                        ins, d = inside_or_near(ebvh, p, 0.0)
                        ino, d2 = inside_or_near(bvh["operculum" + sfx], p, 0.0)
                        ok = not ins and not ino
                        why = "inside the skin envelope (depth %.4f)" % -d if ins else (
                            "inside operculum%s" % sfx if ino else "")
                    elif t not in bvh:
                        ok, why = False, "no object %s" % t
                    else:
                        tol = PART_TOL.get(t.rsplit("_", 1)[0] if t[-2:] in ("_l", "_r") else t, PATH_TOL)
                        ok, d = inside_or_near(bvh[t], p, tol)
                        why = "%.4f outside %s" % (d, t)
                        if not ok and e.get("transit"):
                            alt = [targets[x.name] for x in es[max(0, k - 1):k + 2] if x is not e]
                            for a in [t] + alt + ["skull"]:     # C-3: "particles may cross bone here"
                                if a in bvh and inside_or_near(bvh[a], p, TRANSIT_TOL)[0]:
                                    ok = True
                    if ok and t in path_vessels[pid]:
                        # and not inside another vessel of the same path (the return leg must not run in
                        # the aorta, an intestine point must not sit in the portal vein)
                        for o in path_vessels[pid]:
                            if o != t and (o, t) not in C.ALLOWED and o in bvh and C.signed_depth(bvh[o], p) > EXCL_DEPTH:
                                ok, why = False, "inside %s too (its part is %s)" % (o, t)
                                break
                    if not ok:
                        viol.append((label, f, e.name, t, why, (round(0.5 - p.x, 4), round(p.z, 4), round(p.y, 4))))
    print("\n=== path containment: %d empties x %d poses, %d checks, tolerance %.4f TL (gill slit %.4f, mouth %.4f) ===" % (
        len(empties), sum(len(fr) for _, _, fr in PATH_RUNS), checked, PATH_TOL, PART_TOL["gill_arches"], PART_TOL["mouth"]))
    if missing:
        print("  [BAD] parts named by sits_in but missing:", missing)
    # the parts along each path must come in the reference order (C-3 "sits in" column, int_circ.PATHS),
    # each once: a leg that zig-zags between two vessels (QA S-2) shows up here even if every empty is
    # inside the vessel it is labelled with
    order_bad = 0
    for pid, es in by_path.items():
        base = pid[:-2] if pid[-2:] in ("_l", "_r") else pid
        sfx = pid[-2:] if pid[-2:] in ("_l", "_r") else "_l"
        ref = []
        ref_parts = [r[-1] for r in C.PATHS[base]] if base in C.PATHS else D.PATH_PARTS[base]
        for part in ref_parts:
            part = part.lstrip("-")
            part = part if part.startswith("outside") else (part + sfx if part in SIDED_PARTS else part)
            if not ref or ref[-1] != part:
                ref.append(part)
        got = []
        for e in es:
            if not got or got[-1] != targets[e.name]:
                got.append(targets[e.name])
        it = iter(ref)
        if not all(g in it for g in got):         # each part once, in the reference order (a short part
            order_bad += 1                         # may hold no empty: the gill slit between two arches)
            print("  [BAD] path_%-18s part order %s, reference %s" % (pid, " > ".join(got), " > ".join(ref)))
        elif got != ref:
            print("  [info] path_%-17s no empty in %s" % (pid, ", ".join(r for r in ref if r not in got)))
    print("  [%s] part order along every path matches the reference" % ("OK " if not order_bad else "BAD"))
    # consecutive empties too close (QA C-1)
    seen = set()
    for label, f, a, b, g in gap_bad:
        if (a, b) not in seen:
            seen.add((a, b))
            print("  [BAD] %s -> %s only %.5f apart (%s@%d; minimum %.4f)" % (a, b, g, label, f, MIN_GAP))
    print("  [%s] consecutive empties >= %.4f apart on every path (smallest gap %.5f, %s)" % (
        "OK " if not gap_bad else "BAD", MIN_GAP, min(gmin.values()), min(gmin, key=gmin.get)))
    per = {}
    for v in viol:
        per.setdefault(v[2], []).append(v)
    for pid, es in by_path.items():
        bad = [e for e in es if e.name in per]
        print("  [%s] path_%-18s %3d empties, %d outside their part" % ("BAD" if bad else "OK ", pid, len(es), len(bad)))
    for name in sorted(per):
        vs = per[name]
        poses = ", ".join("%s@%d" % (v[0], v[1]) for v in vs[:6]) + (" ..." if len(vs) > 6 else "")
        v = vs[0]
        print("    %-26s sits_in %-20s %s at x/y/lat=%s  [%s]" % (name, v[3], v[4], v[5], poses))
    nbad = len(viol) + len(missing) + order_bad + len(seen)
    print("PATH CONTAINMENT:", "PASS" if not nbad else "FAIL (%d)" % nbad)
    return nbad


bad_total = path_check()
if "--paths-only" in argv:
    sys.exit(0 if bad_total == 0 else 1)
RUNS = [("swim", 24, False), ("breathe", 48, False), ("hover", 36, False), ("heartbeat", 24, False),
        ("swim", 24, True), ("breathe", 48, True), ("hover", 36, True), ("feed", 36, False)]
for act, nf, with_heart in RUNS:
    set_action(act, with_heart, nf)
    label = act + (" + heartbeat" if with_heart else "")
    stats = {n: [0, 1.0, None] for n in PARTS}           # outside count, min depth, worst frame/pos
    opcross = {n: 0 for n in OPW}
    heartcut = {}
    jaw_in_mouth = 0
    frames = list(range(0, nf, STEP))
    for f in frames:
        sc.frame_set(f)
        dg = bpy.context.evaluated_depsgraph_get()
        bv, bp = world_mesh(body, dg)
        bvh = BVHTree.FromPolygons(bv, bp)
        ev_, ep = world_mesh(env, dg)
        ebvh = BVHTree.FromPolygons(ev_, ep)
        if act == "feed":
            mv, mp = world_mesh(bpy.data.objects["mouth"], dg)
            mbvh = BVHTree.FromPolygons(mv, mp)
        for n in PARTS:
            vs, ps = world_mesh(bpy.data.objects[n], dg)
            st = stats[n]
            tb = ebvh if n in C.GILL_REGION or n in D.GILL_REGION else bvh
            skip = OPW.get(n, set())
            for i, p in enumerate(vs):
                if i in skip:
                    continue
                loc, nrm, idx, d = tb.find_nearest(p)
                if loc is None:
                    continue
                if (p - loc).dot(nrm) > 0 and not parity_inside(tb, p):
                    if act == "feed" and n == "skull" and parity_inside(mbvh, p):
                        jaw_in_mouth += 1        # feed opens wider than breathe: the dentary may leave the
                        continue                 # (static) chin skin but must stay inside the lip shell
                    st[0] += 1
                    d = -d
                if d < st[1]:
                    st[1], st[2] = d, (f, round(0.5 - p.x, 4), round(p.z, 4), round(p.y, 4))
            if n in OPW:
                ov, op = world_mesh(bpy.data.objects["operculum" + n[-2:]], dg)
                k = len(BVHTree.FromPolygons(vs, ps).overlap(BVHTree.FromPolygons(ov, op)))
                opcross[n] += k
        if act == "heartbeat" or with_heart:
            hb = {}
            for n in HEART:
                vs, ps = world_mesh(bpy.data.objects[n], dg)
                hb[n] = BVHTree.FromPolygons(vs, ps)
            for m in NEIGH:
                vs, ps = world_mesh(bpy.data.objects[m], dg)
                mb = BVHTree.FromPolygons(vs, ps)
                for n in HEART:
                    if (n, m) in C.ALLOWED:
                        continue
                    k = len(hb[n].overlap(mb))
                    if k:
                        heartcut[(n, m)] = max(heartcut.get((n, m), 0), k)
    out = sum(s[0] for s in stats.values()) + sum(opcross.values()) + sum(heartcut.values())
    bad_total += out
    print("\n=== %s: %d frames (step %d), %d problems (vertex-frames outside the skin, cover crossings, heart cuts) ===" % (
        label, len(frames), STEP, out))
    for n in PARTS:
        o, d, w = stats[n]
        flag = "BAD" if o else "OK "
        extra = ""
        if n in OPW:
            extra = "  operculum crossings=%d" % opcross[n]
            if opcross[n]:
                flag = "BAD"
        print("  [%s] %-22s outside=%5d  min_depth=%+.4f  at frame/x/y/lat=%s%s" % (flag, n, o, d, w, extra))
    if act == "feed":
        print("  [info] feed: %d dentary vertex-frames outside the chin skin but inside the mouth (lip) shell" % jaw_in_mouth)
    for (n, m), k in sorted(heartcut.items()):
        print("  [BAD] heartbeat: %s cuts %s (%d tri pairs at worst frame)" % (n, m, k))
    if act == "heartbeat" or with_heart:
        print("  [%s] heart chambers clear of their neighbours in every frame" % ("OK " if not heartcut else "BAD"))
print("\nANIM CONTAINMENT:", "PASS" if bad_total == 0 else "FAIL (%d)" % bad_total)
sys.exit(0 if bad_total == 0 else 1)

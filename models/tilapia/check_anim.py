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
Exits with code 1 if any vertex is outside at any frame or a heart chamber cuts a neighbour.
"""
import bpy, os, sys, math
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

sc = bpy.context.scene
arm = bpy.data.objects["rig"]
PARTS = [n for n in B.INTERNAL if n != "fin_rays"] + C.NEW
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

bad_total = 0
RUNS = [("swim", 24, False), ("breathe", 48, False), ("hover", 36, False), ("heartbeat", 24, False),
        ("swim", 24, True), ("breathe", 48, True), ("hover", 36, True)]
for act, nf, with_heart in RUNS:
    set_action(act, with_heart, nf)
    label = act + (" + heartbeat" if with_heart else "")
    stats = {n: [0, 1.0, None] for n in PARTS}           # outside count, min depth, worst frame/pos
    opcross = {n: 0 for n in OPW}
    heartcut = {}
    frames = list(range(0, nf, STEP))
    for f in frames:
        sc.frame_set(f)
        dg = bpy.context.evaluated_depsgraph_get()
        bv, bp = world_mesh(body, dg)
        bvh = BVHTree.FromPolygons(bv, bp)
        ev_, ep = world_mesh(env, dg)
        ebvh = BVHTree.FromPolygons(ev_, ep)
        for n in PARTS:
            vs, ps = world_mesh(bpy.data.objects[n], dg)
            st = stats[n]
            tb = ebvh if n in C.GILL_REGION else bvh
            skip = OPW.get(n, set())
            for i, p in enumerate(vs):
                if i in skip:
                    continue
                loc, nrm, idx, d = tb.find_nearest(p)
                if loc is None:
                    continue
                if (p - loc).dot(nrm) > 0 and not parity_inside(tb, p):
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
    for (n, m), k in sorted(heartcut.items()):
        print("  [BAD] heartbeat: %s cuts %s (%d tri pairs at worst frame)" % (n, m, k))
    if act == "heartbeat" or with_heart:
        print("  [%s] heart chambers clear of their neighbours in every frame" % ("OK " if not heartcut else "BAD"))
print("\nANIM CONTAINMENT:", "PASS" if bad_total == 0 else "FAIL (%d)" % bad_total)
sys.exit(0 if bad_total == 0 else 1)

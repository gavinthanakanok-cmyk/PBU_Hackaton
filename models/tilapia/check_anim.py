"""Animated containment test (QA N-9): every vertex of every internal part stays inside the skinned
`body` surface at every sampled frame of swim, breathe and hover (fin_rays excluded: they lie in the fins).

  "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" --background --factory-startup \
      --python models/tilapia/check_anim.py [-- --step N]

Opens models/tilapia/tilapia.blend, plays each action through the armature, evaluates the deformed meshes
and tests each vertex against the deformed body (nearest-face side, confirmed by ray parity).
Prints, per action, the number of vertices outside and the smallest depth inside the skin per part.
Exits with code 1 if any vertex is outside at any frame.
"""
import bpy, os, sys
from mathutils import Vector
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
STEP = int(argv[argv.index("--step") + 1]) if "--step" in argv else 2
bpy.ops.wm.open_mainfile(filepath=os.path.join(HERE, "tilapia.blend"))
sys.path.insert(0, HERE)
import build_internal as B   # noqa: E402  (lists only; build() is not called)

sc = bpy.context.scene
arm = bpy.data.objects["rig"]
PARTS = [n for n in B.INTERNAL if n != "fin_rays"]
DIRS = (Vector((0.0, 1.0, 0.0)), Vector((0.0, 0.0, 1.0)), Vector((0.0, 0.0, -1.0)))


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


def set_action(name):
    ad = arm.animation_data
    for tr in ad.nla_tracks:
        tr.mute = True
    ad.action = bpy.data.actions[name]
    try:
        ad.action_slot = ad.action.slots[0]
    except Exception:
        pass


bad_total = 0
for act, nf in (("swim", 24), ("breathe", 48), ("hover", 36)):
    set_action(act)
    stats = {n: [0, 1.0, None] for n in PARTS}           # outside count, min depth, worst frame/pos
    frames = list(range(0, nf, STEP))
    for f in frames:
        sc.frame_set(f)
        dg = bpy.context.evaluated_depsgraph_get()
        bv, bp = world_mesh(bpy.data.objects["body"], dg)
        bvh = BVHTree.FromPolygons(bv, bp)
        for n in PARTS:
            vs, _ = world_mesh(bpy.data.objects[n], dg)
            st = stats[n]
            for p in vs:
                loc, nrm, idx, d = bvh.find_nearest(p)
                if loc is None:
                    continue
                if (p - loc).dot(nrm) > 0 and not parity_inside(bvh, p):
                    st[0] += 1
                    d = -d
                if d < st[1]:
                    st[1], st[2] = d, (f, round(0.5 - p.x, 4), round(p.z, 4), round(p.y, 4))
    out = sum(s[0] for s in stats.values())
    bad_total += out
    print("\n=== %s: %d frames (step %d), %d vertex-frames outside the skin ===" % (act, len(frames), STEP, out))
    for n in PARTS:
        o, d, w = stats[n]
        flag = "BAD" if o else "OK "
        print("  [%s] %-18s outside=%5d  min_depth=%+.4f  at frame/x/y/lat=%s" % (flag, n, o, d, w))
print("\nANIM CONTAINMENT:", "PASS" if bad_total == 0 else "FAIL (%d)" % bad_total)
sys.exit(0 if bad_total == 0 else 1)

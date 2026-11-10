"""Render preview images of the internal anatomy layers of tilapia.blend (EEVEE).

  "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" --background --factory-startup \
      --python models/tilapia/render_internal.py [-- view1 view2 ...]

Writes PNGs to models/tilapia/previews/internal_*.png.  Cut views use Boolean modifiers that exist
only in this preview session (the .blend and the .glb are not changed).
"""
import bpy, os, sys, math
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "previews")
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=os.path.join(HERE, "tilapia.blend"))
sys.path.insert(0, HERE)
sc = bpy.context.scene
sc.render.engine = "BLENDER_EEVEE"
sc.render.resolution_x, sc.render.resolution_y = 1600, 1000
try:
    sc.eevee.taa_render_samples = 24
except Exception:
    pass
sc.view_settings.view_transform = "Standard"
world = bpy.data.worlds.new("preview_world")
sc.world = world
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs["Color"].default_value = (0.16, 0.19, 0.23, 1)
bg.inputs["Strength"].default_value = 1.0


def light(name, rot, energy):
    ld = bpy.data.lights.new(name, "SUN")
    ld.energy = energy
    ob = bpy.data.objects.new(name, ld)
    ob.rotation_euler = rot
    sc.collection.objects.link(ob)


light("key", (math.radians(35), math.radians(-20), math.radians(30)), 2.6)
light("fill", (math.radians(-60), math.radians(10), math.radians(200)), 1.0)
light("rim", (math.radians(120), 0, math.radians(90)), 0.7)
light("front", (math.radians(80), 0, math.radians(-90)), 0.8)
cam_data = bpy.data.cameras.new("cam")
cam = bpy.data.objects.new("cam", cam_data)
sc.collection.objects.link(cam)
sc.camera = cam

SKELETON = ["skull", "vertebral_column", "ribs_l", "ribs_r", "fin_rays", "fin_supports", "pectoral_girdle_l",
            "pectoral_girdle_r", "pelvic_girdle"]
MUSCLE = ["myomeres_l", "myomeres_r", "red_muscle_l", "red_muscle_r"]
ORGANS = ["brain", "spinal_cord", "sinus_venosus", "atrium", "ventricle", "bulbus_arteriosus", "esophagus",
          "stomach", "intestine", "liver", "gallbladder", "spleen", "swim_bladder", "kidney", "urinary_bladder",
          "gonad_l", "gonad_r"]
INTERNAL = set(SKELETON + MUSCLE + ORGANS)
MESHES = [o for o in sc.objects if o.type == "MESH"]
SKIN = [o.name for o in MESHES if o.name not in INTERNAL]

cutter = None


def get_cutter(ymin):
    global cutter
    if cutter is None:
        me = bpy.data.meshes.new("cutter")
        import bmesh
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        bm.to_mesh(me)
        bm.free()
        cutter = bpy.data.objects.new("cutter", me)
        sc.collection.objects.link(cutter)
        cutter.hide_render = True
        cutter.visible_camera = False
        cutter.visible_shadow = False
        cutter.display_type = "WIRE"
    cutter.scale = (3, 1, 3)
    cutter.location = (0, ymin + 0.5, 0)
    return cutter


def reset():
    while SECTIONS:
        bpy.data.objects.remove(SECTIONS.pop())
    for o in MESHES:
        o.hide_render = False
        for m in [m for m in o.modifiers if m.type in ("BOOLEAN", "MASK")]:
            o.modifiers.remove(m)


def cut(names, ymin=0.0):
    c = get_cutter(ymin)
    for n in names:
        o = bpy.data.objects[n]
        m = o.modifiers.new("cut", "BOOLEAN")
        m.operation = "DIFFERENCE"
        m.object = c
        m.solver = "EXACT"


SECTIONS = []


def section(names):
    """Mid-sagittal cut: bisect a rest-pose copy at Y = 0, keep the right half and cap the cut."""
    import bmesh
    for n in names:
        o = bpy.data.objects[n]
        bm = bmesh.new()
        bm.from_mesh(o.data)
        geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=(0, 0, 0), plane_no=(0, 1, 0), clear_outer=True)
        edges = [e for e in bm.edges if e.is_boundary]
        if edges:
            bmesh.ops.holes_fill(bm, edges=edges, sides=0)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new(n + "_sec")
        bm.to_mesh(me)
        bm.free()
        for m in o.data.materials:
            me.materials.append(m)
        so = bpy.data.objects.new(n + "_sec", me)
        sc.collection.objects.link(so)
        SECTIONS.append(so)
        o.hide_render = True


def open_skin(names, ymax=0.0005):
    """Remove the left (+Y) half of a skin shell without capping it (Mask modifier)."""
    for n in names:
        o = bpy.data.objects[n]
        vg = o.vertex_groups.get("keep_right") or o.vertex_groups.new(name="keep_right")
        vg.add([v.index for v in o.data.vertices if v.co.y < ymax], 1.0, "REPLACE")
        m = o.modifiers.new("open", "MASK")
        m.vertex_group = "keep_right"


def show(names):
    for o in MESHES:
        o.hide_render = o.name not in names


def look(loc, tgt, ortho=None, lens=50):
    if ortho:
        cam_data.type = "ORTHO"
        cam_data.ortho_scale = ortho
    else:
        cam_data.type = "PERSP"
        cam_data.lens = lens
    cam_data.clip_start, cam_data.clip_end = 0.01, 20
    cam.location = Vector(loc)
    d = Vector(tgt) - Vector(loc)
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


SIDE = ((0, 3, 0.0), (0, 0, 0.0), 1.10)
TRUNK = ((0.12, 3, -0.04), (0.12, 0, -0.04), 0.55)
LEFT = [n for n in SKIN if n.endswith("_l")]
MEDIAN_SKIN = [n for n in SKIN if not n.endswith("_l") and not n.endswith("_r")]


def v_skeleton():
    show(SKELETON); look(*SIDE[:2], ortho=SIDE[2])


def v_muscle():
    show(MUSCLE); look(*SIDE[:2], ortho=SIDE[2])


def v_muscle_3q():
    show(MUSCLE); look((0.9, 1.0, 0.45), (0.0, 0.0, 0.0), lens=50)


def v_organs():
    show(ORGANS); look(*TRUNK[:2], ortho=TRUNK[2])


def v_organs_top():
    show(ORGANS); look((0.12, 0, 3), (0.12, 0, 0), ortho=0.62)
    cam.rotation_euler = (0, 0, 0)


def v_organs_top_gut():
    show([n for n in ORGANS if n not in ("swim_bladder", "kidney", "spinal_cord")])
    look((0.12, 0, 3), (0.12, 0, 0), ortho=0.62)
    cam.rotation_euler = (0, 0, 0)


def v_organs_skeleton():
    show(ORGANS + SKELETON); look((0.85, 0.95, 0.30), (0.05, 0.0, -0.01), lens=50)


def v_organs_skeleton_side():
    show(ORGANS + SKELETON); look(*SIDE[:2], ortho=SIDE[2])


def v_cutaway():
    # open the body wall on the camera (left) side: skin cut at Y > 0, left muscle removed
    show([n for n in SKIN if n not in LEFT] + SKELETON + ORGANS + ["myomeres_r", "red_muscle_r"])
    open_skin(["body", "mouth"])
    open_skin(["fin_rays"], 0.004)
    look(*SIDE[:2], ortho=SIDE[2])


def v_cutaway_3q():
    v_cutaway()
    look((0.75, 0.85, 0.25), (0.08, 0.0, -0.03), lens=50)


def v_sagittal():
    keep = [n for n in [o.name for o in MESHES] if not n.endswith("_l")]
    show(keep)
    open_skin(["body", "mouth"])
    section([n for n in keep if not n.endswith("_r") and n not in ("body", "mouth", "fin_dorsal", "fin_anal",
                                                                      "fin_caudal", "vent", "fin_rays")])
    open_skin(["fin_rays"], 0.004)
    look(*SIDE[:2], ortho=SIDE[2])


def v_sagittal_head():
    v_sagittal()
    look((0.22, 3, 0.0), (0.22, 0, 0.0), ortho=0.36)


def v_head_internal():
    show(["skull", "brain", "spinal_cord", "vertebral_column", "sinus_venosus", "atrium", "ventricle",
          "bulbus_arteriosus", "esophagus", "kidney", "pectoral_girdle_l", "pectoral_girdle_r", "gill_l", "gill_r",
          "eye_l", "eye_r", "liver"])
    look((0.55, 0.45, 0.10), (0.27, 0.0, 0.0), lens=50)


def v_swim_internal():
    show(ORGANS + SKELETON + ["myomeres_r"])
    look((0, 0, 3), (0, 0, 0), ortho=1.2)
    cam.rotation_euler = (0, 0, 0)


def v_jaw():
    # lower jaw inside the skin (QA N-9): body and mouth see-through, seen from the left.
    # Changes the skin materials, so these views run last (they are last in VIEWS).
    show(["body", "mouth", "skull"])
    for n in ("body", "mouth"):
        m = bpy.data.objects[n].data.materials[0]
        b = next(nd for nd in m.node_tree.nodes if nd.type == "BSDF_PRINCIPLED")
        b.inputs["Alpha"].default_value = 0.35
        m.surface_render_method = "BLENDED"
        m.use_backface_culling = True
    look((0.445, 3, -0.025), (0.445, 0, -0.025), ortho=0.16)


VIEWS = {
    "skeleton": (v_skeleton, None, 0), "muscle": (v_muscle, None, 0), "muscle_3q": (v_muscle_3q, None, 0),
    "organs": (v_organs, None, 0), "organs_top": (v_organs_top, None, 0), "organs_top_gut": (v_organs_top_gut, None, 0),
    "organs_skeleton": (v_organs_skeleton, None, 0), "organs_skeleton_side": (v_organs_skeleton_side, None, 0),
    "cutaway": (v_cutaway, None, 0), "cutaway_3q": (v_cutaway_3q, None, 0),
    "sagittal": (v_sagittal, None, 0), "sagittal_head": (v_sagittal_head, None, 0),
    "head_internal": (v_head_internal, None, 0), "swim_internal_top": (v_swim_internal, "swim", 6),
    "breathe_internal": (v_head_internal, "breathe", 0),
    "jaw_open": (v_jaw, "breathe", 0), "jaw_closed": (v_jaw, "breathe", 24),
}
arm = bpy.data.objects["rig"]


def set_pose(action, frame):
    ad = arm.animation_data
    for tr in ad.nla_tracks:
        tr.mute = True
    if action is None:
        ad.action = None
        for pb in arm.pose.bones:
            pb.rotation_quaternion = (1, 0, 0, 0)
            pb.scale = (1, 1, 1)
    else:
        ad.action = bpy.data.actions[action]
        try:
            ad.action_slot = ad.action.slots[0]
        except Exception:
            pass
    sc.frame_set(frame)


argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
for name in (argv or list(VIEWS)):
    fn, action, frame = VIEWS[name]
    reset()
    fn()
    set_pose(action, frame)
    sc.render.filepath = os.path.join(OUT, "internal_" + name + ".png")
    bpy.ops.render.render(write_still=True)
    print("RENDERED", sc.render.filepath)

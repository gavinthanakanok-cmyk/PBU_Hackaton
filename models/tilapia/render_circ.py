"""Preview images of the circulatory and respiratory parts (specs/tilapia-systems-circ-resp.md) in
tilapia.blend (EEVEE).

  "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" --background --factory-startup \
      --python models/tilapia/render_circ.py [-- view1 view2 ...]

Writes models/tilapia/previews/circ_*.png.  The path empties are drawn as small spheres that exist only in
this preview session (the .blend and the .glb are not changed).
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
light("below", (math.radians(180), 0, 0), 1.0)
cam_data = bpy.data.cameras.new("cam")
cam = bpy.data.objects.new("cam", cam_data)
sc.collection.objects.link(cam)
sc.camera = cam

VESSELS = ["ventral_aorta", "afferent_branchial_l", "afferent_branchial_r", "efferent_branchial_l",
           "efferent_branchial_r", "dorsal_aorta", "cardinal_veins", "hepatic_portal_vein", "hepatic_vein"]
HEART = ["sinus_venosus", "atrium", "ventricle", "bulbus_arteriosus"]
ARCHES = ["gill_arches_l", "gill_arches_r"]
CAVS = ["buccal_cavity", "opercular_cavity_l", "opercular_cavity_r"]
MESHES = [o for o in sc.objects if o.type == "MESH"]
arm = bpy.data.objects["rig"]
FAINT = {}


def faint(names, alpha=0.18):
    for n in names:
        m = bpy.data.objects[n].data.materials[0]
        if n not in FAINT:
            FAINT[n] = m
            mc = m.copy()
            bpy.data.objects[n].data.materials[0] = mc
            b = next(nd for nd in mc.node_tree.nodes if nd.type == "BSDF_PRINCIPLED")
            b.inputs["Alpha"].default_value = alpha
            mc.surface_render_method = "BLENDED"


def unfaint():
    for n, m in FAINT.items():
        bpy.data.objects[n].data.materials[0] = m
    FAINT.clear()


SPHERES = []


PART_COLS = {"dorsal_aorta": "#FF2A2A", "cardinal_veins": "#3D6BFF"}   # tail views: outbound vs return leg


def path_spheres(only=None, by_part=False, radius=0.0022):
    dg = bpy.context.evaluated_depsgraph_get()
    cols = {"blood_heart": "#FFB000", "blood_to_gills": "#9A4DFF", "blood_from_gills": "#FF2A2A",
            "blood_head": "#FF7F2A", "blood_trunk": "#FFE14D", "blood_gut": "#5BD75B", "water": "#2AD4FF"}
    cols.update({"part_" + k: v for k, v in PART_COLS.items()})
    mats = {}
    for k, h in cols.items():
        m = bpy.data.materials.new("sph_" + k)
        h = h.lstrip("#")
        c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
        m.use_nodes = True
        b = m.node_tree.nodes["Principled BSDF"]
        b.inputs["Base Color"].default_value = (*[x ** 2.2 for x in c], 1)
        b.inputs["Emission Color"].default_value = (*[x ** 2.2 for x in c], 1)
        b.inputs["Emission Strength"].default_value = 0.6
        mats[k] = m
    import bmesh
    me = bpy.data.meshes.new("sph")
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=6, radius=radius)
    bm.to_mesh(me)
    bm.free()
    for e in [o for o in sc.objects if o.type == "EMPTY" and o.name.startswith("path_")]:
        if only and not any(e.name.startswith("path_" + k) for k in only):
            continue
        key = next(k for k in sorted(cols, key=len, reverse=True) if e.name.startswith("path_" + k))
        if by_part and ("part_" + e.get("sits_in", "")) in cols:
            key = "part_" + e["sits_in"]
        mm = me.copy()
        mm.materials.append(mats[key])
        so = bpy.data.objects.new("sph_" + e.name, mm)
        so.location = e.evaluated_get(dg).matrix_world.translation
        sc.collection.objects.link(so)
        SPHERES.append(so)


def show(names):
    for o in MESHES:
        o.hide_render = o.name not in names


def look(loc, tgt, ortho=None, lens=50, up="Y"):
    if ortho:
        cam_data.type = "ORTHO"
        cam_data.ortho_scale = ortho
    else:
        cam_data.type = "PERSP"
        cam_data.lens = lens
    cam_data.clip_start, cam_data.clip_end = 0.005, 20
    cam.location = Vector(loc)
    d = Vector(tgt) - Vector(loc)
    cam.rotation_euler = d.to_track_quat("-Z", up).to_euler()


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


CONTEXT = ["vertebral_column", "kidney", "liver", "intestine", "brain", "swim_bladder", "skull", "esophagus",
           "stomach"]


def v_vessels_side():
    show(VESSELS + HEART + ARCHES + ["gill_l", "gill_r"]); look((0.08, 3, -0.02), (0.08, 0, -0.02), ortho=0.92)


def v_vessels_side_ctx():
    show(VESSELS + HEART + ARCHES + CONTEXT + ["gill_l"]); faint(CONTEXT, 0.22)
    look((0.08, 3, -0.02), (0.08, 0, -0.02), ortho=0.92)


def v_vessels_below():
    show(VESSELS + HEART + ARCHES + ["gill_l", "gill_r"])
    look((0.05, 0, -3), (0.05, 0, 0), ortho=0.95)


def v_vessels_head():
    show(VESSELS + HEART + ARCHES + ["gill_l", "brain", "kidney", "esophagus"]); faint(["kidney", "esophagus"], 0.3)
    look((0.28, 0.9, -0.01), (0.28, 0, -0.01), ortho=0.30)


def v_vessels_head_3q():
    show(VESSELS + HEART + ARCHES + ["gill_l", "gill_r", "brain"])
    look((0.55, 0.32, -0.20), (0.28, 0.0, -0.02), lens=50)


def v_gills_open():
    names = [o.name for o in MESHES if not o.name.endswith("_r")]
    show(names)
    look((0.20, 0.42, -0.16), (0.25, 0.04, -0.02), lens=50)


def v_gills_open_noskin():
    show(VESSELS + HEART + ARCHES + ["gill_l", "operculum_l", "opercular_cavity_l"])
    look((0.16, 0.40, -0.14), (0.25, 0.02, -0.02), lens=50)


def v_cavities():
    show(CAVS + ARCHES + ["gill_l", "gill_r", "skull", "esophagus", "body"] + HEART); faint(["body", "skull"], 0.12)
    look((0.30, 3, 0.0), (0.30, 0, 0.0), ortho=0.40)


def v_cavities_3q():
    show(CAVS + ARCHES + ["gill_l", "gill_r", "esophagus"] + HEART)
    look((0.62, 0.42, 0.16), (0.32, 0.0, -0.02), lens=50)


def v_cavities_top():
    show(CAVS + ARCHES + ["gill_l", "gill_r", "esophagus"])
    look((0.32, 0, 3), (0.32, 0, 0), ortho=0.36)
    cam.rotation_euler = (0, 0, 0)


def v_paths():
    show(VESSELS + HEART + ARCHES + CAVS + ["body", "gill_l", "gill_r"]); faint(["body"], 0.10)
    faint(VESSELS + ARCHES, 0.35)
    path_spheres()
    look((0.08, 3, -0.02), (0.08, 0, -0.02), ortho=0.92)


def v_paths_head():
    v_paths()
    look((0.30, 3, -0.02), (0.30, 0, -0.02), ortho=0.34)


def v_paths_below():
    v_paths()
    look((0.05, 0, -3), (0.05, 0, 0), ortho=0.95)


def v_paths_open():
    v_paths()


def v_tail_top():
    """Top view of the trunk and tail: blood_trunk empties coloured by the vessel they sit in (red = dorsal
    aorta / caudal artery, blue = caudal vein / posterior cardinal vein)."""
    show(["dorsal_aorta", "cardinal_veins", "kidney", "vertebral_column", "body"])
    faint(["body"], 0.08)
    faint(["vertebral_column", "kidney"], 0.18)
    faint(["dorsal_aorta", "cardinal_veins"], 0.45)
    path_spheres(only=["blood_trunk"], by_part=True, radius=0.0016)
    look((-0.13, 0, 3), (-0.13, 0, 0), ortho=0.50)
    cam.rotation_euler = (0, 0, 0)


def v_tail_side():
    """Side close-up of the tail: the caudal artery runs above the caudal vein."""
    show(["dorsal_aorta", "cardinal_veins", "vertebral_column", "body"])
    faint(["body"], 0.08)
    faint(["vertebral_column"], 0.18)
    faint(["dorsal_aorta", "cardinal_veins"], 0.45)
    path_spheres(only=["blood_trunk"], by_part=True, radius=0.0010)
    look((-0.20, 3, 0.01), (-0.20, 0, 0.01), ortho=0.20)


def v_heart():
    show(HEART + ["ventral_aorta", "afferent_branchial_l", "afferent_branchial_r", "cardinal_veins", "hepatic_vein",
                  "liver", "gill_arches_l"])
    look((0.28, 0.30, -0.12), (0.28, 0.0, -0.085), lens=70)


VIEWS = {
    "vessels_side": (v_vessels_side, None, 0), "vessels_side_context": (v_vessels_side_ctx, None, 0),
    "vessels_below": (v_vessels_below, None, 0), "vessels_head": (v_vessels_head, None, 0),
    "vessels_head_3q": (v_vessels_head_3q, None, 0),
    "gills_open": (v_gills_open, "breathe", 24), "gills_open_noskin": (v_gills_open_noskin, "breathe", 24),
    "cavities": (v_cavities, None, 0), "cavities_3q": (v_cavities_3q, None, 0), "cavities_top": (v_cavities_top, None, 0),
    "cavities_open": (v_cavities_3q, "breathe", 24),
    "paths": (v_paths, None, 0), "paths_head": (v_paths_head, None, 0), "paths_below": (v_paths_below, None, 0),
    "paths_swim": (v_paths, "swim", 6), "paths_breathe_open": (v_paths_head, "breathe", 24),
    "heart_rest": (v_heart, "heartbeat", 0), "heart_systole": (v_heart, "heartbeat", 11),
    "tail_top": (v_tail_top, None, 0), "tail_top_swim": (v_tail_top, "swim", 6),
    "tail_side": (v_tail_side, None, 0),
}
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
for name in (argv or list(VIEWS)):
    fn, action, frame = VIEWS[name]
    while SPHERES:
        bpy.data.objects.remove(SPHERES.pop())
    unfaint()
    set_pose(action, frame)
    fn()
    sc.render.filepath = os.path.join(OUT, "circ_" + name + ".png")
    bpy.ops.render.render(write_still=True)
    print("RENDERED", sc.render.filepath)

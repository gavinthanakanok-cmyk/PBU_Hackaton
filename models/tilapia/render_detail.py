"""Preview renders for the internal-detail pass (specs/tilapia-internal-detail.md): every layer, the organ layer
from several sides, digestive and heart close-ups, gills, brain and swim-bladder details (EEVEE).

  "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" --background --factory-startup \
      --python models/tilapia/render_detail.py [-- view1 view2 ...]

Writes models/tilapia/previews/detail_*.png.  Opens models/tilapia/tilapia.blend read-only (nothing is saved).
"""
import bpy, os, sys, math
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "previews")
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=os.path.join(HERE, "tilapia.blend"))
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
sc = bpy.context.scene
sc.render.engine = "BLENDER_EEVEE"
sc.render.resolution_x, sc.render.resolution_y = 1600, 1000
try:
    sc.eevee.taa_render_samples = 32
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


light("key", (math.radians(35), math.radians(-20), math.radians(30)), 2.8)
light("fill", (math.radians(-60), math.radians(10), math.radians(200)), 1.0)
light("rim", (math.radians(120), 0, math.radians(90)), 0.8)
light("front", (math.radians(80), 0, math.radians(-90)), 0.8)
cam_data = bpy.data.cameras.new("cam")
cam = bpy.data.objects.new("cam", cam_data)
sc.collection.objects.link(cam)
sc.camera = cam
cam_data.clip_start = 0.001

MESHES = [o for o in sc.objects if o.type == "MESH"]
LAYER = {o.name: o.get("layer", "") for o in MESHES}
ORG = [n for n, l in LAYER.items() if l == "organ"]
SKEL = [n for n, l in LAYER.items() if l == "skeleton"]
MUS = [n for n, l in LAYER.items() if l == "muscle"]
VOL = {"buccal_cavity", "opercular_cavity_l", "opercular_cavity_r"}
VESS = {"ventral_aorta", "afferent_branchial_l", "afferent_branchial_r", "efferent_branchial_l", "efferent_branchial_r",
        "dorsal_aorta", "cardinal_veins", "hepatic_portal_vein", "hepatic_vein", "bile_duct"}
DIG = ["esophagus", "stomach", "intestine", "liver", "gallbladder", "bile_duct"]
HEART = ["sinus_venosus", "atrium", "ventricle", "bulbus_arteriosus"]


def show(names):
    names = set(names)
    for o in MESHES:
        o.hide_render = o.name not in names


def P(x, y, Y=0.0):
    return Vector((0.5 - x, Y, y))


def look(loc, tgt, ortho=None, lens=50):
    if ortho:
        cam_data.type = "ORTHO"
        cam_data.ortho_scale = ortho
    else:
        cam_data.type = "PERSP"
        cam_data.lens = lens
    cam.location = loc
    d = tgt - loc
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def render(name):
    if argv and name not in argv:
        return
    sc.render.filepath = os.path.join(OUT, "detail_%s.png" % name)
    bpy.ops.render.render(write_still=True)
    print("WROTE", sc.render.filepath)


organs = [n for n in ORG if n not in VOL]
show(organs)
look(P(0.40, -0.02, 0.9), P(0.40, -0.02, 0.0), ortho=0.56)
render("organs_side")
look(P(0.40, -0.02, -0.9), P(0.40, -0.02, 0.0), ortho=0.56)
render("organs_side_right")
look(P(0.10, 0.25, 0.55), P(0.36, -0.03, 0.0), lens=55)
render("organs_3q")
show([n for n in organs if n not in VESS])
look(P(0.38, -0.60, 0.12), P(0.38, -0.05, 0.0), ortho=0.50)
render("organs_below")
show(DIG)
look(P(0.40, -0.06, 0.55), P(0.40, -0.06, 0.0), ortho=0.36)
render("digestive_left")
look(P(0.40, -0.06, -0.55), P(0.40, -0.06, 0.0), ortho=0.36)
render("digestive_right")
look(P(0.30, 0.15, 0.30), P(0.43, -0.08, 0.0), lens=60)
render("digestive_3q")
show(HEART + ["ventral_aorta", "hepatic_vein", "cardinal_veins"])
look(P(0.19, -0.05, 0.22), P(0.215, -0.09, 0.0), lens=80)
render("heart_closeup")
show(HEART)
look(P(0.24, -0.15, -0.20), P(0.218, -0.09, 0.0), lens=90)
render("heart_closeup_below")
show(["gill_l", "gill_arches_l", "afferent_branchial_l", "efferent_branchial_l"])
look(P(0.24, -0.02, 0.32), P(0.22, -0.02, 0.03), lens=70)
render("gills")
show(["brain", "spinal_cord"])
look(P(0.12, 0.17, 0.16), P(0.17, 0.062, 0.0), lens=95)
render("brain")
show(["swim_bladder", "kidney", "gonad_l", "gonad_r", "spleen", "urinary_bladder"])
look(P(0.42, -0.25, 0.30), P(0.42, -0.01, 0.0), lens=55)
render("swimbladder_kidney")
show(SKEL)
look(P(0.42, 0.0, 0.9), P(0.42, 0.0, 0.0), ortho=0.95)
render("layer_skeleton")
show(MUS)
render("layer_muscle")
show(organs)
render("layer_organ")

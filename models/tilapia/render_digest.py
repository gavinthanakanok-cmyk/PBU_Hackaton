"""Preview image of the digestive parts (specs/tilapia-systems-digestive.md) in tilapia.blend (EEVEE).
Prototype check: left side view of the gut with the food_main (yellow) and bile (green) path empties.

  "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" --background --factory-startup \
      --python models/tilapia/render_digest.py

Writes models/tilapia/previews/digestive.png.  The path empties are drawn as small spheres that exist only in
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
            "blood_head": "#FF7F2A", "blood_trunk": "#FFE14D", "blood_gut": "#5BD75B", "water": "#2AD4FF",
            "food_main": "#FFE14D", "bile": "#3BFF6B"}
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



GUT = ["esophagus", "stomach", "intestine", "liver", "gallbladder", "bile_duct", "pharyngeal_jaws",
       "gill_rakers_l", "gill_rakers_r", "gill_arches_l", "gill_arches_r", "mouth", "skull", "vent",
       "hepatic_portal_vein", "body", "buccal_cavity"]
show(GUT)
faint(["body"], 0.10)
faint(["skull", "buccal_cavity"], 0.25)
faint(["liver"], 0.30)
faint(["esophagus", "stomach", "intestine"], 0.55)
path_spheres(only=["food_main", "bile"], radius=0.0018)
look((0.21, 1.5, -0.045), (0.21, 0.0, -0.045), ortho=0.62)
cam.rotation_euler = (math.radians(90), 0.0, math.radians(180))     # from the fish's left, head on the left
sc.render.filepath = os.path.join(OUT, "digestive.png")
bpy.ops.render.render(write_still=True)
print("WROTE", sc.render.filepath)

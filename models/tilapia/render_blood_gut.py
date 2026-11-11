"""Preview of the gut blood route (path_blood_gut_*) in tilapia.blend (EEVEE): left side view of the gut,
liver, gut artery (part of dorsal_aorta), portal and hepatic veins with the blood_gut empties coloured by
the part they sit in (artery red, intestine capillary green, portal vein purple, liver orange, hepatic vein
blue, sinus venosus yellow), plus a ventral view.

  "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" --background --factory-startup \
      --python models/tilapia/render_blood_gut.py

Writes models/tilapia/previews/blood_gut.png (side) and blood_gut_bottom.png (from below).  The spheres
exist only in this preview session.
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


PART_COLS.update({"intestine": "#3BD13B", "hepatic_portal_vein": "#B04DFF", "liver": "#FF9A2A",
                  "hepatic_vein": "#3D6BFF", "sinus_venosus": "#FFE14D"})
GUTV = ["esophagus", "stomach", "intestine", "liver", "gallbladder", "dorsal_aorta", "hepatic_portal_vein",
        "hepatic_vein", "sinus_venosus", "atrium", "ventricle", "bulbus_arteriosus", "body", "spleen", "kidney",
        "swim_bladder", "cardinal_veins"]
show(GUTV)
faint(["body"], 0.08)
faint(["liver", "swim_bladder", "kidney"], 0.25)
faint(["esophagus", "stomach", "intestine", "gallbladder", "spleen"], 0.40)
path_spheres(only=["blood_gut"], by_part=True, radius=0.0013)
look((0.10, 1.5, -0.06), (0.10, 0.0, -0.06), ortho=0.40)
cam.rotation_euler = (math.radians(90), 0.0, math.radians(180))     # from the fish's left, head on the left
sc.render.filepath = os.path.join(OUT, "blood_gut.png")
bpy.ops.render.render(write_still=True)
print("WROTE", sc.render.filepath)
look((0.10, 0.0, -1.5), (0.10, 0.0, 0.0), ortho=0.40, up="Y")
cam.rotation_euler = (math.radians(180), 0.0, math.radians(180))
sc.render.filepath = os.path.join(OUT, "blood_gut_bottom.png")
bpy.ops.render.render(write_still=True)
print("WROTE", sc.render.filepath)

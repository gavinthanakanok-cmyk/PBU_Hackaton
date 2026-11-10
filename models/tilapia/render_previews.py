"""Render preview images of tilapia.blend with EEVEE.

  "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" --background --factory-startup \
      --python models/tilapia/render_previews.py [-- view1 view2 ...]

Writes PNGs to models/tilapia/previews/.
"""
import bpy, os, sys, math
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "previews")
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=os.path.join(HERE, "tilapia.blend"))
sc = bpy.context.scene
sc.render.engine = "BLENDER_EEVEE"
sc.render.resolution_x, sc.render.resolution_y = 1400, 900
sc.render.film_transparent = False
try:
    sc.eevee.taa_render_samples = 32
except Exception:
    pass
sc.view_settings.view_transform = "Standard"
sc.view_settings.look = "None"

world = bpy.data.worlds.new("preview_world")
sc.world = world
world.use_nodes = True
bg = world.node_tree.nodes["Background"]
bg.inputs["Color"].default_value = (0.62, 0.68, 0.72, 1)
bg.inputs["Strength"].default_value = 0.9


def light(name, kind, loc, rot, energy, size=1.0):
    ld = bpy.data.lights.new(name, kind)
    ld.energy = energy
    if kind == "AREA":
        ld.size = size
    ob = bpy.data.objects.new(name, ld)
    ob.location, ob.rotation_euler = loc, rot
    sc.collection.objects.link(ob)
    return ob


light("key", "SUN", (0, 0, 3), (math.radians(35), math.radians(-20), math.radians(30)), 3.0)
light("fill", "SUN", (0, 0, 3), (math.radians(-60), math.radians(10), math.radians(200)), 1.0)
light("rim", "SUN", (0, 0, 3), (math.radians(120), 0, math.radians(90)), 0.8)

cam_data = bpy.data.cameras.new("cam")
cam = bpy.data.objects.new("cam", cam_data)
sc.collection.objects.link(cam)
sc.camera = cam
arm = bpy.data.objects["rig"]


def look_at(loc, target):
    cam.location = Vector(loc)
    d = Vector(target) - Vector(loc)
    cam.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def set_pose(action=None, frame=0):
    ad = arm.animation_data
    for tr in ad.nla_tracks:
        tr.mute = True
    if action is None:
        ad.action = None
        for pb in arm.pose.bones:
            pb.rotation_quaternion = (1, 0, 0, 0)
    else:
        act = bpy.data.actions[action]
        ad.action = act
        try:
            if act.slots:
                ad.action_slot = act.slots[0]
        except Exception:
            pass
    sc.frame_set(frame)


VIEWS = {
    # name: (ortho_scale or None, location, target, lens, action, frame, resolution)
    "side": (1.15, (0, 3, 0.02), (0, 0, 0.02), None, None, 0),
    "side_right": (1.15, (0, -3, 0.02), (0, 0, 0.02), None, None, 0),
    "top": (1.15, (0, 0, 3), (0, 0, 0), None, None, 0),
    "bottom": (1.15, (0, 0, -3), (0, 0, 0), None, None, 0),
    "front": (0.65, (3, 0, 0.02), (0, 0, 0.02), None, None, 0),
    "three_quarter": (None, (1.05, 1.15, 0.45), (0.0, 0.0, 0.0), 50, None, 0),
    "head_closeup": (None, (0.62, 0.42, 0.10), (0.30, 0.03, 0.0), 50, None, 0),
    "breathe_open": (None, (0.15, 0.50, 0.05), (0.25, 0.03, -0.01), 50, "breathe", 24),
    "breathe_open_rear": (None, (-0.10, 0.40, -0.12), (0.24, 0.04, -0.02), 50, "breathe", 24),
    "breathe_side_full": (1.15, (0, 3, 0.02), (0, 0, 0.02), None, "breathe", 24),
    "breathe_open_side": (0.42, (0.27, 3, 0.0), (0.27, 0, 0.0), None, "breathe", 24),
    "breathe_mouth": (None, (0.75, 0.30, 0.02), (0.43, 0.02, -0.03), 50, "breathe", 0),
    "mouth_closed": (None, (0.75, 0.30, 0.02), (0.43, 0.02, -0.03), 50, None, 0),
    "caudal_closeup": (None, (-0.30, 0.45, 0.05), (-0.42, 0.0, 0.0), 50, None, 0),
    "throat": (None, (0.45, 0.25, -0.30), (0.28, 0.0, -0.10), 50, "breathe", 24),
    "swim_top": (1.25, (0, 0, 3), (0, 0, 0), None, "swim", 6),
    "hover_3q": (None, (1.05, 1.15, 0.45), (0.0, 0.0, 0.0), 50, "hover", 9),
    "hover_front": (0.75, (3, 0, 0.02), (0, 0, 0.02), None, "hover", 9),
}

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
names = argv or list(VIEWS)
for name in names:
    ortho, loc, tgt, lens, action, frame = VIEWS[name]
    if ortho:
        cam_data.type = "ORTHO"
        cam_data.ortho_scale = ortho
    else:
        cam_data.type = "PERSP"
        cam_data.lens = lens
    cam_data.clip_start, cam_data.clip_end = 0.01, 20
    if name == "top" or name == "swim_top":
        cam.location = Vector(loc)
        cam.rotation_euler = (0, 0, 0)
    elif name == "bottom":
        cam.location = Vector(loc)
        cam.rotation_euler = (math.pi, 0, 0)
    else:
        look_at(loc, tgt)
    set_pose(action, frame)
    sc.render.filepath = os.path.join(OUT, name + ".png")
    bpy.ops.render.render(write_still=True)
    print("RENDERED", sc.render.filepath)

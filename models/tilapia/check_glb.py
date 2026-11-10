"""Validate web/public/models/tilapia.glb against specs/tilapia-external.md (sections 1-3) and
specs/tilapia-internal.md (sections 2-3): 20 external + 30 internal objects, 3 animations, budgets.

  python models/tilapia/check_glb.py [path/to/tilapia.glb]

Pure Python (no dependencies): parses the GLB container and its JSON chunk.
Exits with code 1 if any check fails.
"""
import json, os, struct, sys

HERE = os.path.dirname(os.path.abspath(__file__))
DEFAULT = os.path.join(HERE, "..", "..", "web", "public", "models", "tilapia.glb")

REQUIRED_OBJECTS = [
    "body", "mouth", "eye_l", "eye_r", "nostril_l", "nostril_r", "operculum_l", "operculum_r",
    "lateral_line_l", "lateral_line_r", "fin_dorsal", "fin_pectoral_l", "fin_pectoral_r",
    "fin_pelvic_l", "fin_pelvic_r", "fin_anal", "fin_caudal", "vent", "gill_l", "gill_r",
]
INTERNAL_OBJECTS = [
    "skull", "vertebral_column", "ribs_l", "ribs_r", "fin_rays", "fin_supports", "pectoral_girdle_l",
    "pectoral_girdle_r", "pelvic_girdle", "myomeres_l", "myomeres_r", "red_muscle_l", "red_muscle_r", "brain",
    "spinal_cord", "sinus_venosus", "atrium", "ventricle", "bulbus_arteriosus", "esophagus", "stomach", "intestine",
    "liver", "gallbladder", "spleen", "swim_bladder", "kidney", "urinary_bladder", "gonad_l", "gonad_r",
]
ALL_OBJECTS = REQUIRED_OBJECTS + INTERNAL_OBJECTS
REQUIRED_ANIMS = {"swim": 1.0, "breathe": 2.0, "hover": 1.5}
MAX_BYTES = 5 * 1024 * 1024
MAX_TRIS = 120000


def load(path):
    data = open(path, "rb").read()
    magic, version, length = struct.unpack_from("<4sII", data, 0)
    assert magic == b"glTF" and version == 2, "not a glTF 2.0 binary"
    off, js, binchunk = 12, None, None
    while off < length:
        clen, ctype = struct.unpack_from("<II", data, off)
        chunk = data[off + 8: off + 8 + clen]
        if ctype == 0x4E4F534A:
            js = json.loads(chunk.decode("utf-8"))
        elif ctype == 0x004E4942:
            binchunk = chunk
        off += 8 + clen
    return data, js, binchunk


def main():
    path = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else DEFAULT)
    data, g, binchunk = load(path)
    ok = True

    def check(cond, msg):
        nonlocal ok
        print(("  [OK]   " if cond else "  [FAIL] ") + msg)
        ok = ok and cond

    size = len(data)
    print("file:", path)
    print("size: %d bytes (%.2f MB)" % (size, size / 1048576))
    print("extensionsUsed:", g.get("extensionsUsed", []))

    nodes = g.get("nodes", [])
    meshes = g.get("meshes", [])
    acc = g.get("accessors", [])
    mesh_nodes = {n["name"]: n for n in nodes if "mesh" in n}
    joints = set()
    for sk in g.get("skins", []):
        joints.update(sk["joints"])

    print("\nmesh objects (node name -> mesh name, triangles, skinned):")
    total = 0
    for n in nodes:
        if "mesh" not in n:
            continue
        m = meshes[n["mesh"]]
        tris = 0
        for p in m["primitives"]:
            if p.get("mode", 4) != 4:
                continue
            if "indices" in p:
                tris += acc[p["indices"]]["count"] // 3
            else:
                tris += acc[p["attributes"]["POSITION"]]["count"] // 3
        total += tris
        print("  %-16s mesh=%-16s tris=%6d  skin=%s" % (n["name"], m.get("name"), tris, "skin" in n))
    print("total triangles:", total)

    print("\nbones (joints):", ", ".join(nodes[j]["name"] for j in sorted(joints)))

    print("\nmaterials:")
    for mt in g.get("materials", []):
        print("  %-22s alphaMode=%-6s doubleSided=%s" % (mt.get("name"), mt.get("alphaMode", "OPAQUE"),
                                                        mt.get("doubleSided", False)))
    print("images:")
    for im in g.get("images", []):
        bv = g["bufferViews"][im["bufferView"]] if "bufferView" in im else None
        print("  %-22s %-10s %7d bytes" % (im.get("name"), im.get("mimeType"), bv["byteLength"] if bv else 0))

    print("\nanimations:")
    anims = {}
    for a in g.get("animations", []):
        dur = 0.0
        for s in a["samplers"]:
            dur = max(dur, acc[s["input"]].get("max", [0])[0])
        targets = sorted({nodes[c["target"]["node"]]["name"] for c in a["channels"]})
        paths = sorted({c["target"]["path"] for c in a["channels"]})
        keys = acc[a["samplers"][0]["input"]]["count"]
        anims[a["name"]] = dur
        print("  %-8s duration=%.3f s  keys=%d  channels=%d  paths=%s" % (a["name"], dur, keys, len(a["channels"]),
                                                                       paths))
        print("           bones: %s" % ", ".join(targets))

    NCOMP = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}

    def read_floats(ai):
        a = acc[ai]
        bv = g["bufferViews"][a["bufferView"]]
        n = NCOMP[a["type"]]
        stride = bv.get("byteStride", 4 * n)
        base = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
        return [struct.unpack_from("<%df" % n, binchunk, base + i * stride) for i in range(a["count"])]

    seam = {}
    for a in g.get("animations", []):
        worst = 0.0
        for c in a["channels"]:
            out = read_floats(a["samplers"][c["sampler"]]["output"])
            worst = max(worst, max(abs(x - y) for x, y in zip(out[0], out[-1])))
        seam[a["name"]] = worst

    print("\nchecks:")
    check(len(REQUIRED_OBJECTS) == 20 and len(INTERNAL_OBJECTS) == 30 and len(set(ALL_OBJECTS)) == 50,
          "contract lists: 20 external + 30 internal names")
    for name in ALL_OBJECTS:
        check(name in mesh_nodes, "object '%s' exists as a mesh node" % name)
    for name in ALL_OBJECTS:
        if name in mesh_nodes:
            check("skin" in mesh_nodes[name], "object '%s' is skinned to the armature" % name)
    for name, worst in sorted(seam.items()):
        check(worst < 1e-4, "animation '%s' loops seamlessly (first key == last key, max diff %.1e)" % (name, worst))
    mats_used = []
    for name in ALL_OBJECTS:
        if name in mesh_nodes:
            prims = meshes[mesh_nodes[name]["mesh"]]["primitives"]
            check(len(prims) == 1, "object '%s' is a single primitive (one clickable mesh)" % name)
            mats_used.append(prims[0].get("material"))
    check(len(set(mats_used)) == len(mats_used), "every part has its own material")
    gm = g.get("materials", [])
    for name in INTERNAL_OBJECTS:
        if name in mesh_nodes:
            mi = meshes[mesh_nodes[name]["mesh"]]["primitives"][0].get("material")
            check(mi is not None and not gm[mi].get("doubleSided", False),
                  "internal object '%s' has a single-sided material" % name)
    names = [n.get("name") for n in nodes]
    dup = sorted({n for n in names if names.count(n) > 1})
    check(not dup, "node names are unique %s" % (dup or ""))
    for name, dur in REQUIRED_ANIMS.items():
        check(name in anims and abs(anims[name] - dur) < 1e-3,
              "animation '%s' exists with duration %.1f s (found %s)" % (name, dur, anims.get(name)))
    check(size <= MAX_BYTES, "file size <= 5 MB")
    check(total <= MAX_TRIS, "triangles <= 120000")
    check("KHR_draco_mesh_compression" not in g.get("extensionsUsed", []), "no Draco compression")
    check(g.get("asset", {}).get("version") == "2.0", "glTF 2.0")
    print("\nRESULT:", "PASS" if ok else "FAIL")
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()

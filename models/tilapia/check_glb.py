"""Validate the tilapia model against specs/tilapia-external.md (sections 1-3),
specs/tilapia-internal.md (sections 2-3) and specs/tilapia-systems-circ-resp.md (sections 1-3, 6):
20 external + 30 internal + 14 circulatory/respiratory objects, 4 animations (heartbeat keys only the
heart bones; swim, breathe and hover key none of them), flow-path empties path_<id>_<NN>, budgets.

  python models/tilapia/check_glb.py [web.glb] [--raw raw.glb]

  web.glb  default web/public/models/tilapia.glb: the compressed web file
           (KHR_mesh_quantization + EXT_meshopt_compression + EXT_texture_webp, made by
           models/tools/compress_glb.mjs).  Checked from its JSON chunk: object names, skinning,
           one primitive and one own material per part, animations and durations, triangle count,
           extensions (no Draco, only the allowed ones), file size.
  raw.glb  default models/tilapia/tilapia.raw.glb: the uncompressed Blender export (float data).
           Checked the same way, plus the data checks that need decoded buffers (seamless loops), and
           compared with the web file (same nodes, triangles, materials, animations).
           If it is missing (it is git-ignored) those checks are skipped, not failed.

Pure Python (no dependencies): parses the GLB container and its JSON chunk.
Exits with code 1 if any check fails.
"""
import json, os, struct, sys

HERE = os.path.dirname(os.path.abspath(__file__))
DEFAULT = os.path.join(HERE, "..", "..", "web", "public", "models", "tilapia.glb")
DEFAULT_RAW = os.path.join(HERE, "tilapia.raw.glb")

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
# specs/tilapia-systems-circ-resp.md section 1: 10 groups -> 14 objects
CIRC_GROUPS = {
    "ventral_aorta": ["ventral_aorta"],
    "afferent_branchial": ["afferent_branchial_l", "afferent_branchial_r"],
    "efferent_branchial": ["efferent_branchial_l", "efferent_branchial_r"],
    "dorsal_aorta": ["dorsal_aorta"],
    "cardinal_veins": ["cardinal_veins"],
    "hepatic_portal_vein": ["hepatic_portal_vein"],
    "hepatic_vein": ["hepatic_vein"],
    "buccal_cavity": ["buccal_cavity"],
    "opercular_cavity": ["opercular_cavity_l", "opercular_cavity_r"],
    "gill_arches": ["gill_arches_l", "gill_arches_r"],
}
CIRC_OBJECTS = [n for g in CIRC_GROUPS.values() for n in g]
# specs/tilapia-systems-digestive.md section 1: 3 groups -> 4 objects
DIGEST_OBJECTS = ["pharyngeal_jaws", "gill_rakers_l", "gill_rakers_r", "bile_duct"]
ALL_OBJECTS = REQUIRED_OBJECTS + INTERNAL_OBJECTS + CIRC_OBJECTS + DIGEST_OBJECTS
REQUIRED_ANIMS = {"swim": 1.0, "breathe": 2.0, "hover": 1.5, "heartbeat": 1.0, "feed": 1.5}
PHARYNX_BONE_PREFIX = "b_pharyn"
FEED_BONES = {"b_jaw", "b_pharyn_lower", "b_pharyn_upper"}
GUT_T_PARTS = ["esophagus", "stomach", "intestine"]
HEART_BONE_PREFIX = "b_heart"
HEART_PARTS = ["sinus_venosus", "atrium", "ventricle", "bulbus_arteriosus"]
# specs/tilapia-systems-circ-resp.md section 2 (minimum list)
PATH_IDS = ["blood_heart", "blood_to_gills_l", "blood_to_gills_r", "blood_from_gills_l", "blood_from_gills_r",
            "blood_head", "blood_trunk", "blood_gut", "water_l", "water_r", "food_main", "bile"]
PATH_MAX_GAP = 0.02
MAX_BYTES = 4 * 1024 * 1024          # specs/tilapia-internal-detail.md section 4: compressed glb incl. textures
WEB_TARGET_BYTES = MAX_BYTES
MAX_TRIS = 200000                    # specs/tilapia-internal-detail.md section 4
WEB_EXTENSIONS = {"KHR_mesh_quantization", "EXT_meshopt_compression", "EXT_texture_webp"}
NCOMP = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4}

ok = True


def check(cond, msg):
    global ok
    print(("  [OK]   " if cond else "  [FAIL] ") + msg)
    ok = ok and cond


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


def summarize(path, verbose):
    """Facts read from the JSON chunk only (valid for compressed and uncompressed files)."""
    data, g, binchunk = load(path)
    nodes, meshes, acc = g.get("nodes", []), g.get("meshes", []), g.get("accessors", [])
    S = {"path": path, "size": len(data), "g": g, "bin": binchunk, "tris": {}, "mat": {}, "prims": {}, "skin": {},
         "anims": {}, "ext_used": sorted(g.get("extensionsUsed", [])),
         "ext_req": sorted(g.get("extensionsRequired", []))}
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
        S["tris"][n["name"]] = tris
        S["prims"][n["name"]] = len(m["primitives"])
        S["mat"][n["name"]] = [p.get("material") for p in m["primitives"]]
        S["skin"][n["name"]] = "skin" in n
    for a in g.get("animations", []):
        dur = 0.0
        for s in a["samplers"]:
            dur = max(dur, acc[s["input"]].get("max", [0])[0])
        S["anims"][a["name"]] = (round(dur, 4), len(a["channels"]))
    S["total"] = sum(S["tris"].values())
    if verbose:
        print("file:", path)
        print("size: %d bytes (%.2f MB)" % (S["size"], S["size"] / 1048576))
        print("extensionsUsed:", S["ext_used"])
        print("extensionsRequired:", S["ext_req"])
        print("\nmesh objects (node name -> mesh name, triangles, skinned):")
        for n in nodes:
            if "mesh" in n:
                print("  %-18s mesh=%-18s tris=%6d  skin=%s" % (n["name"], meshes[n["mesh"]].get("name"),
                                                                S["tris"][n["name"]], "skin" in n))
        print("total triangles:", S["total"])
        joints = set()
        for sk in g.get("skins", []):
            joints.update(sk["joints"])
        print("\nskins: %d   bones (joints): %s" % (len(g.get("skins", [])),
                                                    ", ".join(nodes[j]["name"] for j in sorted(joints))))
        print("\nmaterials:")
        for mt in g.get("materials", []):
            print("  %-24s alphaMode=%-6s doubleSided=%s" % (mt.get("name"), mt.get("alphaMode", "OPAQUE"),
                                                            mt.get("doubleSided", False)))
        print("images:")
        for im in g.get("images", []):
            bv = g["bufferViews"][im["bufferView"]] if "bufferView" in im else None
            print("  %-24s %-10s %7d bytes" % (im.get("name"), im.get("mimeType"), bv["byteLength"] if bv else 0))
        print("\nanimations:")
        for a in g.get("animations", []):
            targets = sorted({nodes[c["target"]["node"]]["name"] for c in a["channels"]})
            paths = sorted({c["target"]["path"] for c in a["channels"]})
            keys = acc[a["samplers"][0]["input"]]["count"]
            print("  %-8s duration=%.3f s  keys=%d  channels=%d  paths=%s" % (
                a["name"], S["anims"][a["name"]][0], keys, len(a["channels"]), paths))
            print("           bones: %s" % ", ".join(targets))
    return S


def contract_checks(S, label):
    """Checks that hold for both the raw and the web file."""
    g = S["g"]
    print("\nchecks (%s):" % label)
    check(len(REQUIRED_OBJECTS) == 20 and len(INTERNAL_OBJECTS) == 30 and len(CIRC_GROUPS) == 10
          and len(set(ALL_OBJECTS)) == 68,
          "contract lists: 20 external + 30 internal + 10 circ/resp groups (14 names) + 4 digestive")
    missing = [n for n in ALL_OBJECTS if n not in S["tris"]]
    check(not missing, "all 68 objects exist as mesh nodes %s" % (missing or ""))
    for grp, names in CIRC_GROUPS.items():
        miss = [n for n in names if n not in S["tris"]]
        check(not miss, "circ/resp group %-20s -> %s %s" % (grp, ", ".join(names), ("MISSING %s" % miss) if miss else ""))
    unskinned = [n for n in ALL_OBJECTS if n in S["skin"] and not S["skin"][n]]
    check(not unskinned, "every object is skinned to the armature %s" % (unskinned or ""))
    multi = [n for n in ALL_OBJECTS if S["prims"].get(n, 1) != 1]
    check(not multi, "every object is a single primitive (one clickable mesh) %s" % (multi or ""))
    mats_used = [S["mat"][n][0] for n in ALL_OBJECTS if n in S["mat"]]
    check(None not in mats_used and len(set(mats_used)) == len(mats_used), "every part has its own material")
    gm = g.get("materials", [])
    names_ok = all(gm[S["mat"][n][0]].get("name") == "mat_" + n for n in ALL_OBJECTS if n in S["mat"])
    check(names_ok, "material of part <id> is named mat_<id>")
    ds = [n for n in INTERNAL_OBJECTS + CIRC_OBJECTS + DIGEST_OBJECTS if n in S["mat"] and gm[S["mat"][n][0]].get("doubleSided", False)]
    check(not ds, "internal objects have single-sided materials %s" % (ds or ""))
    names = [n.get("name") for n in g.get("nodes", [])]
    dup = sorted({n for n in names if names.count(n) > 1})
    check(not dup, "node names are unique %s" % (dup or ""))
    for name, dur in REQUIRED_ANIMS.items():
        found = S["anims"].get(name, (None,))[0]
        check(found is not None and abs(found - dur) < 1e-3,
              "animation '%s' exists with duration %.1f s (found %s)" % (name, dur, found))
    anim_checks(S)
    path_checks(S)
    if "ext_used" in S and "EXT_meshopt_compression" in S["ext_used"]:      # the budget is for the web file;
        check(S["size"] <= MAX_BYTES, "file size %.2f MB <= 4 MB" % (S["size"] / 1048576))   # raw: reported
    check(S["total"] <= MAX_TRIS, "triangles %d <= %d" % (S["total"], MAX_TRIS))
    gm_ = g.get("meshes", [])
    for n in GUT_T_PARTS:
        node = next((x for x in g.get("nodes", []) if x.get("name") == n and "mesh" in x), None)
        attrs = gm_[node["mesh"]]["primitives"][0]["attributes"] if node else {}
        check("_GUT_T" in attrs, "%s has vertex attribute _GUT_T (peristalsis, three.js: _gut_t) %s" % (
            n, ("accessor componentType %s normalized=%s" % (g["accessors"][attrs["_GUT_T"]].get("componentType"),
                                                            g["accessors"][attrs["_GUT_T"]].get("normalized", False)))
            if "_GUT_T" in attrs else ""))
    check("KHR_draco_mesh_compression" not in S["ext_used"], "no Draco compression")
    check(g.get("asset", {}).get("version") == "2.0", "glTF 2.0")


def anim_checks(S):
    """heartbeat keys only heart bones; swim, breathe and hover key no heart bone (so they can play together)."""
    g = S["g"]
    nodes = g.get("nodes", [])
    joints = set()
    for sk in g.get("skins", []):
        joints.update(sk["joints"])
    heart_bones = sorted(nodes[j]["name"] for j in joints if nodes[j].get("name", "").startswith(HEART_BONE_PREFIX))
    check(len(heart_bones) == 4, "4 heart bones in the skin %s" % heart_bones)
    for a in g.get("animations", []):
        targets = {nodes[c["target"]["node"]]["name"] for c in a["channels"]}
        hb = sorted(t for t in targets if t.startswith(HEART_BONE_PREFIX))
        if a["name"] == "heartbeat":
            other = sorted(t for t in targets if not t.startswith(HEART_BONE_PREFIX))
            check(not other and len(hb) == 4, "heartbeat keys only the 4 heart bones (%s)%s" % (
                ", ".join(hb), (" ALSO %s" % other) if other else ""))
        elif a["name"] in ("swim", "breathe", "hover"):
            check(not hb, "%s keys no heart bone %s" % (a["name"], hb or ""))
        if a["name"] == "feed":
            other = sorted(targets - FEED_BONES)
            check(not other and targets == FEED_BONES, "feed keys only %s%s" % (
                ", ".join(sorted(targets)), (" ALSO %s" % other) if other else ""))
        else:
            pb = sorted(t for t in targets if t.startswith(PHARYNX_BONE_PREFIX))
            check(not pb, "%s keys no pharyngeal-jaw bone %s" % (a["name"], pb or ""))
    # the heart chambers must be weighted to the heart bones, or heartbeat would move nothing
    for n in HEART_PARTS:
        node = next((x for x in nodes if x.get("name") == n and "skin" in x), None)
        prims = g["meshes"][node["mesh"]]["primitives"] if node else []
        check(node is not None and all("JOINTS_0" in p["attributes"] for p in prims), "heart part %s is skinned" % n)


def _qmat(t, r, s):
    x, y, z, w = r
    R = [[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
         [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
         [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]
    return [[R[i][j] * s[j] for j in range(3)] + [t[i]] for i in range(3)] + [[0, 0, 0, 1]]


def _mm(A, Bm):
    return [[sum(A[i][k] * Bm[k][j] for k in range(4)) for j in range(4)] for i in range(4)]


def world_matrices(g):
    nodes = g.get("nodes", [])
    parent = {}
    for i, n in enumerate(nodes):
        for c in n.get("children", []):
            parent[c] = i
    cache = {}

    def W(i):
        if i not in cache:
            n = nodes[i]
            if "matrix" in n:
                m = n["matrix"]
                L = [[m[c * 4 + r] for c in range(4)] for r in range(4)]
            else:
                L = _qmat(n.get("translation", [0, 0, 0]), n.get("rotation", [0, 0, 0, 1]), n.get("scale", [1, 1, 1]))
            cache[i] = _mm(W(parent[i]), L) if i in parent else L
        return cache[i]
    return parent, W


def path_checks(S):
    """Flow-path empties path_<path_id>_<NN>: NN contiguous from 00, >= 2 per path, no mesh, parented to a
    bone (so they follow the animations), rest-pose spacing <= 0.02 TL (spec section 2)."""
    import re
    g = S["g"]
    nodes = g.get("nodes", [])
    joints = set()
    for sk in g.get("skins", []):
        joints.update(sk["joints"])
    parent, W = world_matrices(g)
    rx = re.compile(r"^path_(.+)_(\d\d+)$")
    paths = {}
    for i, n in enumerate(nodes):
        m = rx.match(n.get("name", ""))
        if m:
            paths.setdefault(m.group(1), []).append((int(m.group(2)), i))
    total = sum(len(v) for v in paths.values())
    missing = sorted(set(PATH_IDS) - set(paths))
    check(not missing, "all %d spec paths present, %d empties in %d paths %s" % (
        len(PATH_IDS), total, len(paths), missing or ""))
    for pid in sorted(paths):
        pts = sorted(paths[pid])
        nn = [k for k, _ in pts]
        contiguous = nn == list(range(len(nn)))
        mesh = [nodes[i]["name"] for _, i in pts if "mesh" in nodes[i]]
        nobone = [nodes[i]["name"] for _, i in pts if parent.get(i) not in joints]
        pos = [[W(i)[r][3] for r in range(3)] for _, i in pts]
        gap = max((sum((a[c] - b[c]) ** 2 for c in range(3)) ** 0.5 for a, b in zip(pos, pos[1:])), default=0.0)
        bones = sorted({nodes[parent[i]]["name"] for _, i in pts if i in parent})
        check(contiguous and len(pts) >= 2 and not mesh and not nobone and gap <= PATH_MAX_GAP,
              "path %-18s %3d empties NN 00..%02d contiguous=%s bone-parented=%s max gap %.4f TL  [%s]" % (
                  pid, len(pts), len(pts) - 1, contiguous, not nobone, gap, ", ".join(bones)))
    S["path_pos"] = {pid: [[W(i)[r][3] for r in range(3)] for _, i in sorted(v)] for pid, v in paths.items()}


def seam_checks(S):
    """Needs float animation data: run on the raw file."""
    g, binchunk, acc = S["g"], S["bin"], S["g"]["accessors"]

    def read_floats(ai):
        a = acc[ai]
        bv = g["bufferViews"][a["bufferView"]]
        n = NCOMP[a["type"]]
        stride = bv.get("byteStride", 4 * n)
        base = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
        return [struct.unpack_from("<%df" % n, binchunk, base + i * stride) for i in range(a["count"])]

    for a in g.get("animations", []):
        worst = 0.0
        for c in a["channels"]:
            out = read_floats(a["samplers"][c["sampler"]]["output"])
            worst = max(worst, max(abs(x - y) for x, y in zip(out[0], out[-1])))
        check(worst < 1e-4, "animation '%s' loops seamlessly (first key == last key, max diff %.1e)" % (a["name"], worst))


def main():
    args = sys.argv[1:]
    raw = DEFAULT_RAW
    if "--raw" in args:
        i = args.index("--raw")
        raw = args[i + 1]
        del args[i:i + 2]
    web = os.path.abspath(args[0] if args else DEFAULT)
    raw = os.path.abspath(raw)

    W = summarize(web, verbose=True)
    contract_checks(W, "web file")
    compressed = "EXT_meshopt_compression" in W["ext_used"]
    extra = sorted(set(W["ext_used"]) - WEB_EXTENSIONS)
    check(not extra, "only allowed extensions used (%s) %s" % (", ".join(sorted(WEB_EXTENSIONS)), extra or ""))
    check(set(W["ext_req"]) <= WEB_EXTENSIONS, "required extensions are ones the web loader supports %s" % W["ext_req"])
    check(compressed and "KHR_mesh_quantization" in W["ext_used"],
          "web file is quantised and meshopt-compressed (QA N-4)")
    check(W["size"] <= WEB_TARGET_BYTES, "web file %.2f MB <= 4.00 MB budget (internal-detail spec section 4)" % (W["size"] / 1048576))
    if compressed:
        fb = [b for b in W["g"].get("buffers", []) if b.get("extensions", {}).get("EXT_meshopt_compression", {}).get("fallback")]
        check(all("uri" not in b for b in fb), "meshopt fallback buffer has no data (extension is required) [%d]" % len(fb))

    if os.path.exists(raw) and os.path.abspath(raw) != web:
        print("\n" + "=" * 70)
        R = summarize(raw, verbose=False)
        print("raw file: %s\nsize: %d bytes (%.2f MB), %d triangles, extensions %s" % (
            raw, R["size"], R["size"] / 1048576, R["total"], R["ext_used"]))
        contract_checks(R, "raw file")
        seam_checks(R)
        print("\nchecks (web file vs raw file):")
        check(sorted(n.get("name") for n in W["g"]["nodes"]) == sorted(n.get("name") for n in R["g"]["nodes"]),
              "same node names")
        check(W["tris"] == R["tris"], "same triangles per object")
        wm = sorted(m.get("name") for m in W["g"].get("materials", []))
        rm = sorted(m.get("name") for m in R["g"].get("materials", []))
        check(wm == rm, "same materials (%d)" % len(wm))
        check(W["anims"] == R["anims"], "same animations, durations and channel counts %s" % W["anims"])
        dmax = 0.0
        for pid, pw in W.get("path_pos", {}).items():
            for a, b in zip(pw, R.get("path_pos", {}).get(pid, [])):
                dmax = max(dmax, sum((a[c] - b[c]) ** 2 for c in range(3)) ** 0.5)
        check(W.get("path_pos", {}).keys() == R.get("path_pos", {}).keys() and dmax < 1e-4,
              "path empties survive compression unchanged (max position change %.1e TL)" % dmax)
        print("  size: raw %.2f MB -> web %.2f MB (%.1f %%)" % (R["size"] / 1048576, W["size"] / 1048576,
                                                             100.0 * W["size"] / R["size"]))
    elif not compressed:
        seam_checks(W)
    else:
        print("\n  [SKIP] raw file %s not found: loop-seam checks need decoded data" % raw)
    print("\nRESULT:", "PASS" if ok else "FAIL")
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()

# Convert a .glb into a self-contained .gltf JSON (buffer embedded as a data URI).
# Usage: python -I tools/glb2gltf.py in.glb out.gltf.json
import json, struct, base64, sys
src, dst = sys.argv[1], sys.argv[2]
b = open(src, "rb").read()
magic, ver, length = struct.unpack_from("<4sII", b, 0)
assert magic == b"glTF" and ver == 2
off = 12; js = None; binc = None
while off < length:
    clen, ctype = struct.unpack_from("<II", b, off); data = b[off+8:off+8+clen]
    if ctype == 0x4E4F534A: js = json.loads(data.decode("utf-8"))
    elif ctype == 0x004E4942: binc = data
    off += 8 + clen
assert js and binc is not None
# Meshopt output adds fallback buffers (no data, never loaded); only buffer 0 holds the BIN chunk.
assert "uri" not in js["buffers"][0] and all(
    b.get("extensions", {}).get("EXT_meshopt_compression", {}).get("fallback") for b in js["buffers"][1:])
js["buffers"][0]["uri"] = "data:application/octet-stream;base64," + base64.b64encode(binc[:js["buffers"][0]["byteLength"]]).decode()
open(dst, "w", encoding="utf-8").write(json.dumps(js, separators=(",", ":")))
print("meshes", len(js.get("meshes", [])), "anims", [a.get("name") for a in js.get("animations", [])], "images", len(js.get("images", [])))

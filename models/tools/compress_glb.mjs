// Post-export optimisation of an animal .glb for the web (specs/tilapia-internal.md section 3, QA N-4).
//
//   node models/tools/compress_glb.mjs <raw.glb> <out.glb>
//
// Applies KHR_mesh_quantization + EXT_meshopt_compression (gltf-transform `meshopt`, level "high":
// reorder for size, quantize POSITION 14 bit / TEXCOORD 12 bit / WEIGHTS 8 bit, octahedral 8 bit
// normals, compressed animation samplers).  No Draco.  Textures are re-encoded as lossy WebP
// (EXT_texture_webp, quality 88, normal map 92, alpha kept, no resizing): about 3x smaller than the
// JPEG/PNG sources with no visible change at the sizes the web app shows them.
// Nothing is joined, merged, simplified or renamed: per-part meshes, nodes and materials survive.
//
// After writing, the output is decoded again and checked against the input:
//   - identical node / mesh / material / animation / texture names, same skinned nodes,
//     one primitive and one unique material per mesh node, same triangle counts,
//   - same animation names, channel counts and durations,
//   - bind-pose geometry error (world space, after the dequantisation stored in the skin IBMs):
//     every output vertex within 0.0005 TL of an input vertex, normals within 3 degrees.
// Exits with code 1 if any check fails.
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { meshopt, textureCompress } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'
import fs from 'node:fs'
import sharp from 'sharp'

const [, , SRC, DST] = process.argv
if (!SRC || !DST) {
  console.error('usage: node compress_glb.mjs <raw.glb> <out.glb>')
  process.exit(2)
}

await MeshoptEncoder.ready
await MeshoptDecoder.ready
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })

// ---------------------------------------------------------------------------------------------
function summary(doc) {
  const root = doc.getRoot()
  const s = { nodes: [], meshes: {}, materials: [], anims: {}, textures: [], skinned: [], perNodeMat: {} }
  for (const n of root.listNodes()) {
    s.nodes.push(n.getName())
    const m = n.getMesh()
    if (!m) continue
    if (n.getSkin()) s.skinned.push(n.getName())
    const prims = m.listPrimitives()
    let tris = 0
    for (const p of prims) tris += (p.getIndices() ? p.getIndices().getCount() : p.getAttribute('POSITION').getCount()) / 3
    s.meshes[n.getName()] = { mesh: m.getName(), prims: prims.length, tris }
    s.perNodeMat[n.getName()] = prims.map((p) => p.getMaterial() && p.getMaterial().getName())
  }
  s.materials = root.listMaterials().map((m) => m.getName())
  s.textures = root.listTextures().map((t) => t.getName())
  s.matProps = root.listMaterials().map((m) => [m.getName(), m.getAlphaMode(), m.getAlphaCutoff(), m.getDoubleSided(),
    m.getBaseColorFactor().map((x) => +x.toFixed(5)), +m.getRoughnessFactor().toFixed(5), +m.getMetallicFactor().toFixed(5),
    m.getBaseColorTexture() && m.getBaseColorTexture().getName(), m.getNormalTexture() && m.getNormalTexture().getName()])
  s.animData = {}
  for (const a of root.listAnimations()) {
    s.animData[a.getName()] = a.listChannels().map((c) => [c.getTargetNode().getName(), c.getTargetPath(),
      flat(c.getSampler().getInput()), flat(c.getSampler().getOutput())])
  }
  for (const a of root.listAnimations()) {
    let dur = 0
    for (const sm of a.listSamplers()) dur = Math.max(dur, sm.getInput().getMax([0])[0])
    s.anims[a.getName()] = { channels: a.listChannels().length, dur: +dur.toFixed(4) }
  }
  return s
}

/** Accessor values as a flat array, denormalised (quantised animation outputs are normalised ints). */
function flat(acc) {
  const out = []
  for (let i = 0; i < acc.getCount(); i++) out.push(...acc.getElement(i, []))
  return out
}

// column-major 4x4 helpers
const mul = (a, b) => {
  const o = new Array(16).fill(0)
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]
  return o
}
const xf = (m, p, w = 1) => [0, 1, 2].map((r) => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r] * w)

/** Bind-pose world-space positions and normals of every mesh node (dequantised). */
function bindGeometry(doc) {
  const out = {}
  for (const n of doc.getRoot().listNodes()) {
    const m = n.getMesh()
    if (!m) continue
    const skin = n.getSkin()
    let M = n.getWorldMatrix()
    if (skin) {
      // at rest every joint gives the same joint_world * IBM; use joint 0
      const ibm = skin.getInverseBindMatrices().getElement(0, [])
      M = mul(skin.listJoints()[0].getWorldMatrix(), ibm)
    }
    const P = []
    const N = []
    for (const p of m.listPrimitives()) {
      const pa = p.getAttribute('POSITION')
      const na = p.getAttribute('NORMAL')
      for (let i = 0; i < pa.getCount(); i++) {
        P.push(xf(M, pa.getElement(i, [])))
        if (na) {
          const v = xf(M, na.getElement(i, []), 0)
          const l = Math.hypot(...v) || 1
          N.push(v.map((x) => x / l))
        }
      }
    }
    out[n.getName()] = { P, N }
  }
  return out
}

function geomError(a, b) {
  // nearest input vertex for every output vertex (hash grid), reports max distance and max normal angle
  const h = 0.002
  const key = (p) => `${Math.floor(p[0] / h)},${Math.floor(p[1] / h)},${Math.floor(p[2] / h)}`
  const grid = new Map()
  a.P.forEach((p, i) => {
    const k = key(p)
    if (!grid.has(k)) grid.set(k, [])
    grid.get(k).push(i)
  })
  let dmax = 0
  let amax = 0
  b.P.forEach((p, j) => {
    const [gx, gy, gz] = [0, 1, 2].map((c) => Math.floor(p[c] / h))
    // nearest input vertex; among input vertices within the quantisation step of it (hard-edge or
    // UV-seam duplicates share a position), take the closest normal
    const cand = []
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
      for (const i of grid.get(`${gx + dx},${gy + dy},${gz + dz}`) || []) {
        const q = a.P[i]
        cand.push([Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), i])
      }
    }
    let best = Infinity
    let bestI = -1
    let bestA = 180
    for (const [d] of cand) best = Math.min(best, d)
    for (const [d, i] of cand) {
      if (d > best + 2e-4) continue
      let ang = 0
      if (a.N.length && b.N.length) {
        const c = a.N[i][0] * b.N[j][0] + a.N[i][1] * b.N[j][1] + a.N[i][2] * b.N[j][2]
        ang = (Math.acos(Math.min(1, Math.max(-1, c))) * 180) / Math.PI
      }
      if (ang < bestA) {
        bestA = ang
        bestI = i
      }
    }
    if (bestI < 0) best = Infinity
    dmax = Math.max(dmax, best)
    amax = Math.max(amax, bestA)
  })
  return { dmax, amax }
}

// ---------------------------------------------------------------------------------------------
const rawBytes = fs.statSync(SRC).size
const doc = await io.read(SRC)
const before = summary(doc)
const geoBefore = bindGeometry(doc)

await doc.transform(
  textureCompress({ encoder: sharp, targetFormat: 'webp', slots: /^normalTexture$/, quality: 92 }),
  textureCompress({ encoder: sharp, targetFormat: 'webp', slots: /^(?!normalTexture$).*/, quality: 88 }),
  meshopt({ encoder: MeshoptEncoder, level: 'high' }),
)

const glb = await io.writeBinary(doc)
fs.writeFileSync(DST, glb)

// ---------------------------------------------------------------------------------------------
const doc2 = await io.read(DST)
const after = summary(doc2)
const geoAfter = bindGeometry(doc2)
let ok = true
const check = (cond, msg) => {
  console.log((cond ? '  [OK]   ' : '  [FAIL] ') + msg)
  ok = ok && cond
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const sorted = (a) => [...a].sort()

console.log(`compress_glb: ${SRC}\n           -> ${DST}`)
console.log(`size: ${rawBytes} -> ${glb.byteLength} bytes (${(rawBytes / 1048576).toFixed(2)} MB -> ${(glb.byteLength / 1048576).toFixed(2)} MB, ${((100 * glb.byteLength) / rawBytes).toFixed(1)} %)`)
console.log('extensionsUsed:', doc2.getRoot().listExtensionsUsed().map((e) => e.extensionName).join(', '))
check(same(sorted(before.nodes), sorted(after.nodes)), `node names preserved (${after.nodes.length})`)
check(same(sorted(before.materials), sorted(after.materials)), `material names preserved (${after.materials.length})`)
check(same(sorted(before.textures), sorted(after.textures)), `texture names preserved (${after.textures.length})`)
check(same(sorted(before.skinned), sorted(after.skinned)), `skinned mesh nodes preserved (${after.skinned.length})`)
check(same(before.anims, after.anims), `animations preserved ${JSON.stringify(after.anims)}`)
check(same(before.matProps, after.matProps), 'material properties preserved (alpha mode, double sided, factors, textures)')
let animErr = 0
let animOk = true
for (const [name, chans] of Object.entries(before.animData)) {
  const c2 = after.animData[name] || []
  if (c2.length !== chans.length) animOk = false
  chans.forEach(([node, path, inp, outp], k) => {
    const [n2, p2, i2, o2] = c2[k] || []
    if (n2 !== node || p2 !== path || !i2 || i2.length !== inp.length || o2.length !== outp.length) { animOk = false; return }
    inp.forEach((x, i) => { animErr = Math.max(animErr, Math.abs(x - i2[i])) })
    if (path === 'rotation') {
      // q and -q are the same rotation (the meshopt quaternion filter may store either sign)
      for (let i = 0; i < outp.length; i += 4) {
        let dp = 0
        let dm = 0
        for (let c = 0; c < 4; c++) {
          dp = Math.max(dp, Math.abs(outp[i + c] - o2[i + c]))
          dm = Math.max(dm, Math.abs(outp[i + c] + o2[i + c]))
        }
        animErr = Math.max(animErr, Math.min(dp, dm))
      }
    } else outp.forEach((x, i) => { animErr = Math.max(animErr, Math.abs(x - o2[i])) })
  })
}
check(animOk && animErr < 1e-3, `animation channels keep targets and keys (max value error ${animErr.toExponential(2)})`)
let triOk = true
let matOk = true
const usedMats = []
for (const [n, m] of Object.entries(before.meshes)) {
  const a = after.meshes[n]
  if (!a || a.tris !== m.tris || a.prims !== m.prims || a.mesh !== m.mesh) triOk = false
  if (!same(before.perNodeMat[n], after.perNodeMat[n])) matOk = false
  usedMats.push(...(after.perNodeMat[n] || []))
}
check(triOk, 'every mesh node keeps its mesh name, primitive count and triangle count')
check(matOk && new Set(usedMats).size === usedMats.length, 'every mesh node keeps its own material')
let worst = { dmax: 0, amax: 0, dn: '', an: '' }
for (const n of Object.keys(geoBefore)) {
  const e = geomError(geoBefore[n], geoAfter[n])
  if (e.dmax > worst.dmax) Object.assign(worst, { dmax: e.dmax, dn: n })
  if (e.amax > worst.amax) Object.assign(worst, { amax: e.amax, an: n })
}
check(worst.dmax < 0.0005, `bind-pose position error max ${worst.dmax.toExponential(2)} TL (${worst.dn})`)
check(worst.amax < 3, `normal error max ${worst.amax.toFixed(2)} deg (${worst.an})`)
console.log(ok ? 'COMPRESS: PASS' : 'COMPRESS: FAIL')
process.exit(ok ? 0 : 1)

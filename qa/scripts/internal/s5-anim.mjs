// Animations with internal layers on: do internal parts bend with the body, and does anything poke out of the skin?
import { launch, openPage, shot, save, setLayers, setSkinOpacity, setCamera } from './lib.mjs'
const b = await launch()
const { page, logs } = await openPage(b, 'desktop')
const out = {}

// In-page analysis: inside test of every internal vertex against the skinned body (vertical ray parity on an XZ grid).
const analyse = () => page.evaluate(() => {
  const Q = window.__QA; const V = Q.scene.position.constructor
  const get = (n) => { let o = null; Q.scene.traverse((x) => { if (x.isMesh && x.name === n) o = x }); return o }
  const body = get('body'); const v = new V()
  const pos = body.geometry.attributes.position; const idx = body.geometry.index
  const P = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) { body.getVertexPosition(i, v); body.localToWorld(v); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z }
  let minX = 1e9, maxX = -1e9, minZ = 1e9, maxZ = -1e9
  for (let i = 0; i < pos.count; i++) { minX = Math.min(minX, P[i * 3]); maxX = Math.max(maxX, P[i * 3]); minZ = Math.min(minZ, P[i * 3 + 2]); maxZ = Math.max(maxZ, P[i * 3 + 2]) }
  const G = 96; const cx = (maxX - minX) / G; const cz = (maxZ - minZ) / G
  const grid = Array.from({ length: G * G }, () => [])
  const nt = idx.count / 3
  for (let t = 0; t < nt; t++) {
    const a = idx.getX(t * 3), b2 = idx.getX(t * 3 + 1), c = idx.getX(t * 3 + 2)
    const xs = [P[a * 3], P[b2 * 3], P[c * 3]], zs = [P[a * 3 + 2], P[b2 * 3 + 2], P[c * 3 + 2]]
    const i0 = Math.max(0, Math.floor((Math.min(...xs) - minX) / cx)), i1 = Math.min(G - 1, Math.floor((Math.max(...xs) - minX) / cx))
    const j0 = Math.max(0, Math.floor((Math.min(...zs) - minZ) / cz)), j1 = Math.min(G - 1, Math.floor((Math.max(...zs) - minZ) / cz))
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) grid[i * G + j].push(t)
  }
  const inside = (x, y, z) => {
    const i = Math.floor((x - minX) / cx), j = Math.floor((z - minZ) / cz)
    if (i < 0 || j < 0 || i >= G || j >= G) return false
    let up = 0, dn = 0
    for (const t of grid[i * G + j]) {
      const a = idx.getX(t * 3), b2 = idx.getX(t * 3 + 1), c = idx.getX(t * 3 + 2)
      const ax = P[a * 3], az = P[a * 3 + 2], bx = P[b2 * 3], bz = P[b2 * 3 + 2], qx = P[c * 3], qz = P[c * 3 + 2]
      const d = (bz - qz) * (ax - qx) + (qx - bx) * (az - qz); if (Math.abs(d) < 1e-14) continue
      const l1 = ((bz - qz) * (x - qx) + (qx - bx) * (z - qz)) / d, l2 = ((qz - az) * (x - qx) + (ax - qx) * (z - qz)) / d, l3 = 1 - l1 - l2
      if (l1 < 0 || l2 < 0 || l3 < 0) continue
      const yy = l1 * P[a * 3 + 1] + l2 * P[b2 * 3 + 1] + l3 * P[c * 3 + 1]
      if (yy > y) up++; else dn++
    }
    return (up % 2 === 1) && (dn % 2 === 1)
  }
  const internal = ['skull', 'vertebral_column', 'ribs_l', 'ribs_r', 'fin_supports', 'pectoral_girdle_l', 'pectoral_girdle_r', 'pelvic_girdle', 'myomeres_l', 'myomeres_r', 'red_muscle_l', 'red_muscle_r', 'brain', 'spinal_cord', 'sinus_venosus', 'atrium', 'ventricle', 'bulbus_arteriosus', 'esophagus', 'stomach', 'intestine', 'liver', 'gallbladder', 'spleen', 'swim_bladder', 'kidney', 'urinary_bladder', 'gonad_l', 'gonad_r', 'fin_rays']
  const res = {}
  for (const n of internal) {
    const o = get(n); const c = o.geometry.attributes.position.count; let outN = 0; const ex = []
    for (let i = 0; i < c; i++) { o.getVertexPosition(i, v); o.localToWorld(v); if (!inside(v.x, v.y, v.z)) { outN++; if (ex.length < 3) ex.push([+v.x.toFixed(3), +v.y.toFixed(3), +v.z.toFixed(3)]) } }
    res[n] = { verts: c, outside: outN, ex }
  }
  // bend: mean lateral (z) offset per x bin, body vs spine
  const bins = {}
  const acc = (o, key) => { const c = o.geometry.attributes.position.count; for (let i = 0; i < c; i += 1) { o.getVertexPosition(i, v); o.localToWorld(v); const bx = Math.round(v.x * 10) / 10; bins[bx] ??= {}; bins[bx][key] ??= [0, 0]; bins[bx][key][0] += v.z; bins[bx][key][1]++ } }
  acc(body, 'body'); acc(get('vertebral_column'), 'spine'); acc(get('intestine'), 'gut'); acc(get('myomeres_l'), 'myoL')
  const bend = Object.fromEntries(Object.entries(bins).sort((a, b) => +a[0] - +b[0]).map(([k, o]) => [k, Object.fromEntries(Object.entries(o).map(([kk, [s, n]]) => [kk, +(s / n).toFixed(4)]))]))
  return { res, bend }
})

await setLayers(page, { skin: true, muscle: true, skeleton: true, organ: true })
out.rest = await analyse()
// animate mode
await page.getByRole('radio', { name: /การทำงาน/ }).first().click().catch(async () => { await page.locator('.mode-tabs button', { hasText: 'การทำงาน' }).click() })
await page.waitForTimeout(800)
for (const anim of ['swim', 'breathe', 'hover']) {
  const names = { swim: 'ว่าย', breathe: 'หายใจ', hover: 'ลอยตัว' }
  await page.locator('.anim-btn', { hasText: names[anim] }).first().click(); await page.waitForTimeout(900)
  out[anim] = []
  for (let k = 0; k < 6; k++) {
    await page.waitForTimeout(170 + 37 * k)
    const r = await analyse()
    out[anim].push(r)
  }
}
// summarise: max extra outside verts vs rest, per part
const sum = {}
for (const anim of ['swim', 'breathe', 'hover']) {
  sum[anim] = {}
  for (const n of Object.keys(out.rest.res)) {
    const base = out.rest.res[n].outside
    const worst = Math.max(...out[anim].map((r) => r.res[n].outside))
    if (worst > base || base > 0) sum[anim][n] = { rest: base, worst, verts: out.rest.res[n].verts, ex: out[anim].find((r) => r.res[n].outside === worst).res[n].ex }
  }
}
out.summary = sum
// bend: largest |body z| bin during swim, compare spine
const sw = out.swim.map((r) => r.bend)
out.bendSample = sw.map((bd) => Object.fromEntries(Object.entries(bd).filter(([k]) => +k <= -0.2)))
console.log(JSON.stringify(sum, null, 1))
console.log(JSON.stringify(out.bendSample.slice(0, 3), null, 0))
console.log(JSON.stringify(out.rest.bend))
save('s5-anim.json', { summary: sum, bendSample: out.bendSample, rest: out.rest, logs })
await b.close()

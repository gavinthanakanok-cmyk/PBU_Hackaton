// Check 2: particles. (a) direction + colour along each blood path (circ s1), (b) share of particle centres inside
// a vessel/chamber mesh at rest and during swim (circ s5), (c) water timing vs mouth/operculum (resp s3).
import { launch, openPage, out, BASE2, sysMode, chooseSystem } from './lib.mjs'
import { installGeo } from './geo.mjs'
const b = await launch()
const { page, logs } = await openPage(b, 'desktop', { url: BASE2 })
await sysMode(page); await installGeo(page)
await page.evaluate(() => {
  const G = window.__GEO; const Q = window.__QA
  G.paths = {}; for (const id of ['blood_heart', 'blood_to_gills_l', 'blood_to_gills_r', 'blood_from_gills_l', 'blood_from_gills_r', 'blood_head', 'blood_trunk', 'blood_gut', 'water_l', 'water_r']) G.paths[id] = null
  G.inst = () => { const a = []; Q.scene.traverse((o) => { if (o.isInstancedMesh) a.push(o) }); return a }
  G.parts = () => { const M = new (Q.scene.matrix.constructor)(); const V = G.V; const [blood, water] = G.inst(); const take = (im) => { const out = []; for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, M); const s = M.elements[0]; const p = new V().setFromMatrixPosition(M); let c = null; if (im.instanceColor) { const C = im.instanceColor.array; c = [C[i * 3], C[i * 3 + 1], C[i * 3 + 2]] } out.push({ i, p, s, c }) } return out }; return { blood: take(blood), water: take(water) } }
  G.nearest = (p, ids) => { let best = { d: 1e9 }; for (const id of ids) { const pts = G.emptiesOf(id); pts.forEach((q, k) => { const d = q.distanceTo(p); if (d < best.d) best = { d, id, k, n: pts.length } }) } return best }
  G.restQ = (name) => { let bone = null; Q.scene.traverse((o) => { if (o.isBone && o.name === name) bone = o }); return bone }
})
const res = {}
// (a) circ s1: direction and colour
await page.waitForTimeout(2500)
res.colour = await page.evaluate(async () => {
  const G = window.__GEO; const ids = ['blood_heart', 'blood_to_gills_l', 'blood_to_gills_r', 'blood_from_gills_l', 'blood_from_gills_r', 'blood_head', 'blood_trunk', 'blood_gut']
  // sRGB->linear deoxy/oxy as stored in instanceColor (linear working space)
  const lin = (h) => { const c = [(h >> 16) & 255, (h >> 8) & 255, h & 255].map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))); return c }
  const D = lin(0x5b2a6e), O = lin(0xff2a2a)
  const o2 = (c) => { let num = 0, den = 0; for (let j = 0; j < 3; j++) { num += (c[j] - D[j]) * (O[j] - D[j]); den += (O[j] - D[j]) ** 2 } return num / den }
  const a = G.parts().blood.map((x) => ({ ...x, n: G.nearest(x.p, ids) }))
  await new Promise((r) => setTimeout(r, 400))
  const b2 = G.parts().blood
  const dir = {}; const col = {}
  a.forEach((x) => { const y = b2[x.i]; if (!y) return; const n2 = G.nearest(y.p, [x.n.id]); const k = x.n.id; (dir[k] ??= { fwd: 0, back: 0, same: 0 }); if (n2.k > x.n.k && n2.k - x.n.k < 6) dir[k].fwd++; else if (n2.k < x.n.k && x.n.k - n2.k < 6) dir[k].back++; else if (n2.k === x.n.k) dir[k].same++
    const bin = Math.floor((x.n.k / x.n.n) * 10); (col[k] ??= {}); (col[k][bin] ??= []).push(+o2(x.c).toFixed(2)) })
  const colAvg = {}; for (const k in col) { colAvg[k] = {}; for (const bn in col[k]) colAvg[k][bn] = +(col[k][bn].reduce((s, v) => s + v, 0) / col[k][bn].length).toFixed(2) }
  const offs = a.map((x) => x.n.d); offs.sort((p, q) => p - q)
  return { dir, colAvg, n: a.length, distToNearestEmpty: { med: +offs[offs.length >> 1].toFixed(4), p90: +offs[Math.floor(offs.length * 0.9)].toFixed(4), max: +offs[offs.length - 1].toFixed(4) }, radius: +a[0].s.toFixed(4) }
})
console.log('colour/dir', JSON.stringify(res.colour))
// (b) inside vessels, rest-ish (s1 has breathe+heartbeat) and swim (s5)
const insideShare = () => page.evaluate(() => {
  const G = window.__GEO; const V = ['sinus_venosus', 'atrium', 'ventricle', 'bulbus_arteriosus', 'ventral_aorta', 'afferent_branchial_l', 'afferent_branchial_r', 'efferent_branchial_l', 'efferent_branchial_r', 'dorsal_aorta', 'cardinal_veins', 'hepatic_portal_vein', 'hepatic_vein', 'gill_l', 'gill_r', 'brain', 'liver', 'intestine', 'kidney']
  const bl = G.parts().blood; let inV = 0, inBody = 0; const outsideBody = []
  for (const x of bl) { const v = V.some((n) => G.inside(n, x.p)); if (v) inV++; const ib = G.inside('body', x.p); if (ib) inBody++; else if (!v) outsideBody.push(G.ref(x.p)) }
  return { n: bl.length, inVessel: inV, share: +(inV / bl.length).toFixed(2), inBody, outsideBodyAndVessels: outsideBody.slice(0, 8), nOutside: outsideBody.length }
})
res.insideS1 = await insideShare(); console.log('inside s1', JSON.stringify(res.insideS1))
await page.locator('.step-dot').nth(4).click(); await page.waitForTimeout(2500)
res.insideSwim = []
for (let k = 0; k < 3; k++) { await page.waitForTimeout(300); res.insideSwim.push(await insideShare()) }
console.log('inside swim', JSON.stringify(res.insideSwim))
// pathway deviation during swim: particle to nearest empty of its own path
// (c) water timing in resp s3
await chooseSystem(page, 'ระบบหายใจ'); await page.locator('.step-dot').nth(2).click(); await page.waitForTimeout(2500)
res.water = await page.evaluate(async () => {
  const G = window.__GEO; const jaw = G.restQ('b_jaw'); const op = G.restQ('b_operc_l')
  const ang = (b) => +(b.quaternion.angleTo(b.userData.__restQuat) * 180 / Math.PI).toFixed(1)
  const rows = []
  const t0 = performance.now()
  while (performance.now() - t0 < 4200) {
    const w = G.parts().water.filter((x) => x.s > 0)
    let enter = 0, buccal = 0, gills = 0, cavity = 0, exit = 0
    for (const x of w) { const n = G.nearest(x.p, ['water_l', 'water_r']); const f = n.k / (n.n - 1); if (n.k <= 2) enter++; else if (f < 0.55) buccal++; else if (n.k <= 13) gills++; else if (n.k <= 18) cavity++; else exit++ }
    rows.push({ t: Math.round(performance.now() - t0), jaw: ang(jaw), op: ang(op), alive: w.length, enter, buccal, gills, cavity, exit })
    await new Promise((r) => setTimeout(r, 70))
  }
  return rows
})
const W = res.water; const jmax = Math.max(...W.map((r) => r.jaw)), omax = Math.max(...W.map((r) => r.op))
for (const r of W) console.log(String(r.t).padStart(5), 'mouth', (r.jaw / jmax).toFixed(2), 'oper', (r.op / omax).toFixed(2), 'alive', r.alive, 'enter', r.enter, 'buccal', r.buccal, 'gills', r.gills, 'cavity', r.cavity, 'exit', r.exit)
out('s3-particles.json', { ...res, logs })
await b.close()

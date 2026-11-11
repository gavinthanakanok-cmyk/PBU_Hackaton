// Model checks (run early, before the model is replaced): food_main / bile path organs vs arc length,
// _GUT_T attribute, new parts, feed clip bones.
import { launch, openPage, DBASE, dout, installGeoDev, toggleSys } from './dlib.mjs'
const b = await launch()
const { page, logs } = await openPage(b, 'desktop', { url: DBASE })
await toggleSys(page, 'ระบบย่อยอาหาร', 2500)
await installGeoDev(page)
const CANDS = ['mouth', 'buccal_cavity', 'pharyngeal_jaws', 'gill_rakers_l', 'gill_rakers_r', 'gill_arches_l', 'gill_arches_r', 'esophagus', 'stomach', 'intestine', 'vent', 'liver', 'gallbladder', 'bile_duct', 'body']
const r = await page.evaluate((CANDS) => {
  const G = window.__GEO; const out = {}
  for (const id of ['food_main', 'bile']) {
    const pts = G.emptiesOf(id); let L = 0; const cum = [0]
    for (let i = 1; i < pts.length; i++) { L += pts[i].distanceTo(pts[i - 1]); cum.push(L) }
    let maxGap = 0; for (let i = 1; i < pts.length; i++) maxGap = Math.max(maxGap, pts[i].distanceTo(pts[i - 1]))
    out[id] = { n: pts.length, length: +L.toFixed(4), maxGap: +maxGap.toFixed(4), pts: pts.map((p, i) => ({ i, t: +(cum[i] / L).toFixed(3), in: CANDS.filter((c) => G.inside(c, p)) })) }
  }
  const parts = {}; for (const n of ['pharyngeal_jaws', 'gill_rakers_l', 'gill_rakers_r', 'bile_duct', 'esophagus', 'stomach', 'intestine']) { const m = G.meshes.get(n); parts[n] = m ? { tris: (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3, attrs: Object.keys(m.geometry.attributes) } : null }
  const anims = []; window.__QA.scene.traverse((o) => { if (o.animations?.length) for (const a of o.animations) anims.push({ name: a.name, dur: +a.duration.toFixed(2), tracks: [...new Set(a.tracks.map((t) => t.name.split('.')[0]))] }) })
  const bones = []; window.__QA.scene.traverse((o) => { if (o.isBone && /phar|jaw|mouth|premax|lip/.test(o.name)) bones.push(o.name) })
  let tris = 0; window.__QA.scene.traverse((m) => { if (m.isMesh && !m.isInstancedMesh && m.geometry) tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3 })
  return { out, parts, anims, bones, tris }
}, CANDS)
r.logs = logs
dout('d0-path.json', r)
for (const id of ['food_main', 'bile']) { const o = r.out[id]; console.log(id, 'n', o.n, 'len', o.length, 'maxGap', o.maxGap); let prev = ''; for (const p of o.pts) { const k = p.in.filter((x) => x !== 'body').join('+') || (p.in.includes('body') ? 'body-only' : 'OUTSIDE'); if (k !== prev) console.log('  t', p.t, 'i', p.i, k); prev = k } }
console.log(JSON.stringify(r.parts)); console.log('bones', r.bones.join(','), 'tris', r.tris); for (const a of r.anims) console.log('anim', a.name, a.dur, a.tracks.join(','))
console.log('logs', JSON.stringify(logs.filter((l) => l.type !== 'debug' && l.type !== 'info')))
await b.close()

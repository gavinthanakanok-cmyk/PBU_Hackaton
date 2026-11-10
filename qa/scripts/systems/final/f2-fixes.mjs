// S-1..S-5 re-check with the checkbox UI: vessel-by-vessel particle colour (flat along vessels, change at
// exchange sites), share of particles inside vessels, tail lanes during swim, highlight hue, close-ups.
import { launch, openPage, BASE2 } from './flib.mjs'
import { toggleSys, fsnap, fout } from './flib.mjs'
import { installGeo, hookTarget, look } from '../geo.mjs'
const W = (x, y, lat) => [0.5 - x, y, -lat]
const b = await launch()
const { page, logs } = await openPage(b, 'desktop', { url: BASE2 })
await hookTarget(page)
await toggleSys(page, 'ระบบหมุนเวียนเลือด', 2500)
await page.locator('.vp__close').click(); await page.waitForTimeout(1500)
await installGeo(page)
await page.evaluate(() => {
  const G = window.__GEO; const Q = window.__QA
  G.inst = () => { const a = []; Q.scene.traverse((o) => { if (o.isInstancedMesh) a.push(o) }); return a }
  G.parts = () => { const M = new (Q.scene.matrix.constructor)(); const V = G.V; const [blood, water] = G.inst(); const take = (im) => { const out = []; for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, M); const s = M.elements[0]; const p = new V().setFromMatrixPosition(M); let c = null; if (im.instanceColor) { const C = im.instanceColor.array; c = [C[i * 3], C[i * 3 + 1], C[i * 3 + 2]] } out.push({ i, p, s, c }) } return out }; return { blood: take(blood), water: take(water) } }
  const lin = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255].map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)))
  const D = lin(0x5b2a6e), O = lin(0xff2a2a)
  G.o2 = (c) => { let num = 0, den = 0; for (let j = 0; j < 3; j++) { num += (c[j] - D[j]) * (O[j] - D[j]); den += (O[j] - D[j]) ** 2 } return num / den }
  G.VESSELS = ['sinus_venosus', 'atrium', 'ventricle', 'bulbus_arteriosus', 'ventral_aorta', 'afferent_branchial_l', 'afferent_branchial_r', 'gill_l', 'gill_r', 'efferent_branchial_l', 'efferent_branchial_r', 'dorsal_aorta', 'cardinal_veins', 'hepatic_portal_vein', 'hepatic_vein', 'liver', 'intestine', 'brain', 'kidney']
  G.byVessel = () => {
    const bl = G.parts().blood; const by = {}; let inside = 0
    for (const x of bl) {
      const v = G.VESSELS.find((n) => G.inside(n, x.p)) || '(none)'
      if (v !== '(none)') inside++
      const o = G.o2(x.c); (by[v] ??= []).push(o)
    }
    const sum = {}; for (const k in by) { const a = by[k].sort((p, q) => p - q); sum[k] = { n: a.length, min: +a[0].toFixed(2), med: +a[a.length >> 1].toFixed(2), max: +a[a.length - 1].toFixed(2) } }
    return { n: bl.length, inside, share: +(inside / bl.length).toFixed(2), radius: +(bl[0]?.s ?? 0).toFixed(4), sum }
  }
  G.tailLanes = () => {
    const bl = G.parts().blood; const rows = []
    for (const x of bl) { const r = G.ref(x.p); if (r[0] < 0.55 || r[0] > 0.85) continue; rows.push({ x: r[0], y: r[1], lat: r[2], o: G.o2(x.c), inA: G.inside('dorsal_aorta', x.p), inV: G.inside('cardinal_veins', x.p) }) }
    const bins = {}; for (const r of rows) { const k = Math.floor(r.x / 0.03); (bins[k] ??= { a: [], v: [] })[r.o > 0.65 ? 'a' : 'v'].push(r) }
    const out = []; let above = 0, cmp = 0, sep = 0
    for (const k of Object.keys(bins).sort()) {
      const { a, v } = bins[k]; if (!a.length || !v.length) continue
      const my = (arr) => arr.reduce((s, r) => s + r.y, 0) / arr.length
      const minA = Math.min(...a.map((r) => r.y)), maxV = Math.max(...v.map((r) => r.y))
      cmp++; if (my(a) > my(v)) above++; if (minA > maxV) sep++
      out.push({ x: +(k * 0.03).toFixed(2), nA: a.length, nV: v.length, yA: +my(a).toFixed(4), yV: +my(v).toFixed(4), gap: +(minA - maxV).toFixed(4), aInAorta: a.filter((r) => r.inA).length, vInVein: v.filter((r) => r.inV).length })
    }
    return { n: rows.length, binsArteryAbove: `${above}/${cmp}`, binsFullySeparated: `${sep}/${cmp}`, bins: out }
  }
})
const R = {}
await page.waitForTimeout(1500)
R.s1 = await page.evaluate(() => window.__GEO.byVessel()); console.log('circ s1 by vessel', JSON.stringify(R.s1))
await page.locator('.step-dot').nth(4).click(); await page.waitForTimeout(2600)
R.lanes = []
for (let k = 0; k < 4; k++) { await page.waitForTimeout(230); R.lanes.push(await page.evaluate(() => window.__GEO.tailLanes())) }
R.s5 = await page.evaluate(() => window.__GEO.byVessel())
console.log('s5 by vessel', JSON.stringify(R.s5)); for (const l of R.lanes) console.log('lanes', l.n, l.binsArteryAbove, l.binsFullySeparated, JSON.stringify(l.bins))
const clip = { x: 0, y: 72, width: 1008, height: 828 }
await look(page, W(0.70, 0.005, 0), [0, 0.1, -1], 0.16); await fsnap(page, 'f2-tail-side-swim', { clip })
await look(page, W(0.45, 0.03, 0), [0, 0.15, -1], 0.18); await fsnap(page, 'f2-trunk-side-swim', { clip })
await look(page, W(0.55, 0.02, 0), [0.02, 1, -0.05], 0.55); for (let k = 0; k < 2; k++) { await fsnap(page, `f2-tail-top-swim-${k}`, { clip }); await page.waitForTimeout(300) }
await look(page, W(0.62, 0.0, 0), [0, 0.05, -1], 0.32); await fsnap(page, 'f2-body-side-swim-lanes', { clip })
await page.locator('.sp-btn--main').click(); await page.waitForTimeout(200)
if (await page.locator('.sp-btn--main.is-on').count()) await page.locator('.sp-btn--main').click()
await page.waitForTimeout(300)
await look(page, W(0.72, 0.003, 0), [0, 0.05, -1], 0.09); await fsnap(page, 'f2-tail-side-paused-zoom', { clip })
R.lanesPaused = await page.evaluate(() => window.__GEO.tailLanes()); console.log('lanes paused', R.lanesPaused.binsArteryAbove, R.lanesPaused.binsFullySeparated)
R.hl = await page.evaluate(() => { const o = {}; window.__QA.scene.traverse((m) => { if (m.isMesh && ['dorsal_aorta', 'cardinal_veins', 'ventral_aorta', 'afferent_branchial_l', 'efferent_branchial_l', 'ventricle', 'atrium', 'gill_l'].includes(m.name)) { const mt = m.material; o[m.name] = { col: mt.color.getHexString(), em: mt.emissive?.getHexString(), ei: mt.emissiveIntensity, op: mt.opacity } } }); return o })
console.log('hl s5', JSON.stringify(R.hl))
await page.locator('.step-dot').nth(3).click(); await page.waitForTimeout(2800)
await fsnap(page, 'f2-circ-s4-gills-preset')
R.s4 = await page.evaluate(() => window.__GEO.byVessel()); console.log('s4 by vessel', JSON.stringify(R.s4))
R.hl4 = await page.evaluate(() => { const o = {}; window.__QA.scene.traverse((m) => { if (m.isMesh && ['afferent_branchial_l', 'efferent_branchial_l', 'dorsal_aorta', 'gill_l', 'ventricle'].includes(m.name)) { const mt = m.material; o[m.name] = { col: mt.color.getHexString(), em: mt.emissive?.getHexString(), ei: mt.emissiveIntensity, op: mt.opacity } } }); return o })
console.log('hl s4', JSON.stringify(R.hl4))
await look(page, W(0.205, -0.005, 0.04), [0.05, 0.1, -1], 0.2); await fsnap(page, 'f2-gills-side', { clip })
await look(page, W(0.205, -0.005, 0.04), [0.1, 0.9, -0.6], 0.22); await fsnap(page, 'f2-gills-top', { clip })
await page.locator('.step-dot').nth(1).click(); await page.waitForTimeout(2600)
await look(page, W(0.212, -0.088, 0), [0.15, -0.55, -1], 0.2); await fsnap(page, 'f2-heart', { clip })
await page.locator('.step-dot').nth(5).click(); await page.waitForTimeout(2600)
R.s6 = await page.evaluate(() => window.__GEO.byVessel()); console.log('s6', JSON.stringify(R.s6))
await look(page, W(0.36, -0.07, 0), [0, -0.25, -1], 0.26); await fsnap(page, 'f2-gut-liver', { clip })
await page.locator('.step-dot').nth(0).click(); await page.waitForTimeout(2800)
await fsnap(page, 'f2-circ-s1-side')
fout('f2-fixes.json', { R, logs })
console.log('LOGS', JSON.stringify(logs))
await b.close()

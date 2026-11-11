// Re-check 2: blood_gut re-route. (1) sample the FlowCurve of blood_gut at t 0..1 and list which meshes contain it;
// (2) live: circ s6 / dig s6, map blood particles onto blood_gut (nearest curve point < 4 mm), report colour vs t,
// particles outside body, totals; screenshots desktop + m390; circ s1 (C-1) and half-cut faces.
import { launch, openPage, DBASE, dout, dsnap, toggleSys, installGeoDev } from './dlib.mjs'
import { setCut, setSkinOpacity } from '../../internal/lib.mjs'
const dev = process.argv[2] || 'desktop'
const b = await launch()
const R = { dev }
const clean = (logs) => logs.filter((l) => !/THREE.Clock|\[vite\]|React DevTools|ERR_ABORTED/.test(l.text) && !['debug', 'info', 'log'].includes(l.type))
const close = async (page) => { await page.locator('.vp__close').click().catch(() => {}); await page.waitForTimeout(800) }
const step = async (page, i) => { await page.locator('.step-dot').nth(i).click(); await page.waitForTimeout(3500) }
const curveInfo = (page) => page.evaluate(async () => {
  const { FlowCurve } = await import('/src/systems/curve.ts'); const G = window.__GEO
  const pts = G.emptiesOf('blood_gut'); const c = new FlowCurve(pts.length)
  pts.forEach((p, i) => { c.pts[i * 3] = p.x; c.pts[i * 3 + 1] = p.y; c.pts[i * 3 + 2] = p.z }); c.update()
  const names = [...G.meshes.keys()].filter((n) => /intestine|liver|aorta|vein|venosus|atrium|ventricle|bulbus|stomach|artery|arter|body$/.test(n))
  const samples = []; const q = new G.V(); const S = []
  for (let k = 0; k <= 100; k++) { const t = k / 100; c.pointAt(t, q); S.push(q.clone()); if (k % 2 === 0) samples.push({ t, ref: [+(0.5 - q.x).toFixed(3), +q.y.toFixed(3), +(-q.z).toFixed(3)], in: names.filter((n) => G.inside(n, q)) }) }
  window.__GUT = S
  return { n: pts.length, len: +c.length.toFixed(3), samples }
})
const live = (page) => page.evaluate(async () => {
  const G = window.__GEO; const S = window.__GUT; const out = { total: 0, outsideBody: 0, gut: [] , insts: [] }
  window.__QA.scene.traverse((o) => { if (o.isInstancedMesh && o.visible) out.insts.push(o.count) })
  const ims = []; window.__QA.scene.traverse((o) => { if (o.isInstancedMesh && o.visible && o.count > 0 && o.instanceColor) ims.push(o) })
  for (let f = 0; f < 4; f++) {
    for (const im of ims) {
      const M = new im.matrixWorld.constructor(); const P = new G.V(); const col = { r: 0, g: 0, b: 0 }
      for (let i = 0; i < im.count; i++) {
        im.getMatrixAt(i, M); if (M.elements[0] === 0 && M.elements[5] === 0) continue
        P.setFromMatrixPosition(M).applyMatrix4(im.matrixWorld); if (f === 0) { out.total++; if (G.inside('body', P) === false) out.outsideBody++ }
        let best = 9, bt = -1; S.forEach((s, k) => { const d = s.distanceTo(P); if (d < best) { best = d; bt = k / 100 } })
        if (best < 0.004) { const a = im.instanceColor.array; out.gut.push([bt, a[i * 3], a[i * 3 + 1], a[i * 3 + 2]]) }
      }
    }
    await new Promise((r) => setTimeout(r, 400))
  }
  // bin colour (as luminance-ish red share) by t
  const bins = {}; for (const [t, r, g, bb] of out.gut) { const k = (Math.floor(t * 10) / 10).toFixed(1); (bins[k] ??= []).push([r, g, bb]) }
  out.bins = Object.fromEntries(Object.entries(bins).sort().map(([k, a]) => { const m = [0, 1, 2].map((j) => a.reduce((s, x) => s + x[j], 0) / a.length); return [k, { n: a.length, hex: '#' + m.map((v) => Math.round(Math.min(1, v) * 255).toString(16).padStart(2, '0')).join('') }] }))
  out.gutN = out.gut.length; delete out.gut
  return out
})
for (const [sys, key] of [['ระบบหมุนเวียนเลือด', 'circ'], ['ระบบย่อยอาหาร', 'dig']]) {
  const { page, logs } = await openPage(b, dev, { url: DBASE })
  await toggleSys(page, sys, 2500); await close(page); await installGeoDev(page)
  if (key === 'circ') { R.curve = await curveInfo(page); await step(page, 0); await dsnap(page, `r2-${dev}-circ-s1`) } else await curveInfo(page)
  await step(page, 5)
  R[key] = { s6: await live(page) }
  await dsnap(page, `r2-${dev}-${key}-s6`)
  if (dev === 'desktop') {
    await setSkinOpacity(page, 0); await close(page); await page.waitForTimeout(1200); await dsnap(page, `r2-${dev}-${key}-s6-noskin`)
    if (key === 'dig') { await setSkinOpacity(page, 1); await setCut(page, 'half'); await close(page); await page.waitForTimeout(1500); await dsnap(page, `r2-${dev}-dig-s6-half`) }
  }
  R[key].logs = clean(logs)
  await page.close()
}
// all three systems: totals
{
  const { page, logs } = await openPage(b, dev, { url: DBASE })
  for (const s of ['ระบบหมุนเวียนเลือด', 'ระบบหายใจ', 'ระบบย่อยอาหาร']) await toggleSys(page, s, 1500)
  await close(page); let mx = 0
  for (let i = 0; i < 7; i++) { await page.locator('.step-dot').nth(i).click(); await page.waitForTimeout(1500); const n = await page.evaluate(() => { let n = 0; window.__QA.scene.traverse((o) => { if (o.isInstancedMesh && o.visible) n += o.count }); return n }); mx = Math.max(mx, n) }
  R.all3 = { maxParticles: mx, logs: clean(logs) }
}
dout(`r2-gut-${dev}.json`, R)
console.log(JSON.stringify({ circ: R.circ, dig: R.dig, all3: R.all3 }, null, 1))
if (R.curve) for (const s of R.curve.samples) console.log(s.t.toFixed(2), JSON.stringify(s.ref), s.in.join('+'))
await b.close()

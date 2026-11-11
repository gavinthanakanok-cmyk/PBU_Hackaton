// Circulatory s1 running: sample every path empty's world position over ~2 s; report empties that leave the body bbox
// (y below the belly) with their parent, and the min y reached per path.
import { launch, openPage, DBASE, dout, toggleSys } from './dlib.mjs'
const b = await launch()
const { page } = await openPage(b, 'desktop', { url: DBASE })
await toggleSys(page, 'ระบบหมุนเวียนเลือด', 2500); await page.locator('.vp__close').click().catch(() => {}); await page.waitForTimeout(2000)
const R = await page.evaluate(async () => {
  const E = []; window.__QA.scene.traverse((o) => { const m = /^path_(.+)_(\d+)$/.exec(o.name); if (m) E.push({ o, id: m[1], n: +m[2] }) })
  const V = window.__QA.scene.position.constructor; const v = new V()
  const st = {}
  for (let k = 0; k < 25; k++) {
    for (const e of E) { e.o.updateWorldMatrix(true, false); v.setFromMatrixPosition(e.o.matrixWorld); const s = (st[e.id + '_' + e.n] ??= { id: e.id, n: e.n, parent: e.o.parent?.name, minY: 9, maxY: -9, x0: null, dmax: 0 }); if (!s.x0) s.x0 = v.toArray(); s.minY = Math.min(s.minY, v.y); s.maxY = Math.max(s.maxY, v.y); s.dmax = Math.max(s.dmax, v.distanceTo(new V(...s.x0))) }
    await new Promise((r) => setTimeout(r, 80))
  }
  const low = Object.values(st).filter((s) => s.minY < -0.125 || s.dmax > 0.02).map((s) => ({ ...s, ref: [+(0.5 - s.x0[0]).toFixed(3), +s.x0[1].toFixed(3), +(-s.x0[2]).toFixed(3)], minY: +s.minY.toFixed(3), dmax: +s.dmax.toFixed(3) }))
  const parents = {}; for (const s of Object.values(st)) { const k = s.id; (parents[k] ??= new Set()).add(s.parent) }
  return { low, parents: Object.fromEntries(Object.entries(parents).map(([k, v]) => [k, [...v]])) }
})
dout('c4-live.json', R)
console.log(JSON.stringify(R.parents)); for (const l of R.low) console.log(l.id, l.n, l.parent, 'ref', JSON.stringify(l.ref), 'minY', l.minY, 'dmax', l.dmax)
await b.close()

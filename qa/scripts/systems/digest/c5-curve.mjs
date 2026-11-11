// Rebuild each blood path's FlowCurve (web/src/systems/curve.ts via the dev server) from the live empties; report
// consecutive-waypoint gaps < 0.5 mm and how far the sampled curve strays from its waypoints (max distance, min y).
import { launch, openPage, DBASE, dout, toggleSys } from './dlib.mjs'
const b = await launch()
const { page } = await openPage(b, 'desktop', { url: DBASE })
await toggleSys(page, 'ระบบหมุนเวียนเลือด', 2000); await page.locator('.vp__close').click().catch(() => {}); await page.waitForTimeout(1500)
const R = await page.evaluate(async () => {
  const { FlowCurve } = await import('/src/systems/curve.ts')
  const V = window.__QA.scene.position.constructor
  const byId = {}; window.__QA.scene.traverse((o) => { const m = /^path_(.+)_(\d+)$/.exec(o.name); if (m) (byId[m[1]] ??= []).push([+m[2], o]) })
  const out = {}
  for (const [id, arr] of Object.entries(byId)) {
    arr.sort((a, b) => a[0] - b[0]); const pts = arr.map(([, o]) => { o.updateWorldMatrix(true, false); return new V().setFromMatrixPosition(o.matrixWorld) })
    const c = new FlowCurve(pts.length); pts.forEach((p, i) => { c.pts[i * 3] = p.x; c.pts[i * 3 + 1] = p.y; c.pts[i * 3 + 2] = p.z }); c.update()
    const tiny = []; for (let i = 1; i < pts.length; i++) { const d = pts[i].distanceTo(pts[i - 1]); if (d < 0.0005) tiny.push(`${i - 1}-${i}:${(d * 1000).toFixed(2)}mm`) }
    let stray = 0, minY = 9, at = null; const q = new V()
    for (let k = 0; k <= 400; k++) { c.pointAt(k / 400, q); let m = 9; for (const p of pts) m = Math.min(m, q.distanceTo(p)); if (m > stray) { stray = m; at = [+(0.5 - q.x).toFixed(3), +q.y.toFixed(3), +(-q.z).toFixed(3)] } minY = Math.min(minY, q.y) }
    out[id] = { n: pts.length, tinyGaps: tiny, curveLen: +c.length.toFixed(3), maxStrayFromWaypoints: +stray.toFixed(4), strayAtRef: at, minY: +minY.toFixed(3) }
  }
  return out
})
dout('c5-curve.json', R)
for (const [id, o] of Object.entries(R)) console.log(id, JSON.stringify(o))
await b.close()

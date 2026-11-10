// Particles during swim: are they one frame behind the bones? Measures empty speed (TL/s) on blood_trunk
// and the distance between each particle and the same path rebuilt from the current bone pose.
import { launch, openPage, BASE2 } from './flib.mjs'
import { toggleSys, fout } from './flib.mjs'
const b = await launch()
const { page, logs } = await openPage(b, 'desktop', { url: BASE2 })
await toggleSys(page, 'ระบบหมุนเวียนเลือด', 2500)
await page.locator('.step-dot').nth(4).click(); await page.waitForTimeout(3000)
const res = await page.evaluate(async () => {
  const Q = window.__QA; const V = Q.scene.position.constructor
  const em = []; Q.scene.traverse((o) => { const m = /^path_blood_trunk_(\d+)$/.exec(o.name); if (m) em.push([+m[1], o]) })
  em.sort((a, b) => a[0] - b[0])
  const pos = () => em.map(([, o]) => new V().setFromMatrixPosition(o.matrixWorld))
  // sample positions at each new frame
  const samples = []
  let f = Q.frames
  const t0 = performance.now()
  while (samples.length < 25 && performance.now() - t0 < 8000) {
    await new Promise((r) => requestAnimationFrame(r))
    if (Q.frames !== f) { f = Q.frames; samples.push({ t: performance.now(), p: pos() }) }
  }
  let vmax = 0; let dmax = 0; const dts = []
  for (let i = 1; i < samples.length; i++) {
    const dt = (samples[i].t - samples[i - 1].t) / 1000; dts.push(dt)
    for (let k = 0; k < em.length; k++) { const d = samples[i].p[k].distanceTo(samples[i - 1].p[k]); dmax = Math.max(dmax, d); vmax = Math.max(vmax, d / dt) }
  }
  dts.sort((a, b) => a - b)
  return { empties: em.length, frames: samples.length, medianFrameDt: +dts[dts.length >> 1].toFixed(3), maxStepPerFrame: +dmax.toFixed(4), maxSpeedTLs: +vmax.toFixed(3), lagAt60fps: +(vmax / 60).toFixed(4), lagAt30fps: +(vmax / 30).toFixed(4) }
})
console.log(JSON.stringify(res))
fout('f3-lag.json', { res, logs })

const lag = await page.evaluate(async () => {
  const Q = window.__QA; const V = Q.scene.position.constructor
  const em = []; Q.scene.traverse((o) => { const m = /^path_blood_trunk_(\d+)$/.exec(o.name); if (m) em.push([+m[1], o]) })
  em.sort((a, b) => a[0] - b[0])
  const pos = () => em.map(([, o]) => new V().setFromMatrixPosition(o.matrixWorld))
  let im = null; Q.scene.traverse((o) => { if (o.isInstancedMesh && !im) im = o })
  const M = new (Q.scene.matrix.constructor)()
  const segD = (p, pts) => { let best = 1e9; const ab = new V(), ap = new V(); for (let i = 1; i < pts.length; i++) { ab.subVectors(pts[i], pts[i - 1]); ap.subVectors(p, pts[i - 1]); const t = Math.max(0, Math.min(1, ap.dot(ab) / ab.lengthSq())); const q = pts[i - 1].clone().addScaledVector(ab, t); best = Math.min(best, q.distanceTo(p)) } return best }
  const rows = []
  let f = Q.frames; let prev = null
  for (let n = 0; n < 12; n++) {
    await new Promise((r) => requestAnimationFrame(r))
    if (Q.frames === f) { n--; continue }
    f = Q.frames
    const cur = pos()
    if (prev) {
      let dc = [], dp = []
      for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, M); const p = new V().setFromMatrixPosition(M); if (0.5 - p.x < 0.6) continue; const a = segD(p, cur), b = segD(p, prev); if (Math.min(a, b) > 0.02) continue; dc.push(a); dp.push(b) }
      const med = (a) => { a.sort((x, y) => x - y); return +a[a.length >> 1].toFixed(4) }
      rows.push({ n: dc.length, toCurrentPose: med(dc), toPreviousPose: med(dp) })
    }
    prev = cur
  }
  return rows
})
console.log(JSON.stringify(lag))
fout('f3-lag2.json', lag)
await b.close()

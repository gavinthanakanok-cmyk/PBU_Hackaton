// Where are the vessel vertices in the tail (rest pose in explore, and in circ s6 / s5)? Bins by x (reference coords).
import { launch, openPage, out, BASE2, sysMode } from './lib.mjs'
const b = await launch()
const { page } = await openPage(b, 'desktop', { url: BASE2 })
const bins = () => page.evaluate(() => {
  const Q = window.__QA; const V = Q.scene.position.constructor; const o = {}
  for (const n of ['dorsal_aorta', 'cardinal_veins']) {
    let m = null; Q.scene.traverse((x) => { if (x.name === n && x.isMesh) m = x }); m.skeleton.update(); m.updateWorldMatrix(true, false)
    const v = new V(); const B = {}
    for (let i = 0; i < m.geometry.attributes.position.count; i++) {
      m.getVertexPosition(i, v); m.localToWorld(v); const x = 0.5 - v.x; if (x < 0.55) continue
      const k = (Math.floor(x / 0.05) * 0.05).toFixed(2); const lat = -v.z
      if (Math.abs(lat) > 0.006) continue
      const e = (B[k] ??= { ymin: 9, ymax: -9, n: 0 }); e.ymin = Math.min(e.ymin, v.y); e.ymax = Math.max(e.ymax, v.y); e.n++
    }
    for (const k in B) { B[k].ymin = +B[k].ymin.toFixed(4); B[k].ymax = +B[k].ymax.toFixed(4) }
    o[n] = B
  }
  const pts = []; Q.scene.traverse((x) => { const mm = /^path_blood_trunk_(\d+)$/.exec(x.name); if (mm) { x.updateWorldMatrix(true, false); const p = new V().setFromMatrixPosition(x.matrixWorld); pts.push([+mm[1], +(0.5 - p.x).toFixed(3), +p.y.toFixed(4)]) } })
  pts.sort((a, b) => a[0] - b[0]); o.trunk = pts.filter((p) => p[1] > 0.55)
  return o
})
const rest = await bins()
await sysMode(page); await page.locator('.step-dot').nth(5).click(); await page.waitForTimeout(2500)
const s6 = await bins()
out('s2c-verts.json', { rest, s6 })
console.log(JSON.stringify({ rest_da: rest.dorsal_aorta, rest_cv: rest.cardinal_veins, s6_da: s6.dorsal_aorta, s6_cv: s6.cardinal_veins }))
console.log(JSON.stringify(rest.trunk))
await b.close()

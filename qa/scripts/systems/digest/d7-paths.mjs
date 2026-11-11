// All flow paths: points outside the body mesh, and per path the meshes its empties sit in (vessel containment).
import { launch, openPage, DBASE, dout, installGeoDev } from './dlib.mjs'
const b = await launch()
const { page } = await openPage(b, 'desktop', { url: DBASE })
await installGeoDev(page)
const R = await page.evaluate(() => {
  const G = window.__GEO; const ids = new Set(); window.__QA.scene.traverse((o) => { const m = /^path_(.+)_(\d+)$/.exec(o.name); if (m) ids.add(m[1]) })
  const names = [...G.meshes.keys()].filter((n) => n !== 'body')
  const out = {}
  for (const id of ids) {
    const pts = G.emptiesOf(id); const outside = []; const inMesh = {}; let none = 0
    pts.forEach((p, i) => { if (!G.inside('body', p)) outside.push(i); const hit = names.filter((n) => G.inside(n, p)); if (!hit.length) none++; for (const h of hit) inMesh[h] = (inMesh[h] || 0) + 1 })
    out[id] = { n: pts.length, outsideBody: outside, notInAnyMesh: none, top: Object.entries(inMesh).sort((a, b) => b[1] - a[1]).slice(0, 4) }
  }
  return out
})
dout('d7-paths.json', R)
for (const [id, o] of Object.entries(R)) console.log(id, 'n', o.n, 'outsideBody', o.outsideBody.length ? o.outsideBody.join(',') : 0, 'noMesh', o.notInAnyMesh, JSON.stringify(o.top))
await b.close()

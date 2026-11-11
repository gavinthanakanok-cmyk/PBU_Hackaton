// Re-check of the organ detail pass: textures loaded, layers, cutaway, organ close-ups, label overlap.
// QA_GLB=<path> serves an alternative glb (e.g. the pre-detail model) for a before/after pair; QA_TAG names the shots.
import fs from 'node:fs'
import { launch, openPage, DBASE, dout, dsnap, toggleSys } from './dlib.mjs'
import { setLayers, setSkinOpacity, setCut, waitModel } from '../../internal/lib.mjs'
import { hookTarget, look } from '../geo.mjs'
const TAG = process.env.QA_TAG || 'new'
const b = await launch()
const { page: pg, logs } = await openPage(b, 'desktop', { url: DBASE })
if (process.env.QA_GLB) {
  const buf = fs.readFileSync(process.env.QA_GLB)
  await pg.context().route('**/models/tilapia.glb*', (rt) => rt.fulfill({ body: buf, contentType: 'model/gltf-binary' }))
  await pg.reload({ waitUntil: 'load' }); await waitModel(pg)
}
const R = { tag: TAG }
// 1. textures and materials
R.tex = await pg.evaluate(() => {
  const out = { meshes: 0, withMap: [], withNormal: [], broken: [], texSizes: {} }
  window.__QA.scene.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh) return
    out.meshes++
    const ms = Array.isArray(o.material) ? o.material : [o.material]
    for (const m of ms) for (const k of ['map', 'normalMap', 'roughnessMap', 'emissiveMap', 'aoMap']) {
      const t = m[k]; if (!t) continue
      const img = t.image; const w = img?.width || img?.naturalWidth || 0
      if (k === 'map') out.withMap.push(o.name); if (k === 'normalMap') out.withNormal.push(o.name)
      if (!w) out.broken.push(o.name + '.' + k); else out.texSizes[t.uuid.slice(0, 6)] = w + 'x' + (img.height || img.naturalHeight)
    }
  })
  const i = window.__QA.renderers[0].info; out.info = { calls: i.render.calls, tris: i.render.triangles, textures: i.memory.textures, geometries: i.memory.geometries }
  return out
})
console.log('tex', JSON.stringify({ meshes: R.tex.meshes, map: R.tex.withMap.length, normal: R.tex.withNormal.length, broken: R.tex.broken, sizes: [...new Set(Object.values(R.tex.texSizes))], info: R.tex.info }))
// 2. organ centres (bind pose bbox in world space)
await hookTarget(pg)
await toggleSys(pg, 'ระบบย่อยอาหาร', 2000); await pg.locator('.vp__close').click().catch(() => {}); await pg.waitForTimeout(400)
await pg.locator('.step-dot').nth(2).click(); await pg.waitForTimeout(2500)
await toggleSys(pg, 'ระบบย่อยอาหาร', 1500); await pg.locator('.vp__close').click().catch(() => {}); await pg.waitForTimeout(400)
console.log('target', await pg.evaluate(() => !!window.__QA.ctlTarget))
const centre = (name) => pg.evaluate((name) => {
  let m = null; window.__QA.scene.traverse((o) => { if (o.isMesh && o.name === name && !m) m = o })
  if (!m) return null; m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)
  const c = bb.getCenter(new bb.min.constructor()); const s = bb.getSize(new bb.min.constructor()); return { c: c.toArray(), s: Math.max(s.x, s.y, s.z) }
}, name)
const clip = { x: 0, y: 72, width: 1008, height: 828 }
const W = (x, y, lat) => [0.5 - x, y, -lat]
const VIEWS = [['heart', W(0.212, -0.088, 0), [0.15, -0.55, -1], 0.2], ['gills', W(0.205, -0.005, 0.04), [0.05, 0.1, -1], 0.2], ['liver-gut', W(0.36, -0.07, 0), [0, -0.25, -1], 0.26],
  ['stomach-intestine', W(0.40, -0.06, 0), [0.1, -0.6, -1], 0.24], ['brain', W(0.13, 0.04, 0), [0.1, 0.4, -1], 0.16], ['kidney-swimbladder', W(0.45, 0.03, 0), [0, 0.15, -1], 0.3], ['heart-front', W(0.212, -0.088, 0), [1, -0.2, -0.5], 0.16]]
const views = async (prefix) => {
  for (const [n, t, dir, d] of VIEWS) { await look(pg, t, dir, d); await dsnap(pg, `d4-${TAG}-${prefix}-${n}`, { clip }) }
}
await setLayers(pg, { skin: true, muscle: false, skeleton: false, organ: true })
await setSkinOpacity(pg, 0); await pg.locator('.vp__close').click().catch(() => {}); await pg.waitForTimeout(600)
await views('organ')
// heart from the side, tighter (chambers)
// 3. layers overview and cutaway
await pg.locator('.tool-btn[aria-label="มุมมองเริ่มต้น"]').click(); await pg.waitForTimeout(1200)
await pg.locator('.tool-btn--view').click(); await pg.waitForTimeout(300)
await setLayers(pg, { skin: true, muscle: true, skeleton: true, organ: true }); await setSkinOpacity(pg, 0.35)
await pg.locator('.vp__close').click().catch(() => {}); await pg.waitForTimeout(800)
await dsnap(pg, `d4-${TAG}-all-layers`)
for (const mode of ['window', 'half']) {
  await pg.locator('.tool-btn--view').click(); await pg.waitForTimeout(300)
  await setCut(pg, mode); await pg.locator('.vp__close').click().catch(() => {}); await pg.waitForTimeout(900)
  await dsnap(pg, `d4-${TAG}-cut-${mode}`)
  await look(pg, W(0.36, -0.03, 0), [0.4, 0.3, -1], 0.45)
  await dsnap(pg, `d4-${TAG}-cut-${mode}-oblique`, { clip })
  await pg.locator('.tool-btn[aria-label="มุมมองเริ่มต้น"]').click(); await pg.waitForTimeout(1200)
}
// labels overlap (labels on, all layers, half cut)
R.labels = await pg.evaluate(() => {
  const L = [...document.querySelectorAll('.label-pos')].filter((e) => getComputedStyle(e).visibility === 'visible').map((e) => { const b = (e.querySelector('.part-label') || e).getBoundingClientRect(); return { t: e.textContent, x: b.x, y: b.y, w: b.width, h: b.height } })
  const ov = []; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], c = L[j]; if (a.x < c.x + c.w && c.x < a.x + a.w && a.y < c.y + c.h && c.y < a.y + a.h) ov.push(a.t + ' / ' + c.t) }
  return { n: L.length, overlaps: ov }
})
console.log('labels', JSON.stringify(R.labels))
R.logs = logs.filter((l) => !/THREE.Clock|\[vite\]|React DevTools|ERR_ABORTED/.test(l.text) && l.type !== 'debug' && l.type !== 'info' && l.type !== 'log')
console.log('logs', JSON.stringify(R.logs))
dout(`d4-detail-${TAG}.json`, R)
await b.close()

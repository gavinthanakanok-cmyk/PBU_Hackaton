// Biology geometry: per-object bounds in reference units (x = fraction of TL from the snout, y up), counts, close-ups.
import { launch, openPage, shot, save, setLayers } from './lib.mjs'
const b = await launch()
const { page } = await openPage(b, 'desktop')
const bounds = await page.evaluate(() => {
  const Q = window.__QA; const V = Q.scene.position.constructor; const v = new V(); const r = {}
  Q.scene.traverse((o) => {
    if (!o.isMesh || !o.name || o.userData.__pickProxy) return
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9, z0 = 9, z1 = -9
    for (let i = 0; i < o.geometry.attributes.position.count; i++) { o.getVertexPosition(i, v); o.localToWorld(v); const x = 0.5 - v.x; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z) }
    r[o.name] = { x: [+x0.toFixed(3), +x1.toFixed(3)], y: [+y0.toFixed(3), +y1.toFixed(3)], z: [+z0.toFixed(3), +z1.toFixed(3)] }
  })
  // count separate centra along the column: x of vertices with |y - spine line| small and |z|<0.011, cluster gaps
  return r
})
const cam = (pos, target) => page.evaluate(([pos, target]) => { const c = window.__QA.camera; c.position.set(...pos); c.lookAt(...target) }, [pos, target])
await page.locator('.vp__close').click(); await page.waitForTimeout(300)
await page.locator('.tool-btn[aria-pressed]').click() // labels off
await page.locator('.tool-btn--view').click(); await page.waitForTimeout(200)
await setLayers(page, { skin: false, muscle: true, skeleton: false, organ: false })
await page.locator('.vp__close').click(); await page.waitForTimeout(500)
await cam([0, 0.05, -1.25], [0, 0, 0]); await page.waitForTimeout(800)
await shot(page, '70-bio-myomeres-side')
await page.locator('.tool-btn--view').click(); await page.waitForTimeout(200)
await setLayers(page, { skin: false, muscle: false, skeleton: true, organ: false })
await page.locator('.vp__close').click(); await page.waitForTimeout(500)
await cam([0, 0.05, -1.25], [0, 0, 0]); await page.waitForTimeout(800)
await shot(page, '71-bio-skeleton-side')
await page.locator('.tool-btn--view').click(); await page.waitForTimeout(200)
await setLayers(page, { skin: false, muscle: false, skeleton: false, organ: true })
await page.locator('.vp__close').click(); await page.waitForTimeout(500)
await cam([0, 0.0, -1.25], [0, 0, 0]); await page.waitForTimeout(800)
await shot(page, '72-bio-organs-side')
save('s10-bounds.json', bounds)
console.log(Object.entries(bounds).map(([k, v]) => `${k.padEnd(18)} x ${v.x.join('–')}  y ${v.y.join('–')}  z ${v.z.join('–')}`).join('\n'))
await b.close()

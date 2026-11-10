// Cutaway modes: cut side follows camera, solid cut faces, what is clipped.
import { launch, openPage, shot, save, setLayers, setSkinOpacity, setCut, mats, setCamera } from './lib.mjs'
const b = await launch()
const { page, logs } = await openPage(b, 'desktop')
const out = {}
await setLayers(page, { skin: true, muscle: true, skeleton: true, organ: true })
// close the view panel so the fish is framed in the full stage
const plane = () => page.evaluate(() => {
  // find a clipped material and read its plane
  let p = null; window.__QA.scene.traverse((o) => { if (o.isMesh && o.material.clippingPlanes && o.material.clippingPlanes.length && !p) p = { n: o.material.clippingPlanes[0].normal.toArray().map((x) => +x.toFixed(2)), c: +o.material.clippingPlanes[0].constant.toFixed(4) } }); return p
})
const S = ['body', 'myomeres_l', 'myomeres_r', 'liver', 'vertebral_column', 'skull', 'eye_l', 'eye_r', 'fin_dorsal']
const views = { left: [0.32, 0.22, -1], right: [0.32, 0.22, 1], top: [0.05, 1, -0.15], belly: [0.05, -1, -0.2], front34: [1, 0.25, -0.7], rear34: [-1, 0.3, -0.8] }
for (const mode of ['window', 'half']) {
  await setCut(page, mode)
  out[mode] = { mats: await mats(page, S) }
  for (const [vn, dir] of Object.entries(views)) {
    await setCamera(page, dir)
    await page.waitForTimeout(500)
    out[mode][vn] = await plane()
    await shot(page, `20-cut-${mode}-${vn}`)
  }
  await page.locator('.tool-btn[aria-label="มุมมองเริ่มต้น"]').click(); await page.waitForTimeout(900)
}
// close-ups of the cut faces (half mode, then window), zoomed via camera distance
await page.locator('.vp__close').click(); await page.waitForTimeout(600)
for (const mode of ['half', 'window']) {
  await page.locator('.tool-btn--view').click(); await page.waitForTimeout(300)
  await setCut(page, mode)
  await page.locator('.vp__close').click(); await page.waitForTimeout(600)
  for (const [vn, dir, dist] of [['oblique', [0.6, 0.35, -1], 1.1], ['tailOblique', [-0.7, 0.3, -1], 1.0], ['head', [0.9, 0.3, -0.9], 0.8]]) {
    await page.evaluate(([dir, dist]) => { const c = window.__QA.camera; const V = c.position.constructor; c.position.copy(new V(...dir).normalize().multiplyScalar(dist)); c.lookAt(0, 0, 0) }, [dir, dist])
    await page.waitForTimeout(700)
    await shot(page, `21-cutface-${mode}-${vn}`)
  }
  await page.locator('.tool-btn[aria-label="มุมมองเริ่มต้น"]').click(); await page.waitForTimeout(900)
}
// window mode, skin only (spec: open the near body wall). Organs and bone stay whole.
await page.locator('.tool-btn--view').click(); await page.waitForTimeout(300)
await setLayers(page, { skin: true, muscle: false, skeleton: false, organ: true })
await setCut(page, 'window')
await shot(page, '22-cut-window-skin-organ')
await setLayers(page, { skin: true, muscle: true, skeleton: false, organ: false })
await shot(page, '22-cut-window-skin-muscle')
await setCut(page, 'half')
await setLayers(page, { skin: false, muscle: false, skeleton: true, organ: true })
await shot(page, '22-cut-half-skeleton-organ')
out.logs = logs.filter((l) => l.type !== 'debug')
save('s2-cut.json', out)
console.log(JSON.stringify(out, null, 1).slice(0, 4000))
await b.close()

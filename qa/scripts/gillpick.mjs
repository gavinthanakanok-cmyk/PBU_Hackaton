// Gill pickability while opercula are open, gill colour with/without highlight, fin material flags, hover alternation.
import { launch, openPage, shot, partScreenPos, save } from './lib.mjs'
const b = await launch()
const { page, logs } = await openPage(b, 'desktop')
const out = {}
out.finMaterials = await page.evaluate(() => { const r = {}; window.__QA.scene.traverse((o) => { if (o.isMesh && /fin|gill/.test(o.name)) r[o.name] = { transparent: o.material.transparent, depthWrite: o.material.depthWrite, side: o.material.side, alphaTest: o.material.alphaTest, opacity: o.material.opacity, renderOrder: o.renderOrder, frustumCulled: o.frustumCulled, worldPos: o.getWorldPosition(o.position.clone()).toArray().map((v) => +v.toFixed(3)) } }); return r })
out.meshFlags = await page.evaluate(() => { const r = {}; window.__QA.scene.traverse((o) => { if (o.isMesh) r[o.name] = o.frustumCulled }); return r })
// select gill, then step to next part (opercula stay open: see animate.json), then click on the red slit
await page.locator('.part-btn', { hasText: 'Gills' }).click(); await page.waitForTimeout(1200)
await page.getByRole('button', { name: 'ถัดไป' }).click(); await page.waitForTimeout(800)
const hits = []
for (let x = 340; x <= 358; x += 2) for (const y of [480, 500, 520, 540]) {
  await page.mouse.click(x, y); await page.waitForTimeout(150)
  const t = await page.locator('.sheet .ph__title').innerText()
  hits.push([x, y, t])
  if (t === 'เหงือก') break
}
out.slitClicks = hits
out.gillPickedOnModel = hits.some((h) => h[2] === 'เหงือก')
await shot(page, '15-gill-picked-on-model-slit', { clip: { x: 150, y: 380, width: 360, height: 260 } })
// hover: are left and right pectoral fins alternating?
await page.getByRole('radio', { name: /การทำงาน/ }).click(); await page.waitForTimeout(800)
await page.locator('.anim-btn', { hasText: 'ลอยตัว' }).click(); await page.waitForTimeout(1000)
out.hoverLR = await page.evaluate(async () => {
  const B = {}; window.__QA.scene.traverse((o) => { if (/^b_pect_[lr]$/.test(o.name)) B[o.name] = o })
  const rows = []
  for (let i = 0; i < 24; i++) { rows.push([B.b_pect_l.quaternion.toArray().map((v) => +v.toFixed(3)), B.b_pect_r.quaternion.toArray().map((v) => +v.toFixed(3))]); await new Promise((r) => setTimeout(r, 62)) }
  return rows
})
save('gillpick.json', out)
console.log(JSON.stringify({ ...out, hoverLR: out.hoverLR.filter((_, i) => i % 3 === 0) }, null, 0))
await b.close()

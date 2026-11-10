// Check 4: transparent fin sorting at several camera angles (labels off), static and while swimming.
import { launch, openPage, shot, setCamera, save, DEVICES } from './lib.mjs'
DEVICES.desktop2x = { viewport: { width: 1200, height: 800 }, deviceScaleFactor: 2 }
const b = await launch()
const { page, logs } = await openPage(b, 'desktop2x')
await page.locator('.tool-btn', { hasText: 'ป้ายชื่อ' }).click() // labels off
const views = {
  top: [0.05, 1, -0.12], front: [1, 0.12, -0.08], rear34: [-0.8, 0.3, -0.6], under: [0.1, -1, -0.2],
  rear: [-1, 0.12, 0.04], right: [0.3, 0.2, 1], front34under: [0.7, -0.45, -0.6], top34rear: [-0.5, 0.8, 0.4],
}
const order = await page.evaluate(() => {
  // what three.js will see: transparent list order for the current frame
  const r = window.__QA.renderers[0]; const list = []
  window.__QA.scene.traverse((o) => { if (o.isMesh && o.material.transparent) list.push([o.name, o.id, o.material.id]) })
  return list
})
for (const [k, v] of Object.entries(views)) {
  await setCamera(page, v)
  await shot(page, `20-fins-${k}`, { clip: { x: 0, y: 72, width: 840, height: 728 } })
}
// while swimming, rear 3/4 and top
await page.getByRole('radio', { name: /การทำงาน/ }).click(); await page.waitForTimeout(800)
await page.locator('.tool-btn', { hasText: 'ป้ายชื่อ' }).click().catch(() => {})
for (const k of ['rear34', 'top', 'under']) {
  await setCamera(page, views[k])
  for (let i = 0; i < 3; i++) { await shot(page, `21-fins-swim-${k}-${i}`, { clip: { x: 0, y: 72, width: 840, height: 728 } }); await page.waitForTimeout(170) }
}
save('fins.json', { order, logs })
console.log(JSON.stringify(order))
await b.close()

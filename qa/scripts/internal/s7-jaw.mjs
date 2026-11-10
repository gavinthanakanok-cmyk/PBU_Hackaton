// Jaw / head during breathe with opaque skin (does the skull's lower jaw poke through the lips?), and max zoom from the front.
import { launch, openPage, shot, save, setLayers, setCamera, camDist } from './lib.mjs'
const b = await launch()
const { page, logs } = await openPage(b, 'desktop')
const out = {}
await setLayers(page, { skin: true, muscle: true, skeleton: true, organ: true }); await page.locator('.vp__switch-track').click(); await page.waitForTimeout(300)
await page.locator('.vp__close').click(); await page.waitForTimeout(300)
// crop helper around the snout
const snoutClip = async () => {
  const p = await page.evaluate(() => { const Q = window.__QA; let o; Q.scene.traverse((x) => { if (x.name === 'mouth' && x.isMesh) o = x }); const V = Q.scene.position.constructor; const v = new V(); o.getVertexPosition(0, v); o.localToWorld(v); const pr = v.project(Q.camera); const r = Q.renderers[0].domElement.getBoundingClientRect(); return { x: r.left + (pr.x + 1) / 2 * r.width, y: r.top + (1 - pr.y) / 2 * r.height } })
  return { x: Math.max(0, p.x - 200), y: Math.max(75, p.y - 160), width: 400, height: 320 }
}
await page.locator('.mode-tabs [role=radio]', { hasText: 'การทำงาน' }).click(); await page.waitForTimeout(500)
await page.locator('.anim-btn', { hasText: 'หายใจ' }).click(); await page.waitForTimeout(300)
await page.locator('.speed__btn', { hasText: '0.25×' }).click()
for (const [n, d] of [['left', [0.8, 0.0, -0.6]], ['below', [0.7, -0.7, -0.3]], ['front', [1, 0.05, -0.1]]]) {
  await setCamera(page, d)
  // zoom in with the wheel like a learner
  const box = await page.locator('canvas').first().boundingBox()
  await page.mouse.move(box.x + box.width * 0.35, box.y + box.height * 0.5)
  for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, -300); await page.waitForTimeout(150) }
  await page.waitForTimeout(600)
  for (let k = 0; k < 4; k++) { await page.waitForTimeout(500); await shot(page, `43-breathe-jaw-${n}-${k}`, { clip: await snoutClip() }) }
  await page.locator('.tool-btn[aria-label="มุมมองเริ่มต้น"]').click(); await page.waitForTimeout(800)
}
// Max zoom from the front: is the camera inside the head?
await page.locator('.mode-tabs [role=radio]', { hasText: 'สำรวจ' }).click(); await page.waitForTimeout(500)
for (const [n, d] of [['front', [1, 0.02, -0.02]], ['rear', [-1, 0.02, -0.02]], ['side', [0.0, 0.0, -1]]]) {
  await setCamera(page, d)
  const box = await page.locator('canvas').first().boundingBox()
  await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.5)
  for (let i = 0; i < 30; i++) { await page.mouse.wheel(0, -400); await page.waitForTimeout(60) }
  await page.waitForTimeout(1200)
  out['minDist_' + n] = await camDist(page)
  await shot(page, `48-maxzoom-${n}`)
  await page.locator('.tool-btn[aria-label="มุมมองเริ่มต้น"]').click(); await page.waitForTimeout(800)
}
out.bounds = await page.evaluate(() => { const Q = window.__QA; let o; Q.scene.traverse((x) => { if (x.name === 'body' && x.isMesh) o = x }); const V = Q.scene.position.constructor; const v = new V(); let mn = [9, 9, 9], mx = [-9, -9, -9]; for (let i = 0; i < o.geometry.attributes.position.count; i++) { o.getVertexPosition(i, v); o.localToWorld(v); const a = v.toArray(); for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], a[k]); mx[k] = Math.max(mx[k], a[k]) } } return { mn, mx } })
console.log(JSON.stringify(out))
save('s7-jaw.json', out)
await b.close()

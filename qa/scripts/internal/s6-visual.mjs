// Visual checks: jaw during breathe, fin rays during swim, transparency from several angles, frame-to-frame flicker.
import { launch, openPage, shot, save, setLayers, setSkinOpacity, setSystem } from './lib.mjs'
import fs from 'node:fs'
const b = await launch()
const { page, logs } = await openPage(b, 'desktop')
const out = {}
const cam = (dir, dist, target = [0, 0, 0]) => page.evaluate(([dir, dist, target]) => { const c = window.__QA.camera; const V = c.position.constructor; c.position.copy(new V(...dir).normalize().multiplyScalar(dist).add(new V(...target))); c.lookAt(...target) }, [dir, dist, target])
await page.locator('.vp__close').click(); await page.waitForTimeout(300)
const vp = async (fn) => { await page.locator('.tool-btn--view').click(); await page.waitForTimeout(250); await fn(); await page.locator('.vp__close').click(); await page.waitForTimeout(400) }

// 1. transparency: skin 35 %, all inner layers on, several angles
await vp(async () => { await setLayers(page, { skin: true, muscle: false, skeleton: true, organ: true }); await setSkinOpacity(page, 0.35) })
const angles = { side: [0.32, 0.22, -1], top: [0.05, 1, -0.2], belly: [0.1, -1, -0.3], front: [1, 0.15, -0.35], rear: [-1, 0.2, -0.4], right34: [0.4, 0.4, 1] }
for (const [n, d] of Object.entries(angles)) { await cam(d, 1.9); await page.waitForTimeout(700); await shot(page, `40-transp-skin35-${n}`) }
// flicker: two frames, no input, compare bytes of the canvas area
await cam(angles.side, 1.9); await page.waitForTimeout(1500)
const box = await page.locator('canvas').first().boundingBox()
const a = await page.screenshot({ clip: box }); await page.waitForTimeout(400); const c2 = await page.screenshot({ clip: box })
out.flickerIdenticalStatic = Buffer.compare(a, c2) === 0
// with muscle on too, faded skin over opaque muscle
await vp(async () => { await setLayers(page, { skin: true, muscle: true, skeleton: true, organ: true }); await setSkinOpacity(page, 0.35) })
for (const n of ['side', 'top', 'rear']) { await cam(angles[n], 1.9); await page.waitForTimeout(700); await shot(page, `41-transp-all-skin35-${n}`) }
// system dim: organs dimmed among themselves (digestive -> others 0.2) seen through
await vp(async () => { await setLayers(page, { skin: true, muscle: false, skeleton: false, organ: true }); await setSkinOpacity(page, 1); await setSystem(page, 'digestive') })
for (const n of ['side', 'belly', 'front']) { await cam(angles[n], 1.5); await page.waitForTimeout(700); await shot(page, `42-transp-system-digestive-${n}`) }
await vp(async () => { await setSystem(page, 'excretory') })
await cam(angles.side, 1.5); await page.waitForTimeout(700); await shot(page, '42-transp-system-excretory-side')
await vp(async () => { await setSystem(page, '') })

// 2. jaw / head during breathe, skin opaque, all layers on
await vp(async () => { await setLayers(page, { skin: true, muscle: true, skeleton: true, organ: true }); await setSkinOpacity(page, 1) })
await page.locator('.mode-tabs [role=radio]', { hasText: 'การทำงาน' }).click(); await page.waitForTimeout(500)
await page.locator('.anim-btn', { hasText: 'หายใจ' }).click(); await page.waitForTimeout(400)
await page.locator('.speed__btn', { hasText: '0.25×' }).click()
for (const [n, d] of [['head-left', [0.9, 0.05, -0.6]], ['head-below', [0.8, -0.7, -0.4]], ['head-front', [1, 0, -0.05]]]) {
  for (let k = 0; k < 3; k++) { await cam(d, 0.55, [0.38, -0.02, 0]); await page.waitForTimeout(650); await shot(page, `43-breathe-jaw-${n}-${k}`) }
}
// 3. swim from top with skin faded and skeleton on: fin rays and spine bend with the tail
await vp(async () => { await setLayers(page, { skin: true, muscle: false, skeleton: true, organ: true }); await setSkinOpacity(page, 0.3) })
await page.locator('.anim-btn', { hasText: 'ว่าย' }).click(); await page.locator('.speed__btn', { hasText: '1×' }).click(); await page.waitForTimeout(500)
for (let k = 0; k < 3; k++) { await cam([0.02, 1, -0.05], 1.6); await page.waitForTimeout(230); await shot(page, `44-swim-top-skin30-${k}`) }
await vp(async () => { await setSkinOpacity(page, 1) })
for (let k = 0; k < 3; k++) { await cam([0.02, 1, -0.05], 1.6); await page.waitForTimeout(230); await shot(page, `45-swim-top-skin100-${k}`) }
// hover from below, skin opaque, all layers (pectoral girdle radials vs fin base)
await vp(async () => { await setLayers(page, { skin: true, muscle: true, skeleton: true, organ: true }) })
await page.locator('.anim-btn', { hasText: 'ลอยตัว' }).click(); await page.waitForTimeout(500)
for (let k = 0; k < 3; k++) { await cam([0.3, -0.6, -1], 0.9, [0.15, -0.05, 0]); await page.waitForTimeout(300); await shot(page, `46-hover-pectoral-${k}`) }
// swim with window cut: does the world-space cut plane slice the bending body sensibly?
await vp(async () => { await page.locator('.cut-btn', { hasText: 'เปิดผนังลำตัว' }).click(); await page.waitForTimeout(300) })
for (let k = 0; k < 3; k++) { await cam([0.32, 0.4, -1], 1.9); await page.waitForTimeout(260); await shot(page, `47-swim-window-cut-${k}`) }
for (let k = 0; k < 2; k++) { await cam([0.02, 1, -0.1], 1.7); await page.waitForTimeout(260); await shot(page, `47-swim-window-cut-top-${k}`) }
out.logs = logs.filter((l) => l.type !== 'debug')
save('s6-visual.json', out)
console.log(JSON.stringify(out))
await b.close()

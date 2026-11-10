// Swim with the window cut: world-space cut plane vs the bending tail.
import { launch, openPage, shot, setLayers, setCut, setCamera } from './lib.mjs'
const b = await launch()
const { page } = await openPage(b, 'desktop')
await setLayers(page, { skin: true, muscle: true, skeleton: true, organ: true })
await setCut(page, 'window')
await page.locator('.vp__close').click(); await page.waitForTimeout(300)
await page.locator('.mode-tabs [role=radio]', { hasText: 'การทำงาน' }).click(); await page.waitForTimeout(500)
await page.locator('.anim-btn', { hasText: 'ว่าย' }).click(); await page.waitForTimeout(500)
await page.locator('.speed__btn', { hasText: '0.25×' }).click()
for (let k = 0; k < 4; k++) { await setCamera(page, [0.02, 1, -0.12]); await page.waitForTimeout(350); await shot(page, `49-swim-window-top-${k}`) }
for (let k = 0; k < 4; k++) { await setCamera(page, [0.1, 0.25, -1]); await page.waitForTimeout(350); await shot(page, `49-swim-window-side-${k}`) }
await b.close()

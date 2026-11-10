// Close-up screenshots: heart (beat phases), gills, tail vessels (side, and top while swimming), kidney region,
// gut/liver, water entry at the mouth and exit under the operculum.
import { launch, openPage, BASE2, sysMode, chooseSystem, snap, out } from './lib.mjs'
import { hookTarget, look } from './geo.mjs'
const W = (x, y, lat) => [0.5 - x, y, -lat]
const b = await launch()
const { page, logs } = await openPage(b, 'desktop', { url: BASE2 })
await sysMode(page); await hookTarget(page)
const step = async (i) => { await page.locator('.step-dot').nth(i).click(); await page.waitForTimeout(2200) }
const pause = async () => { await page.locator('.sp-btn--main').click(); await page.waitForTimeout(150); if (await page.locator('.sp-btn--main.is-on').count()) await page.locator('.sp-btn--main').click(); await page.waitForTimeout(300) }
const clip = { x: 0, y: 72, width: 1008, height: 828 }
// A heart
await step(1)
await look(page, W(0.212, -0.088, 0), [0.15, -0.55, -1], 0.2)
for (let k = 0; k < 6; k++) { await snap(page, `c-heart-beat-${k}`, { clip }); await page.waitForTimeout(140) }
const heartPhase = []
for (let k = 0; k < 20; k++) { heartPhase.push(await page.evaluate(() => { const o = {}; window.__QA.scene.traverse((x) => { if (x.isBone && /^b_heart_/.test(x.name)) o[x.name.slice(7)] = +x.scale.x.toFixed(3) }); return o })); await page.waitForTimeout(50) }
// B gills, s4 (blood into and out of the gills)
await step(3)
await look(page, W(0.205, -0.005, 0.04), [0.05, 0.1, -1], 0.2)
await snap(page, 'c-gills-side', { clip })
await look(page, W(0.205, -0.005, 0.04), [0.1, 0.9, -0.6], 0.22)
await snap(page, 'c-gills-top', { clip })
// C tail and trunk, s5 (swim)
await step(4)
await look(page, W(0.70, 0.005, 0), [0, 0.1, -1], 0.16)
await snap(page, 'c-tail-side-swim', { clip })
await look(page, W(0.45, 0.03, 0), [0, 0.15, -1], 0.16)
await snap(page, 'c-trunk-kidney-side-swim', { clip })
await look(page, W(0.55, 0.02, 0), [0.02, 1, -0.05], 0.55)
for (let k = 0; k < 3; k++) { await snap(page, `c-tail-top-swim-${k}`, { clip }); await page.waitForTimeout(250) }
await pause()
await look(page, W(0.72, 0.003, 0), [0, 0.05, -1], 0.09)
await snap(page, 'c-tail-side-paused-zoom', { clip })
await look(page, W(0.20, 0.03, 0.01), [0.3, 0.3, -1], 0.14)
await snap(page, 'c-aortic-root-head-paused', { clip })
// F gut/liver s6
await step(5)
await look(page, W(0.36, -0.07, 0), [0, -0.25, -1], 0.26)
await snap(page, 'c-gut-liver', { clip })
// E water
await chooseSystem(page, 'ระบบหายใจ'); await step(2)
const phase = () => page.evaluate(() => { let j, o; window.__QA.scene.traverse((x) => { if (x.name === 'b_jaw') j = x; if (x.name === 'b_operc_l') o = x }); return { jaw: +(j.quaternion.angleTo(j.userData.__restQuat) * 57.3).toFixed(1), op: +(o.quaternion.angleTo(o.userData.__restQuat) * 57.3).toFixed(1) } })
await look(page, W(0.255, -0.008, 0.05), [0.05, 1, -0.35], 0.3)
const ph = []
for (let k = 0; k < 8; k++) { ph.push(await phase()); await snap(page, `c-water-top-${k}`, { clip }); await page.waitForTimeout(180) }
await look(page, W(0.06, -0.015, 0), [0.45, 0.15, -1], 0.25)
for (let k = 0; k < 6; k++) { ph.push(await phase()); await snap(page, `c-water-mouth-${k}`, { clip }); await page.waitForTimeout(220) }
out('s4-closeups.json', { heartPhase, ph, logs })
console.log(JSON.stringify(ph)); console.log(JSON.stringify(heartPhase.slice(0, 8)))
await b.close()

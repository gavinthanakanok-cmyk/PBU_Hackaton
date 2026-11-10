// Regressions I-1, I-2, I-3, I-7 from qa/reports/tilapia-external.md.
import { launch, openPage, shot, save, partScreenPos } from './lib.mjs'
const b = await launch()
const { page, logs } = await openPage(b, 'desktop')
const out = {}
const boneAngle = (name, q0) => page.evaluate(([name, q0]) => { let o; window.__QA.scene.traverse((x) => { if (x.name === name) o = x }); const q = o.quaternion; if (!q0) return q.toArray(); const d = Math.abs(q.x * q0[0] + q.y * q0[1] + q.z * q0[2] + q.w * q0[3]); return 2 * Math.acos(Math.min(1, d)) * 180 / Math.PI }, [name, q0])
const op0 = await boneAngle('b_operc_l'); const ca0 = await boneAngle('b_caudal')
// I-1 + I-3
await page.locator('.part-btn', { hasText: 'Gills' }).click(); await page.waitForTimeout(1200)
out.gillOpen = await boneAngle('b_operc_l', op0)
out.gillMat = await page.evaluate(() => { let o; window.__QA.scene.traverse((x) => { if (x.name === 'gill_l' && x.isMesh) o = x }); return { color: o.material.color.getHexString(), emissive: o.material.emissive.getHexString(), ei: o.material.emissiveIntensity, map: !!o.material.map } })
const g = await partScreenPos(page, 'gill_l', 'nearest')
await shot(page, '60-I3-gill-selected-closeup', { clip: { x: g.x - 160, y: g.y - 140, width: 320, height: 280 } })
await page.getByRole('button', { name: /ถัดไป/ }).first().click(); await page.waitForTimeout(1200)
out.afterNext = { title: await page.locator('.sheet .ph__title').first().innerText(), operc: await boneAngle('b_operc_l', op0) }
await shot(page, '61-I1-after-gill-next')
await page.locator('.mode-tabs [role=radio]', { hasText: 'การทำงาน' }).click(); await page.waitForTimeout(800)
await page.locator('.anim-btn', { hasText: 'ว่าย' }).click(); await page.waitForTimeout(800)
let mx = 0, opmx = 0
for (let i = 0; i < 25; i++) { mx = Math.max(mx, await boneAngle('b_caudal', ca0)); opmx = Math.max(opmx, await boneAngle('b_operc_l', op0)); await page.waitForTimeout(45) }
out.swimAfterGill = { caudalMaxDeg: +mx.toFixed(1), opercMaxDeg: +opmx.toFixed(1) }
// I-7: label follows caudal fin while swimming (top view)
await page.evaluate(() => { const c = window.__QA.camera; const V = c.position.constructor; c.position.copy(new V(0.02, 1, -0.05).normalize().multiplyScalar(2.2)); c.lookAt(0, 0, 0) })
await page.waitForTimeout(500)
out.labelFollow = []
for (let i = 0; i < 5; i++) {
  const r = await page.evaluate(() => {
    const el = [...document.querySelectorAll('.label-pos')].find((e) => e.textContent.includes('ครีบหาง')); if (!el) return null
    const m = /translate3d\(([-\d.]+)px, ([-\d.]+)px/.exec(el.style.transform); return m ? [+m[1], +m[2], getComputedStyle(el).visibility] : null
  })
  const fin = await partScreenPos(page, 'fin_caudal', 'center')
  const rect = await page.locator('.stage').boundingBox()
  if (r) out.labelFollow.push({ labelX: r[0] + rect.x, labelY: r[1] + rect.y, vis: r[2], finX: Math.round(fin.x), finY: Math.round(fin.y) })
  await page.waitForTimeout(170)
}
await shot(page, '62-I7-swim-top-labels')
out.logs = logs.filter((l) => l.type !== 'debug')
// I-2: user's dev server (read only)
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } })
const p2 = await ctx.newPage(); const devLogs = []
p2.on('console', (m) => devLogs.push(m.type() + ': ' + m.text().slice(0, 200))); p2.on('pageerror', (e) => devLogs.push('pageerror: ' + e))
await p2.goto('http://127.0.0.1:5173/', { waitUntil: 'load' }).catch((e) => devLogs.push('goto: ' + e))
await p2.waitForTimeout(9000)
out.devServer = { rootChildren: await p2.evaluate(() => document.getElementById('root')?.children.length ?? -1), loading: await p2.locator('.stage-loading').count(), canvas: await p2.locator('canvas').count(), badges: await p2.locator('.badge--dev').allInnerTexts(), logs: devLogs.filter((l) => !/^debug|vite/.test(l)) }
await p2.screenshot({ path: '../../screenshots/tilapia-internal/63-I2-dev-server-5173.png' })
save('s9-regress.json', out)
console.log(JSON.stringify(out, null, 1))
await b.close()

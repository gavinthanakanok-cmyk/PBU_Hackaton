// System filter: all 11 systems.
import { launch, openPage, shot, save, setLayers, setSystem, layerState, visibleLabels, overlaps } from './lib.mjs'
const b = await launch()
const { page, logs } = await openPage(b, 'desktop')
const out = { options: [], systems: {} }
await page.locator('.vp__select select').waitFor()
out.options = await page.locator('.vp__select option').allInnerTexts()
const ids = await page.locator('.vp__select option').evaluateAll((os) => os.map((o) => o.value).filter(Boolean))
for (const id of ids) {
  await setLayers(page, { skin: true, muscle: false, skeleton: false, organ: false })
  await setSystem(page, id)
  await page.waitForTimeout(500)
  const st = await layerState(page)
  const factors = await page.evaluate(() => {
    const r = {}; window.__QA.scene.traverse((o) => { if (o.isMesh && !o.userData.__pickProxy && o.name) { let v = true; for (let p = o; p; p = p.parent) if (!p.visible) v = false; if (v) r[o.name] = +o.material.opacity.toFixed(2) } }); return r
  })
  const bright = Object.entries(factors).filter(([, v]) => v > 0.5).map(([k]) => k)
  const dim = Object.entries(factors).filter(([, v]) => v <= 0.5).map(([k]) => k)
  const labels = await visibleLabels(page)
  out.systems[id] = {
    layers: st, bright, dimCount: dim.length,
    title: await page.locator('.sheet .ph__title').first().innerText(),
    text: (await page.locator('.sheet__body').innerText()).slice(0, 220),
    labels: labels.map((l) => l.t), labelOverlaps: overlaps(labels),
  }
  await shot(page, `30-system-${id}`)
}
// switch levels: systems_info text differs?
await setSystem(page, 'circulatory')
const lower = await page.locator('.sheet__body').innerText()
await page.getByRole('radio', { name: 'ม.ปลาย' }).click(); await page.waitForTimeout(400)
const upper = await page.locator('.sheet__body').innerText()
out.circLevels = { lower: lower.slice(0, 400), upper: upper.slice(0, 600), same: lower === upper }
await page.getByRole('radio', { name: 'ม.ต้น' }).click()
out.logs = logs.filter((l) => l.type !== 'debug')
save('s3-system.json', out)
for (const [k, v] of Object.entries(out.systems)) console.log(k, JSON.stringify(v.layers), 'bright:', v.bright.join(','), '| dim', v.dimCount, '| title', v.title, '| labels', v.labels.join(','), '| overl', JSON.stringify(v.labelOverlaps))
console.log(JSON.stringify(out.circLevels, null, 1)); console.log(out.options)
await b.close()

// Layers, skin opacity slider and zoom fade on desktop with the real model.
import { launch, openPage, shot, save, setLayers, setSkinOpacity, layerState, mats, camDist, ensureViewPanel } from './lib.mjs'
const b = await launch()
const { page, logs } = await openPage(b, 'desktop')
const out = {}
out.defaultLayers = await layerState(page)
out.viewPanelOpenByDefault = await page.locator('.view-panel').count()
out.meshCount = await page.evaluate(() => { const n = []; window.__QA.scene.traverse((o) => o.isMesh && !o.userData.__pickProxy && n.push(o.name)); return n })
await shot(page, '01-default-desktop')
const S = ['body', 'fin_dorsal', 'myomeres_l', 'vertebral_column', 'liver', 'eye_l', 'gill_l']
out.defaultMats = await mats(page, S)
const combos = [
  ['02-layer-muscle-only', { skin: false, muscle: true, skeleton: false, organ: false }],
  ['03-layer-skeleton-only', { skin: false, muscle: false, skeleton: true, organ: false }],
  ['04-layer-organ-only', { skin: false, muscle: false, skeleton: false, organ: true }],
  ['05-layer-skeleton-organ', { skin: false, muscle: false, skeleton: true, organ: true }],
  ['06-layer-skin-organ', { skin: true, muscle: false, skeleton: false, organ: true }],
  ['07-layer-all', { skin: true, muscle: true, skeleton: true, organ: true }],
  ['08-layer-none', { skin: false, muscle: false, skeleton: false, organ: false }],
]
out.combos = {}
for (const [n, w] of combos) {
  const st = await setLayers(page, w)
  await page.waitForTimeout(500)
  out.combos[n] = { state: st, mats: await mats(page, S), partListGroups: await page.locator('.layer-group__title').allInnerTexts(), note: await page.locator('.sheet .note').allInnerTexts() }
  await shot(page, n)
}
// skin opacity slider with organ+skeleton on
await setLayers(page, { skin: true, muscle: false, skeleton: true, organ: true })
out.slider = {}
for (const v of [1, 0.5, 0.2, 0.06]) {
  await setSkinOpacity(page, v)
  out.slider[v] = { label: await page.locator('.vp__value').innerText(), mats: await mats(page, ['body', 'fin_dorsal', 'eye_l', 'operculum_l']) }
  await shot(page, `09-skin-opacity-${Math.round(v * 100)}`)
}
out.sliderMin = await page.locator('.vp__range input').getAttribute('min')
await setSkinOpacity(page, 1)
// zoom fade: skin only first
async function zoomSeries(tag) {
  const canvas = page.locator('canvas').first(); const box = await canvas.boundingBox()
  await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.5)
  const r = []
  r.push({ d: +(await camDist(page)).toFixed(3), body: (await mats(page, ['body'])).body.opacity })
  for (let i = 0; i < 8; i++) {
    await page.mouse.wheel(0, -250); await page.waitForTimeout(450)
    r.push({ d: +(await camDist(page)).toFixed(3), body: (await mats(page, ['body'])).body.opacity, fin: (await mats(page, ['fin_dorsal'])).fin_dorsal.opacity })
  }
  await shot(page, `10-zoom-${tag}`)
  // reset view
  await page.locator('.tool-btn[aria-label="มุมมองเริ่มต้น"]').click(); await page.waitForTimeout(900)
  return r
}
await setLayers(page, { skin: true, muscle: false, skeleton: false, organ: false })
out.zoomSkinOnly = await zoomSeries('skin-only')
out.zoomSwitchDisabledSkinOnly = await page.locator('.vp__switch').getAttribute('class')
await setLayers(page, { skin: true, muscle: false, skeleton: false, organ: true })
out.zoomWithOrgan = await zoomSeries('skin-organ')
await page.locator('.vp__switch-track').click(); await page.waitForTimeout(300)
out.zoomWithOrganSwitchOff = await zoomSeries('skin-organ-fade-off')
await page.locator('.vp__switch-track').click(); await page.waitForTimeout(300)
out.afterReset = (await mats(page, ['body'])).body
out.logs = logs
save('s1-layers.json', out)
console.log(JSON.stringify({ ...out, meshCount: out.meshCount.length, combos: Object.fromEntries(Object.entries(out.combos).map(([k, v]) => [k, { state: v.state, groups: v.partListGroups, note: v.note, body: v.mats.body, liver: v.mats.liver, myo: v.mats.myomeres_l }])) }, null, 1))
await b.close()

// Check 4: label priority (N-16) with all layers + window cut, and label delay after load (N-18a).
import { launch, openPage, BASE2, snap, out, setLayers, setCut, ensureViewPanel, visibleLabels, overlaps, DEVICES } from './lib.mjs'
const b = await launch()
const res = {}
for (const dev of ['desktop', 'm390']) {
  const { page } = await openPage(b, dev, { url: BASE2 })
  await setLayers(page, { skin: true, muscle: true, skeleton: true, organ: true })
  await setCut(page, 'window')
  if (dev !== 'desktop') { await page.locator('.vp__close').tap().catch(() => {}); await page.waitForTimeout(300) }
  const lbl = page.locator('.tool-btn', { hasText: 'ป้ายชื่อ' }).first()
  if ((await lbl.getAttribute('aria-pressed')) !== 'true') { await lbl.click(); }
  await page.waitForTimeout(3500)
  const v = await visibleLabels(page)
  res[dev] = { labels: v.map((x) => x.t), overlaps: overlaps(v) }
  await snap(page, `l-${dev}-window-all-labels`)
  await page.context().close()
}
// N-18a: delay between first model frame and first visible label
res.delay = []
for (const [dev, cpu] of [['desktop', 1], ['desktop', 1], ['m390', 4]]) {
  const ctx = await b.newContext({ ...DEVICES[dev] })
  await ctx.addInitScript(() => { const t = new EventTarget(); window.__QA = { first: null, label: null }; t.addEventListener('observe', (e) => { const o = e.detail; if (o && typeof o.render === 'function' && o.domElement) { const r = o.render.bind(o); o.render = (s, c) => { const x = r(s, c); const Q = window.__QA; if (s && s.isScene) { if (Q.first === null && s.getObjectByName('fin_caudal')) Q.first = performance.now(); if (Q.first !== null && Q.label === null && [...document.querySelectorAll('.label-pos')].some((e) => getComputedStyle(e).visibility === 'visible')) Q.label = performance.now() } return x } } }); window.__THREE_DEVTOOLS__ = t })
  const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu })
  await page.goto(BASE2)
  if (dev !== 'desktop') { await page.waitForFunction(() => window.__QA.first !== null, null, { timeout: 90000 }); await page.locator('.tool-btn', { hasText: 'ป้ายชื่อ' }).first().tap(); }
  await page.waitForFunction(() => window.__QA.label !== null, null, { timeout: 90000 }).catch(() => {})
  const r = await page.evaluate(() => ({ first: Math.round(window.__QA.first), label: Math.round(window.__QA.label), gap: Math.round(window.__QA.label - window.__QA.first) }))
  res.delay.push({ dev, cpu, ...r }); await ctx.close()
}
out('s6-labels.json', res); console.log(JSON.stringify(res, null, 1))
await b.close()

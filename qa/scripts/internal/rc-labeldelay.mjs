// Delay between the first rendered model frame and the first visible label (visibility pass latency).
import { launch, DEVICES, save } from './lib.mjs'
const BASE = process.env.QA_BASE || 'http://127.0.0.1:4192/'
const b = await launch(); const out = []
for (const [dev, cpu] of [['desktop', 1], ['m390', 1], ['m390', 4]]) for (let run = 0; run < 2; run++) {
  const ctx = await b.newContext({ ...DEVICES[dev] })
  await ctx.addInitScript(() => { const t = new EventTarget(); window.__QA = { first: null, label: null }; t.addEventListener('observe', (e) => { const o = e.detail; if (o && typeof o.render === 'function' && o.domElement) { const r = o.render.bind(o); o.render = (s, c) => { const x = r(s, c); const Q = window.__QA; if (s && s.isScene) { if (Q.first === null && s.getObjectByName('fin_caudal')) Q.first = performance.now(); if (Q.first !== null && Q.label === null && [...document.querySelectorAll('.label-pos')].some((e) => getComputedStyle(e).visibility === 'visible')) Q.label = performance.now() } return x } } }); window.__THREE_DEVTOOLS__ = t })
  const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu })
  await page.goto(BASE); await page.waitForFunction(() => window.__QA.label !== null, null, { timeout: 60000 }).catch(() => {})
  const r = await page.evaluate(() => ({ first: Math.round(window.__QA.first), label: Math.round(window.__QA.label), gap: Math.round(window.__QA.label - window.__QA.first) }))
  out.push({ dev, cpu, run, ...r }); console.log(dev, cpu, run, r); await ctx.close()
}
save('labeldelay.json', out); await b.close()

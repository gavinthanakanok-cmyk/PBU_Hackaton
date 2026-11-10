import { launch, openPage, shot, partScreenPos } from './lib.mjs'
const b = await launch()
const t0 = Date.now()
const { page, logs, ctx } = await openPage(b, 'desktop')
console.log('ready ms', Date.now() - t0)
console.log(await page.evaluate(() => ({ scenes: window.__QA.scenes.length, renderers: window.__QA.renderers.length, frames: window.__QA.frames,
  gl: (() => { const g = window.__QA.renderers[0].getContext(); const e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?' })() })))
for (const n of ['nostril_l', 'eye_l', 'gill_l', 'vent', 'fin_pectoral_l']) console.log(n, await partScreenPos(page, n))
await shot(page, 'probe-desktop')
console.log(JSON.stringify(logs, null, 1))
await b.close()

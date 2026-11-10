// FPS with all layers on (software WebGL / SwiftShader: a pessimistic lower bound, not a phone GPU).
import { launch, openPage, save, setLayers, setSkinOpacity, setCut } from './lib.mjs'
const b = await launch()
const out = {}
const fps = (page, ms = 5000) => page.evaluate((ms) => new Promise((res) => { const f0 = window.__QA.frames; const t0 = performance.now(); setTimeout(() => res(+((window.__QA.frames - f0) / ((performance.now() - t0) / 1000)).toFixed(1)), ms) }), ms)
for (const dev of ['desktop', 'm390']) {
  const { page } = await openPage(b, dev)
  const o = (out[dev] = {})
  const swim = async () => { await page.locator('.mode-tabs [role=radio]', { hasText: 'การทำงาน' }).click(); await page.waitForTimeout(800) }
  const explore = async () => { await page.locator('.mode-tabs [role=radio]', { hasText: 'สำรวจ' }).click(); await page.waitForTimeout(500) }
  await swim(); o.skinOnly_swim = await fps(page); await explore()
  await setLayers(page, { skin: true, muscle: true, skeleton: true, organ: true })
  await setSkinOpacity(page, 0.35)
  if (dev !== 'desktop') { await page.locator('.vp__close').tap(); await page.waitForTimeout(300) }
  await swim(); o.allLayers_skin35_swim = await fps(page); await explore()
  if (dev !== 'desktop') { await page.locator('.tool-btn--view').tap(); await page.waitForTimeout(300) }
  await setCut(page, 'window')
  if (dev !== 'desktop') { await page.locator('.vp__close').tap(); await page.waitForTimeout(300) }
  await swim(); o.allLayers_window_swim = await fps(page); await explore()
  o.renderInfo = await page.evaluate(() => { const i = window.__QA.renderers[0].info; return { offscreen: window.__QA.offscreen || 0, frames: window.__QA.frames, calls: i.render.calls, triangles: i.render.triangles, programs: i.programs?.length, geometries: i.memory.geometries, textures: i.memory.textures, dpr: devicePixelRatio, pr: window.__QA.renderers[0].getPixelRatio() } })
  await page.context().close()
}
console.log(JSON.stringify(out, null, 1))
save(process.env.QA_OUT || 'perf-fps.json', out)
await b.close()

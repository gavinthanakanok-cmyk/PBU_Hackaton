// Check 6: fps in system mode with particles (SwiftShader software WebGL: a pessimistic lower bound).
// Same step measured with particles shown and with the two InstancedMeshes hidden, to isolate their cost.
import { launch, openPage, BASE2, out, sysMode, chooseSystem } from './lib.mjs'
const b = await launch()
const fps = (page, ms = 5000) => page.evaluate((ms) => new Promise((res) => { const f0 = window.__QA.frames; const t0 = performance.now(); setTimeout(() => res(+((window.__QA.frames - f0) / ((performance.now() - t0) / 1000)).toFixed(1)), ms) }), ms)
const showParticles = (page, v) => page.evaluate((v) => window.__QA.scene.traverse((o) => { if (o.isInstancedMesh) o.visible = v }), v)
const cpuMs = (page) => page.evaluate(() => new Promise((res) => { const t = []; let last = performance.now(); let n = 0; const f = (now) => { t.push(now - last); last = now; if (++n < 120) requestAnimationFrame(f); else { t.sort((a, b) => a - b); res({ medFrameMs: +t[60].toFixed(1), p95: +t[114].toFixed(1) }) } }; requestAnimationFrame(f) }))
const res = {}
for (const dev of ['desktop', 'm390']) {
  const { page } = await openPage(b, dev, { url: BASE2 })
  const o = (res[dev] = {})
  o.explore_idle = await fps(page)
  if (dev === 'desktop') await sysMode(page); else { await page.locator('.mode-tabs [role=radio]', { hasText: 'ระบบร่างกาย' }).tap(); await page.waitForTimeout(1500) }
  await page.waitForTimeout(2000)
  const steps = [['circulatory', 0, 'circ_s1_447p_breathe_heart'], ['circulatory', 4, 'circ_s5_292p_swim_heart'], ['respiratory', 4, 'resp_s5_104b_96w_breathe']]
  for (const [sys, i, label] of steps) {
    if (sys === 'respiratory') { const p = page.locator('.sys-picker [role=radio]', { hasText: 'ระบบหายใจ' }).first(); if (dev === 'desktop') await p.click(); else { await p.tap() } await page.waitForTimeout(1000) }
    const dot = page.locator('.step-dot').nth(i); if (dev === 'desktop') await dot.click(); else await dot.tap()
    await page.waitForTimeout(2500)
    const n = await page.evaluate(() => { let c = 0; window.__QA.scene.traverse((x) => { if (x.isInstancedMesh) c += x.count }); return c })
    o[label] = { instances: n, withParticles: await fps(page), ...(await cpuMs(page)) }
    await showParticles(page, false); o[label].hidden = await fps(page); await showParticles(page, true)
    console.log(dev, label, JSON.stringify(o[label]))
  }
  o.renderInfo = await page.evaluate(() => { const i = window.__QA.renderers[0].info; return { calls: i.render.calls, triangles: i.render.triangles, geometries: i.memory.geometries, textures: i.memory.textures, pr: window.__QA.renderers[0].getPixelRatio() } })
  o.heap = await page.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : null)
  await page.context().close()
}
out('s8-fps.json', res); console.log(JSON.stringify(res, null, 1))
await b.close()

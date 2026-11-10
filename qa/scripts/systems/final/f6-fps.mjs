// fps with nothing checked, circulatory only, and both simulated systems checked (SwiftShader: a pessimistic lower bound).
import { launch, openPage, BASE2, toggleSys, fout } from './flib.mjs'
const b = await launch()
const fps = (page, ms = 5000) => page.evaluate((ms) => new Promise((res) => { const f0 = window.__QA.frames; const t0 = performance.now(); setTimeout(() => res(+((window.__QA.frames - f0) / ((performance.now() - t0) / 1000)).toFixed(1)), ms) }), ms)
const frameMs = (page) => page.evaluate(() => new Promise((res) => { const t = []; let last = performance.now(); let n = 0; const f = (now) => { t.push(now - last); last = now; if (++n < 120) requestAnimationFrame(f); else { t.sort((a, b) => a - b); res({ med: +t[60].toFixed(1), p95: +t[114].toFixed(1) }) } }; requestAnimationFrame(f) }))
const inst = (page) => page.evaluate(() => { const c = []; window.__QA.scene.traverse((x) => { if (x.isInstancedMesh) c.push(x.count) }); return c })
const hide = (page, v) => page.evaluate((v) => window.__QA.scene.traverse((o) => { if (o.isInstancedMesh) o.visible = v }), v)
const R = {}
for (const dev of ['desktop', 'm390']) {
  const { page } = await openPage(b, dev, { url: BASE2 })
  const o = (R[dev] = {})
  if (dev !== 'desktop') { await page.locator('.vp__close').count() && (await page.locator('.vp__close').tap().catch(() => {})) }
  o.idle = await fps(page)
  await toggleSys(page, 'ระบบหมุนเวียนเลือด', 2500)
  if (dev !== 'desktop') { await page.locator('.vp__close').tap(); await page.waitForTimeout(800) } else { await page.locator('.vp__close').click(); await page.waitForTimeout(800) }
  o.circ_s1 = { inst: await inst(page), fps: await fps(page), ...(await frameMs(page)) }
  await toggleSys(page, 'ระบบหายใจ', 2500)
  if (dev !== 'desktop') await page.locator('.vp__close').tap(); else await page.locator('.vp__close').click()
  await page.waitForTimeout(800)
  o.both_resp_s1 = { inst: await inst(page), fps: await fps(page), ...(await frameMs(page)) }
  await hide(page, false); o.both_resp_s1.hiddenFps = await fps(page); await hide(page, true)
  // read circulatory s5 (swim) with respiratory water too
  const pick = page.locator('.sys-picker [role=radio]', { hasText: 'ระบบหมุนเวียนเลือด' })
  if (dev === 'desktop') await pick.click(); else { await page.locator('.sheet__handle').tap(); await page.waitForTimeout(700); await pick.tap() }
  await page.waitForTimeout(1200)
  const dot = page.locator('.step-dot').nth(4); if (dev === 'desktop') await dot.click(); else await dot.tap()
  await page.waitForTimeout(2500)
  if (dev !== 'desktop') { await page.locator('.sheet__handle').tap(); await page.waitForTimeout(700) }
  o.both_circ_s5_swim = { inst: await inst(page), fps: await fps(page), ...(await frameMs(page)) }
  o.renderInfo = await page.evaluate(() => { const i = window.__QA.renderers[0].info; return { calls: i.render.calls, triangles: i.render.triangles, pr: window.__QA.renderers[0].getPixelRatio() } })
  console.log(dev, JSON.stringify(o))
  await page.context().close()
}
fout('f6-fps.json', R)
await b.close()

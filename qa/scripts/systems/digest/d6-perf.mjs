// Load time under Fast 4G / Slow 4G (dev server, cache off) and fps with CPU 4x, new glb vs old glb (served from
// glbserve.mjs on QA_OLD_PORT through a request redirect, so throttling still applies). SwiftShader: relative numbers only.
import fs from 'node:fs'
import { launch, DBASE, dout, toggleSys } from './dlib.mjs'
import { DEVICES, waitModel, setLayers, setSkinOpacity } from '../../internal/lib.mjs'
const OLD = `http://localhost:${process.env.QA_OLD_PORT || 5199}/tilapia.glb`
const NET = { fast4g: { latency: 60, downloadThroughput: (9000 * 1024) / 8, uploadThroughput: (1500 * 1024) / 8 }, slow4g: { latency: 150, downloadThroughput: (1600 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 } }
const INIT = () => {
  const t = new EventTarget(); window.__QA = { scenes: [], renderers: [], frames: 0, modelFrameAt: null }
  t.addEventListener('observe', (e) => { const o = e.detail; if (o && typeof o.render === 'function' && o.domElement) { window.__QA.renderers.push(o); const orig = o.render.bind(o); o.render = (s, c) => { if (s && s.isScene) { window.__QA.scene = s; window.__QA.camera = c; window.__QA.frames++; if (window.__QA.modelFrameAt === null && s.getObjectByName('fin_caudal')) window.__QA.modelFrameAt = performance.now() } return orig(s, c) } } })
  window.__THREE_DEVTOOLS__ = t
}
const b = await launch(); const R = { load: [], fps: {} }
async function ctxFor(glb, dev = 'm390') {
  const ctx = await b.newContext({ ...DEVICES[dev] }); await ctx.addInitScript(INIT)
  await ctx.addInitScript(() => { try { localStorage.setItem('abs.level', 'lower') } catch {} })
  if (glb === 'old') await ctx.route('**/models/tilapia.glb*', (r) => r.continue({ url: OLD }))
  return ctx
}
const RUNS = +(process.env.QA_RUNS || 2)
for (const net of (process.env.QA_NETS ?? 'fast4g,slow4g').split(',').filter(Boolean)) for (const glb of ['new', 'old']) for (let run = 0; run < RUNS; run++) {
  const ctx = await ctxFor(glb); const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page)
  await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
  await cdp.send('Network.emulateNetworkConditions', { offline: false, ...NET[net] })
  let glbBytes = 0; cdp.on('Network.loadingFinished', (e) => { if (e.requestId === glbReq) glbBytes = e.encodedDataLength }); let glbReq = null
  cdp.on('Network.requestWillBeSent', (e) => { if (/tilapia\.glb/.test(e.request.url) && !glbReq) glbReq = e.requestId })
  await page.goto(DBASE, { waitUntil: 'commit' })
  await page.waitForFunction(() => window.__QA.modelFrameAt !== null, null, { timeout: 240000 })
  const m = await page.evaluate(() => { const g = performance.getEntriesByType('resource').filter((r) => /tilapia\.glb/.test(r.name)).sort((a, b) => b.responseEnd - a.responseEnd)[0]; return { modelFrame: Math.round(window.__QA.modelFrameAt), glbStart: Math.round(g?.startTime ?? -1), glbEnd: Math.round(g?.responseEnd ?? -1), glbURL: g?.name } })
  const row = { net, glb, run, ...m, glbDl: m.glbEnd - m.glbStart, glbBytes, parseToFrame: m.modelFrame - m.glbEnd }
  R.load.push(row); console.log(JSON.stringify(row)); dout('d6-perf-partial.json', R); await ctx.close()
}
// fps, CPU 4x, desktop and phone, all layers on; idle explore, and all three systems checked (reading digestive s3)
const fps = (page, ms = 6000) => page.evaluate((ms) => new Promise((res) => { const f0 = window.__QA.frames; const t0 = performance.now(); setTimeout(() => res(+((window.__QA.frames - f0) / ((performance.now() - t0) / 1000)).toFixed(1)), ms) }), ms)
for (const dev of ['desktop', 'm390']) for (const glb of ['new', 'old']) {
  const ctx = await ctxFor(glb, dev); const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page)
  await page.goto(DBASE, { waitUntil: 'load' }); await waitModel(page)
  await setLayers(page, { skin: true, muscle: true, skeleton: true, organ: true }); await setSkinOpacity(page, 0.35)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  const close = async () => { const c = page.locator('.vp__close'); if (await c.count()) { if (dev === 'desktop') await c.click(); else await c.tap() } await page.waitForTimeout(1500) }
  await close()
  const o = { allLayers: await fps(page) }
  if (dev === 'desktop') { for (const s of ['ระบบหมุนเวียนเลือด', 'ระบบหายใจ', 'ระบบย่อยอาหาร']) await toggleSys(page, s, 1500) } else {
    await page.locator('.tool-btn--view').tap(); await page.waitForTimeout(500); const t = page.locator('.vp__tab', { hasText: 'ระบบ' }); if (await t.count()) await t.tap(); await page.waitForTimeout(400)
    for (const s of ['ระบบหมุนเวียนเลือด', 'ระบบหายใจ', 'ระบบย่อยอาหาร']) { await page.locator('.sys-check', { hasText: s }).tap(); await page.waitForTimeout(1500) } }
  await close(); await page.waitForTimeout(2000)
  o.inst = await page.evaluate(() => { const c = []; window.__QA.scene.traverse((x) => { if (x.isInstancedMesh) c.push(x.count) }); return c })
  o.allLayers3Sys = await fps(page)
  o.render = await page.evaluate(() => { const i = window.__QA.renderers[0].info; return { calls: i.render.calls, tris: i.render.triangles, textures: i.memory.textures } })
  R.fps[`${dev}-${glb}`] = o; dout('d6-perf-partial.json', R); console.log(dev, glb, JSON.stringify(o)); await ctx.close()
}
dout('d6-perf.json', R)
await b.close()

// Check 6: time to first rendered model frame on simulated Fast 4G (+ Slow 4G) with 4x CPU throttle (CDP).
import { launch, DEVICES, save } from './lib.mjs'
const NET = {
  // Chrome DevTools presets (values as DevTools sends them over CDP)
  fast4g: { offline: false, latency: 60 * 2.75, downloadThroughput: (9 * 1000 * 1000 / 8) * 0.9, uploadThroughput: (1.5 * 1000 * 1000 / 8) * 0.9 },
  slow4g: { offline: false, latency: 150 * 3.75, downloadThroughput: (1.6 * 1000 * 1000 / 8) * 0.9, uploadThroughput: (750 * 1000 / 8) * 0.9 },
}
const INIT = () => {
  const t = new EventTarget()
  window.__QA = { frames: 0, modelFrameAt: null }
  t.addEventListener('observe', (e) => {
    const o = e.detail
    if (o && typeof o.render === 'function' && o.domElement) {
      const orig = o.render.bind(o)
      o.render = (s, c) => {
        const r = orig(s, c)
        if (window.__QA.modelFrameAt === null && s && s.isScene && s.getObjectByName && s.getObjectByName('fin_caudal')) window.__QA.modelFrameAt = performance.now()
        return r
      }
    }
  })
  window.__THREE_DEVTOOLS__ = t
}
const b = await launch()
const results = []
for (const [label, url] of [['vite-preview (no gzip)', process.env.QA_PREVIEW || 'http://127.0.0.1:4192/'], ['static+gzip', process.env.QA_GZ || 'http://127.0.0.1:4193/']]) {
  for (const net of ['fast4g', 'slow4g']) {
    for (let run = 0; run < (net === 'fast4g' ? 3 : 2); run++) {
      const ctx = await b.newContext({ ...DEVICES.m390 })
      await ctx.addInitScript(INIT)
      const page = await ctx.newPage()
      const cdp = await ctx.newCDPSession(page)
      await cdp.send('Network.enable')
      await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
      await cdp.send('Network.emulateNetworkConditions', NET[net])
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
      const bytes = {}
      cdp.on('Network.loadingFinished', (e) => { bytes[e.requestId] = e.encodedDataLength })
      const urls = {}
      cdp.on('Network.responseReceived', (e) => { urls[e.requestId] = e.response.url.replace(url, '/') + ' ' + (e.response.headers['content-encoding'] || e.response.headers['Content-Encoding'] || '') })
      await page.goto(url, { waitUntil: 'commit' })
      await page.waitForFunction(() => window.__QA.modelFrameAt !== null, null, { timeout: 120000 })
      const m = await page.evaluate(() => {
        const nav = performance.getEntriesByType('navigation')[0]
        const fcp = performance.getEntriesByName('first-contentful-paint')[0]
        const res = performance.getEntriesByType('resource').filter((r) => /\.glb|\.gltf|\.js$/.test(r.name)).map((r) => ({ n: r.name.split('/').pop(), start: Math.round(r.startTime), end: Math.round(r.responseEnd), method: r.initiatorType }))
        return { modelFrame: Math.round(window.__QA.modelFrameAt), fcp: fcp ? Math.round(fcp.startTime) : null, domContentLoaded: Math.round(nav.domContentLoadedEventEnd), res }
      })
      const transferred = Object.entries(bytes).map(([id, n]) => [urls[id], n]).filter(([u]) => u && /glb|\.js|woff2|css/.test(u))
      const total = Object.values(bytes).reduce((a, n) => a + n, 0)
      results.push({ label, net, run, ...m, totalKB: Math.round(total / 1024), transferred: transferred.map(([u, n]) => `${u} ${Math.round(n / 1024)}KB`) })
      console.log(label, net, run, 'model frame', m.modelFrame, 'ms, FCP', m.fcp, 'ms, total', Math.round(total / 1024), 'KB')
      await ctx.close()
    }
  }
}
save(process.env.QA_OUT || 'perf-internal.json', results)
console.log(JSON.stringify(results.filter((r) => r.run === 0).map((r) => ({ label: r.label, net: r.net, res: r.res, transferred: r.transferred })), null, 1))
await b.close()

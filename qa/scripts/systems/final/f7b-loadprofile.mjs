// Where does the time between "glb downloaded" and "first model frame" go? No network throttle; CPU 1x and 4x;
// long tasks and a CPU profile (top self time) for one 4x run.
import { launch, DEVICES, fout } from './flib.mjs'
const URL_ = process.env.QA_GZ || 'http://127.0.0.1:4393/'
const INIT = () => {
  const t = new EventTarget(); window.__QA = { modelFrameAt: null, long: [] }
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__QA.long.push([Math.round(e.startTime), Math.round(e.duration)]) }).observe({ type: 'longtask', buffered: true }) } catch {}
  t.addEventListener('observe', (e) => { const o = e.detail; if (o && typeof o.render === 'function' && o.domElement) { const orig = o.render.bind(o); o.render = (s, c) => { const r = orig(s, c); if (window.__QA.modelFrameAt === null && s && s.isScene && s.getObjectByName('fin_caudal')) window.__QA.modelFrameAt = performance.now(); return r } } })
  window.__THREE_DEVTOOLS__ = t
}
const b = await launch(); const R = []
for (const [cpu, prof] of (process.env.QA_NOPROF ? [[1, false], [1, false], [4, false], [4, false]] : [[1, false], [1, false], [4, false], [4, true]])) {
  const ctx = await b.newContext({ ...DEVICES.m390 }); await ctx.addInitScript(INIT)
  const page = await ctx.newPage(); const cdp = await ctx.newCDPSession(page)
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true }); await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu })
  if (prof) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start') }
  await page.goto(URL_, { waitUntil: 'commit' })
  await page.waitForFunction(() => window.__QA.modelFrameAt !== null, null, { timeout: 120000 })
  const m = await page.evaluate(() => { const glb = performance.getEntriesByType('resource').find((r) => /tilapia\.glb/.test(r.name)); return { modelFrame: Math.round(window.__QA.modelFrameAt), glbEnd: Math.round(glb?.responseEnd ?? -1), long: window.__QA.long.filter((x) => x[1] > 200) } })
  const row = { cpu, ...m }
  if (prof) {
    const { profile } = await cdp.send('Profiler.stop')
    const self = new Map(); const byId = new Map(profile.nodes.map((n) => [n.id, n]))
    const dt = profile.timeDeltas; const counts = new Map(); profile.samples.forEach((id, i) => counts.set(id, (counts.get(id) || 0) + (dt[i] || 0)))
    for (const [id, us] of counts) { const n = byId.get(id); const k = `${n.callFrame.functionName || '(anon)'} ${n.callFrame.url.split('/').pop()}:${n.callFrame.lineNumber}`; self.set(k, (self.get(k) || 0) + us) }
    row.topSelfMs = [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15).map(([k, us]) => [k, Math.round(us / 1000)])
  }
  R.push(row); console.log(JSON.stringify(row))
  await ctx.close()
}
fout(process.env.QA_OUTN || 'f7b-loadprofile.json', R)
await b.close()

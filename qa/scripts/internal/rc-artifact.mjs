// Artifact build (tools/build_artifact.sh): serve the output folder plainly and load animal-body-sim.html.
// Records every request; anything not on the local origin counts as external. Usage: node rc-artifact.mjs <out_dir> [port]
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { launch, DEVICES, save, SHOTS } from './lib.mjs'
const root = path.resolve(process.argv[2]); const port = +(process.argv[3] || 4294)
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml' }
const srv = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname); const f = path.join(root, p)
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end() }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f))
}).listen(port, '127.0.0.1')
const b = await launch()
const ctx = await b.newContext({ ...DEVICES.desktop })
await ctx.addInitScript(() => { const t = new EventTarget(); window.__QA = { scene: null }; t.addEventListener('observe', (e) => { const o = e.detail; if (o && typeof o.render === 'function' && o.domElement) { const r = o.render.bind(o); o.render = (s, c) => { if (s && s.isScene) window.__QA.scene = s; return r(s, c) } } }); window.__THREE_DEVTOOLS__ = t })
const reqs = []; const ext = []; const logs = []
await ctx.route('**/*', (r) => { const u = r.request().url(); if (/^(data|blob):/.test(u) || u.startsWith(`http://127.0.0.1:${port}/`)) return r.continue(); ext.push(u); return r.abort() })
const page = await ctx.newPage()
page.on('request', (r) => reqs.push(r.url().slice(0, 100)))
page.on('console', (m) => logs.push(m.type() + ': ' + m.text())); page.on('pageerror', (e) => logs.push('pageerror: ' + e))
const t0 = Date.now()
await page.goto(`http://127.0.0.1:${port}/animal-body-sim.html`, { waitUntil: 'load' })
let ok = true
try { await page.waitForFunction(() => { const s = window.__QA.scene; if (!s) return false; let n = 0; s.traverse((o) => { if (o.isMesh) n++ }); return n >= 50 && !document.querySelector('.stage-loading') }, null, { timeout: 60000 }) } catch { ok = false }
await page.waitForTimeout(1500)
await page.waitForTimeout(3000)
const labelCount = async () => page.evaluate(() => ({ pressed: document.querySelector('.tool-btn[aria-pressed]')?.getAttribute('aria-pressed'), visible: [...document.querySelectorAll('.label-pos')].filter((e) => getComputedStyle(e).visibility === 'visible').map((e) => e.textContent), total: document.querySelectorAll('.label-pos').length }))
const labels0 = await labelCount()
const info = await page.evaluate(() => { const s = window.__QA.scene; if (!s) return null; let n = 0, tex = 0; s.traverse((o) => { if (o.isMesh && !o.userData.__pickProxy) { n++; if (o.material.map?.image) tex++ } }); return { meshes: n, texturedLoaded: tex, anims: s.animations?.length } })
await page.screenshot({ path: path.join(SHOTS, '90-artifact-build.png') })
await page.mouse.move(300, 500); await page.mouse.down(); await page.mouse.move(340, 505, { steps: 5 }); await page.mouse.up(); await page.waitForTimeout(1500)
const labels1 = await labelCount()
await page.screenshot({ path: path.join(SHOTS, '91-artifact-after-drag.png') })
const res = { labels0, labels1, ok, ms: Date.now() - t0, info, external: ext, requests: [...new Set(reqs)], logs }
save('artifact.json', res); console.log(JSON.stringify(res, null, 1))
await b.close(); srv.close()

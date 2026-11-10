// Check 8: artifact build (tools/build_artifact.sh) served plainly; every non-local request is blocked and counted.
// Loads animal-body-sim.html, then runs the circulatory and respiratory simulations (lazy chunks, path empties, particles).
// Usage: node s9-artifact.mjs <out_dir> [port]
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { launch, DEVICES } from '../lib.mjs'
import { fout as out, FSHOTS as SHOTS2 } from './flib.mjs'
const root = path.resolve(process.argv[2]); const port = +(process.argv[3] || 4394)
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml' }
const srv = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname); const f = path.join(root, p)
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end() }
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f))
}).listen(port, '127.0.0.1')
const b = await launch()
const ctx = await b.newContext({ ...DEVICES.desktop })
await ctx.addInitScript(() => { const t = new EventTarget(); window.__QA = { scene: null }; t.addEventListener('observe', (e) => { const o = e.detail; if (o && typeof o.render === 'function' && o.domElement) { const r = o.render.bind(o); o.render = (s, c) => { if (s && s.isScene) window.__QA.scene = s; return r(s, c) } } }); window.__THREE_DEVTOOLS__ = t })
const reqs = []; const ext = []; const logs = []; const failed = []
await ctx.route('**/*', (r) => { const u = r.request().url(); if (/^(data|blob):/.test(u) || u.startsWith(`http://127.0.0.1:${port}/`)) return r.continue(); ext.push(u); return r.abort() })
const page = await ctx.newPage()
page.on('request', (r) => reqs.push(r.url().replace(`http://127.0.0.1:${port}/`, '').slice(0, 90)))
page.on('requestfailed', (r) => failed.push(r.url()))
page.on('console', (m) => logs.push(m.type() + ': ' + m.text())); page.on('pageerror', (e) => logs.push('pageerror: ' + e))
const t0 = Date.now()
await page.goto(`http://127.0.0.1:${port}/animal-body-sim.html`, { waitUntil: 'load' })
let ok = true
try { await page.waitForFunction(() => { const s = window.__QA.scene; if (!s) return false; let n = 0; s.traverse((o) => { if (o.isMesh) n++ }); return n >= 60 && !document.querySelector('.stage-loading') }, null, { timeout: 90000 }) } catch { ok = false }
const loadMs = Date.now() - t0
await page.waitForTimeout(1500)
const info = await page.evaluate(() => { const s = window.__QA.scene; const paths = {}; let meshes = 0; s.traverse((o) => { const m = /^path_(.+)_(\d+)$/.exec(o.name); if (m) paths[m[1]] = (paths[m[1]] || 0) + 1; if (o.isMesh) meshes++ }); return { meshes, paths } })
await page.locator('.sys-check', { hasText: 'ระบบหมุนเวียนเลือด' }).click(); await page.waitForTimeout(3000)
const circ = await page.evaluate(() => { let c = []; window.__QA.scene.traverse((x) => { if (x.isInstancedMesh) c.push(x.count) }); return c })
await page.screenshot({ path: path.join(SHOTS2, 'f8-artifact-circ-s1.png') })
await page.locator('.sys-check', { hasText: 'ระบบหายใจ' }).click(); await page.waitForTimeout(1500)
await page.locator('.step-dot').nth(4).click(); await page.waitForTimeout(3000)
const resp = await page.evaluate(() => { let c = []; window.__QA.scene.traverse((x) => { if (x.isInstancedMesh) c.push(x.count) }); return { inst: c, inset: !!document.querySelector('.cc-inset'), picker: document.querySelectorAll('.sys-picker [role=radio]').length } })
await page.screenshot({ path: path.join(SHOTS2, 'f8-artifact-both-resp-s5.png') })
const res = { ok, loadMs, info, circ, resp, external: ext, failed, requests: [...new Set(reqs)], logs }
out('f8-artifact.json', res); console.log(JSON.stringify(res, null, 1))
await b.close(); srv.close()

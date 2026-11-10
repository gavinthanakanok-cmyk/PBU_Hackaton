// Shared helpers for tilapia-external QA (qa-reviewer). Uses system Chrome via playwright-core.
import { chromium } from 'playwright-core'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const QA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
export const SHOTS = path.join(QA, 'screenshots', 'tilapia-internal', ...(process.env.QA_SHOTS_SUB ? [process.env.QA_SHOTS_SUB] : []))
fs.mkdirSync(SHOTS, { recursive: true })
export const CHROME = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
export const BASE = process.env.QA_BASE || 'http://127.0.0.1:4192/'

export async function launch() {
  return chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  })
}

export const DEVICES = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  m390: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' },
  m360: { viewport: { width: 360, height: 740 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (Linux; Android 13; SM-A536E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36' },
}

// Hooks three.js through its devtools event so tests can read the scene and camera.
const INIT = () => {
  const t = new EventTarget()
  window.__QA = { scenes: [], renderers: [], camera: null, frames: 0 }
  t.addEventListener('observe', (e) => {
    const o = e.detail
    if (o && o.isScene) window.__QA.scenes.push(o)
    if (o && typeof o.render === 'function' && o.domElement) {
      window.__QA.renderers.push(o)
      const orig = o.render.bind(o)
      // Count only frame renders of a Scene: the label visibility pass also calls gl.render on the model root (offscreen).
      o.render = (s, c) => { if (s && s.isScene) { window.__QA.camera = c; window.__QA.scene = s; window.__QA.frames++ } else window.__QA.offscreen = (window.__QA.offscreen || 0) + 1; return orig(s, c) }
    }
  })
  window.__THREE_DEVTOOLS__ = t
}

export async function openPage(browser, device, { level = 'lower', url = BASE } = {}) {
  const ctx = await browser.newContext({ ...DEVICES[device] })
  await ctx.addInitScript(INIT)
  await ctx.addInitScript((lv) => { try { localStorage.setItem('abs.level', lv) } catch {} }, level)
  const page = await ctx.newPage()
  const logs = []
  page.on('console', (m) => logs.push({ type: m.type(), text: m.text() }))
  page.on('pageerror', (e) => logs.push({ type: 'pageerror', text: String(e) }))
  page.on('requestfailed', (r) => logs.push({ type: 'requestfailed', text: r.url() + ' ' + (r.failure()?.errorText || '') }))
  await page.goto(url, { waitUntil: 'load' })
  await waitModel(page)
  return { ctx, page, logs }
}

export async function waitModel(page, timeout = 90000) {
  await page.waitForFunction(() => !document.querySelector('.stage-loading') && window.__QA?.scene &&
    (() => { let n = 0; window.__QA.scene.traverse((o) => { if (o.name === 'fin_caudal') n++ }); return n > 0 })(), null, { timeout })
  await page.waitForTimeout(800)
}

/** Screen position (CSS px, page coords) of a named object: projects skinned vertices and picks the one nearest the camera. */
export async function partScreenPos(page, name, mode = 'center') {
  return page.evaluate(([name, mode]) => {
    const Q = window.__QA
    let obj = null
    Q.scene.traverse((o) => { if (o.name === name && o.isMesh) obj = o })
    if (!obj) return null
    const V = Q.scene.position.constructor
    const cam = Q.camera
    obj.updateWorldMatrix(true, false)
    const n = obj.geometry.attributes.position.count
    const v = new V(); const sum = new V(); let k = 0
    let best = null; let bestD = Infinity
    const camPos = new V().setFromMatrixPosition(cam.matrixWorld)
    for (let i = 0; i < n; i += Math.max(1, Math.floor(n / 400))) {
      obj.getVertexPosition(i, v); obj.localToWorld(v)
      sum.add(v); k++
      const d = v.distanceTo(camPos)
      if (d < bestD) { bestD = d; best = v.clone() }
    }
    const p = mode === 'nearest' ? best : sum.multiplyScalar(1 / k)
    const pr = p.clone().project(cam)
    const rect = Q.renderers[0].domElement.getBoundingClientRect()
    return { x: rect.left + (pr.x + 1) / 2 * rect.width, y: rect.top + (1 - pr.y) / 2 * rect.height, z: pr.z }
  }, [name, mode])
}

/** Find a pixel that the raycaster resolves to `name` by scanning around its projection. */
export async function findPickable(page, name) {
  return page.evaluate((name) => {
    const Q = window.__QA
    let obj = null
    Q.scene.traverse((o) => { if (o.name === name && o.isMesh) obj = o })
    if (!obj) return null
    const V = Q.scene.position.constructor
    const cam = Q.camera
    const rect = Q.renderers[0].domElement.getBoundingClientRect()
    const RayC = window.__QA.Raycaster
    return null
  }, name)
}

export async function setCamera(page, pos) {
  // pos is a direction; keep current distance
  await page.evaluate((pos) => {
    const cam = window.__QA.camera
    const V = cam.position.constructor
    const d = cam.position.length()
    cam.position.copy(new V(...pos).normalize().multiplyScalar(d))
    cam.lookAt(0, 0, 0)
  }, pos)
  await page.waitForTimeout(600)
}

export async function shot(page, name, opts = {}) {
  const p = path.join(SHOTS, name + '.png')
  await page.screenshot({ path: p, ...opts })
  return p
}

export function save(name, data) {
  fs.writeFileSync(path.join(QA, 'scripts', 'internal', 'out', (process.env.QA_OUT_PREFIX || '') + name), typeof data === 'string' ? data : JSON.stringify(data, null, 2))
}
fs.mkdirSync(path.join(QA, 'scripts', 'internal', 'out'), { recursive: true })

// ---------- helpers for the internal-anatomy review ----------
export const LAYERS = ['skin', 'muscle', 'skeleton', 'organ']
export async function layerState(page) {
  return page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.layer-btn')].map((b) => [b.className.match(/layer-btn--(\w+)/)[1], b.getAttribute('aria-pressed') === 'true'])))
}
export async function ensureViewPanel(page) {
  if (!(await page.locator('.view-panel').count())) await page.locator('.tool-btn--view').click()
  await page.waitForTimeout(250)
}
export async function setLayers(page, want) {
  await ensureViewPanel(page)
  const tab = page.locator('.vp__tab', { hasText: 'ชั้น' }).first()
  if (await tab.count()) await tab.click()
  const cur = await layerState(page)
  for (const id of Object.keys(want)) if (!!want[id] !== !!cur[id]) { await page.locator(`.layer-btn--${id}`).click(); await page.waitForTimeout(150) }
  await page.waitForTimeout(400)
  return layerState(page)
}
export async function setSkinOpacity(page, v) {
  await ensureViewPanel(page)
  const tab = page.locator('.vp__tab', { hasText: 'ชั้น' }).first()
  if (await tab.count()) await tab.click()
  await page.locator('.vp__range input[type=range]').evaluate((el, v) => {
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set
    set.call(el, String(v)); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }))
  }, v)
  await page.waitForTimeout(300)
}
export async function setCut(page, mode) {
  await ensureViewPanel(page)
  const tab = page.locator('.vp__tab', { hasText: 'ผ่าซีก' })
  if (await tab.count()) await tab.click()
  const name = { none: 'ไม่ผ่า', window: 'เปิดผนังลำตัว', half: 'ผ่าครึ่ง' }[mode]
  await page.locator('.cut-btn', { hasText: name }).click()
  await page.waitForTimeout(400)
}
export async function setSystem(page, id) {
  await ensureViewPanel(page)
  const tab = page.locator('.vp__tab', { hasText: 'ระบบ' })
  if (await tab.count()) await tab.click()
  await page.locator('.vp__select select').selectOption(id || '')
  await page.waitForTimeout(500)
}
/** Material state of named meshes. */
export async function mats(page, names) {
  return page.evaluate((names) => {
    const out = {}
    window.__QA.scene.traverse((o) => {
      if (o.isMesh && names.includes(o.name)) {
        const m = o.material
        out[o.name] = { visible: (() => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true })(), opacity: +m.opacity.toFixed(3), transparent: m.transparent, depthWrite: m.depthWrite, clip: !!(m.clippingPlanes && m.clippingPlanes.length), side: m.side, renderOrder: o.renderOrder, emissive: m.emissive?.getHexString(), ei: m.emissiveIntensity }
      }
    })
    return out
  }, names)
}
export async function camDist(page) { return page.evaluate(() => window.__QA.camera.position.length()) }
export async function title(page) { return page.locator('.sheet .ph__title').first().innerText().catch(() => '') }
export function overlaps(rects) {
  const pairs = []
  for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
    const a = rects[i], b = rects[j]
    if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) pairs.push([a.t, b.t])
  }
  return pairs
}
export async function visibleLabels(page) {
  return page.evaluate(() => [...document.querySelectorAll('.label-pos')].filter((e) => getComputedStyle(e).visibility === 'visible').map((e) => { const t = e.querySelector('.part-label__text'); const r = t.getBoundingClientRect(); return { t: t.textContent, x: r.x, y: r.y, w: r.width, h: r.height } }))
}

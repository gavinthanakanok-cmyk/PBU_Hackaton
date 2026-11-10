// Re-check of N-1..N-15 and I-3 against the compressed model (meshopt + quantization + webp).
// Run with QA_BASE=<preview url> QA_SHOTS_SUB=recheck QA_OUT_PREFIX=rc-
import { launch, openPage, shot, save, setLayers, setSkinOpacity, setCut, setCamera, mats, camDist, visibleLabels, overlaps, partScreenPos, title } from './lib.mjs'
import fs from 'node:fs'
const C = [...JSON.parse(fs.readFileSync('../../../content/tilapia/external.json', 'utf8')).parts, ...JSON.parse(fs.readFileSync('../../../content/tilapia/internal.json', 'utf8')).parts]
const layerOfName = Object.fromEntries(C.map((p) => [p.name_th, p.layer]))
const b = await launch()
const out = {}
const base = new URL(process.env.QA_BASE || 'http://127.0.0.1:4192/')

const labelsOn = async (page) => { const lb = page.locator('.tool-btn[aria-pressed]'); if ((await lb.getAttribute('aria-pressed')) !== 'true') await lb.click(); await page.waitForTimeout(900) }
const closePanel = async (page) => { const c = page.locator('.vp__close'); if (await c.count()) { await c.click(); await page.waitForTimeout(500) } }
const reset = async (page) => { await page.locator('.tool-btn[aria-label="มุมมองเริ่มต้น"]').click(); await page.waitForTimeout(900) }
const labelReport = async (page) => {
  const L = await visibleLabels(page)
  const tools = await page.evaluate(() => [...document.querySelectorAll('.stage-tools, .playback, .view-panel')].map((e) => { const r = e.getBoundingClientRect(); return { t: e.className.split(' ')[0], x: r.x, y: r.y, w: r.width, h: r.height } }).filter((r) => r.w && r.h))
  const dots = await page.evaluate(() => [...document.querySelectorAll('.label-pos')].filter((e) => getComputedStyle(e).visibility === 'visible').map((e) => { const d = e.querySelector('.part-label__dot').getBoundingClientRect(); const l = e.querySelector('.part-label__leader'); return { t: e.querySelector('.part-label__text').textContent, x: d.x, y: d.y, w: d.width, h: d.height, leader: l && !l.hidden ? Math.round(l.getBoundingClientRect().height) : 0, inside: !!e.querySelector('.part-label--inside') } }))
  const dotOnText = []
  for (const d of dots) for (const l of L) if (l.t !== d.t && d.x < l.x + l.w && l.x < d.x + d.w && d.y < l.y + l.h && l.y < d.y + d.h) dotOnText.push([d.t, l.t])
  return { labels: L.map((l) => `${l.t} [${layerOfName[l.t] || '?'}]`), inner: L.filter((l) => layerOfName[l.t] && layerOfName[l.t] !== 'skin').map((l) => l.t), overlaps: overlaps(L), overToolbars: overlaps([...L, ...tools]).filter(([a, c]) => tools.some((t) => t.t === a || t.t === c)), dotOnText, leaders: dots.filter((d) => d.leader).map((d) => `${d.t}:${d.leader}px`), inside: dots.filter((d) => d.inside).map((d) => d.t) }
}
/** Count screenshot pixels close to each target sRGB colour (decoded in the page). */
const colorCount = async (page, buf, targets, tol = 10) => page.evaluate(async ([b64, targets, tol]) => {
  const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode()
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height
  const x = c.getContext('2d'); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data
  const r = Object.fromEntries(Object.keys(targets).map((k) => [k, 0]))
  for (let i = 0; i < d.length; i += 4) for (const [k, t] of Object.entries(targets)) if (Math.abs(d[i] - t[0]) <= tol && Math.abs(d[i + 1] - t[1]) <= tol && Math.abs(d[i + 2] - t[2]) <= tol) r[k]++
  return r
}, [buf.toString('base64'), targets, tol])

// ================= desktop =================
{
  const { page, logs } = await openPage(b, 'desktop')
  const ext = []
  page.on('request', (r) => { const u = new URL(r.url()); if (u.host !== base.host && !/^(data|blob):/.test(r.url())) ext.push(r.url()) })
  // reload so the request listener sees the whole page load
  await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => !document.querySelector('.stage-loading') && window.__QA?.scene, null, { timeout: 90000 }); await page.waitForTimeout(1500)
  out.load = await page.evaluate(() => { const Q = window.__QA; let n = 0, tex = 0; const names = new Set(); Q.scene.traverse((o) => { if (o.isMesh && !o.userData.__pickProxy) { n++; names.add(o.name); if (o.material.map) tex++ } }); return { meshes: n, textured: tex, hasFin: names.has('fin_caudal'), offscreen: Q.offscreen || 0, frames: Q.frames } })
  // ---- N-8 + N-1 on the default view (skin only)
  await labelsOn(page)
  out.default = await labelReport(page)
  await shot(page, '01-default-labels')
  // ---- N-1: all layers, skin 100 %, no cut
  await setLayers(page, { skin: true, muscle: true, skeleton: true, organ: true })
  await closePanel(page); await page.waitForTimeout(900)
  out.allSkin100 = await labelReport(page)
  await shot(page, '02-all-layers-skin100-labels')
  // skin 35 %: inner labels should now appear
  await page.locator('.tool-btn--view').click(); await setSkinOpacity(page, 0.35); await closePanel(page); await page.waitForTimeout(900)
  out.allSkin35 = await labelReport(page)
  await shot(page, '03-all-layers-skin35-labels')
  // window cut, skin 100 %
  await page.locator('.tool-btn--view').click(); await setSkinOpacity(page, 1); await setCut(page, 'window'); await closePanel(page); await page.waitForTimeout(900)
  out.windowSkin100 = await labelReport(page)
  await shot(page, '04-window-all-labels')
  // selected hidden part keeps an "inside" label
  await page.locator('.tool-btn--view').click(); await setCut(page, 'none'); await closePanel(page)
  await page.locator('.part-btn', { hasText: 'Liver' }).first().click().catch(() => {}); await page.waitForTimeout(1200)
  out.selectedHidden = { title: await title(page), ...(await labelReport(page)) }
  await shot(page, '05-selected-liver-hidden')
  const back = page.getByRole('button', { name: 'กลับไปที่รายชื่อชิ้นส่วน' }); if (await back.count()) { await back.click(); await page.waitForTimeout(400) }

  // ---- N-2: cut-face colour (half cut, muscle on)
  await page.locator('.tool-btn--view').click(); await setLayers(page, { skin: true, muscle: true, skeleton: true, organ: true }); await setCut(page, 'half'); await closePanel(page)
  await page.evaluate(() => { const c = window.__QA.camera; const V = c.position.constructor; c.position.copy(new V(0.6, 0.35, -1).normalize().multiplyScalar(1.1)); c.lookAt(0, 0, 0) })
  await page.waitForTimeout(900)
  const p21 = await shot(page, '21-cutface-half-oblique')
  out.capColor = await colorCount(page, fs.readFileSync(p21), { expectedMuscle_e9a597: [233, 165, 151], oldWrong_d0604f: [208, 96, 79], reference_f0d6cc: [240, 214, 204], expectedBone_efe6cc: [239, 230, 204] }, 6)
  await page.evaluate(() => { const c = window.__QA.camera; const V = c.position.constructor; c.position.copy(new V(0.9, 0.3, -0.9).normalize().multiplyScalar(0.8)); c.lookAt(0, 0, 0) })
  await page.waitForTimeout(900)
  await shot(page, '21-cutface-half-head')
  out.capUniforms = await page.evaluate(() => { const r = {}; window.__QA.scene.traverse((o) => { if (o.isMesh && ['myomeres_l', 'body', 'vertebral_column', 'swim_bladder', 'liver'].includes(o.name)) r[o.name] = { defines: Object.keys(o.material.defines || {}), side: o.material.side, aRest: !!o.geometry.getAttribute('aRest') } }); return r })
  await reset(page)

  // ---- N-11: window cut, muscle off (skin + organ)
  await page.locator('.tool-btn--view').click(); await setLayers(page, { skin: true, muscle: false, skeleton: false, organ: true }); await setCut(page, 'window'); await closePanel(page); await page.waitForTimeout(700)
  await shot(page, '22-cut-window-skin-organ')
  await page.locator('.tool-btn--view').click(); await setLayers(page, { skin: false, muscle: false, skeleton: false, organ: true }); await setCut(page, 'half'); await closePanel(page)
  await page.evaluate(() => { const c = window.__QA.camera; const V = c.position.constructor; c.position.copy(new V(0.3, 0.45, -1).normalize().multiplyScalar(1.0)); c.lookAt(0, 0, 0) }); await page.waitForTimeout(800)
  await shot(page, '22-cut-half-organ-oblique')
  await reset(page)

  // ---- N-3: swim with the window cut
  await page.locator('.tool-btn--view').click(); await setLayers(page, { skin: true, muscle: true, skeleton: true, organ: true }); await setCut(page, 'window'); await closePanel(page)
  await page.locator('.mode-tabs [role=radio]', { hasText: 'การทำงาน' }).click(); await page.waitForTimeout(500)
  await page.locator('.anim-btn', { hasText: 'ว่าย' }).click(); await page.waitForTimeout(500)
  await page.locator('.speed__btn', { hasText: '0.25×' }).click()
  out.swimCut = []
  for (let k = 0; k < 6; k++) {
    await setCamera(page, [0.02, 1, -0.12]); await page.waitForTimeout(300)
    const p = await shot(page, `49-swim-window-top-${k}`)
    // finRGB: caudal fin pixels (sampled from the fin's own projected area) present?
    out.swimCut.push(await page.evaluate(() => { const Q = window.__QA; let o; Q.scene.traverse((x) => { if (x.name === 'b_caudal') o = x }); return o ? +o.rotation.toArray().slice(0, 3).map((a) => a * 57.3).reduce((m, a) => Math.abs(a) > Math.abs(m) ? a : m, 0).toFixed(1) : null }))
  }
  for (let k = 0; k < 4; k++) { await setCamera(page, [0.1, 0.25, -1]); await page.waitForTimeout(350); await shot(page, `49-swim-window-side-${k}`) }
  await page.locator('.mode-tabs [role=radio]', { hasText: 'สำรวจ' }).click(); await page.waitForTimeout(500)
  // pick through the window during rest pose: liver
  await reset(page)
  { const p = await partScreenPos(page, 'liver', 'center'); await page.mouse.click(p.x, p.y); await page.waitForTimeout(500); out.pickLiverWindow = await title(page); const bb = page.getByRole('button', { name: 'กลับไปที่รายชื่อชิ้นส่วน' }); if (await bb.count()) await bb.click() }

  // ---- N-6: max zoom from front / rear / side
  await page.locator('.tool-btn--view').click(); await setCut(page, 'none'); await setLayers(page, { skin: true, muscle: false, skeleton: false, organ: false }); await closePanel(page)
  out.maxZoom = {}
  for (const [n, d] of [['front', [1, 0.02, -0.02]], ['rear', [-1, 0.02, -0.02]], ['side', [0.0, 0.0, -1]], ['top', [0.02, 1, -0.02]]]) {
    await setCamera(page, d)
    const box = await page.locator('canvas').first().boundingBox()
    await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.5)
    for (let i = 0; i < 30; i++) { await page.mouse.wheel(0, -400); await page.waitForTimeout(60) }
    await page.waitForTimeout(1200)
    out.maxZoom[n] = +(await camDist(page)).toFixed(3)
    await shot(page, `48-maxzoom-${n}`)
    await reset(page)
  }
  out.bodyBounds = await page.evaluate(() => { const Q = window.__QA; let o; Q.scene.traverse((x) => { if (x.name === 'body' && x.isMesh) o = x }); const V = Q.scene.position.constructor; const v = new V(); const mn = [9, 9, 9], mx = [-9, -9, -9]; for (let i = 0; i < o.geometry.attributes.position.count; i++) { o.getVertexPosition(i, v); o.localToWorld(v); const a = v.toArray(); for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], a[k]); mx[k] = Math.max(mx[k], a[k]) } } return { mn: mn.map((x) => +x.toFixed(3)), mx: mx.map((x) => +x.toFixed(3)) } })

  // ---- I-3: gill selected
  await page.locator('.part-btn', { hasText: 'Gills' }).click(); await page.waitForTimeout(1200)
  out.I3 = await mats(page, ['gill_l'])
  out.I3.map = await page.evaluate(() => { let o; window.__QA.scene.traverse((x) => { if (x.name === 'gill_l' && x.isMesh) o = x }); return { color: o.material.color.getHexString(), emissiveMap: o.material.emissiveMap === o.material.map, texType: o.material.map?.userData?.mimeType || o.material.map?.source?.data?.constructor?.name } })
  const g = await partScreenPos(page, 'gill_l', 'nearest')
  const pg = await shot(page, '60-I3-gill-selected-closeup', { clip: { x: g.x - 160, y: g.y - 140, width: 320, height: 280 } })
  out.I3.orangePixels = await colorCount(page, fs.readFileSync(pg), { highlight_ffb02e: [255, 176, 46] }, 25)
  out.desktopLogs = logs.filter((l) => l.type !== 'debug')
  out.externalRequests = ext
  await page.context().close()
}

// ================= mobile =================
for (const dev of ['m360', 'm390']) {
  const { page, logs } = await openPage(b, dev)
  const o = (out[dev] = {})
  await labelsOn(page)
  o.default = await labelReport(page)
  await shot(page, `50-${dev}-default-labels`)
  await page.locator('.tool-btn--view').tap(); await page.waitForTimeout(400)
  for (const id of ['muscle', 'skeleton', 'organ']) { await page.locator(`.layer-btn--${id}`).tap(); await page.waitForTimeout(200) }
  o.slider = await page.locator('.vp__range input[type=range]').boundingBox()
  await page.locator('.vp__close').tap(); await page.waitForTimeout(900)
  o.allSkin100 = await labelReport(page)
  await shot(page, `56-${dev}-labels-all-layers-skin100`)
  await page.locator('.tool-btn--view').tap(); await page.waitForTimeout(300)
  await page.locator('.vp__tab', { hasText: 'ผ่าซีก' }).tap(); await page.locator('.cut-btn', { hasText: 'เปิดผนังลำตัว' }).tap(); await page.waitForTimeout(400)
  await page.locator('.vp__close').tap(); await page.waitForTimeout(900)
  o.window = await labelReport(page)
  await shot(page, `57-${dev}-labels-window`)
  o.overflow = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }))
  // animate mode with sheet open (N-7 labels under toolbars)
  await page.locator('.mode-tabs [role=radio]', { hasText: 'การทำงาน' }).tap(); await page.waitForTimeout(900)
  o.animate = await labelReport(page)
  await shot(page, `58-${dev}-animate-labels`)
  o.logs = logs.filter((l) => l.type !== 'debug')
  await page.context().close()
}
save('recheck.json', out)
console.log(JSON.stringify(out, null, 1))
await b.close()

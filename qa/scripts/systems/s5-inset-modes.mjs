// Check 1 (inset) and 4 (mode entry/exit restores view; explore + in-action still work; console).
import path from 'node:path'
import { launch, openPage, BASE2, sysMode, mode, snap, out, chooseSystem, setLayers, setSkinOpacity, setCut, setSystem, ensureViewPanel, layerState, mats, SHOTS2 } from './lib.mjs'
const b = await launch()
const res = {}
const readInset = (page) => page.evaluate(() => {
  const f = document.querySelector('.cc-inset')
  const box = (e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round) }
  return {
    svgClass: f.querySelector('svg').getAttribute('class'),
    texts: [...f.querySelectorAll('text')].map((t) => t.textContent),
    toggle: [...f.querySelectorAll('.cc-inset__toggle [role=radio]')].map((x) => x.textContent + ':' + x.getAttribute('aria-checked')),
    box: box(f), fontPx: getComputedStyle(f.querySelector('.cc-txt--small')).fontSize, fontPxReg: getComputedStyle(f.querySelector('.cc-txt')).fontSize,
    svgW: f.querySelector('svg').getBoundingClientRect().width, legend: document.querySelector('.o2-legend') ? box(document.querySelector('.o2-legend')) : null,
  }
})
// ---- inset, upper ----
{
  const { page, logs } = await openPage(b, 'desktop', { url: BASE2, level: 'upper' })
  await sysMode(page); await chooseSystem(page, 'ระบบหายใจ'); await page.locator('.step-dot').nth(4).click(); await page.waitForTimeout(2500)
  const fig = page.locator('.cc-inset').first()
  res.insetCounter = await readInset(page)
  await fig.screenshot({ path: path.join(SHOTS2, 'i-inset-upper-countercurrent.png') })
  await page.locator('.cc-inset__toggle [role=radio]').nth(1).click(); await page.waitForTimeout(600)
  res.insetConcurrent = await readInset(page)
  await fig.screenshot({ path: path.join(SHOTS2, 'i-inset-upper-concurrent.png') })
  await snap(page, 'i-inset-upper-stage')
  res.upperLogs = logs
  await page.context().close()
}
{
  const { page } = await openPage(b, 'desktop', { url: BASE2, level: 'lower' })
  await sysMode(page); await chooseSystem(page, 'ระบบหายใจ'); await page.locator('.step-dot').nth(4).click(); await page.waitForTimeout(2000)
  res.insetLower = await page.evaluate(() => ({ n: document.querySelectorAll('.cc-inset').length, toggle: document.querySelectorAll('.cc-inset__toggle').length }))
  await page.locator('.cc-inset').first().screenshot({ path: path.join(SHOTS2, 'i-inset-lower.png') })
  await page.locator('.step-dot').nth(5).click(); await page.waitForTimeout(800)
  res.insetAfterNext = await page.evaluate(() => document.querySelectorAll('.cc-inset').length)
  await page.context().close()
}
// ---- mode entry / exit ----
const viewState = async (page) => {
  await ensureViewPanel(page)
  const tab = async (t) => { const l = page.locator('.vp__tab', { hasText: t }); if (await l.count()) { await l.first().click(); await page.waitForTimeout(150) } }
  await tab('ชั้น'); const layers = await layerState(page)
  const skin = await page.locator('.vp__value').first().innerText().catch(() => null)
  const zoomFade = await page.locator('.vp__switch input').isChecked().catch(() => null)
  await tab('ผ่าซีก'); const cut = await page.locator('.cut-btn.is-on .cut-btn__th').innerText().catch(() => null)
  await tab('ระบบ'); const system = await page.locator('.vp__select select').inputValue().catch(() => null)
  const m = await mats(page, ['body', 'stomach', 'skull'])
  return { layers, skin, zoomFade, cut, system, bodyOpacity: m.body?.opacity, stomach: m.stomach && { vis: m.stomach.visible, op: m.stomach.opacity }, skull: m.skull && { vis: m.skull.visible, op: m.skull.opacity } }
}
const bones = (page) => page.evaluate(async () => {
  const pick = (n) => { let b; window.__QA.scene.traverse((x) => { if (x.isBone && x.name === n) b = x }); return b }
  const s = pick('b_spine4'), h = pick('b_heart_ventricle'), j = pick('b_jaw'); const v = []
  for (let k = 0; k < 10; k++) { v.push([s.quaternion.z, h.scale.x, j.quaternion.angleTo(j.userData.__restQuat)]); await new Promise((r) => setTimeout(r, 100)) }
  const rg = (i) => +(Math.max(...v.map((x) => x[i])) - Math.min(...v.map((x) => x[i]))).toFixed(4)
  return { spine: rg(0), heart: rg(1), jaw: rg(2), heartScaleNow: +h.scale.x.toFixed(3) }
})
{
  const { page, logs } = await openPage(b, 'desktop', { url: BASE2 })
  await setLayers(page, { skin: true, muscle: false, skeleton: true, organ: true })
  await setSkinOpacity(page, 0.6)
  await page.locator('.vp__switch input').uncheck().catch(() => {})
  await setCut(page, 'window')
  await setSystem(page, 'digestive')
  res.before = await viewState(page)
  res.camBefore = await page.evaluate(() => window.__QA.camera.position.toArray().map((v) => +v.toFixed(3)))
  await snap(page, 'm-01-explore-custom-before')
  await sysMode(page); await page.waitForTimeout(1500)
  res.inSystemsPanelOpen = await page.locator('.view-panel').count()
  res.inSystems = await viewState(page)
  await snap(page, 'm-02-systems-entered')
  await page.locator('.step-dot').nth(4).click(); await page.waitForTimeout(1500)
  await mode(page, 'สำรวจ'); await page.waitForTimeout(1500)
  res.afterLeaveExplore = await viewState(page)
  res.camAfter = await page.evaluate(() => window.__QA.camera.position.toArray().map((v) => +v.toFixed(3)))
  res.motionAfterLeave = await bones(page)
  res.particlesAfterLeave = await page.evaluate(() => { let n = 0; window.__QA.scene.traverse((o) => { if (o.isInstancedMesh) n++ }); return n })
  await snap(page, 'm-03-explore-restored')
  await sysMode(page); await page.waitForTimeout(1200)
  await mode(page, 'การทำงาน'); await page.waitForTimeout(1500)
  res.afterLeaveAnimate = await viewState(page)
  res.animMotion = await bones(page)
  await snap(page, 'm-04-animate-after-systems')
  for (const a of ['หายใจ', 'ลอยตัว']) {
    const btn = page.locator('.sheet button', { hasText: a }).first()
    if (await btn.count()) { await btn.click(); await page.waitForTimeout(1200); res['anim_' + a] = await bones(page) }
  }
  await mode(page, 'สำรวจ')
  const listBtn = page.locator('.sheet button', { hasText: 'ตับ' }).first()
  if (await listBtn.count()) { await listBtn.click(); await page.waitForTimeout(800) }
  res.exploreSelect = await page.locator('.sheet .ph__title').first().innerText().catch(() => null)
  await snap(page, 'm-05-explore-select-liver')
  await sysMode(page); await page.waitForTimeout(800)
  await page.locator('.chip--related').first().click(); await page.waitForTimeout(500)
  const openBtn = page.locator('.mini-card .btn'); res.miniCard = await openBtn.count()
  if (res.miniCard) { await openBtn.click(); await page.waitForTimeout(1200); res.afterOpenPart = { title: await page.locator('.sheet .ph__title').first().innerText().catch(() => null), view: await viewState(page) } }
  res.logs = logs
  await page.context().close()
}
out('s5-inset-modes.json', res)
console.log(JSON.stringify(res, null, 1).slice(0, 7000))
await b.close()

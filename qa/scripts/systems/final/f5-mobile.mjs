// Mobile 360 / 390: ระบบ tab, panel <= 50 % of the stage, sheet with the step player, 44 px targets, overflow.
import { launch, openPage, BASE2 } from './flib.mjs'
import { uiState, fsnap, fout, sysList } from './flib.mjs'
const b = await launch()
const R = {}
const geom = (page) => page.evaluate(() => {
  const vw = innerWidth, vh = innerHeight
  const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), bottom: Math.round(b.bottom) } }
  const stage = r('canvas'); const vp = r('.view-panel'); const sheet = r('.sheet'); const sheetTop = r('.sheet__top')
  // interactive targets that are visible and smaller than 44 px in either direction
  const small = []
  for (const e of document.querySelectorAll('button, [role=radio], [role=tab], label.sys-check, input[type=range], a')) {
    const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none') continue
    const b = e.getBoundingClientRect(); if (!b.width || !b.height || b.bottom < 0 || b.top > vh) continue
    if (e.closest('[inert]')) continue
    if (b.width < 44 || b.height < 44) small.push({ t: (e.getAttribute('aria-label') || e.textContent || e.className).trim().slice(0, 30), w: Math.round(b.width), h: Math.round(b.height), cls: String(e.className).slice(0, 30) })
  }
  const overflowX = document.documentElement.scrollWidth > vw + 0.5
  const wide = [...document.querySelectorAll('body *')].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && (b.right > vw + 1 || b.left < -1) && getComputedStyle(e).position !== 'fixed' && !e.closest('canvas') }).slice(0, 6).map((e) => String(e.className).slice(0, 40))
  // 3D area left uncovered: from the top of the stage to the top of the covering panel / sheet
  const cover = Math.min(...[vp?.y, sheet?.y].filter((v) => v != null))
  const st = document.querySelector('.stage, canvas').getBoundingClientRect()
  return { vw, vh, stage, vp, sheet, sheetTop, vpShareOfStage: vp ? +(vp.h / st.height).toFixed(2) : null, freeAboveCover: Math.round(cover - st.top), stageH: Math.round(st.height), small, overflowX, wide }
})
for (const dev of ['m360', 'm390']) {
  const { page, logs } = await openPage(b, dev, { url: BASE2 })
  const d = R[dev] = { logs }
  await page.locator('.tool-btn--view').tap(); await page.waitForTimeout(500)
  await page.locator('.vp__tab', { hasText: 'ระบบ' }).tap(); await page.waitForTimeout(500)
  d.tab = await geom(page); d.list = await sysList(page)
  await fsnap(page, `f5-${dev}-1-system-tab`)
  // scroll the list to the bottom (11 rows)
  d.listScroll = await page.evaluate(() => { const b = document.querySelector('.vp__body'); const before = b.scrollTop; b.scrollTop = 9999; return { scrollH: b.scrollHeight, clientH: b.clientHeight, moved: b.scrollTop - before } })
  await page.waitForTimeout(300); await fsnap(page, `f5-${dev}-2-system-tab-scrolled`)
  await page.evaluate(() => { document.querySelector('.vp__body').scrollTop = 0 })
  await page.locator('.sys-check', { hasText: 'ระบบหมุนเวียนเลือด' }).tap(); await page.waitForTimeout(2500)
  d.circ = await geom(page); d.circUi = await uiState(page)
  await fsnap(page, `f5-${dev}-3-circ-checked-panel-open`)
  await page.locator('.sys-check', { hasText: 'ระบบหายใจ' }).tap(); await page.waitForTimeout(2500)
  d.both = await geom(page); d.bothUi = await uiState(page)
  await fsnap(page, `f5-${dev}-4-both-checked-panel-open`)
  await page.locator('.vp__close').tap(); await page.waitForTimeout(800)
  d.peek = await geom(page)
  await fsnap(page, `f5-${dev}-5-sheet-peek`)
  await page.locator('.sheet__handle').tap(); await page.waitForTimeout(900)
  d.open = await geom(page); d.openUi = await uiState(page)
  await fsnap(page, `f5-${dev}-6-sheet-open-picker`)
  // read circulatory from the in-sheet picker, go to step 4 (gills)
  await page.locator('.sys-picker [role=radio]', { hasText: 'ระบบหมุนเวียนเลือด' }).tap(); await page.waitForTimeout(1500)
  await page.locator('.sheet__handle').tap().catch(() => {}); await page.waitForTimeout(700)
  if (!(await page.locator('.sheet.is-open').count())) { /* closed: next works from the peek */ }
  await page.locator('.sp-btn[aria-label]', { hasText: '' }).last().tap().catch(() => {}); await page.waitForTimeout(400)
  for (let k = 0; k < 2; k++) { await page.locator('.step-player .sp-btn').last().tap(); await page.waitForTimeout(500) }
  await page.waitForTimeout(2200)
  d.step = await uiState(page); d.stepGeom = await geom(page)
  await fsnap(page, `f5-${dev}-7-circ-step-peek`)
  // respiratory s5 inset in the sheet
  await page.locator('.sheet__handle').tap(); await page.waitForTimeout(800)
  await page.locator('.sys-picker [role=radio]', { hasText: 'ระบบหายใจ' }).tap(); await page.waitForTimeout(1200)
  await page.locator('.step-dot').nth(4).tap(); await page.waitForTimeout(2500)
  d.resp5 = await uiState(page)
  await page.evaluate(() => document.querySelector('.cc-inset')?.scrollIntoView({ block: 'center' })); await page.waitForTimeout(400)
  await fsnap(page, `f5-${dev}-8-resp-s5-inset-sheet`)
  // in-action on a phone with both checked
  await page.locator('.sheet__handle').tap(); await page.waitForTimeout(600)
  await page.locator('.mode-tabs [role=radio]', { hasText: 'การทำงาน' }).tap(); await page.waitForTimeout(1500)
  d.action = await geom(page); d.actionUi = await uiState(page)
  await fsnap(page, `f5-${dev}-9-action-peek`)
  await page.locator('.sheet__handle').tap(); await page.waitForTimeout(800)
  await fsnap(page, `f5-${dev}-10-action-sheet-open`)
  d.actionOpen = await geom(page)
  await page.locator('.sheet__handle').tap(); await page.waitForTimeout(600)
  // clear all from the ระบบ tab
  await page.locator('.mode-tabs [role=radio]', { hasText: 'สำรวจ' }).tap(); await page.waitForTimeout(800)
  await page.locator('.tool-btn--view').tap(); await page.waitForTimeout(500)
  await page.locator('.vp__tab', { hasText: 'ระบบ' }).tap(); await page.waitForTimeout(400)
  d.countBadge = await page.locator('.vp__count').textContent().catch(() => null)
  await page.locator('.vp__clear').tap(); await page.waitForTimeout(2000)
  d.cleared = await uiState(page); d.clearedGeom = await geom(page)
  await fsnap(page, `f5-${dev}-11-cleared`)
  console.log(dev, JSON.stringify({ tab: { vpShare: d.tab.vpShareOfStage, free: d.tab.freeAboveCover, stageH: d.tab.stageH, small: d.tab.small, ov: d.tab.overflowX }, scroll: d.listScroll, circ: { vpShare: d.circ.vpShareOfStage, free: d.circ.freeAboveCover, small: d.circ.small.length }, peek: { sheet: d.peek.sheet, free: d.peek.freeAboveCover, small: d.peek.small }, open: { sheet: d.open.sheet, ov: d.open.overflowX, small: d.open.small, picker: d.openUi.picker }, step: { title: d.step.title, progress: d.step.progress, cam: d.step.cam }, resp5: { inset: d.resp5.inset, title: d.resp5.title }, action: { free: d.action.freeAboveCover, sub: d.actionUi.sub, small: d.action.small }, actionOpen: d.actionOpen.sheet, badge: d.countBadge, cleared: { skin: d.cleared.skin, layers: d.cleared.layers, inst: d.cleared.inst, title: d.cleared.title }, logs }))
  await page.context().close()
}
fout('f5-mobile.json', R)
await b.close()

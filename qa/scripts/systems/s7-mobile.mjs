// Check 7: phones 360 and 390 in system mode: step player in the sheet, 3D area left uncovered, tap targets, overflow.
import { launch, openPage, BASE2, snap, out } from './lib.mjs'
const b = await launch()
const res = {}
const measure = (page) => page.evaluate(() => {
  const vw = innerWidth, vh = innerHeight
  const canvas = document.querySelector('canvas').getBoundingClientRect()
  const sheet = document.querySelector('.sheet')?.getBoundingClientRect()
  const covers = ['.sheet', '.o2-legend', '.mode-tabs', '.cc-inset--stage'].map((s) => document.querySelector(s)).filter(Boolean).map((e) => e.getBoundingClientRect())
  // uncovered canvas fraction by sampling
  let free = 0, tot = 0
  for (let x = canvas.left + 2; x < canvas.right; x += 6) for (let y = Math.max(0, canvas.top) + 2; y < Math.min(vh, canvas.bottom); y += 6) { tot++; const el = document.elementFromPoint(x, y); if (el && el.tagName === 'CANVAS') free++ }
  const canvasVisH = Math.min(vh, canvas.bottom) - Math.max(0, canvas.top)
  const small = []
  for (const e of document.querySelectorAll('button, [role=radio], a, input, select, summary')) {
    const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue
    if (r.bottom < 0 || r.top > vh) continue
    if (r.width < 44 || r.height < 44) small.push(`${(e.getAttribute('aria-label') || e.textContent || e.className).trim().slice(0, 28)} ${Math.round(r.width)}x${Math.round(r.height)}`)
  }
  const over = [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > vw + 1 || r.left < -1) && getComputedStyle(e).position !== 'fixed' && !e.closest('.label-layer') }).map((e) => e.className && String(e.className).slice(0, 40)).slice(0, 10)
  return { vw, vh, scrollW: document.documentElement.scrollWidth, sheetTop: sheet && Math.round(sheet.top), canvas: [Math.round(canvas.top), Math.round(canvas.bottom)], freeCanvasOfViewport: +(free * 36 / (vw * vh)).toFixed(2), freeFracOfCanvas: +(free / tot).toFixed(2), canvasVisH, small, over,
    player: !!document.querySelector('.sheet .step-player'), title: document.querySelector('.sheet .ph__title')?.textContent }
})
for (const dev of ['m360', 'm390']) {
  const { page, logs } = await openPage(b, dev, { url: BASE2 })
  await page.locator('.mode-tabs [role=radio]', { hasText: 'ระบบร่างกาย' }).tap(); await page.waitForTimeout(2500)
  const r = (res[dev] = {})
  r.collapsed = await measure(page); await snap(page, `mob-${dev}-1-systems-collapsed`)
  // open the sheet (tap its handle / header)
  const handle = page.locator('.sheet__handle, .sheet [aria-label="ขยายแผงข้อมูล"]').first()
  if (await handle.count()) await handle.tap(); else await page.locator('.sheet .ph__title').tap()
  await page.waitForTimeout(900)
  r.expanded = await measure(page); await snap(page, `mob-${dev}-2-sheet-open`)
  // next step from the sheet
  await page.locator('.sheet .sp-btn[aria-label]').nth(1).tap(); await page.waitForTimeout(1500)
  r.afterNext = (await measure(page)).title
  await snap(page, `mob-${dev}-3-step2`)
  // respiratory s5 with inset in the sheet
  await page.locator('.sheet .sys-picker [role=radio]', { hasText: 'ระบบหายใจ' }).first().tap(); await page.waitForTimeout(1200)
  await page.locator('.sheet .step-dot').nth(4).tap(); await page.waitForTimeout(1800)
  r.resp5 = await measure(page)
  r.insetInSheet = await page.evaluate(() => ({ sheet: !!document.querySelector('.sheet .cc-inset'), stage: !!document.querySelector('.cc-inset--stage') }))
  await snap(page, `mob-${dev}-4-resp-s5`)
  await page.locator('.sheet .cc-inset').scrollIntoViewIfNeeded().catch(() => {}); await page.waitForTimeout(400)
  await snap(page, `mob-${dev}-5-inset-in-sheet`)
  r.logs = logs.filter((l) => l.type !== 'log')
  await page.context().close()
}
out('s7-mobile.json', res); console.log(JSON.stringify(res, null, 1))
await b.close()

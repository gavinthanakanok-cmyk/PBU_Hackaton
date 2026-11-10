// In-action mode with swim + overlays, explore regressions (layers, cutaway, labels, part pick), S-6 labels,
// S-9 inset, camera reset after a step preset, level switch while checked.
import { launch, openPage, BASE2, setLayers, setCut, visibleLabels, overlaps, mats } from './flib.mjs'
import { toggleSys, uiState, motion, fsnap, fout, openView } from './flib.mjs'
const b = await launch()
const R = {}; const log = (k, v) => { R[k] = v; console.log(k, JSON.stringify(v).slice(0, 900)) }
for (const level of ['lower', 'upper']) {
  const { page, logs } = await openPage(b, 'desktop', { url: BASE2, level })
  if (level === 'lower') {
    // --- explore regressions with nothing checked ---
    await setLayers(page, { skin: true, muscle: true, skeleton: true, organ: true })
    await setCut(page, 'window')
    await page.waitForTimeout(2500)
    const v = await visibleLabels(page)
    log('explore.window.labels', { n: v.length, labels: v.map((x) => x.t), overlaps: overlaps(v) })
    await fsnap(page, 'f4-01-explore-window-all-layers')
    await setCut(page, 'half'); await page.waitForTimeout(800)
    log('explore.half.mats', await mats(page, ['body', 'liver', 'heart', 'myomeres_l']))
    await fsnap(page, 'f4-02-explore-half')
    await setCut(page, 'none')
    await setLayers(page, { skin: true, muscle: false, skeleton: false, organ: false })
    // part pick from the list (selected part shows its card)
    await setLayers(page, { skin: true, organ: true })
    await page.locator('.part-btn', { hasText: 'ตับ' }).first().click()
    await page.waitForTimeout(1200)
    log('explore.pick-liver', { title: (await uiState(page)).title, layers: (await uiState(page)).layers })
    await fsnap(page, 'f4-02b-explore-liver')
    await page.reload(); await (await import('./flib.mjs')).waitModel(page)
    // --- in-action: swim + both systems ---
    await page.locator('.mode-tabs [role=radio]', { hasText: 'การทำงาน' }).click(); await page.waitForTimeout(1200)
    await page.locator('.anim-btn', { hasText: 'ว่าย' }).first().click().catch(() => {})
    await page.waitForTimeout(1500)
    const a0 = await uiState(page); a0.motion = await motion(page); log('action.swim.nothing-checked', a0)
    await toggleSys(page, 'ระบบหมุนเวียนเลือด', 2500)
    const a1 = await uiState(page); a1.motion = await motion(page); log('action.swim+circ', a1)
    await toggleSys(page, 'ระบบหายใจ', 2500)
    const a2 = await uiState(page); a2.motion = await motion(page); log('action.swim+circ+resp', a2)
    await page.locator('.vp__close').click(); await page.waitForTimeout(1200)
    await fsnap(page, 'f4-03-action-swim-both')
    // step to resp s5 in action mode (inset), then pause via the playback button
    await page.locator('.step-dot').nth(4).click(); await page.waitForTimeout(2500)
    const a3 = await uiState(page); a3.motion = await motion(page); log('action.resp-s5', a3)
    await fsnap(page, 'f4-04-action-swim-resp-s5')
    await page.locator('.play-btn').first().click(); await page.waitForTimeout(800)
    const a4 = await uiState(page); a4.motion = await motion(page); log('action.paused', { motion: a4.motion, inst: a4.inst })
    await page.locator('.play-btn').first().click(); await page.waitForTimeout(600)
    // back to explore keeps the systems
    await page.locator('.mode-tabs [role=radio]', { hasText: 'สำรวจ' }).click(); await page.waitForTimeout(1800)
    const e1 = await uiState(page); e1.motion = await motion(page); log('explore.after-action', e1)
    // camera reset after a preset move (resp s5 = gills)
    const camStep = (await uiState(page)).cam
    await page.locator('.tool-btn[aria-label]').last().click(); await page.waitForTimeout(1500)
    const camReset = (await uiState(page)).cam
    log('camera.reset', { camStep, camReset, title: (await uiState(page)).title })
    await page.locator('.step-dot').nth(3).click(); await page.waitForTimeout(2500)
    log('camera.next-step-after-reset', (await uiState(page)).cam)
    // S-6 labels in steps
    await page.locator('.sys-picker [role=radio]', { hasText: 'ระบบหมุนเวียนเลือด' }).click(); await page.waitForTimeout(2500)
    const l1 = await visibleLabels(page); log('labels.circ-s1', { n: l1.length, t: l1.map((x) => x.t), chips: (await uiState(page)).chips, overlaps: overlaps(l1) })
    await page.locator('.sys-picker [role=radio]', { hasText: 'ระบบหายใจ' }).click(); await page.waitForTimeout(1500)
    await page.locator('.step-dot').nth(2).click(); await page.waitForTimeout(2500)
    const l2 = await visibleLabels(page); log('labels.resp-s3', { n: l2.length, t: l2.map((x) => x.t), chips: (await uiState(page)).chips })
    await fsnap(page, 'f4-05-resp-s3-labels')
    log('logs.lower', logs)
  } else {
    // --- S-9 inset (upper) ---
    await toggleSys(page, 'ระบบหายใจ', 2000)
    await page.locator('.step-dot').nth(4).click(); await page.waitForTimeout(2500)
    const readInset = () => page.evaluate(() => {
      const f = document.querySelector('.cc-inset'); if (!f) return null
      const sizes = [...f.querySelectorAll('text, .cc-txt, .cc-txt--small')].map((e) => parseFloat(getComputedStyle(e).fontSize) * (e.getScreenCTM ? e.getScreenCTM().a : 1))
      return { toggle: [...f.querySelectorAll('.cc-inset__toggle [role=radio]')].map((x) => x.textContent + ':' + x.getAttribute('aria-checked')), minFontPx: +Math.min(...sizes).toFixed(1), texts: [...f.querySelectorAll('text')].map((t) => t.textContent) }
    })
    log('inset.counter', await readInset(page))
    await page.locator('.cc-inset').first().screenshot({ path: (await import('node:path')).join((await import('./flib.mjs')).FSHOTS, 'f4-06-inset-countercurrent.png') })
    await page.locator('.cc-inset__toggle [role=radio]').nth(1).click(); await page.waitForTimeout(600)
    log('inset.concurrent', await readInset(page))
    await page.locator('.cc-inset').first().screenshot({ path: (await import('node:path')).join((await import('./flib.mjs')).FSHOTS, 'f4-07-inset-concurrent.png') })
    // level stays while checked; step text follows upper
    const u = await uiState(page); log('upper.text', { title: u.title, text: u.text?.slice(0, 80) })
    log('logs.upper', logs)
  }
  await page.context().close()
}
fout('f4-regress.json', R)
await b.close()

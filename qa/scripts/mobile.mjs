// Check 5: mobile 390x844 and 360x740 with real device emulation (isMobile, hasTouch, DPR 3).
import { launch, openPage, shot, partScreenPos, save } from './lib.mjs'
const b = await launch()
const out = {}

const audit = (page) => page.evaluate(() => {
  const vw = window.innerWidth, vh = window.innerHeight
  const r = { vw, vh, scrollW: document.documentElement.scrollWidth, bodyScrollW: document.body.scrollWidth, overflowX: document.documentElement.scrollWidth > vw }
  const vis = (el) => { const s = getComputedStyle(el); const b = el.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && b.width > 0 && b.height > 0 && !el.closest('[inert]') && !el.closest('.visually-hidden') }
  r.offscreen = []
  for (const el of document.querySelectorAll('.topbar *, .mode-tabs *, .stage-tools *, .playback *')) {
    if (!vis(el)) continue
    const bb = el.getBoundingClientRect()
    if (bb.right > vw + 0.5 || bb.left < -0.5) r.offscreen.push([el.className || el.tagName, Math.round(bb.left), Math.round(bb.right)])
  }
  // text clipping: elements whose scrollWidth > clientWidth inside header/tabs
  r.clipped = []
  for (const el of document.querySelectorAll('.topbar *, .mode-tabs *, .speed__btn, .anim-btn *, .part-btn *')) {
    if (!vis(el)) continue
    if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow !== 'visible') r.clipped.push([el.className, el.textContent.slice(0, 30), el.scrollWidth, el.clientWidth])
    const s = getComputedStyle(el)
    if (s.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth) r.clipped.push(['ellipsis', el.className, el.textContent.slice(0, 30)])
  }
  // tap targets
  r.small = []
  for (const el of document.querySelectorAll('button, a, [role=radio], summary')) {
    if (!vis(el)) continue
    const bb = el.getBoundingClientRect()
    if (bb.bottom < 0 || bb.top > vh) continue
    if (bb.width < 44 || bb.height < 44) r.small.push([el.className || el.tagName, (el.getAttribute('aria-label') || el.textContent).trim().slice(0, 24), Math.round(bb.width), Math.round(bb.height)])
  }
  const sh = document.querySelector('.sheet')?.getBoundingClientRect()
  const st = document.querySelector('.stage')?.getBoundingClientRect()
  r.sheet = sh && { top: Math.round(sh.top), height: Math.round(sh.height) }
  r.stage = st && { top: Math.round(st.top), height: Math.round(st.height), width: Math.round(st.width) }
  r.peek = getComputedStyle(document.documentElement).getPropertyValue('--peek')
  r.sheetH = getComputedStyle(document.documentElement).getPropertyValue('--sheet-h')
  r.title = document.querySelector('.brand__title')?.getBoundingClientRect().width
  return r
})

for (const dev of ['m390', 'm360']) {
  const o = (out[dev] = {})
  const { page, logs } = await openPage(b, dev)
  o.initial = await audit(page)
  await shot(page, `30-${dev}-initial`)
  // tap a part on the model (eye)
  const e = await partScreenPos(page, 'eye_l', 'center')
  await page.touchscreen.tap(e.x, e.y); await page.waitForTimeout(900)
  o.tapEye = { title: await page.locator('.sheet .ph__title').innerText(), sheetOpen: await page.locator('.sheet.is-open').count() }
  o.afterTap = await audit(page)
  await shot(page, `31-${dev}-eye-sheet-open`)
  // scroll the sheet body to bottom
  await page.locator('.sheet__body').evaluate((el) => el.scrollTo(0, el.scrollHeight)); await page.waitForTimeout(300)
  await shot(page, `32-${dev}-sheet-scrolled`)
  o.sheetScroll = await page.locator('.sheet__body').evaluate((el) => ({ sh: el.scrollHeight, ch: el.clientHeight, top: el.scrollTop }))
  // collapse via handle
  await page.locator('.sheet__handle').tap(); await page.waitForTimeout(600)
  o.collapsed = await audit(page)
  await shot(page, `33-${dev}-sheet-collapsed`)
  // small part: nostril tap
  const n = await partScreenPos(page, 'nostril_l', 'center')
  await page.touchscreen.tap(n.x, n.y); await page.waitForTimeout(700)
  o.tapNostril = await page.locator('.sheet .ph__title').innerText()
  await page.locator('.sheet__handle').tap(); await page.waitForTimeout(500)
  // gill via list: open sheet with no selection
  // labels on
  await page.locator('.tool-btn').first().tap(); await page.waitForTimeout(500)
  await shot(page, `34-${dev}-labels-on`)
  o.labelsOverlap = await page.evaluate(() => {
    const els = [...document.querySelectorAll('.part-label__text')].filter((e) => getComputedStyle(e.closest('.label-pos')).visibility !== 'hidden').map((e) => [e.textContent, e.getBoundingClientRect()])
    const ov = []
    for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) { const a = els[i][1], b = els[j][1]; const ix = Math.min(a.right, b.right) - Math.max(a.left, b.left), iy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); if (ix > 2 && iy > 2) ov.push([els[i][0], els[j][0], Math.round(ix), Math.round(iy)]) }
    const off = els.filter(([, r]) => r.left < 0 || r.right > innerWidth).map(([t, r]) => [t, Math.round(r.left), Math.round(r.right)])
    return { count: els.length, overlaps: ov, offscreen: off }
  })
  await page.locator('.tool-btn').first().tap(); await page.waitForTimeout(300)
  // animate mode
  await page.getByRole('radio', { name: /การทำงาน/ }).tap(); await page.waitForTimeout(1200)
  o.animate = await audit(page)
  await shot(page, `35-${dev}-animate-swim`)
  await page.locator('.sheet__handle').tap(); await page.waitForTimeout(600)
  o.animateOpen = await audit(page)
  await shot(page, `36-${dev}-animate-sheet-open`)
  await page.locator('.anim-btn', { hasText: 'หายใจ' }).tap(); await page.waitForTimeout(800)
  await page.locator('.sheet__handle').tap(); await page.waitForTimeout(600)
  await shot(page, `37-${dev}-animate-breathe`)
  // menu
  await page.locator('.menu-btn').tap(); await page.waitForTimeout(400)
  o.menu = await audit(page)
  await shot(page, `38-${dev}-menu`)
  await page.keyboard.press('Escape')
  // upper level header
  await page.getByRole('radio', { name: 'ม.ปลาย' }).tap(); await page.waitForTimeout(300)
  o.logs = logs
  await page.context().close()
}
save('mobile.json', out)
const brief = {}
for (const [d, o] of Object.entries(out)) brief[d] = { overflowX: [o.initial.overflowX, o.afterTap.overflowX, o.animate.overflowX, o.menu.overflowX], scrollW: o.initial.scrollW, offscreen: o.initial.offscreen.concat(o.animate.offscreen), clipped: o.initial.clipped.concat(o.animateOpen.clipped), small: [...new Set([...o.initial.small, ...o.afterTap.small, ...o.animate.small, ...o.animateOpen.small].map((x) => x.join('|')))], tapEye: o.tapEye, tapNostril: o.tapNostril, sheetScroll: o.sheetScroll, labels: o.labelsOverlap, stageInit: o.initial.stage, sheetInit: o.initial.sheet, stageOpen: o.afterTap.stage, sheetOpen: o.afterTap.sheet, peek: o.initial.peek, sheetH: o.initial.sheetH, logs: o.logs }
console.log(JSON.stringify(brief, null, 1))
await b.close()

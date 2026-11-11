// Phone 390: digestive alone and digestive+respiratory; sheet peek vs open; picker reachability; gut inset in sheet.
import { launch, openPage, DBASE, dout, dsnap, uiState } from './dlib.mjs'
const b = await launch()
const { page, logs } = await openPage(b, 'm390', { url: DBASE })
const R = {}
const geom = () => page.evaluate(() => {
  const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); const st = getComputedStyle(e); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), inViewport: b.bottom > 0 && b.top < innerHeight && b.height > 0, inert: !!e.closest('[inert]'), hidden: st.visibility === 'hidden' || st.display === 'none' } }
  const hit = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); const t = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return t ? (e.contains(t) ? 'self' : String(t.className).slice(0, 40)) : 'none' }
  return { sheet: r('.sheet'), sheetOpen: !!document.querySelector('.sheet.is-open'), picker: r('.sys-picker'), pickerHit: hit('.sys-picker [role=radio]'), inset: r('.gut-inset'), insetHit: hit('.gut-inset'), legend: r('.food-legend'), player: r('.step-player'), title: document.querySelector('.ph__title, .ph__subtitle')?.textContent, overflowX: document.documentElement.scrollWidth > innerWidth + 0.5 }
})
await page.locator('.tool-btn--view').tap(); await page.waitForTimeout(500)
await page.locator('.vp__tab', { hasText: 'ระบบ' }).tap(); await page.waitForTimeout(500)
await page.locator('.sys-check', { hasText: 'ระบบย่อยอาหาร' }).tap(); await page.waitForTimeout(2500)
await dsnap(page, 'd2-m390-1-dig-checked')
await page.locator('.vp__close').tap(); await page.waitForTimeout(900)
R.peek = await geom(page); await dsnap(page, 'd2-m390-2-dig-peek')
// go to step 5 from the peek with the next button
for (let k = 0; k < 4; k++) { await page.locator('.step-player .sp-btn').last().tap(); await page.waitForTimeout(500) }
await page.waitForTimeout(2500)
R.s5peek = { ...(await geom(page)), ui: await uiState(page) }; await dsnap(page, 'd2-m390-3-s5-peek')
await page.locator('.sheet__handle').tap(); await page.waitForTimeout(900)
R.s5open = await geom(page); await dsnap(page, 'd2-m390-4-s5-open')
await page.evaluate(() => document.querySelector('.gut-inset')?.scrollIntoView({ block: 'center' })); await page.waitForTimeout(500)
R.s5openScrolled = await geom(page); await dsnap(page, 'd2-m390-5-s5-inset')
await page.locator('.sheet__handle').tap(); await page.waitForTimeout(900)
// add respiratory
await page.locator('.tool-btn--view').tap(); await page.waitForTimeout(500)
await page.locator('.vp__tab', { hasText: 'ระบบ' }).tap().catch(() => {}); await page.waitForTimeout(400)
await page.locator('.sys-check', { hasText: 'ระบบหายใจ' }).tap(); await page.waitForTimeout(2500)
await dsnap(page, 'd2-m390-6-dig-resp-panel')
await page.locator('.vp__close').tap(); await page.waitForTimeout(900)
R.bothPeek = { ...(await geom(page)), ui: await uiState(page) }; await dsnap(page, 'd2-m390-7-both-peek')
await page.locator('.sheet__handle').tap(); await page.waitForTimeout(900)
R.bothOpen = { ...(await geom(page)), ui: await uiState(page) }; await dsnap(page, 'd2-m390-8-both-open')
// read digestive via picker, step 5
const pk = page.locator('.sys-picker [role=radio]', { hasText: 'ระบบย่อยอาหาร' })
R.pickTap = await pk.tap({ timeout: 4000 }).then(() => 'ok', (e) => String(e).split('\n')[0])
await page.waitForTimeout(1200)
R.afterPick = { ...(await geom(page)), ui: await uiState(page) }
await page.locator('.step-dot').nth(4).tap({ timeout: 4000 }).catch((e) => { R.dotTap = String(e).split('\n')[0] }); await page.waitForTimeout(2500)
await page.evaluate(() => document.querySelector('.gut-inset')?.scrollIntoView({ block: 'center' })); await page.waitForTimeout(500)
R.bothS5 = { ...(await geom(page)), ui: await uiState(page) }; await dsnap(page, 'd2-m390-9-both-dig-s5')
R.logs = logs.filter((l) => !/THREE.Clock|\[vite\]|React DevTools/.test(l.text))
dout('d2-mobile.json', R)
console.log(JSON.stringify(R, null, 1).slice(0, 6000))
await b.close()

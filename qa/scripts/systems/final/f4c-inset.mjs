import { launch, openPage, BASE2, toggleSys, fout } from './flib.mjs'
const b = await launch(); const R = {}
for (const [dev, level] of [['desktop', 'upper'], ['m390', 'upper']]) {
  const { page } = await openPage(b, dev, { url: BASE2, level })
  await toggleSys(page, 'ระบบหายใจ', 2000)
  if (dev !== 'desktop') { await page.locator('.vp__close').click(); await page.waitForTimeout(500); await page.locator('.sheet__handle').click().catch(() => {}); await page.waitForTimeout(800) }
  await page.locator('.step-dot').nth(4).click(); await page.waitForTimeout(2500)
  R[dev] = await page.evaluate(() => [...document.querySelectorAll('.cc-inset')].map((f) => ({ cls: f.className.baseVal ?? f.className, w: Math.round(f.getBoundingClientRect().width), texts: [...f.querySelectorAll('text')].map((t) => { const r = t.getBoundingClientRect(); const fs = parseFloat(getComputedStyle(t).fontSize); const svg = t.ownerSVGElement; const k = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width; return [t.textContent, +(fs * k).toFixed(1)] }) })))
  await page.context().close()
}
fout('f4c-inset.json', R); console.log(JSON.stringify(R))
await b.close()

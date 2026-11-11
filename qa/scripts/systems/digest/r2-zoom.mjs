// Re-check 2: zoomed shots of blood_gut (circ s6, skin 0) at three moments, and the half-cut faces (dig s6).
import { launch, openPage, DBASE, dsnap, toggleSys } from './dlib.mjs'
import { setCut, setSkinOpacity } from '../../internal/lib.mjs'
const b = await launch()
const { page } = await openPage(b, 'desktop', { url: DBASE })
await toggleSys(page, 'ระบบหมุนเวียนเลือด', 2500)
await setSkinOpacity(page, 0); await page.locator('.vp__close').click().catch(() => {}); await page.waitForTimeout(800)
await page.locator('.step-dot').nth(5).click(); await page.waitForTimeout(3500)
await page.mouse.move(430, 520); for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, -250); await page.waitForTimeout(150) }
await page.waitForTimeout(1500)
for (let k = 0; k < 3; k++) { await dsnap(page, `r2-zoom-circ-s6-${k}`, { clip: { x: 0, y: 75, width: 1005, height: 825 } }); await page.waitForTimeout(700) }
await setSkinOpacity(page, 1); await setCut(page, 'half'); await page.locator('.vp__close').click().catch(() => {}); await page.waitForTimeout(1500)
await dsnap(page, 'r2-zoom-circ-s6-half', { clip: { x: 0, y: 75, width: 1005, height: 825 } })
await b.close()

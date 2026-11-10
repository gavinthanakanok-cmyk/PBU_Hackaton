// Check 3: console on the dev server (5173, read-only use) and the production preview (4190).
import { launch, openPage, save } from './lib.mjs'
const b = await launch()
const out = {}
for (const [label, url] of [['prod', 'http://127.0.0.1:4190/']]) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await ctx.newPage()
  const logs = []
  page.on('console', (m) => logs.push(`${m.type()}: ${m.text()}`))
  page.on('pageerror', (e) => logs.push('pageerror: ' + e))
  page.on('requestfailed', (r) => logs.push(`requestfailed: ${r.method()} ${r.url()} ${r.failure()?.errorText}`))
  await page.goto(url, { waitUntil: 'load' })
  await page.waitForSelector('.stage-loading', { state: 'detached', timeout: 90000 })
  await page.waitForTimeout(1500)
  // exercise the UI
  for (const t of ['Gills', 'Eye', 'Vent']) { await page.locator('.part-btn', { hasText: t }).first().click(); await page.waitForTimeout(400); await page.getByRole('button', { name: 'กลับไปที่รายชื่อชิ้นส่วน' }).click() }
  await page.getByRole('radio', { name: /การทำงาน/ }).click(); await page.waitForTimeout(500)
  for (const a of ['หายใจ', 'ลอยตัว', 'ว่ายน้ำ']) { await page.locator('.anim-btn', { hasText: a }).click(); await page.waitForTimeout(600) }
  await page.getByRole('radio', { name: 'ม.ปลาย' }).click(); await page.waitForTimeout(300)
  await page.locator('.menu-btn').click(); await page.waitForTimeout(300); await page.keyboard.press('Escape')
  out[label] = { logs, badges: await page.locator('.dev-badges').count() }
  await ctx.close()
}
save('console.json', out)
console.log(JSON.stringify(out, null, 1))
await b.close()

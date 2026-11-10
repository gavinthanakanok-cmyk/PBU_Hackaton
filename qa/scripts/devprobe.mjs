import { launch, shot } from './lib.mjs'
const b = await launch()
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } })
const page = await ctx.newPage(); const logs = []
page.on('console', (m) => logs.push(`${m.type()}: ${m.text()}`))
page.on('pageerror', (e) => logs.push('pageerror: ' + e))
page.on('requestfailed', (r) => logs.push(`requestfailed: ${r.method()} ${r.url()} ${r.failure()?.errorText}`))
await page.goto('http://127.0.0.1:5173/', { waitUntil: 'load' })
await page.waitForTimeout(8000)
await shot(page, '40-dev-server-desktop')
console.log(logs.join('\n'))
console.log(await page.locator('body').innerText().then((t) => t.slice(0, 600)))
await b.close()

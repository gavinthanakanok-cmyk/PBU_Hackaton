import { launch } from './lib.mjs'
const b = await launch()
const page = await (await b.newContext()).newPage()
page.on('pageerror', (e) => console.log('STACK', e.stack))
await page.goto('http://127.0.0.1:5173/', { waitUntil: 'load' })
await page.waitForTimeout(4000)
await b.close()

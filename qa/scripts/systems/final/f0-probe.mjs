import { launch, openPage, BASE2 } from './flib.mjs'
import { sysList, uiState, fout, fsnap, openView } from './flib.mjs'
const b = await launch()
const res = {}
for (const dev of ['desktop', 'm390']) {
  const { page, logs } = await openPage(b, dev, { url: BASE2 })
  await openView(page, 'ระบบ')
  res[dev] = { list: await sysList(page), ui: await uiState(page), logs, html: await page.locator('.view-panel').innerHTML().then((h) => h.slice(0, 600)) }
  await fsnap(page, `f0-${dev}-initial`)
  await page.context().close()
}
fout('f0-probe.json', res); console.log(JSON.stringify(res, null, 1))
await b.close()

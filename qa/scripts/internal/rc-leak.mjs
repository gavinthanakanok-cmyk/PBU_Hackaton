// Long-session stress: repeated layer/cut/selection changes; tracks renderer resources and JS heap (s4-pick crashed twice).
import { launch, openPage, save, setLayers, setCut } from './lib.mjs'
const b = await launch()
const { page, logs } = await openPage(b, 'desktop')
let crashed = null; page.on('crash', () => { crashed = new Date().toISOString() })
const snap = (i) => page.evaluate((i) => { const r = window.__QA.renderers[0]; const m = performance.memory; return { i, programs: r.info.programs?.length, geometries: r.info.memory.geometries, textures: r.info.memory.textures, heapMB: m ? +(m.usedJSHeapSize / 1048576).toFixed(1) : null, offscreen: window.__QA.offscreen } }, i)
const out = [await snap(0)]
const combos = [{ skin: true, muscle: true, skeleton: true, organ: true }, { skin: false, muscle: false, skeleton: true, organ: true }, { skin: true, muscle: false, skeleton: false, organ: false }]
try {
  for (let i = 1; i <= 60; i++) {
    if (!(await page.locator('.view-panel').count())) await page.locator('.tool-btn--view').click()
    await setLayers(page, combos[i % 3]); await setCut(page, ['window', 'half', 'none'][i % 3])
    await page.locator('.vp__close').click(); await page.waitForTimeout(300)
    for (let k = 0; k < 4; k++) { await page.mouse.click(300 + k * 80, 450); await page.waitForTimeout(120); const bb = page.getByRole('button', { name: 'กลับไปที่รายชื่อชิ้นส่วน' }); if (await bb.count()) await bb.click() }
    if (i % 10 === 0) { out.push(await snap(i)); console.log(JSON.stringify(out.at(-1))) }
  }
} catch (e) { console.log('ERROR', String(e).slice(0, 200)) }
save('leak.json', { crashed, out, logs: logs.filter((l) => l.type !== 'debug').slice(0, 20) })
console.log('crashed', crashed)
await b.close()

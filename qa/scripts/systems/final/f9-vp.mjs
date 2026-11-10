import { launch, openPage, BASE2, fout, fsnap } from './flib.mjs'
const b = await launch()
const { page } = await openPage(b, 'desktop', { url: BASE2 })
const r = await page.evaluate(() => { const p = document.querySelector('.view-panel').getBoundingClientRect(); const bd = document.querySelector('.vp__body'); const last = [...document.querySelectorAll('.sys-check')].pop().getBoundingClientRect(); return { panelBottom: Math.round(p.bottom), vh: innerHeight, bodyScrollH: bd.scrollHeight, bodyClientH: bd.clientHeight, overflowY: getComputedStyle(bd).overflowY, lastCheckBottom: Math.round(last.bottom) } })
await page.evaluate(() => { document.querySelector('.vp__body').scrollTop = 9999 }); await page.waitForTimeout(300)
await fsnap(page, 'f9-desktop-viewpanel-scrolled')
console.log(JSON.stringify(r)); fout('f9-vp.json', r)
await b.close()

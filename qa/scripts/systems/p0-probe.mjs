// Probe: console on load + system mode, path empties in scene, heartbeat clip tracks, picker content.
import { launch, openPage, sysMode, simState, snap, out, BASE2, chooseSystem } from './lib.mjs'
const b = await launch()
const { page, logs } = await openPage(b, 'desktop', { url: BASE2 })
const scene = await page.evaluate(() => {
  const s = window.__QA.scene; const paths = {}; let anims = null
  s.traverse((o) => { const m = /^path_(.+)_(\d+)$/.exec(o.name); if (m) paths[m[1]] = (paths[m[1]] || 0) + 1; if (o.animations?.length) anims = o.animations.map((a) => a.name) })
  return { paths, anims }
})
await sysMode(page)
await page.waitForTimeout(2500)
const st1 = await simState(page)
const picker = await page.evaluate(() => [...document.querySelectorAll('.sys-picker [role=radio]')].map((e) => ({ t: e.textContent, disabled: e.disabled, on: e.getAttribute('aria-checked') })))
await snap(page, 'p0-system-enter-desktop')
await chooseSystem(page, 'ระบบหายใจ')
await page.waitForTimeout(2500)
const st2 = await simState(page)
await snap(page, 'p0-system-resp-desktop')
out('p0-probe.json', { scene, picker, st1, st2, logs })
console.log(JSON.stringify({ scene, picker, st1, st2, logs }, null, 1))
await b.close()

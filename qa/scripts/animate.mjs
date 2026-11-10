// Check 2: in-action mode (swim / breathe / hover, pause, speed) + stuck-pose regression after selecting gill.
import { launch, openPage, shot, save } from './lib.mjs'
const b = await launch()
const out = {}
const BONES = ['b_caudal', 'b_spine3', 'b_operc_l', 'b_jaw', 'b_pect_l', 'b_pelv_l', 'b_head']

async function captureRest(page) {
  await page.evaluate((B) => {
    window.__REST = {}
    window.__QA.scene.traverse((o) => { if (B.includes(o.name)) window.__REST[o.name] = o.quaternion.toArray() })
  }, BONES)
}
// sample bone angles (deg from rest) for `ms`
async function sample(page, ms = 2000) {
  return page.evaluate(async ([B, ms]) => {
    const bones = {}
    window.__QA.scene.traverse((o) => { if (B.includes(o.name)) bones[o.name] = o })
    const ang = (o) => { const q = o.quaternion, r = window.__REST[o.name]; const d = Math.abs(q.x * r[0] + q.y * r[1] + q.z * r[2] + q.w * r[3]); return 2 * Math.acos(Math.min(1, d)) * 180 / Math.PI }
    // signed yaw-ish for caudal: use quaternion component with largest variance later
    const rows = []; const t0 = performance.now()
    await new Promise((res) => { const f = () => { const row = { t: performance.now() - t0 }; for (const n of B) { row[n] = +ang(bones[n]).toFixed(2); row[n + '_q'] = bones[n].quaternion.toArray().map((v) => +v.toFixed(4)) } rows.push(row); if (performance.now() - t0 < ms) requestAnimationFrame(f); else res() }; requestAnimationFrame(f) })
    const stats = {}
    for (const n of B) { const v = rows.map((r) => r[n]); stats[n] = { min: Math.min(...v), max: Math.max(...v) } }
    return { n: rows.length, stats, rows }
  }, [BONES, ms])
}
// count sign changes of the quaternion component with largest range (to estimate the period)
function cycles(rows, bone) {
  const comps = [0, 1, 2].map((k) => rows.map((r) => r[bone + '_q'][k]))
  const rng = comps.map((c) => Math.max(...c) - Math.min(...c))
  const c = comps[rng.indexOf(Math.max(...rng))]
  const mid = (Math.max(...c) + Math.min(...c)) / 2
  let x = 0; for (let i = 1; i < c.length; i++) if ((c[i - 1] - mid) * (c[i] - mid) < 0) x++
  return { crossings: x, range: +Math.max(...rng).toFixed(4) }
}
const fmt = (s) => Object.fromEntries(Object.entries(s.stats).map(([k, v]) => [k, `${v.min}..${v.max}`]))

// ---- A: fresh page, animate mode
{
  const { page, logs } = await openPage(b, 'desktop')
  await captureRest(page)
  await page.getByRole('radio', { name: /การทำงาน/ }).click()
  await page.waitForTimeout(1500)
  out.defaultAnim = await page.locator('.anim-btn.is-on').innerText()
  for (const [id, label] of [['swim', 'ว่ายน้ำ'], ['breathe', 'หายใจ'], ['hover', 'ลอยตัวและทรงตัว']]) {
    await page.locator('.anim-btn', { hasText: label }).click()
    await page.waitForTimeout(900)
    const s = await sample(page, 2000)
    out[id] = { fps: +(s.n / 2).toFixed(1), ranges: fmt(s), caudalCycles: cycles(s.rows, 'b_caudal'), pectCycles: cycles(s.rows, 'b_pect_l'), opercCycles: cycles(s.rows, 'b_operc_l') }
    out[id].related = await page.locator('.chip--related').allInnerTexts()
    out[id].highlighted = await page.evaluate(() => { const r = []; window.__QA.scene.traverse((o) => { if (o.isMesh && o.material.emissive?.getHexString() === 'ffd23f') r.push(o.name) }); return r })
    await page.waitForTimeout(370) // land mid-cycle
    await shot(page, `10-animate-${id}-mid`)
  }
  // pause on hover
  await page.locator('.play-btn').click(); await page.waitForTimeout(500)
  const p1 = await sample(page, 800)
  out.paused = { ranges: fmt(p1), label: await page.locator('.play-btn').getAttribute('aria-label') }
  await shot(page, '11-animate-hover-paused')
  await page.locator('.play-btn').click(); await page.waitForTimeout(400)
  // speed on swim: 1x vs 0.25x vs 1.5x
  await page.locator('.anim-btn', { hasText: 'ว่ายน้ำ' }).click(); await page.waitForTimeout(800)
  for (const sp of ['0.25×', '1×', '1.5×']) {
    await page.locator('.speed__btn', { hasText: sp }).click(); await page.waitForTimeout(500)
    const s = await sample(page, 3000)
    out['speed_' + sp] = cycles(s.rows, 'b_caudal')
  }
  await page.locator('.speed__btn', { hasText: '1×' }).click()
  await shot(page, '12-animate-swim-speed-controls')
  // tap a related chip
  await page.locator('.chip--related').first().click(); await page.waitForTimeout(300)
  out.miniCard = await page.locator('.mini-card').innerText().catch(() => null)
  // back to explore with nothing selected: does fish return to rest?
  await page.getByRole('radio', { name: /สำรวจ/ }).click(); await page.waitForTimeout(1200)
  const r = await sample(page, 500); out.backToExplore = fmt(r)
  out.logsA = logs
  await page.context().close()
}

// ---- B: select gill in explore, deselect, then play swim
{
  const { page, logs } = await openPage(b, 'desktop')
  await captureRest(page)
  await page.locator('.part-btn', { hasText: 'Gills' }).click(); await page.waitForTimeout(1200)
  out.B_gillSelected = fmt(await sample(page, 300))
  await page.getByRole('button', { name: 'ถัดไป' }).click(); await page.waitForTimeout(1200)
  out.B_nextPartTitle = await page.locator('.sheet .ph__title').innerText()
  out.B_afterNext = fmt(await sample(page, 300))
  await shot(page, '13-bug-operculum-stays-open-after-gill')
  await page.getByRole('radio', { name: /การทำงาน/ }).click(); await page.waitForTimeout(1500)
  await page.locator('.anim-btn', { hasText: 'ว่ายน้ำ' }).click(); await page.waitForTimeout(900)
  const s = await sample(page, 2000)
  out.B_swim = { ranges: fmt(s), caudalCycles: cycles(s.rows, 'b_caudal') }
  await shot(page, '14-bug-swim-after-gill-open-operculum')
  out.logsB = logs
  await page.context().close()
}
save('animate.json', out)
console.log(JSON.stringify(out, null, 1))
await b.close()

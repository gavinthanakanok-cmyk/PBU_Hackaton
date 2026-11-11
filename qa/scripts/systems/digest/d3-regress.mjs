// Regression: circ, resp, circ+resp, dig+resp, all three. Particle totals, jaw/operculum timing, console.
import { launch, openPage, DBASE, dout, dsnap, uiState, toggleSys } from './dlib.mjs'
const SYS = { c: 'ระบบหมุนเวียนเลือด', r: 'ระบบหายใจ', d: 'ระบบย่อยอาหาร' }
const combos = [['c'], ['r'], ['c', 'r'], ['d', 'r'], ['c', 'r', 'd']]
const b = await launch()
const R = []
const series = (page) => page.evaluate(async () => {
  const sc = window.__QA.scene; const get = (n) => { let x = null; sc.traverse((o) => { if (o.isBone && o.name === n && !x) x = o }); return x }
  const bs = { jaw: get('b_jaw'), op: get('b_operc_l'), ph: get('b_pharyn_lower'), hv: get('b_heart_ventricle') }
  const ref = {}; for (const k in bs) ref[k] = bs[k] ? [...bs[k].quaternion.toArray(), ...bs[k].scale.toArray()] : null
  const s = {}; for (const k in bs) s[k] = []
  const t0 = performance.now()
  for (let i = 0; i < 70; i++) { for (const k in bs) { const o = bs[k]; if (!o) continue; const v = [...o.quaternion.toArray(), ...o.scale.toArray()]; s[k].push([+(performance.now() - t0).toFixed(0), +v.reduce((a, x, j) => a + Math.abs(x - ref[k][j]), 0).toFixed(4)]) } await new Promise((r) => setTimeout(r, 50)) }
  // peaks: local maxima above half the range
  const out = {}
  for (const k in s) { const a = s[k]; if (!a.length) continue; const vals = a.map((x) => x[1]); const mx = Math.max(...vals), mn = Math.min(...vals); const pk = []; for (let i = 1; i < a.length - 1; i++) if (vals[i] >= vals[i - 1] && vals[i] > vals[i + 1] && vals[i] > mn + 0.6 * (mx - mn)) pk.push(a[i][0]); out[k] = { range: +(mx - mn).toFixed(3), peaks: pk, period: pk.length > 1 ? Math.round((pk[pk.length - 1] - pk[0]) / (pk.length - 1)) : null } }
  return out
})
for (const combo of combos) {
  const { page, logs } = await openPage(b, 'desktop', { url: DBASE })
  for (const k of combo) await toggleSys(page, SYS[k], 1500)
  await page.locator('.vp__close').click().catch(() => {}); await page.waitForTimeout(2500)
  const name = combo.join('+')
  const r = { combo: name, ui: await uiState(page) }
  r.total = r.ui.inst.reduce((a, x) => a + x, 0)
  if (combo.includes('d') && combo.length > 1) {
    await page.locator('.sys-picker [role=radio]', { hasText: SYS.d }).click(); await page.waitForTimeout(2500)
    r.digS1 = { ui: await uiState(page), motion: await series(page) }
    r.digS1.total = r.digS1.ui.inst.reduce((a, x) => a + x, 0)
    await dsnap(page, `d3-${name}-dig-s1`)
    // peak over all steps of the read system
    let mx = 0; for (let i = 0; i < 7; i++) { await page.locator('.step-dot').nth(i).click(); await page.waitForTimeout(1600); const u = await uiState(page); mx = Math.max(mx, u.inst.reduce((a, x) => a + x, 0)) } r.digMaxTotal = mx
  } else {
    r.motion = await series(page)
    await dsnap(page, `d3-${name}`)
  }
  r.logs = logs.filter((l) => !/THREE.Clock|\[vite\]|React DevTools|tilapia.glb net::ERR_ABORTED/.test(l.text))
  R.push(r)
  console.log(name, 'read', r.ui.eyebrow, 'inst', r.ui.inst, 'total', r.total, 'motion', JSON.stringify(r.motion ?? r.digS1?.motion), r.digS1 ? 'digS1 inst ' + r.digS1.ui.inst + ' max ' + r.digMaxTotal : '', 'logs', JSON.stringify(r.logs))
  await page.context().close()
}
dout('d3-regress.json', R)
await b.close()

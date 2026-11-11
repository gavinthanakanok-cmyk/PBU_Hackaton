// Circulatory priority sweep after the gut lengthening / heart snap: every step s1–s7, desktop (skin on, skin off,
// window, half) and phone 390 (default + skin off). Per step: blood particles outside body / in which organ, frame-to-frame jumps.
import { launch, openPage, DBASE, dout, dsnap, toggleSys, installGeoDev } from './dlib.mjs'
import { setLayers, setSkinOpacity, setCut } from '../../internal/lib.mjs'
const dev = process.argv[2] || 'desktop'
const b = await launch()
const { page, logs } = await openPage(b, dev, { url: DBASE })
const tap = (l) => (dev === 'desktop' ? l.click() : l.tap())
const openVP = async () => { if (!(await page.locator('.view-panel').count())) await tap(page.locator('.tool-btn--view')); await page.waitForTimeout(400) }
const closeVP = async () => { const c = page.locator('.vp__close'); if (await c.count()) await tap(c).catch(() => {}); await page.waitForTimeout(700) }
await openVP(); const t = page.locator('.vp__tab', { hasText: 'ระบบ' }); if (await t.count()) await tap(t)
await page.waitForTimeout(400); await tap(page.locator('.sys-check', { hasText: 'ระบบหมุนเวียนเลือด' })); await page.waitForTimeout(2500)
await closeVP(); await installGeoDev(page)
const ORG = ['liver', 'intestine', 'stomach', 'esophagus', 'gallbladder', 'spleen', 'swim_bladder', 'gonad', 'kidney', 'atrium', 'ventricle', 'sinus_venosus', 'bulbus_arteriosus', 'hepatic_portal_vein', 'hepatic_vein', 'dorsal_aorta', 'ventral_aorta', 'cardinal_vein']
const probe = () => page.evaluate((ORG) => {
  const G = window.__GEO; let im = null; window.__QA.scene.traverse((o) => { if (o.isInstancedMesh && o.visible && o.count > 0 && !im) im = o })
  if (!im) return null
  const M = new im.matrixWorld.constructor(); const P = new G.V(); const res = { n: 0, outsideBody: 0, organOnly: {}, vessel: 0, outsideIdx: [] }
  const ves = [...G.meshes.keys()].filter((n) => /aorta|vein|artery|arter|venosus|bulbus|atrium|ventricle|vessel|cardinal|hepatic|afferent|efferent|carotid|capill|gill|lamell|filament|heart/.test(n))
  for (let i = 0; i < im.count; i++) {
    im.getMatrixAt(i, M); if (M.elements[0] === 0 && M.elements[5] === 0) continue
    P.setFromMatrixPosition(M).applyMatrix4(im.matrixWorld); res.n++
    if (G.inside('body', P) === false) { res.outsideBody++; if (res.outsideIdx.length < 6) res.outsideIdx.push(P.toArray().map((v) => +v.toFixed(3))) ; continue }
    if (ves.some((v) => G.inside(v, P))) { res.vessel++; continue }
    const org = ORG.filter((o) => G.meshes.has(o) && !ves.includes(o)).find((o) => G.inside(o, P)); if (org) res.organOnly[org] = (res.organOnly[org] || 0) + 1
  }
  return res
}, ORG)
// largest per-frame displacement of particles (jumps)
const jumps = () => page.evaluate(async () => {
  let im = null; window.__QA.scene.traverse((o) => { if (o.isInstancedMesh && o.visible && o.count > 0 && !im) im = o })
  if (!im) return null
  const read = () => { const a = []; const M = new im.matrixWorld.constructor(); for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, M); a.push([M.elements[12], M.elements[13], M.elements[14]]) } return a }
  const fr = []; let prev = read(); let f0 = window.__QA.frames
  for (let k = 0; k < 12; k++) { await new Promise((r) => requestAnimationFrame(() => r())); const cur = read(); const d = cur.map((c, i) => Math.hypot(c[0] - prev[i][0], c[1] - prev[i][1], c[2] - prev[i][2])).sort((x, y) => x - y); fr.push([+d[Math.floor(d.length / 2)].toFixed(4), +d[Math.floor(d.length * 0.99)].toFixed(4), +d[d.length - 1].toFixed(4)]); prev = cur }
  return fr
})
const R = { dev, steps: [] }
const configs = dev === 'desktop' ? [['skin', null, null], ['noskin', 0, null], ['window', null, 'window'], ['half', null, 'half']] : [['skin', null, null], ['noskin', 0, null]]
for (const [cfg, skin, cut] of configs) {
  await openVP()
  const lt = page.locator('.vp__tab', { hasText: 'ชั้น' }); if (await lt.count()) await tap(lt.first())
  await page.waitForTimeout(300)
  if (dev === 'desktop') await setSkinOpacity(page, skin === null ? 1 : skin); else await page.locator('.vp__range input[type=range]').evaluate((el, v) => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(el, String(v)); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })) }, skin === null ? 1 : skin)
  if (dev === 'desktop') await setCut(page, cut || 'none')
  await closeVP()
  for (let i = 0; i < 7; i++) {
    await tap(page.locator('.step-dot').nth(i)); await page.waitForTimeout(3000)
    const row = { cfg, step: 's' + (i + 1) }
    if (cfg === 'skin' || cfg === 'noskin') { row.probe = await probe(); row.jumps = await jumps() }
    R.steps.push(row)
    console.log(cfg, row.step, JSON.stringify(row.probe ?? ''), row.jumps ? 'jump max/p99 ' + Math.max(...row.jumps.map((x) => x[2])) + '/' + Math.max(...row.jumps.map((x) => x[1])) + ' med ' + row.jumps[3][0] : '')
    await dsnap(page, `c1-${dev}-${cfg}-s${i + 1}`)
  }
}
R.logs = logs.filter((l) => !/THREE.Clock|\[vite\]|React DevTools|ERR_ABORTED/.test(l.text) && !['debug', 'info', 'log'].includes(l.type))
dout(`c1-circ-${dev}.json`, R); console.log('logs', JSON.stringify(R.logs))
await b.close()

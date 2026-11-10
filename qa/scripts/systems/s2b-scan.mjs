// Line scans: what part occupies each point along (a) vertical lines through the tail vessels, (b) lateral lines
// through the water exit points, with the operculum open (breathe ~1.0 s) and closed.
import { launch, openPage, out, BASE2, sysMode, chooseSystem } from './lib.mjs'
import { installGeo } from './geo.mjs'
const b = await launch()
const { page } = await openPage(b, 'desktop', { url: BASE2 })
await sysMode(page)
await installGeo(page)
const res = {}
// pause in circ s6 (heartbeat only, body straight): pause button
await page.locator('.step-dot').nth(5).click(); await page.waitForTimeout(2000)
res.tail = await page.evaluate(() => {
  const G = window.__GEO; const o = {}
  for (const x of [0.36, 0.45, 0.51, 0.60, 0.65, 0.70, 0.76, 0.80]) {
    const col = []
    for (let y = -0.012; y <= 0.05; y += 0.001) { const p = new G.V(0.5 - x, y, 0); const lat8 = new G.V(0.5 - x, y, -0.008); const a = ['dorsal_aorta', 'cardinal_veins', 'kidney', 'vertebral_column'].filter((n) => G.inside(n, p)); const c = ['dorsal_aorta', 'cardinal_veins', 'kidney'].filter((n) => G.inside(n, lat8)); col.push(`${y.toFixed(3)}:${a.map((s) => s[0]).join('') || '-'}/${c.map((s) => s[0]).join('') || '-'}`) }
    o[x] = col.join(' ')
  }
  return o
})
// Water exit: respiratory step 3 (gills cam, breathe). Sample when operculum is most open.
await chooseSystem(page, 'ระบบหายใจ'); await page.locator('.step-dot').nth(2).click(); await page.waitForTimeout(2000)
res.water = []
for (let k = 0; k < 8; k++) {
  await page.waitForTimeout(250)
  res.water.push(await page.evaluate(() => {
    const G = window.__GEO; let op = null; window.__QA.scene.traverse((x) => { if (x.isBone && x.name === 'b_operc_l') op = x })
    const ang = +(2 * Math.acos(Math.min(1, Math.abs(op.quaternion.w))) * 180 / Math.PI).toFixed(1)
    const pts = G.emptiesOf('water_l')
    const rows = []
    for (const i of [13, 14, 16, 18, 19, 20, 21]) {
      const p = pts[i]; const r = G.ref(p)
      // lateral scan at this x,y from lat 0.02 to 0.10
      const scan = []
      for (let lat = 0.02; lat <= 0.1; lat += 0.004) { const q = new G.V(p.x, p.y, -lat); const a = ['gill_l', 'opercular_cavity_l', 'operculum_l', 'body', 'buccal_cavity', 'gill_arches_l', 'pectoral_girdle_l'].filter((n) => G.inside(n, q)); scan.push(`${lat.toFixed(3)}:${a.map((s) => s.replace('_l', '').slice(0, 5)).join(',') || '-'}`) }
      rows.push({ i, ref: r, scan: scan.join(' ') })
    }
    return { operAngle: ang, rows }
  }))
}
out('s2b-scan.json', res)
for (const x in res.tail) console.log('x', x, res.tail[x])
const w = res.water.sort((a, b) => b.operAngle - a.operAngle)
for (const s of [w[0], w[w.length - 1]]) { console.log('operculum angle', s.operAngle); for (const r of s.rows) console.log('  ', r.i, JSON.stringify(r.ref), r.scan) }
await b.close()

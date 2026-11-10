// Check 2/5: which part contains each flow-path empty (rest pose, and at 4 phases of swim and breathe),
// path continuity (end of one path vs start of the next) and the order of parts along each path.
import { launch, openPage, out, BASE2, sysMode } from './lib.mjs'
import { installGeo } from './geo.mjs'
const CANDS = ['sinus_venosus', 'atrium', 'ventricle', 'bulbus_arteriosus', 'ventral_aorta', 'afferent_branchial_l', 'afferent_branchial_r', 'efferent_branchial_l', 'efferent_branchial_r',
  'gill_l', 'gill_r', 'gill_arches_l', 'gill_arches_r', 'dorsal_aorta', 'cardinal_veins', 'hepatic_portal_vein', 'hepatic_vein', 'liver', 'intestine', 'stomach', 'kidney', 'brain', 'skull',
  'buccal_cavity', 'opercular_cavity_l', 'opercular_cavity_r', 'mouth', 'operculum_l', 'operculum_r', 'body', 'swim_bladder', 'esophagus', 'vertebral_column']
const PATHS = ['blood_heart', 'blood_to_gills_l', 'blood_to_gills_r', 'blood_from_gills_l', 'blood_from_gills_r', 'blood_head', 'blood_trunk', 'blood_gut', 'water_l', 'water_r']
const b = await launch()
const { page, logs } = await openPage(b, 'desktop', { url: BASE2 })
await installGeo(page)
const scan = () => page.evaluate(([CANDS, PATHS]) => {
  const G = window.__GEO; const res = {}
  for (const id of PATHS) {
    const pts = G.emptiesOf(id)
    res[id] = pts.map((p, i) => ({ i, ref: G.ref(p), in: CANDS.filter((n) => n !== 'body' && G.inside(n, p)), inBody: G.inside('body', p) }))
  }
  return res
}, [CANDS, PATHS])
const rest = await scan()
// continuity between consecutive paths (world distance in TL)
const cont = await page.evaluate(() => {
  const G = window.__GEO; const pairs = [['blood_heart', 'blood_to_gills_l'], ['blood_to_gills_l', 'blood_from_gills_l'], ['blood_from_gills_l', 'blood_trunk'], ['blood_from_gills_l', 'blood_head'], ['blood_trunk', 'blood_heart'], ['blood_head', 'blood_heart'], ['blood_gut', 'blood_heart'], ['blood_from_gills_l', 'blood_gut']]
  return pairs.map(([a, c]) => { const A = G.emptiesOf(a); const C = G.emptiesOf(c); const end = A[A.length - 1]; let best = 1e9, bi = -1; C.forEach((p, i) => { const d = p.distanceTo(end); if (d < best) { best = d; bi = i } }); return { from: a, to: c, endToStart: +end.distanceTo(C[0]).toFixed(4), nearestIdx: bi, nearest: +best.toFixed(4) } })
})
// Under animation: enter system mode at circ s5 (swim + heartbeat) and resp s1 (breathe), sample 4 phases.
await sysMode(page)
const anim = {}
await page.locator('.step-dot').nth(4).click(); await page.waitForTimeout(2500)
anim.swim = []
for (let k = 0; k < 4; k++) { await page.waitForTimeout(260); anim.swim.push(await page.evaluate(([CANDS]) => { const G = window.__GEO; const o = {}; for (const id of ['blood_trunk', 'blood_head', 'blood_from_gills_l']) { const pts = G.emptiesOf(id); o[id] = pts.map((p) => CANDS.filter((n) => n !== 'body' && G.inside(n, p)).join('+') || (G.inside('body', p) ? '(body)' : '(OUT)')) } const sp = []; window.__QA.scene.traverse((x) => { if (x.isBone && x.name === 'b_spine4') sp.push(x.quaternion.toArray().map((v) => +v.toFixed(3))) }); o.spine4 = sp[0]; return o }, [CANDS])) }
await page.locator('.sys-picker [role=radio]', { hasText: 'ระบบหายใจ' }).first().click(); await page.waitForTimeout(2500)
anim.breathe = []
for (let k = 0; k < 6; k++) { await page.waitForTimeout(330); anim.breathe.push(await page.evaluate(([CANDS]) => { const G = window.__GEO; const o = {}; for (const id of ['water_l']) { const pts = G.emptiesOf(id); o[id] = pts.map((p) => CANDS.filter((n) => n !== 'body' && G.inside(n, p)).join('+') || (G.inside('body', p) ? '(body)' : '(OUT)')) } return o }, [CANDS])) }
out('s2-paths.json', { rest, cont, anim, logs })
for (const id in rest) { console.log('==', id); for (const e of rest[id]) console.log('  ', String(e.i).padStart(2), JSON.stringify(e.ref), e.in.join('+') || (e.inBody ? '(body only)' : '(OUTSIDE)')) }
console.log(JSON.stringify(cont))
await b.close()

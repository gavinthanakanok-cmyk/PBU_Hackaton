// Digestive alone, desktop 1440 (lower + upper): every step, facts, legend, inset, bone motion,
// food colour per organ, peristalsis frame pair, labels.
import fs from 'node:fs'
import { launch, openPage, DBASE, dout, dsnap, installGeoDev, toggleSys, uiState } from './dlib.mjs'
const C = JSON.parse(fs.readFileSync(new URL('../../../../content/tilapia/systems/digestive.json', import.meta.url), 'utf8'))
const level = process.argv[2] || 'lower'
const b = await launch()
const { page, logs } = await openPage(b, 'desktop', { url: DBASE, level })
await toggleSys(page, 'ระบบย่อยอาหาร', 2500)
await page.locator('.vp__close').click().catch(() => {}); await page.waitForTimeout(500)
await installGeoDev(page)
const bonesMotion = () => page.evaluate(async () => {
  const sc = window.__QA.scene; const bones = {}
  sc.traverse((o) => { if (o.isBone && ['b_jaw', 'b_pharyn_lower', 'b_pharyn_upper', 'b_operc_l', 'b_heart_ventricle', 'b_spine4'].includes(o.name) && !bones[o.name]) bones[o.name] = o })
  const samp = {}; for (const n in bones) samp[n] = []
  for (let k = 0; k < 18; k++) { for (const n in bones) { const o = bones[n]; samp[n].push([...o.quaternion.toArray(), ...o.position.toArray(), ...o.scale.toArray()]) } await new Promise((r) => setTimeout(r, 90)) }
  const out = {}; for (const n in samp) { const a = samp[n]; let d = 0; for (const v of a) for (let j = 0; j < v.length; j++) d = Math.max(d, Math.abs(v[j] - a[0][j])); out[n] = +d.toFixed(3) }
  return out
})
const foodByOrgan = () => page.evaluate(() => {
  const G = window.__GEO; let im = null; window.__QA.scene.traverse((o) => { if (o.isInstancedMesh && o.renderOrder === 20) im = o })
  if (!im) return null
  const M = new im.matrixWorld.constructor(); const P = new G.V(); const col = im.instanceColor ? new (window.__QA.scene.background?.constructor || Object)() : null
  const res = {}; const arr = im.instanceColor?.array
  for (let i = 0; i < im.count; i++) {
    im.getMatrixAt(i, M); P.setFromMatrixPosition(M).applyMatrix4(im.matrixWorld)
    if (M.elements[0] === 0 && M.elements[5] === 0) continue
    const org = ['buccal_cavity', 'esophagus', 'stomach', 'intestine', 'bile_duct', 'gallbladder', 'hepatic_portal_vein', 'liver'].find((n) => G.inside(n, P)) || 'other'
    const r = arr[i * 3], g = arr[i * 3 + 1], bb = arr[i * 3 + 2]
    ;(res[org] ??= []).push([r, g, bb])
  }
  // linear -> sRGB hex of mean
  const s = (c) => { c = c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; return Math.round(Math.min(1, Math.max(0, c)) * 255) }
  const out = {}
  for (const k in res) { const a = res[k]; const m = [0, 1, 2].map((j) => a.reduce((x, y) => x + y[j], 0) / a.length); const g = [0, 1, 2].map((j) => a.map((y) => s(y[j]))); out[k] = { n: a.length, mean: '#' + m.map((c) => s(c).toString(16).padStart(2, '0')).join(''), gMin: Math.min(...g[1]), gMax: Math.max(...g[1]) } }
  return out
})
const extra = () => page.evaluate(() => {
  const vis = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); const s = getComputedStyle(e); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), shown: b.width > 0 && s.visibility !== 'hidden' && s.display !== 'none' } }
  return {
    facts: [...document.querySelectorAll('.chip--fact')].map((e) => e.textContent.trim()),
    foodLegend: vis(document.querySelector('.food-legend')), foodLegendText: document.querySelector('.food-legend')?.textContent,
    o2Legend: !!document.querySelector('.o2-legend:not(.food-legend)'),
    gutInset: vis(document.querySelector('.gut-inset')), gutInsetText: document.querySelector('.gut-inset')?.textContent,
    labels: [...document.querySelectorAll('.label-pos')].filter((e) => getComputedStyle(e).visibility === 'visible').map((e) => ({ t: e.textContent, act: !!e.querySelector('.part-label--active') })),
    overflowX: document.documentElement.scrollWidth > innerWidth + 0.5,
  }
})
const R = { level, steps: [] }
const n = C.steps.length
for (let i = 0; i < n; i++) {
  const st = C.steps[i]
  await page.locator('.step-dot').nth(i).click(); await page.waitForTimeout(2800)
  const u = await uiState(page); const x = await extra(); const mo = await bonesMotion(); const food = await foodByOrgan()
  const hlNames = st.highlight.map((id) => C.parts.find((p) => p.id === id)?.name_th).filter(Boolean)
  const r = { step: st.id, cam: st.camera, title: u.title, titleOk: u.title === st.title_th, textOk: u.text === st[level], chips: u.chips, want: st.highlight, flows: u.flows, inst: u.inst, ...x, motion: mo, food }
  R.steps.push(r)
  console.log(st.id, st.camera, 'title', r.titleOk, 'text', r.textOk, 'chips', u.chips.length + '/' + st.highlight.length, 'inst', u.inst, 'facts', x.facts.length, 'legend', x.foodLegend?.shown, 'inset', x.gutInset?.shown, 'anim', st.animations.join('+'), JSON.stringify(mo))
  console.log('   labels', x.labels.map((l) => (l.act ? '*' : '') + l.t).join(' | '))
  console.log('   food', JSON.stringify(food))
  await dsnap(page, `d1-${level}-${st.id}`)
}
// Peristalsis frame pair at s3 (gut camera, no action): hide particles, two frames half a wave period apart.
if (level === 'lower') {
  await page.locator('.step-dot').nth(2).click(); await page.waitForTimeout(3000)
  await page.evaluate(() => window.__QA.scene.traverse((o) => { if (o.isInstancedMesh) o.visible = false }))
  // pause the step player autoplay if any (keep camera fixed)
  const clip = { x: 380, y: 150, width: 700, height: 500 }
  await dsnap(page, 'd1-peri-a', { clip }); await page.waitForTimeout(1100); await dsnap(page, 'd1-peri-b', { clip }); await page.waitForTimeout(1100); await dsnap(page, 'd1-peri-c', { clip })
  await page.evaluate(() => window.__QA.scene.traverse((o) => { if (o.isInstancedMesh) o.visible = true }))
}
R.logs = logs
dout(`d1-${level}.json`, R)
console.log('logs', JSON.stringify(logs.filter((l) => !/THREE.Clock|\[vite\]|React DevTools/.test(l.text))))
await b.close()

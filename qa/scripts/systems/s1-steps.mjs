// Check 1: every step of both systems at both levels: text, highlight chips, highlighted meshes, camera preset,
// flows (instance counts), actions playing (bone motion), inset. Screenshots per step (desktop).
import fs from 'node:fs'
import { launch, openPage, sysMode, simState, snap, out, BASE2, chooseSystem } from './lib.mjs'
const C = (s) => JSON.parse(fs.readFileSync(new URL(`../../../content/tilapia/systems/${s}.json`, import.meta.url), 'utf8'))
const PRESETS = {
  side: { from: [0.32, 0.22, -1], target: [0, 0, 0] }, ventral: { from: [0.25, -1, -0.45], target: [0.25, -0.07, 0] },
  head: { from: [0.55, 0.18, -1], target: [0.3, -0.01, 0] }, gills: { from: [0.15, 0.08, -1], target: [0.27, -0.02, -0.02] }, top: { from: [0.06, 1, -0.22], target: [0.02, 0, 0] },
}
const b = await launch()
const res = []
for (const level of ['lower', 'upper']) {
  const { page, logs } = await openPage(b, 'desktop', { url: BASE2, level })
  await sysMode(page)
  for (const [sys, th] of [['circulatory', 'ระบบหมุนเวียนเลือด'], ['respiratory', 'ระบบหายใจ']]) {
    const c = C(sys)
    await chooseSystem(page, th)
    for (let i = 0; i < c.steps.length; i++) {
      const st = c.steps[i]
      await page.locator('.step-dot').nth(i).click()
      await page.waitForTimeout(2600)
      const s = await simState(page)
      // bone motion over ~1.2 s
      const motion = await page.evaluate(async () => {
        const sc = window.__QA.scene; const bones = {}
        sc.traverse((o) => { if (o.isBone && ['b_jaw', 'b_operc_l', 'b_heart_ventricle', 'b_heart_atrium', 'b_heart_sv', 'b_heart_bulbus', 'b_spine3', 'b_spine4', 'b_pect_l'].includes(o.name) && !bones[o.name]) bones[o.name] = o })
        const samp = {}; for (const n in bones) samp[n] = []
        for (let k = 0; k < 14; k++) { for (const n in bones) { const o = bones[n]; samp[n].push([...o.quaternion.toArray(), ...o.position.toArray(), ...o.scale.toArray()]) } await new Promise((r) => setTimeout(r, 90)) }
        const out = {}; for (const n in samp) { const a = samp[n]; let d = 0; for (const v of a) for (let j = 0; j < v.length; j++) d = Math.max(d, Math.abs(v[j] - a[0][j])); out[n] = +d.toFixed(4) }
        return out
      })
      const hl = await page.evaluate((ids) => {
        const o = {}; window.__QA.scene.traverse((m) => { if (!m.isMesh || m.isInstancedMesh) return; const base = m.name.replace(/_(l|r)$/, ''); if (ids.includes(base)) { const mt = m.material; let vis = true; for (let p = m; p; p = p.parent) if (!p.visible) vis = false; o[m.name] = { vis, op: +mt.opacity.toFixed(2), ei: +(mt.emissiveIntensity ?? 0).toFixed(2), em: mt.emissive?.getHexString() } } })
        return o
      }, st.highlight)
      const ref = await page.evaluate(() => { const o = {}; window.__QA.scene.traverse((m) => { if (m.isMesh && ['stomach', 'swim_bladder', 'gonad_l', 'body', 'ribs_l', 'myomeres_l'].includes(m.name)) { let vis = true; for (let p = m; p; p = p.parent) if (!p.visible) vis = false; o[m.name] = { vis, op: +m.material.opacity.toFixed(2), ei: +(m.material.emissiveIntensity ?? 0).toFixed(2) } } }); return o })
      const P = PRESETS[st.camera]
      const camCheck = await page.evaluate((P) => {
        const cam = window.__QA.camera; const V = cam.position.constructor
        const t = new V(...P.target); const d = cam.position.clone().sub(t); const dist = d.length(); d.normalize()
        const f = new V(...P.from).normalize(); const look = new V(); cam.getWorldDirection(look)
        const toT = t.clone().sub(cam.position).normalize()
        return { dirDot: +d.dot(f).toFixed(4), lookDot: +look.dot(toT).toFixed(4), dist: +dist.toFixed(3) }
      }, P)
      const textOk = s.text === (st[level] || st.lower)
      const chipsOk = st.highlight.length === s.chips.length
      const r = { level, sys, step: st.id, cam: st.camera, title: s.title, titleOk: s.title === st.title_th, textOk, chips: s.chips.length, want: st.highlight.length, chipsOk, flowsUi: s.flows.length, flowsWant: st.flows.length, inst: s.inst.map((x) => x.count), legend: s.legend, legendWater: s.legendWater, inset: s.inset, camCheck, motion, hl, ref, labels: s.labels, wantAnim: st.animations, wantInset: st.inset }
      res.push(r)
      console.log(level, sys, st.id, st.camera, 'text', textOk, 'chips', chipsOk, 'inst', r.inst, 'cam', JSON.stringify(camCheck), 'anim', st.animations.join('+'), JSON.stringify(motion))
      await snap(page, `s1-${level}-${sys.slice(0, 4)}-${st.id}`)
    }
  }
  res.push({ level, logs })
  await page.context().close()
}
out('s1-steps.json', res)
await b.close()

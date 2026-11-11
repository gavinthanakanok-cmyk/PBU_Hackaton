// For blood_gut / blood_heart empties: nearest skinned vertex distance per candidate mesh (TL units), to see which vessel each point follows.
import { launch, openPage, DBASE, dout, installGeoDev } from './dlib.mjs'
const b = await launch()
const { page } = await openPage(b, 'desktop', { url: DBASE })
await installGeoDev(page)
const R = await page.evaluate(() => {
  const G = window.__GEO; const V = G.V
  const C = ['hepatic_portal_vein', 'hepatic_vein', 'liver', 'intestine', 'stomach', 'sinus_venosus', 'atrium', 'ventricle', 'bulbus_arteriosus', 'ventral_aorta', 'dorsal_aorta', 'cardinal_veins', 'body']
  const verts = {}
  for (const n of C) { const m = G.meshes.get(n); if (!m) continue; m.skeleton?.update(); const pos = m.geometry.attributes.position; const a = []; const v = new V()
    for (let i = 0; i < pos.count; i += (pos.count > 20000 ? 4 : 1)) { v.fromBufferAttribute(pos, i); if (m.isSkinnedMesh) m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld); a.push(v.clone()) }
    const bb = a.reduce((o, p) => { for (const k of ['x', 'y', 'z']) { o.min[k] = Math.min(o.min[k], p[k]); o.max[k] = Math.max(o.max[k], p[k]) } return o }, { min: { x: 9, y: 9, z: 9 }, max: { x: -9, y: -9, z: -9 } })
    verts[n] = { a, bb: { x: [+(0.5 - bb.max.x).toFixed(3), +(0.5 - bb.min.x).toFixed(3)], y: [+bb.min.y.toFixed(3), +bb.max.y.toFixed(3)], z: [+(-bb.max.z).toFixed(3), +(-bb.min.z).toFixed(3)] } } }
  const out = { bb: Object.fromEntries(Object.entries(verts).map(([k, v]) => [k, v.bb])) }
  for (const id of ['blood_gut', 'blood_heart']) out[id] = G.emptiesOf(id).map((p, i) => { const d = {}; for (const n in verts) { if (n === 'body') continue; let m = 9; for (const q of verts[n].a) m = Math.min(m, q.distanceTo(p)); d[n] = m } const s = Object.entries(d).sort((a, b) => a[1] - b[1]).slice(0, 2).map(([k, v]) => k + ':' + v.toFixed(4)); return i + ' ' + s.join(' ') })
  return out
})
dout('c3-near.json', R)
console.log(JSON.stringify(R.bb)); for (const id of ['blood_gut', 'blood_heart']) { console.log(id); for (const l of R[id]) console.log('  ' + l) }
await b.close()

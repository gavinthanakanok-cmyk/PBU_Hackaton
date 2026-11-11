// Re-check 2: blood_gut curve vs organ surfaces (nearest vertex distance) and body cross-section (vertex slice) at t 0..1;
// also live blood particles of circ s6 tested with the slice test (replaces the broken raycast body test).
import { launch, openPage, DBASE, dout, toggleSys, installGeoDev } from './dlib.mjs'
const b = await launch()
const { page } = await openPage(b, 'desktop', { url: DBASE })
await toggleSys(page, 'ระบบหมุนเวียนเลือด', 2500); await page.locator('.vp__close').click().catch(() => {}); await installGeoDev(page)
await page.locator('.step-dot').nth(5).click(); await page.waitForTimeout(3500)
const R = await page.evaluate(async () => {
  const { FlowCurve } = await import('/src/systems/curve.ts'); const G = window.__GEO; const V = G.V
  const verts = (name) => { const m = G.meshes.get(name); m.updateWorldMatrix(true, false); const p = m.geometry.attributes.position; const a = []; const v = new V(); for (let i = 0; i < p.count; i += 1) { v.fromBufferAttribute(p, i); if (m.isSkinnedMesh) m.applyBoneTransform(i, v); v.applyMatrix4(m.matrixWorld); a.push(v.clone()) } return a }
  const VS = Object.fromEntries(['intestine', 'liver', 'hepatic_portal_vein', 'dorsal_aorta', 'body'].map((n) => [n, verts(n)]))
  const near = (n, q) => { let d = 9; for (const v of VS[n]) d = Math.min(d, v.distanceToSquared(q)); return +(Math.sqrt(d) * 1000).toFixed(1) }
  const inBody = (q) => { const sl = VS.body.filter((v) => Math.abs(v.x - q.x) < 0.006); if (!sl.length) return false; const ys = sl.map((v) => v.y), zs = sl.filter((v) => Math.abs(v.y - q.y) < 0.008).map((v) => v.z); return q.y > Math.min(...ys) && q.y < Math.max(...ys) && (!zs.length || (q.z > Math.min(...zs) && q.z < Math.max(...zs))) }
  const pts = G.emptiesOf('blood_gut'); const c = new FlowCurve(pts.length); pts.forEach((p, i) => { c.pts[i * 3] = p.x; c.pts[i * 3 + 1] = p.y; c.pts[i * 3 + 2] = p.z }); c.update()
  const q = new V(); const rows = []
  for (let k = 0; k <= 50; k++) { c.pointAt(k / 50, q); rows.push({ t: k / 50, intestine: near('intestine', q), liver: near('liver', q), hpv: near('hepatic_portal_vein', q), inBody: inBody(q), inLiver: G.inside('liver', q) }) }
  let im = null; window.__QA.scene.traverse((o) => { if (o.isInstancedMesh && o.visible && o.count > 0 && !im) im = o })
  const M = new im.matrixWorld.constructor(); const P = new V(); let n = 0, out = 0; const ex = []
  for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, M); if (M.elements[0] === 0 && M.elements[5] === 0) continue; P.setFromMatrixPosition(M).applyMatrix4(im.matrixWorld); n++; if (!inBody(P)) { out++; if (ex.length < 5) ex.push([+(0.5 - P.x).toFixed(3), +P.y.toFixed(3), +(-P.z).toFixed(3)]) } }
  return { rows, particles: { n, outsideBodySlice: out, ex } }
})
dout('r2-near.json', R)
for (const r of R.rows) console.log(JSON.stringify(r)); console.log(JSON.stringify(R.particles))
await b.close()

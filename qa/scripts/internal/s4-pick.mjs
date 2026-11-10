// Click-through and "every part selectable": list selection (all 38 content ids) and clicking on the 3D model (all 50 objects).
import { launch, openPage, save, setLayers, setSkinOpacity, setCut, setCamera, title, partScreenPos } from './lib.mjs'
import fs from 'node:fs'
const content = [...JSON.parse(fs.readFileSync('../../../content/tilapia/external.json', 'utf8')).parts, ...JSON.parse(fs.readFileSync('../../../content/tilapia/internal.json', 'utf8')).parts]
const b = await launch()
const { page, logs } = await openPage(b, 'desktop')
const out = { clickThrough: {}, list: {}, model: {} }
const reset = async () => { await page.locator('.tool-btn[aria-label="มุมมองเริ่มต้น"]').click(); await page.waitForTimeout(900) }
const back = async () => { const bb = page.getByRole('button', { name: 'กลับไปที่รายชื่อชิ้นส่วน' }); if (await bb.count()) { await bb.click(); await page.waitForTimeout(300) } }

// ---- click-through at the liver's screen position ----
async function clickAt(name) { const p = await partScreenPos(page, name, 'center'); await page.mouse.click(p.x, p.y); await page.waitForTimeout(400); const t = await title(page); await back(); return t }
await setLayers(page, { skin: true, muscle: false, skeleton: false, organ: true })
out.clickThrough.skin100_organ = await clickAt('liver')
await setSkinOpacity(page, 0.6); out.clickThrough.skin60_organ = await clickAt('liver')
await setSkinOpacity(page, 0.4); out.clickThrough.skin40_organ = await clickAt('liver')
await setLayers(page, { skin: true, muscle: true, skeleton: false, organ: true })
out.clickThrough.skin40_muscle100_organ = await clickAt('liver')
await setCut(page, 'window'); out.clickThrough.window_skin40_muscle_organ = await clickAt('liver')
await setSkinOpacity(page, 1); out.clickThrough.window_skin100_muscle_organ = await clickAt('liver')
await setLayers(page, { skin: false, muscle: false, skeleton: true, organ: true }); await setCut(page, 'none')
out.clickThrough.skinOff_skeleton_organ = await clickAt('liver')
await setLayers(page, { skin: true, muscle: false, skeleton: false, organ: true })
await page.locator('.vp__select select').selectOption('digestive'); await page.waitForTimeout(500)
out.clickThrough.systemDigestive_skin100 = await clickAt('liver')
await page.locator('.vp__select select').selectOption(''); await page.waitForTimeout(400)
console.log('clickThrough', out.clickThrough)

// ---- every content part from the grouped list ----
await setLayers(page, { skin: true, muscle: true, skeleton: true, organ: true })
out.groups = await page.locator('.layer-group').evaluateAll((gs) => gs.map((g) => ({ title: g.querySelector('.layer-group__title').innerText, n: g.querySelectorAll('.part-btn').length })))
for (const p of content) {
  const btn = page.locator('.part-btn', { hasText: p.name_en }).first()
  if (!(await btn.count())) { out.list[p.id] = { ok: false, why: 'no button' }; continue }
  await btn.click(); await page.waitForTimeout(350)
  const t = await title(page)
  const lower = await page.locator('.part-detail').innerText().catch(() => '')
  await page.getByRole('radio', { name: 'ม.ปลาย' }).click(); await page.waitForTimeout(250)
  const upper = await page.locator('.part-detail').innerText().catch(() => '')
  await page.getByRole('radio', { name: 'ม.ต้น' }).click(); await page.waitForTimeout(150)
  const sel = await page.evaluate((id) => { const r = []; window.__QA.scene.traverse((o) => { if (o.isMesh && (o.name === id || o.name === id + '_l' || o.name === id + '_r')) r.push([o.name, o.material.emissive?.getHexString(), +(o.material.emissiveIntensity ?? 0).toFixed(2)]) }); return r }, p.id)
  out.list[p.id] = { ok: t === p.name_th, title: t, lowerLen: lower.length, upperLen: upper.length, differ: lower !== upper && lower.length > 50, highlighted: sel }
  await back()
}
console.log('groups', JSON.stringify(out.groups))
console.log('list ok', Object.values(out.list).filter((x) => x.ok && x.differ).length, '/', content.length)
console.log(JSON.stringify(Object.entries(out.list).filter(([, v]) => !(v.ok && v.differ))))

// ---- click every model object on the 3D view ----
const objects = await page.evaluate(() => { const n = []; window.__QA.scene.traverse((o) => o.isMesh && !o.userData.__pickProxy && n.push(o.name)); return n })
const layerOf = Object.fromEntries(content.map((p) => [p.id, p.layer]))
const nameOf = Object.fromEntries(content.map((p) => [p.id, p.name_th]))
async function tryClick(obj, want) {
  const pts = await page.evaluate((name) => {
    const Q = window.__QA; let obj = null
    Q.scene.traverse((o) => { if (o.name === name && o.isMesh) obj = o })
    const V = Q.scene.position.constructor; const cam = Q.camera; const v = new V()
    const camPos = new V().setFromMatrixPosition(cam.matrixWorld)
    const rect = Q.renderers[0].domElement.getBoundingClientRect()
    const n = obj.geometry.attributes.position.count; const arr = []
    for (let i = 0; i < n; i += Math.max(1, Math.floor(n / 300))) {
      obj.getVertexPosition(i, v); obj.localToWorld(v); const d = v.distanceTo(camPos); const p = v.clone().project(cam)
      arr.push({ x: rect.left + (p.x + 1) / 2 * rect.width, y: rect.top + (1 - p.y) / 2 * rect.height, d })
    }
    arr.sort((a, b) => a.d - b.d)
    const pick = []; for (let k = 0; k < arr.length && pick.length < 14; k += Math.max(1, Math.floor(arr.length / 14))) pick.push(arr[k])
    return pick.filter((p) => p.x > rect.left + 5 && p.x < rect.right - 5 && p.y > rect.top + 5 && p.y < rect.bottom - 5)
  }, obj)
  for (const p of pts) {
    await page.mouse.click(p.x, p.y); await page.waitForTimeout(280)
    const t = await title(page)
    await back()
    if (t === want) return { x: Math.round(p.x), y: Math.round(p.y) }
  }
  return null
}
const openVP = async () => { if (!(await page.locator('.view-panel').count())) { await page.locator('.tool-btn--view').click(); await page.waitForTimeout(300) } }
const closeVP = async () => { if (await page.locator('.view-panel').count()) { await page.locator('.vp__close').click(); await page.waitForTimeout(400) } }
for (const obj of objects) {
  const id = obj.replace(/_(l|r)$/, ''); const layer = layerOf[id]; const side = obj.endsWith('_r') ? 1 : -1
  const setups = layer === 'skin' || layer === 'muscle'
    ? [{ layers: { skin: layer === 'skin', muscle: layer === 'muscle', skeleton: false, organ: false }, cut: 'none' }, { layers: { skin: layer === 'skin', muscle: layer === 'muscle', skeleton: false, organ: false }, cut: 'half', flip: true }]
    : [{ layers: { skin: true, muscle: true, skeleton: true, organ: true }, cut: 'window' }, { layers: { skin: false, muscle: false, skeleton: layer === 'skeleton', organ: layer === 'organ' }, cut: 'none' }, { layers: { skin: false, muscle: false, skeleton: layer === 'skeleton', organ: layer === 'organ' }, cut: 'half', flip: true }]
  let res = null; let used = null
  for (const s of setups) {
    await openVP(); await setLayers(page, s.layers); await setCut(page, s.cut); await closeVP()
    const dirs = [[0.32, 0.22, side * (s.flip ? -1 : 1)], [0.05, 0.9, side * 0.4], [0.1, -0.9, side * 0.4], [0.9, 0.2, side * 0.5]]
    for (const d of dirs) {
      await setCamera(page, d); await page.waitForTimeout(300)
      res = await tryClick(obj, nameOf[id])
      if (res) { used = { ...s, dir: d }; break }
    }
    if (res) break
  }
  out.model[obj] = res ? { ok: true, ...res, setup: used } : { ok: false }
  console.log(obj, res ? 'OK ' + used.cut + JSON.stringify(used.layers) + JSON.stringify(used.dir) : 'FAIL')
  await reset()
}
out.logs = logs.filter((l) => l.type !== 'debug')
save('s4-pick.json', out)
await b.close()

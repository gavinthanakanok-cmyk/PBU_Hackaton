// Check 1: explore mode on desktop. Click parts on the 3D model, verify highlight + panel + level text.
import { launch, openPage, shot, partScreenPos, setCamera, save } from './lib.mjs'
const b = await launch()
const { page, logs } = await openPage(b, 'desktop')
page.on('request', (r) => r.url().endsWith('.glb') && logs.push({ type: 'req', text: r.method() + ' ' + r.url() }))
const out = { clicks: [] }

const emissive = (name) => page.evaluate((name) => {
  let o = null; window.__QA.scene.traverse((x) => { if (x.name === name && x.isMesh) o = x })
  return o ? { hex: o.material.emissive?.getHexString(), i: o.material.emissiveIntensity } : null
}, name)
const title = () => page.locator('.sheet .ph__title').first().innerText()
const bodyText = () => page.locator('.sheet__body').innerText()

async function clickPart(objName, label) {
  const offsets = [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3], [6, 0], [-6, 0], [0, 6], [0, -6]]
  for (const mode of ['center', 'nearest']) {
    const p = await partScreenPos(page, objName, mode)
    for (const [dx, dy] of offsets) {
      // deselect first via Escape? simply click and read title
      await page.mouse.click(p.x + dx, p.y + dy)
      await page.waitForTimeout(350)
      const t = await title().catch(() => '')
      const em = await emissive(objName)
      const rec = { objName, label, mode, x: Math.round(p.x + dx), y: Math.round(p.y + dy), title: t, emissive: em }
      if (em && em.hex === 'ff9a1f') { out.clicks.push({ ...rec, ok: true }); return rec }
      out.clicks.push({ ...rec, ok: false })
    }
  }
  return null
}

// paired (eye), small (nostril), operculum, body, fin, lateral line
for (const [n, l] of [['eye_l', 'ตา'], ['nostril_l', 'รูจมูก'], ['operculum_l', 'แผ่นปิดเหงือก'], ['fin_dorsal', 'ครีบหลัง'], ['lateral_line_l', 'เส้นข้างลำตัว'], ['fin_caudal', 'ครีบหาง'], ['mouth', 'ปาก']]) {
  const r = await clickPart(n, l)
  if (n === 'eye_l') await shot(page, '01-explore-eye-selected-lower')
  if (n === 'nostril_l') await shot(page, '02-explore-nostril-selected')
}
// the paired partner must highlight too
out.eyePair = { eye_l: null, eye_r: null }
await clickPart('eye_l', 'ตา')
out.eyePair = { eye_l: await emissive('eye_l'), eye_r: await emissive('eye_r') }

// Level text: lower vs upper for eye
const lowerText = await bodyText()
await page.getByRole('radio', { name: 'ม.ปลาย' }).click()
await page.waitForTimeout(400)
const upperText = await bodyText()
await shot(page, '03-explore-eye-selected-upper')
out.levelDiff = { lowerLen: lowerText.length, upperLen: upperText.length, same: lowerText === upperText, lower: lowerText.slice(0, 300), upper: upperText.slice(0, 300) }
await page.getByRole('radio', { name: 'ม.ต้น' }).click()
await page.waitForTimeout(300)

// Gill: try clicking it on the closed model (expect operculum), then via list.
const gillTry = await partScreenPos(page, 'gill_l', 'nearest')
await page.mouse.click(gillTry.x, gillTry.y); await page.waitForTimeout(300)
out.gillClickClosed = { title: await title() }
// back to list and pick gill
await page.getByRole('button', { name: 'กลับไปที่รายชื่อชิ้นส่วน' }).click(); await page.waitForTimeout(300)
const opercRot0 = await page.evaluate(() => { let o; window.__QA.scene.traverse((x) => { if (x.name === 'b_operc_l') o = x }); return o.quaternion.toArray() })
await page.locator('.part-btn', { hasText: 'เหงือก' }).filter({ hasText: 'Gills' }).click()
await page.waitForTimeout(1200)
out.gillSelected = { title: await title(), emissive: await emissive('gill_l'), emissiveR: await emissive('gill_r') }
const angle = await page.evaluate((q0) => {
  let o; window.__QA.scene.traverse((x) => { if (x.name === 'b_operc_l') o = x })
  const q = o.quaternion; const d = Math.abs(q.x * q0[0] + q.y * q0[1] + q.z * q0[2] + q.w * q0[3])
  return 2 * Math.acos(Math.min(1, d)) * 180 / Math.PI
}, opercRot0)
out.gillSelected.operculumOpenDeg = angle
await shot(page, '04-explore-gill-selected')
// zoom crop near the head
const g = await partScreenPos(page, 'gill_l', 'nearest')
await shot(page, '05-explore-gill-closeup', { clip: { x: g.x - 160, y: g.y - 140, width: 320, height: 280 } })
// now with the opercula open, can the gill be clicked on the model?
await page.getByRole('button', { name: 'กลับไปที่รายชื่อชิ้นส่วน' }).click(); await page.waitForTimeout(800)
out.afterBackToList = { angle: await page.evaluate((q0) => { let o; window.__QA.scene.traverse((x) => { if (x.name === 'b_operc_l') o = x }); const q = o.quaternion; const d = Math.abs(q.x * q0[0] + q.y * q0[1] + q.z * q0[2] + q.w * q0[3]); return 2 * Math.acos(Math.min(1, d)) * 180 / Math.PI }, opercRot0) }
await page.locator('.part-btn', { hasText: 'Gills' }).click(); await page.waitForTimeout(1000)
const gr = await clickPart('gill_l', 'เหงือก')
out.gillPickableWhenOpen = !!gr

// Vent: view from below-left
await page.getByRole('button', { name: 'กลับไปที่รายชื่อชิ้นส่วน' }).click(); await page.waitForTimeout(600)
await setCamera(page, [0.1, -0.8, -0.6])
await shot(page, '06-explore-under-view')
const vr = await clickPart('vent', 'ทวารหนักและช่องเปิดเพศ')
await shot(page, '07-explore-vent-selected')
const pr = await clickPart('fin_pelvic_l', 'ครีบสะโพก')
const ar = await clickPart('fin_anal', 'ครีบก้น')
const pc = await clickPart('fin_pectoral_l', 'ครีบอก')
out.pelvicPair = { l: await emissive('fin_pelvic_l'), r: await emissive('fin_pelvic_r') }
await page.locator('.tool-btn[aria-label]').click(); await page.waitForTimeout(800)

// collect per-part lower/upper texts from the list for all 13 parts
out.allParts = []
await page.getByRole('button', { name: 'กลับไปที่รายชื่อชิ้นส่วน' }).click().catch(() => {})
const btns = await page.locator('.part-btn').count()
for (let i = 0; i < btns; i++) {
  await page.locator('.part-btn').nth(i).click(); await page.waitForTimeout(250)
  const t = await title(); const lo = await bodyText()
  await page.getByRole('radio', { name: 'ม.ปลาย' }).click(); await page.waitForTimeout(200)
  const up = await bodyText()
  await page.getByRole('radio', { name: 'ม.ต้น' }).click(); await page.waitForTimeout(150)
  out.allParts.push({ title: t, differs: lo !== up, lowerLen: lo.length, upperLen: up.length })
  await page.getByRole('button', { name: 'กลับไปที่รายชื่อชิ้นส่วน' }).click(); await page.waitForTimeout(150)
}
out.logs = logs
save('explore.json', out)
console.log(JSON.stringify({ ...out, clicks: out.clicks.filter((c) => c.ok).map((c) => [c.objName, c.title, c.mode, c.x, c.y]), failed: out.clicks.filter((c) => !c.ok).length }, null, 1))
await b.close()

// Helpers for the final check (checkbox UI, spec section 5 rev. 2026-11-10).
import path from 'node:path'
import fs from 'node:fs'
export * from '../lib.mjs'
import { QA } from '../lib.mjs'
export const FSHOTS = path.join(QA, 'screenshots', 'tilapia-systems', 'final')
export const FOUT = path.join(QA, 'scripts', 'systems', 'out', 'final')
fs.mkdirSync(FSHOTS, { recursive: true }); fs.mkdirSync(FOUT, { recursive: true })
export async function fsnap(page, name, opts = {}) { const p = path.join(FSHOTS, name + '.png'); await page.screenshot({ path: p, ...opts }); return p }
export function fout(name, data) { fs.writeFileSync(path.join(FOUT, name), typeof data === 'string' ? data : JSON.stringify(data, null, 2)) }
export async function openView(page, mobileTab) {
  if (!(await page.locator('.view-panel').count())) { await page.locator('.tool-btn--view').click(); await page.waitForTimeout(300) }
  if (mobileTab) { const t = page.locator('.vp__tab', { hasText: mobileTab }); if (await t.count()) { await t.first().click(); await page.waitForTimeout(250) } }
}
/** Toggle a system checkbox by Thai name (opens the view panel / system tab first). */
export async function toggleSys(page, nameTh, wait = 1200) {
  await openView(page, 'ระบบ')
  await page.locator('.sys-check', { hasText: nameTh }).first().click()
  await page.waitForTimeout(wait)
}
export async function sysList(page) {
  return page.evaluate(() => [...document.querySelectorAll('.sys-check')].map((l) => ({ th: l.querySelector('.sys-check__th')?.childNodes[0]?.textContent, sim: !!l.querySelector('.sys-check__sim'), on: l.querySelector('input').checked, disabled: l.querySelector('input').disabled })))
}
export async function uiState(page) {
  return page.evaluate(() => {
    const Q = window.__QA; const txt = (s) => document.querySelector(s)?.textContent?.trim() ?? null
    const inst = []; Q.scene.traverse((o) => { if (o.isInstancedMesh) inst.push(o.count) })
    const layers = Object.fromEntries([...document.querySelectorAll('.layer-btn')].map((b) => [b.className.match(/layer-btn--(\w+)/)[1], b.getAttribute('aria-pressed') === 'true']))
    const skin = document.querySelector('.vp__range input')?.value ?? null
    return {
      modeTabs: [...document.querySelectorAll('.mode-tabs [role=radio]')].map((e) => e.textContent.trim()),
      title: txt('.ph__title'), sub: txt('.ph__subtitle'), eyebrow: txt('.ph__eyebrow'), progress: txt('.step-progress__label'),
      picker: [...document.querySelectorAll('.sys-picker [role=radio]')].map((e) => ({ t: e.childNodes[0]?.textContent, on: e.getAttribute('aria-checked') })),
      text: txt('.step-text'), chips: [...document.querySelectorAll('.chip--related')].map((e) => e.childNodes[0]?.textContent),
      flows: [...document.querySelectorAll('.flow-item')].map((e) => e.childNodes[0]?.textContent?.trim()),
      legend: !!document.querySelector('.o2-legend'), inset: !!document.querySelector('.cc-inset'),
      inst, layers, skin, cam: Q.camera.position.toArray().map((v) => +v.toFixed(3)),
      clearBtn: !!document.querySelector('.vp__clear'),
    }
  })
}
/** Bone motion over ~1.2 s for the bones that show which actions play. */
export async function motion(page) {
  return page.evaluate(async () => {
    const sc = window.__QA.scene; const bones = {}
    sc.traverse((o) => { if (o.isBone && ['b_jaw', 'b_operc_l', 'b_heart_ventricle', 'b_spine4', 'b_pect_l'].includes(o.name) && !bones[o.name]) bones[o.name] = o })
    const samp = {}; for (const n in bones) samp[n] = []
    for (let k = 0; k < 14; k++) { for (const n in bones) { const o = bones[n]; samp[n].push([...o.quaternion.toArray(), ...o.position.toArray(), ...o.scale.toArray()]) } await new Promise((r) => setTimeout(r, 90)) }
    const out = {}; for (const n in samp) { const a = samp[n]; let d = 0; for (const v of a) for (let j = 0; j < v.length; j++) d = Math.max(d, Math.abs(v[j] - a[0][j])); out[n] = +d.toFixed(3) }
    return out
  })
}
export async function matsOf(page, names) {
  return page.evaluate((names) => { const o = {}; window.__QA.scene.traverse((m) => { if (m.isMesh && !m.isInstancedMesh && names.includes(m.name)) { let vis = true; for (let p = m; p; p = p.parent) if (!p.visible) vis = false; const mt = m.material; o[m.name] = { vis, op: +mt.opacity.toFixed(2), ei: +(mt.emissiveIntensity ?? 0).toFixed(2), em: mt.emissive?.getHexString(), col: mt.color?.getHexString() } } }); return o }, names)
}

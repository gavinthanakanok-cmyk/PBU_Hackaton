// Helpers for the tilapia system-simulation review (circulatory + respiratory). Reuses the internal-review lib
// (Scene-only frame counting) but writes screenshots to qa/screenshots/tilapia-systems and output to systems/out.
import fs from 'node:fs'
import path from 'node:path'
export * from '../internal/lib.mjs'
import { QA } from '../internal/lib.mjs'
export const SHOTS2 = path.join(QA, 'screenshots', 'tilapia-systems')
export const OUT = path.join(QA, 'scripts', 'systems', 'out')
fs.mkdirSync(SHOTS2, { recursive: true }); fs.mkdirSync(OUT, { recursive: true })
export const BASE2 = process.env.QA_BASE || 'http://127.0.0.1:4392/'
export async function snap(page, name, opts = {}) { const p = path.join(SHOTS2, name + '.png'); await page.screenshot({ path: p, ...opts }); return p }
export function out(name, data) { fs.writeFileSync(path.join(OUT, name), typeof data === 'string' ? data : JSON.stringify(data, null, 2)) }
export async function mode(page, label) { await page.locator('.mode-tabs [role=radio]', { hasText: label }).click(); await page.waitForTimeout(900) }
export const sysMode = (page) => mode(page, 'ระบบร่างกาย')
export async function chooseSystem(page, nameTh) { await page.locator('.sys-picker [role=radio]', { hasText: nameTh }).first().click(); await page.waitForTimeout(900) }
/** Snapshot of the system-mode UI and 3D state. */
export async function simState(page) {
  return page.evaluate(() => {
    const Q = window.__QA; const s = Q.scene; const cam = Q.camera
    const meshes = []; s.traverse((o) => { if (o.isInstancedMesh) meshes.push({ count: o.count, ro: o.renderOrder, vis: o.visible }) })
    let mixer = null
    const txt = (sel) => document.querySelector(sel)?.textContent?.trim() ?? null
    return {
      title: txt('.ph__title'), eyebrow: txt('.ph__eyebrow'), progress: txt('.step-progress__label'),
      text: txt('.step-text'), chips: [...document.querySelectorAll('.chip--related')].map((e) => e.textContent),
      flows: [...document.querySelectorAll('.flow-item')].map((e) => e.textContent),
      legend: !!document.querySelector('.o2-legend'), legendWater: !!document.querySelector('.o2-legend__water'),
      inset: [...document.querySelectorAll('.cc-inset')].map((e) => e.className),
      inst: meshes, cam: cam.position.toArray().map((v) => +v.toFixed(3)),
      labels: [...document.querySelectorAll('.label-pos')].filter((e) => getComputedStyle(e).visibility === 'visible').map((e) => e.textContent),
    }
  })
}

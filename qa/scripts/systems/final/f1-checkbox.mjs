// Section 5 checkbox UI on desktop: one / two / none, auto layers, skin 25% and back, camera reset,
// step-reading selector, non-simulated systems, clear-all, learner-owned layers.
import { launch, openPage, BASE2, setSkinOpacity, setLayers, setCut } from './flib.mjs'
import { toggleSys, uiState, sysList, motion, fsnap, fout, openView, matsOf } from './flib.mjs'
const b = await launch()
const R = []; const log = (k, v) => { R.push({ k, v }); console.log(k, JSON.stringify(v)) }
const { page, logs } = await openPage(b, 'desktop', { url: BASE2 })
const cam0 = (await uiState(page)).cam
// A. learner's own view before checking: skin 60%, skeleton on
await setLayers(page, { skin: true, skeleton: true })
await setSkinOpacity(page, 0.6)
log('A.before', await uiState(page))
// B. one simulated system
await toggleSys(page, 'ระบบหมุนเวียนเลือด', 2600)
const s1 = await uiState(page); s1.motion = await motion(page); s1.list = (await sysList(page)).filter((x) => x.on).map((x) => x.th)
s1.mats = await matsOf(page, ['heart', 'atrium', 'ventricle', 'dorsal_aorta', 'stomach', 'swim_bladder', 'gill_l', 'body'])
log('B.circ', s1); await fsnap(page, 'f1-01-circ-checked')
// C. second simulated system: both run, picker shows
await toggleSys(page, 'ระบบหายใจ', 2600)
const s2 = await uiState(page); s2.motion = await motion(page)
log('C.circ+resp', s2); await fsnap(page, 'f1-02-circ-resp-checked')
// D. reading selector: switch to circulatory, step 3 via dot, then back to respiratory
await page.locator('.sys-picker [role=radio]', { hasText: 'ระบบหมุนเวียนเลือด' }).click(); await page.waitForTimeout(2200)
const d1 = await uiState(page); log('D.read-circ', d1)
await page.locator('.step-dot').nth(3).click(); await page.waitForTimeout(2600)
const d2 = await uiState(page); d2.motion = await motion(page); log('D.circ-s4', d2); await fsnap(page, 'f1-03-both-read-circ-s4')
await page.locator('.sys-picker [role=radio]', { hasText: 'ระบบหายใจ' }).click(); await page.waitForTimeout(2600)
const d3 = await uiState(page); log('D.read-resp', d3)
await page.locator('.step-dot').nth(4).click(); await page.waitForTimeout(2600)
const d4 = await uiState(page); log('D.resp-s5', d4); await fsnap(page, 'f1-04-both-read-resp-s5-inset')
// E. non-simulated system (digestive): only highlight
await toggleSys(page, 'ระบบย่อยอาหาร', 1800)
const e1 = await uiState(page); e1.mats = await matsOf(page, ['stomach', 'intestine', 'liver', 'swim_bladder', 'gonad_l', 'kidney']); log('E.+digestive', e1)
await fsnap(page, 'f1-05-three-systems')
// F. uncheck the one being read: read moves to the other sim
await toggleSys(page, 'ระบบหายใจ', 2200)
const f1 = await uiState(page); f1.motion = await motion(page); log('F.-resp', f1)
await toggleSys(page, 'ระบบหมุนเวียนเลือด', 2200)
const f2 = await uiState(page); f2.motion = await motion(page); f2.mats = await matsOf(page, ['stomach', 'intestine', 'liver', 'swim_bladder', 'heart', 'body']); log('F.digestive-only', f2)
await fsnap(page, 'f1-06-digestive-only')
// G. last uncheck: back to normal (skin 60%, skeleton still on, organ auto-layer off, camera back)
await toggleSys(page, 'ระบบย่อยอาหาร', 2500)
const g = await uiState(page); g.motion = await motion(page); g.mats = await matsOf(page, ['stomach', 'heart', 'body']); log('G.none', g); await fsnap(page, 'f1-07-none-restored')
// H. clear-all button: check two, learner switches muscle on while checked (takes it over), then clear
await toggleSys(page, 'ระบบหมุนเวียนเลือด', 2000); await toggleSys(page, 'ระบบหายใจ', 2000)
const h0 = await uiState(page); log('H.checked', h0)
await page.locator('.layer-btn--muscle').click(); await page.waitForTimeout(400)
await page.locator('.vp__clear').click(); await page.waitForTimeout(2500)
const h1 = await uiState(page); h1.list = (await sysList(page)).filter((x) => x.on).length; log('H.after-clear', h1); await fsnap(page, 'f1-08-after-clear-all')
// I. camera reset while systems checked, then skin change while checked and uncheck
await toggleSys(page, 'ระบบหมุนเวียนเลือด', 2600)
const i0 = (await uiState(page)).cam
await page.locator('.tool-btn[aria-label]').last().click(); await page.waitForTimeout(1500)
const i1 = await uiState(page); log('I.reset-while-checked', { stepCam: i0, afterReset: i1.cam, start: cam0, inst: i1.inst, title: i1.title })
await setSkinOpacity(page, 0.4)
await toggleSys(page, 'ระบบหมุนเวียนเลือด', 2200)
log('I.skin-changed-while-checked-then-uncheck', (await uiState(page)).skin)
// J. a skin value already below 25%
await setSkinOpacity(page, 0.1)
await toggleSys(page, 'ระบบหายใจ', 1800); const j0 = (await uiState(page)).skin
await toggleSys(page, 'ระบบหายใจ', 1800); log('J.skin-10-checked-unchecked', [j0, (await uiState(page)).skin])
// K. selected part while systems checked, then explore regressions: cut window
await toggleSys(page, 'ระบบหมุนเวียนเลือด', 2200)
await page.locator('.chip--related').first().click(); await page.waitForTimeout(1200)
const k = await uiState(page); log('K.select-chip', { title: k.title, inst: k.inst }); await fsnap(page, 'f1-09-chip-selected-part')
fout('f1-checkbox.json', { R, logs })
console.log('LOGS', JSON.stringify(logs))
await b.close()

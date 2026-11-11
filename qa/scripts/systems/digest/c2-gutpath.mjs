// Print blood_gut / blood_heart empties (TL ref coords: x from snout, y up, lat) and the body's ventral surface y below each.
import { launch, openPage, DBASE, dout, installGeoDev } from './dlib.mjs'
const b = await launch()
const { page } = await openPage(b, 'desktop', { url: DBASE })
await installGeoDev(page)
const R = await page.evaluate(() => {
  const G = window.__GEO; const ref = (p) => [+(0.5 - p.x).toFixed(4), +p.y.toFixed(4), +(-p.z).toFixed(4)]
  const names = [...G.meshes.keys()]
  const o = {}
  for (const id of ['blood_gut', 'blood_heart', 'blood_trunk']) o[id] = G.emptiesOf(id).map((p, i) => ({ i, p: ref(p), in: names.filter((n) => G.inside(n, p)) }))
  o.meshNames = names
  return o
})
dout('c2-gutpath.json', R)
for (const id of ['blood_gut', 'blood_heart']) { console.log(id); for (const e of R[id]) console.log(' ', e.i, JSON.stringify(e.p), e.in.join('+')) }
console.log('vessel-ish meshes', R.meshNames.filter((n) => /vein|aort|arter|heart|atri|ventr|sinus|bulb/.test(n)).join(','))
await b.close()

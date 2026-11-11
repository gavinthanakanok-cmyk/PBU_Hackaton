// Helpers for the digestive prototype QA (dev server, checkbox UI).
import path from 'node:path'
import fs from 'node:fs'
export * from '../final/flib.mjs'
import { QA } from '../final/flib.mjs'
export const DBASE = process.env.QA_BASE || 'http://localhost:5173/'
export const DSHOTS = path.join(QA, 'screenshots', 'tilapia-systems', 'digest', ...(process.env.QA_DSUB ? [process.env.QA_DSUB] : []))
export const DOUT = path.join(QA, 'scripts', 'systems', 'out', 'digest', ...(process.env.QA_DSUB ? [process.env.QA_DSUB] : []))
fs.mkdirSync(DSHOTS, { recursive: true }); fs.mkdirSync(DOUT, { recursive: true })
export async function dsnap(page, name, opts = {}) { const p = path.join(DSHOTS, name + '.png'); await page.screenshot({ path: p, ...opts }); return p }
export function dout(name, data) { fs.writeFileSync(path.join(DOUT, name), typeof data === 'string' ? data : JSON.stringify(data, null, 2)) }
/** Raycast-parity containment using three from the Vite dev deps. */
export async function installGeoDev(page) {
  await page.evaluate(async () => {
    const T = await import('/node_modules/.vite/deps/three.js')
    const Q = window.__QA; const V = Q.scene.position.constructor
    const meshes = new Map(); Q.scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !o.userData.__pickProxy && o.name && !meshes.has(o.name)) meshes.set(o.name, o) })
    const rc = new T.Raycaster(); const dirs = [new T.Vector3(1, 0, 0), new T.Vector3(0, 1, 0), new T.Vector3(0, 0, 1)]
    function inside(name, p) {
      const m = meshes.get(name); if (!m) return null
      const side = m.material.side; m.material.side = 2
      m.skeleton?.update(); m.computeBoundingBox?.(); m.computeBoundingSphere?.()
      let votes = 0
      for (const d of dirs) { rc.set(new T.Vector3(p.x, p.y, p.z), d); rc.near = 0; rc.far = 10; const hits = []; m.raycast(rc, hits); votes += hits.length % 2 }
      m.material.side = side
      return votes >= 2
    }
    function emptiesOf(id) {
      const arr = []; Q.scene.traverse((o) => { const mm = /^path_(.+)_(\d+)$/.exec(o.name); if (mm && mm[1] === id) arr.push([+mm[2], o]) })
      arr.sort((a, b) => a[0] - b[0]); return arr.map(([n, o]) => { o.updateWorldMatrix(true, false); return new V().setFromMatrixPosition(o.matrixWorld) })
    }
    window.__GEO = { V, meshes, inside, emptiesOf }
  })
}

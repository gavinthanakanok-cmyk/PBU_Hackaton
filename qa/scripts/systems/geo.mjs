// In-page geometry helpers (installed with installGeo): containment by ray parity against skinned meshes.
export async function installGeo(page) {
  await page.evaluate(async () => {
    const src = [...document.querySelectorAll('link[rel=modulepreload], script[type=module]')].map((e) => e.href || e.src).find((u) => /colors-|three-vendor/.test(u))
    const mod = await import(src)
    let RC = null
    for (const v of Object.values(mod)) if (typeof v === 'function' && v.prototype && typeof v.prototype.intersectObject === 'function' && typeof v.prototype.setFromCamera === 'function') RC = v
    if (!RC) throw new Error('Raycaster not found')
    const Q = window.__QA; const V = Q.scene.position.constructor
    const meshes = new Map(); Q.scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !o.userData.__pickProxy && o.name) meshes.set(o.name, o) })
    const rc = new RC(); const dirs = [new V(1, 0, 0), new V(0, 1, 0), new V(0, 0, 1)]
    const DS = 2
    function inside(name, p) {
      const m = meshes.get(name); if (!m) return null
      const side = m.material.side; m.material.side = DS
      m.computeBoundingBox?.(); m.computeBoundingSphere?.()
      m.skeleton?.update()
      const cast = meshes.get('body').constructor.prototype.raycast
      let votes = 0
      for (const d of dirs) { rc.set(p, d); rc.near = 0; rc.far = 10; const hits = []; cast.call(m, rc, hits); votes += hits.length % 2 }
      m.material.side = side
      return votes >= 2
    }
    function emptiesOf(id) {
      const arr = []; Q.scene.traverse((o) => { const mm = /^path_(.+)_(\d+)$/.exec(o.name); if (mm && mm[1] === id) arr.push([+mm[2], o]) })
      arr.sort((a, b) => a[0] - b[0]); return arr.map(([n, o]) => { o.updateWorldMatrix(true, false); return new V().setFromMatrixPosition(o.matrixWorld) })
    }
    window.__GEO = { V, RC, meshes, inside, emptiesOf, ref: (p) => [+(0.5 - p.x).toFixed(4), +p.y.toFixed(4), +(-p.z).toFixed(4)] }
  })
}

/** Capture the OrbitControls target (CameraRig lerps it during a preset move). Call, then trigger a step change. */
export async function hookTarget(page) {
  await page.evaluate(() => {
    const P = window.__QA.scene.position.constructor.prototype
    if (P.__qaHooked) return
    const orig = P.lerpVectors
    P.lerpVectors = function (a, b, t) { window.__QA.ctlTarget = this; return orig.call(this, a, b, t) }
    P.__qaHooked = true
  })
}
/** Look at `target` (glTF world) from direction `from` at distance `dist`. */
export async function look(page, target, from, dist) {
  await page.evaluate(([target, from, dist]) => {
    const Q = window.__QA; const V = Q.scene.position.constructor
    const t = Q.ctlTarget; if (!t) throw new Error('no controls target captured')
    t.set(...target); const d = new V(...from).normalize().multiplyScalar(dist)
    Q.camera.position.set(target[0] + d.x, target[1] + d.y, target[2] + d.z); Q.camera.lookAt(t)
  }, [target, from, dist])
  await new Promise((r) => setTimeout(r, 700))
}

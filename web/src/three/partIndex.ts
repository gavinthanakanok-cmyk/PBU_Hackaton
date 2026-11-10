import { Box3, Color, Mesh, MeshBasicMaterial, SphereGeometry, Vector3, type Material, type Object3D, type Texture } from 'three'
import type { PartContent } from '../content/types'
import type { HighlightKind } from './types'

/** Model object name -> content part id. `eye_l` / `eye_r` -> `eye`. */
export function basePartId(objectName: string): string {
  return objectName.replace(/_(l|r)$/, '')
}

/** Model object names a content part should map to (spec section 1). */
export function expectedObjectNames(part: PartContent): string[] {
  return part.paired ? [`${part.id}_l`, `${part.id}_r`] : [part.id]
}

/**
 * Where a label sits: one vertex of the part's largest mesh (the one nearest
 * the bounds centre). Read through getVertexPosition each frame, so it
 * follows skinning during animation.
 */
export interface PartAnchor {
  mesh: Mesh
  vertex: number
  /**
   * A few vertices spread over the part (the anchor vertex first). The label
   * moves to the first one the visibility pass sees, so a part that is only
   * partly hidden still gets its label on the visible bit.
   */
  candidates: number[]
}

export interface PartIndex {
  /** Part id -> named model objects (one, or two for paired parts). */
  objects: Map<string, Object3D[]>
  /** Part id -> every mesh under those objects (for highlighting). */
  meshes: Map<string, Mesh[]>
  anchors: Map<string, PartAnchor[]>
  /** Part id -> invisible enlarged pick spheres for very small parts. */
  proxies: Map<string, Mesh[]>
  /** uuid of named part object -> part id. */
  byObject: Map<string, string>
  /** Bounds of the model at load (world space). */
  bounds: Box3
  /** Part id -> its bounds at load (rest pose, world space). */
  boxes: Map<string, Box3>
  /**
   * Part id -> enclosed volume of its meshes at load (world units cubed). Unlike the
   * box volume this stays small for long thin parts such as vessels (label priority, QA S-6).
   */
  volumes: Map<string, number>
  /** Parts drawn see-through by the model itself (e.g. the buccal and opercular cavities). */
  translucent: Set<string>
}

const isMesh = (o: Object3D): o is Mesh => (o as Mesh).isMesh === true

/** Parts whose largest side is smaller than this get an invisible pick sphere (easier to tap). */
const SMALL_PART = 0.026
const PROXY_RADIUS = 0.017
const proxyGeometry = new SphereGeometry(PROXY_RADIUS, 10, 8)
const proxyMaterial = new MeshBasicMaterial({ visible: false })

const v = new Vector3()
const c = new Vector3()

/**
 * Walk the model and map named objects to content part ids.
 * Clones materials once so highlighting one part never tints another that
 * shared the same material.
 */
export function buildPartIndex(root: Object3D, parts: PartContent[]): PartIndex {
  const ids = new Set(parts.map((p) => p.id))
  const index: PartIndex = { objects: new Map(), meshes: new Map(), anchors: new Map(), proxies: new Map(), byObject: new Map(), bounds: new Box3(), boxes: new Map(), volumes: new Map(), translucent: new Set() }
  root.updateWorldMatrix(true, true)

  root.traverse((o) => {
    if ((o as { isBone?: boolean }).isBone || !o.name || o.userData.__pickProxy) return
    const id = ids.has(o.name) ? o.name : ids.has(basePartId(o.name)) ? basePartId(o.name) : null
    if (!id) return
    // Skip objects nested inside an already-mapped object of the same part.
    let p = o.parent
    while (p) {
      if (index.byObject.get(p.uuid) === id) return
      p = p.parent
    }
    index.byObject.set(o.uuid, id)
    if (!index.objects.has(id)) index.objects.set(id, [])
    index.objects.get(id)!.push(o)

    const meshes: Mesh[] = index.meshes.get(id) ?? []
    let biggest: Mesh | null = null
    o.traverse((m) => {
      if (!isMesh(m) || m.userData.__pickProxy) return
      if (!m.userData.__ownMaterial) {
        m.material = Array.isArray(m.material) ? m.material.map((x) => x.clone()) : m.material.clone()
        m.userData.__ownMaterial = true
      }
      meshes.push(m)
      index.volumes.set(id, (index.volumes.get(id) ?? 0) + meshVolume(m))
      const mats = Array.isArray(m.material) ? m.material : [m.material]
      // Read once, before the layer runtime fades anything (a cached scene can be indexed again).
      for (const x of mats) x.userData.__seeThrough ??= x.transparent && x.opacity < 0.95
      if (mats.some((x) => x.userData.__seeThrough)) index.translucent.add(id)
      if (!biggest || m.geometry.attributes.position.count > biggest.geometry.attributes.position.count) biggest = m
    })
    index.meshes.set(id, meshes)

    const box = new Box3().setFromObject(o)
    index.bounds.union(box)
    const partBox = index.boxes.get(id)
    if (partBox) partBox.union(box)
    else index.boxes.set(id, box.clone())
    const anchorMesh = biggest as Mesh | null
    if (anchorMesh) {
      // Vertex nearest the centre of the object's bounds (bind pose, world space), measured across
      // the box's two longest sides only: on a hollow shell like the body this lands mid-flank,
      // not on the snout tip (QA N-16).
      box.getCenter(c)
      const ext = box.getSize(v)
      const thin = ext.x <= ext.y && ext.x <= ext.z ? 'x' : ext.y <= ext.z ? 'y' : 'z'
      const n = anchorMesh.geometry.attributes.position.count
      let best = 0
      let bestD = Infinity
      for (let i = 0; i < n; i++) {
        anchorMesh.getVertexPosition(i, v)
        anchorMesh.localToWorld(v)
        v[thin] = c[thin]
        const d = v.distanceToSquared(c)
        if (d < bestD) {
          bestD = d
          best = i
        }
      }
      const anchors = index.anchors.get(id) ?? []
      anchors.push({ mesh: anchorMesh, vertex: best, candidates: spreadVertices(anchorMesh, best) })
      index.anchors.set(id, anchors)

      const size = box.getSize(v)
      if (Math.max(size.x, size.y, size.z) < SMALL_PART) {
        // Reuse the sphere if this (cached) scene was indexed before.
        let proxy = anchorMesh.children.find((ch) => ch.userData.__pickProxy) as Mesh | undefined
        if (!proxy) {
          proxy = new Mesh(proxyGeometry, proxyMaterial)
          proxy.userData.__pickProxy = true
          box.getCenter(c)
          proxy.position.copy(anchorMesh.worldToLocal(c))
          anchorMesh.add(proxy)
        }
        const list = index.proxies.get(id) ?? []
        list.push(proxy)
        index.proxies.set(id, list)
      }
    }
  })
  return index
}

const va = new Vector3()
const vb = new Vector3()
const vc = new Vector3()
/** Enclosed volume of a mesh in its rest pose (world space), by the divergence theorem; open meshes give an estimate. */
function meshVolume(mesh: Mesh): number {
  const g = mesh.geometry
  const n = g.attributes.position.count
  const pos = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    mesh.localToWorld(mesh.getVertexPosition(i, v))
    pos[i * 3] = v.x
    pos[i * 3 + 1] = v.y
    pos[i * 3 + 2] = v.z
  }
  const idx = g.index
  const tris = idx ? idx.count / 3 : n / 3
  let vol = 0
  for (let t = 0; t < tris; t++) {
    const a = idx ? idx.getX(t * 3) : t * 3
    const b = idx ? idx.getX(t * 3 + 1) : t * 3 + 1
    const cc = idx ? idx.getX(t * 3 + 2) : t * 3 + 2
    va.fromArray(pos, a * 3)
    vb.fromArray(pos, b * 3)
    vc.fromArray(pos, cc * 3)
    vol += va.dot(vb.cross(vc))
  }
  return Math.abs(vol) / 6
}

const CANDIDATES = 8
const SAMPLE = 320
/** Farthest-point sampling over a subsample of the mesh's vertices, starting at `first` (bind pose). */
function spreadVertices(mesh: Mesh, first: number): number[] {
  const n = mesh.geometry.attributes.position.count
  const step = Math.max(1, Math.floor(n / SAMPLE))
  const idx: number[] = []
  const pts: Vector3[] = []
  for (let i = 0; i < n; i += step) {
    idx.push(i)
    pts.push(mesh.localToWorld(mesh.getVertexPosition(i, new Vector3())))
  }
  const out = [first]
  const minD = pts.map((p) => p.distanceToSquared(mesh.localToWorld(mesh.getVertexPosition(first, v))))
  while (out.length < Math.min(CANDIDATES, idx.length)) {
    let bi = -1
    let bd = 0
    for (let k = 0; k < pts.length; k++)
      if (minD[k] > bd) {
        bd = minD[k]
        bi = k
      }
    if (bi < 0 || bd < 1e-8) break
    out.push(idx[bi])
    for (let k = 0; k < pts.length; k++) minD[k] = Math.min(minD[k], pts[k].distanceToSquared(pts[bi]))
  }
  return out
}

/** World position of an anchor right now (follows skinning). */
export function anchorWorld(a: PartAnchor, target: Vector3, vertex = a.vertex): Vector3 {
  a.mesh.getVertexPosition(vertex, target)
  return a.mesh.localToWorld(target)
}

/** From a raycast hit, walk up to the nearest object that is a part. */
export function resolvePart(index: PartIndex, hit: Object3D | null): string | null {
  let o: Object3D | null = hit
  while (o) {
    const id = index.byObject.get(o.uuid)
    if (id) return id
    o = o.parent
  }
  return null
}

/** Clear console warnings for anything that does not line up. */
export function reportMismatches(
  label: string,
  root: Object3D,
  index: PartIndex,
  parts: PartContent[],
  animationIds: string[],
  modelAnimationNames: string[],
) {
  const found = new Set<string>()
  for (const objs of index.objects.values()) for (const o of objs) found.add(o.name)

  const missing: string[] = []
  const missingLayers = new Map<string, number>()
  for (const p of parts)
    for (const name of expectedObjectNames(p))
      if (!found.has(name)) {
        missing.push(`${name} (part id "${p.id}", layer ${p.layer})`)
        missingLayers.set(p.layer, (missingLayers.get(p.layer) ?? 0) + 1)
      }
  if (missing.length)
    console.warn(
      `[${label}] ${missing.length} part object(s) missing from the model (by layer: ${[...missingLayers].map(([l, n]) => `${l} ${n}`).join(', ')}):\n  - ${missing.join('\n  - ')}`,
    )

  const unmapped = new Set<string>()
  root.traverse((o) => {
    if (!isMesh(o) || o.userData.__pickProxy) return
    let p: Object3D | null = o
    while (p && !index.byObject.has(p.uuid)) p = p.parent
    if (!p) unmapped.add(o.name || '(unnamed mesh)')
  })
  if (unmapped.size)
    console.warn(`[${label}] model mesh(es) with no matching content part id (not clickable):\n  - ${[...unmapped].join('\n  - ')}`)

  const missingAnims = animationIds.filter((a) => !modelAnimationNames.includes(a))
  if (missingAnims.length)
    console.warn(`[${label}] animation(s) in content but not in the model: ${missingAnims.join(', ')}. Model has: ${modelAnimationNames.join(', ') || '(none)'}`)
}

/**
 * Highlights glow in the part's own colour, nudged toward the highlight hue,
 * so a red gill stays red when selected (QA I-3). Textured parts glow through
 * their own texture (emissiveMap = map), so the glow keeps the texture's hue.
 */
const WHITE = new Color('#ffffff')
const HIGHLIGHT: Record<HighlightKind, { color: Color; mix: number; intensity: number }> = {
  selected: { color: new Color('#ffb02e'), mix: 0.4, intensity: 0.55 },
  hover: { color: new Color('#3cc6f0'), mix: 0.45, intensity: 0.35 },
  related: { color: new Color('#ffd23f'), mix: 0.5, intensity: 0.4 },
  system: { color: new Color('#5fe0c0'), mix: 0.35, intensity: 0.2 },
}

/**
 * Untextured parts glow mostly in their own colour too (QA S-5): vessels keep
 * their bright red / dark purple-red, so the oxygen colours stay readable.
 * The kind still shows through brightness (intensity) and a slight tint.
 */
const OWN_HUE = 0.35

type Emissive = Material & { emissive?: Color; emissiveIntensity?: number; color?: Color; map?: Texture | null; emissiveMap?: Texture | null }

/** Apply emissive tints. Parts not in `states` go back to their original look. */
export function applyHighlights(index: PartIndex, states: Map<string, HighlightKind>) {
  for (const [id, meshes] of index.meshes) {
    const kind = states.get(id)
    for (const mesh of meshes) {
      const mats = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) as Emissive[]
      for (const m of mats) {
        if (m.emissive) {
          if (!m.userData.__origEmissive) {
            m.userData.__origEmissive = m.emissive.clone()
            m.userData.__origIntensity = m.emissiveIntensity ?? 1
          }
          if (kind) {
            const h = HIGHLIGHT[kind]
            const textured = !!m.map
            if (textured) {
              // Glow with the texture's own colours, only lightly tinted (one-off shader recompile).
              if (m.emissiveMap === null || m.emissiveMap === undefined) {
                m.emissiveMap = m.map!
                m.needsUpdate = true
              }
              if (m.emissiveMap === m.map) m.emissive.copy(WHITE).lerp(h.color, h.mix * 0.35)
              else m.emissive.copy(h.color)
            } else if (m.color) m.emissive.copy(m.color).lerp(h.color, h.mix * OWN_HUE)
            else m.emissive.copy(h.color)
            m.emissiveIntensity = textured ? h.intensity * 0.8 : h.intensity
          } else {
            m.emissive.copy(m.userData.__origEmissive as Color)
            m.emissiveIntensity = m.userData.__origIntensity as number
          }
        } else if (m.color) {
          // Unlit materials: tint the base colour instead.
          if (!m.userData.__origColor) m.userData.__origColor = m.color.clone()
          m.color.copy(m.userData.__origColor as Color)
          if (kind) m.color.lerp(HIGHLIGHT[kind].color, 0.35)
        }
      }
    }
  }
}

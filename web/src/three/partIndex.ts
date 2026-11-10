import { Box3, Color, Vector3, type Material, type Mesh, type Object3D } from 'three'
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

export interface PartAnchor {
  object: Object3D
  /** Centre of the object's bounds, in the object's local space. */
  localCenter: Vector3
}

export interface PartIndex {
  /** Part id -> named model objects (one, or two for paired parts). */
  objects: Map<string, Object3D[]>
  /** Part id -> every mesh under those objects (for highlighting). */
  meshes: Map<string, Mesh[]>
  anchors: Map<string, PartAnchor[]>
  /** uuid of named part object -> part id. */
  byObject: Map<string, string>
}

const isMesh = (o: Object3D): o is Mesh => (o as Mesh).isMesh === true

/**
 * Walk the model and map named objects to content part ids.
 * Clones materials once so highlighting one part never tints another that
 * shared the same material.
 */
export function buildPartIndex(root: Object3D, parts: PartContent[]): PartIndex {
  const ids = new Set(parts.map((p) => p.id))
  const index: PartIndex = { objects: new Map(), meshes: new Map(), anchors: new Map(), byObject: new Map() }
  root.updateWorldMatrix(true, true)

  root.traverse((o) => {
    if ((o as { isBone?: boolean }).isBone || !o.name) return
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
    o.traverse((c) => {
      if (!isMesh(c)) return
      if (!c.userData.__ownMaterial) {
        c.material = Array.isArray(c.material) ? c.material.map((m) => m.clone()) : c.material.clone()
        c.userData.__ownMaterial = true
      }
      meshes.push(c)
    })
    index.meshes.set(id, meshes)

    const box = new Box3().setFromObject(o)
    const center = box.isEmpty() ? o.getWorldPosition(new Vector3()) : box.getCenter(new Vector3())
    const anchors = index.anchors.get(id) ?? []
    anchors.push({ object: o, localCenter: o.worldToLocal(center) })
    index.anchors.set(id, anchors)
  })
  return index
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
  for (const p of parts) for (const name of expectedObjectNames(p)) if (!found.has(name)) missing.push(`${name} (part id "${p.id}")`)
  if (missing.length)
    console.warn(`[${label}] ${missing.length} part object(s) missing from the model:\n  - ${missing.join('\n  - ')}`)

  const unmapped = new Set<string>()
  root.traverse((o) => {
    if (!isMesh(o)) return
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

const HIGHLIGHT: Record<HighlightKind, { color: Color; intensity: number }> = {
  selected: { color: new Color('#ff9a1f'), intensity: 0.75 },
  hover: { color: new Color('#3cc6f0'), intensity: 0.45 },
  related: { color: new Color('#ffd23f'), intensity: 0.55 },
  correct: { color: new Color('#22c55e'), intensity: 0.8 },
  wrong: { color: new Color('#ef4444'), intensity: 0.8 },
}

type Emissive = Material & { emissive?: Color; emissiveIntensity?: number; color?: Color }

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
            m.emissive.copy(HIGHLIGHT[kind].color)
            m.emissiveIntensity = HIGHLIGHT[kind].intensity
          } else {
            m.emissive.copy(m.userData.__origEmissive as Color)
            m.emissiveIntensity = m.userData.__origIntensity as number
          }
        } else if (m.color) {
          // Unlit materials: tint the base colour instead.
          if (!m.userData.__origColor) m.userData.__origColor = m.color.clone()
          m.color.copy(m.userData.__origColor as Color)
          if (kind) m.color.lerp(HIGHLIGHT[kind].color, 0.5)
        }
      }
    }
  }
}

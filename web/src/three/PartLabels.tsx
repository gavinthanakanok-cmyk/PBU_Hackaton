import { useFrame, useThree } from '@react-three/fiber'
import type { RefObject } from 'react'
import { Vector3 } from 'three'
import type { LayerId } from '../content/types'
import { SEE_THROUGH, type LayerRuntime } from './layers'
import { anchorWorld, type PartAnchor } from './partIndex'

export interface LabelItem {
  id: string
  text: string
  layer: LayerId
  anchors: PartAnchor[]
  emphasis: boolean
}

export type LabelElements = RefObject<Map<string, HTMLElement>>

/** Ellipsoid that stands in for the body wall when testing whether a label point is hidden behind it. */
export interface HullProxy {
  center: Vector3
  radii: Vector3
}

const tmp = new Vector3()
const best = new Vector3()
const ro = new Vector3()
const rd = new Vector3()
type Rect = { x: number; y: number; w: number; h: number }
const placed: Rect[] = []
const rects: Rect[] = []
const hit = (a: Rect) => {
  for (let i = 0; i < placed.length; i++) {
    const b = placed[i]
    if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) return true
  }
  return false
}
const texts = new WeakMap<HTMLElement, HTMLElement | null>()
const textOf = (el: HTMLElement) => {
  if (!texts.has(el)) texts.set(el, el.querySelector<HTMLElement>('.part-label__text'))
  return texts.get(el)!
}

/**
 * Does the segment camera -> point enter the hull ellipsoid before reaching
 * the point? (point and camera in world space; analytic, no allocation)
 */
/** Is the point inside the hull ellipsoid? */
function insideHull(hull: HullProxy, point: Vector3): boolean {
  ro.subVectors(point, hull.center).divide(hull.radii)
  return ro.lengthSq() < 1
}

const probe = { mesh: null as unknown as PartAnchor['mesh'], vertex: 0 }
/** Does any anchor's outermost vertex reach outside the hull? */
function reachesSurface(anchors: PartAnchor[], hull: HullProxy): boolean {
  for (const a of anchors) {
    probe.mesh = a.mesh
    probe.vertex = a.probe ?? a.vertex
    if (!insideHull(hull, anchorWorld(probe, rd))) return true
  }
  return false
}

function behindHull(hull: HullProxy, cam: Vector3, point: Vector3): boolean {
  // Work in the ellipsoid's unit-sphere space.
  ro.subVectors(cam, hull.center).divide(hull.radii)
  rd.subVectors(point, hull.center).divide(hull.radii).sub(ro)
  const a = rd.dot(rd)
  const b = 2 * ro.dot(rd)
  const c = ro.dot(ro) - 1
  const disc = b * b - 4 * a * c
  if (disc <= 0) return false
  const t = (-b - Math.sqrt(disc)) / (2 * a)
  return t > 0 && t < 0.97
}

const MAX_NUDGES = 2

/**
 * Plain-DOM name labels (rendered by Stage outside the canvas). This
 * component lives inside the canvas and moves them every frame. Anchors are
 * skinned vertices, so labels follow animation. A label is hidden when its
 * part is faded, cut away, covered by a solid outer layer, behind the body,
 * or when it would overlap a label placed before it (items are ordered by
 * priority). For paired parts the label follows the side nearest the camera.
 */
export function LabelProjector({
  items,
  elements,
  runtime,
  hull,
}: {
  items: LabelItem[]
  elements: LabelElements
  runtime: LayerRuntime | null
  hull: HullProxy | null
}) {
  const size = useThree((s) => s.size)
  useFrame(({ camera }) => {
    const els = elements.current
    if (!els) return
    placed.length = 0
    // Fewer labels on narrow screens; items are already in priority order (selected, inner layers first).
    const maxLabels = size.width < 600 ? 7 : 14
    const hullOn = !!hull && !!runtime && runtime.wallSolid()
    for (let k = 0; k < items.length; k++) {
      const item = items[k]
      const el = els.get(item.id)
      if (!el) continue
      let show = !runtime || runtime.factorOf(item.id) >= SEE_THROUGH
      let bestD = Infinity
      if (show) {
        for (const a of item.anchors) {
          anchorWorld(a, tmp)
          if (runtime?.pointClipped(item.id, tmp)) continue
          const d = tmp.distanceToSquared(camera.position)
          if (d < bestD) {
            bestD = d
            best.copy(tmp)
          }
        }
        if (bestD === Infinity) show = false
        else if (hullOn) {
          // Inside the body and under a solid wall layer, or behind the body: not visible.
          if (item.layer !== 'skin' && runtime!.isCovered(item.layer) && !reachesSurface(item.anchors, hull!)) show = false
          else if (behindHull(hull!, camera.position, best)) show = false
        }
      }
      if (show) {
        best.project(camera)
        if (best.z > 1 || best.z < -1) show = false
      }
      if (!show) {
        el.style.visibility = 'hidden'
        continue
      }
      const x = ((best.x + 1) / 2) * size.width
      const y = ((1 - best.y) / 2) * size.height
      const text = textOf(el)
      const w = text ? text.offsetWidth : 0
      const h = text ? text.offsetHeight : 0
      const rect = (rects[k] ??= { x: 0, y: 0, w: 0, h: 0 })
      rect.x = x - w / 2
      rect.y = y - 7 - h
      rect.w = w
      rect.h = h
      let off = 0
      while (hit(rect) && off < MAX_NUDGES * (h + 2)) {
        off += h + 2
        rect.y -= h + 2
      }
      if (!item.emphasis && (hit(rect) || placed.length >= maxLabels)) {
        el.style.visibility = 'hidden'
        continue
      }
      placed.push(rect)
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`
      el.style.visibility = 'visible'
      if (text) text.style.transform = off ? `translateY(${-off}px)` : ''
    }
  })
  return null
}

export function LabelLayer({ items, elements }: { items: LabelItem[]; elements: LabelElements }) {
  return (
    <div className="label-layer" aria-hidden="true">
      {items.map((item) => (
        <div
          key={item.id}
          className="label-pos"
          ref={(el) => {
            if (el) elements.current.set(item.id, el)
            else elements.current.delete(item.id)
          }}
        >
          <div className={item.emphasis ? 'part-label part-label--active' : 'part-label'}>
            <span className="part-label__dot" />
            <span className="part-label__text">{item.text}</span>
          </div>
        </div>
      ))}
    </div>
  )
}

import { useFrame, useThree } from '@react-three/fiber'
import type { RefObject } from 'react'
import { Vector3 } from 'three'
import type { PartAnchor } from './partIndex'

export interface LabelItem {
  id: string
  text: string
  anchors: PartAnchor[]
  emphasis: boolean
}

export type LabelElements = RefObject<Map<string, HTMLElement>>

const tmp = new Vector3()
const best = new Vector3()
type Rect = { x: number; y: number; w: number; h: number }
const placed: Rect[] = []
const hit = (a: Rect) => placed.some((b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h)

/**
 * Plain-DOM name labels (rendered by Stage outside the canvas). This
 * component lives inside the canvas and moves them every frame. For paired
 * parts the label follows the side nearest the camera.
 */
export function LabelProjector({ items, elements }: { items: LabelItem[]; elements: LabelElements }) {
  const size = useThree((s) => s.size)
  useFrame(({ camera }) => {
    const els = elements.current
    if (!els) return
    placed.length = 0
    for (const item of items) {
      const el = els.get(item.id)
      if (!el) continue
      let bestD = Infinity
      for (const a of item.anchors) {
        tmp.copy(a.localCenter)
        a.object.localToWorld(tmp)
        const d = tmp.distanceToSquared(camera.position)
        if (d < bestD) {
          bestD = d
          best.copy(tmp)
        }
      }
      best.project(camera)
      if (best.z > 1 || best.z < -1) {
        el.style.visibility = 'hidden'
        continue
      }
      const x = ((best.x + 1) / 2) * size.width
      const y = ((1 - best.y) / 2) * size.height
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`
      el.style.visibility = 'visible'
      // Nudge the text (not the dot) upward until it no longer overlaps an earlier label.
      const text = el.querySelector<HTMLElement>('.part-label__text')
      if (!text) continue
      const w = text.offsetWidth
      const h = text.offsetHeight
      const rect = { x: x - w / 2, y: y - 7 - h, w, h }
      let off = 0
      while (hit(rect) && off < 4 * (h + 2)) {
        off += h + 2
        rect.y -= h + 2
      }
      placed.push(rect)
      text.style.transform = off ? `translateY(${-off}px)` : ''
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

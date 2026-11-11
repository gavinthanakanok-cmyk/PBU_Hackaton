import { useFrame } from '@react-three/fiber'
import { useEffect, useRef, type RefObject } from 'react'
import { Vector3 } from 'three'
import type { LayerId } from '../content/types'
import { restWorld, SEE_THROUGH, type LayerRuntime } from './layers'
import { anchorWorld, type PartAnchor } from './partIndex'
import type { VisibilityPass } from './visibility'

export interface LabelItem {
  id: string
  text: string
  layer: LayerId
  anchors: PartAnchor[]
  emphasis: boolean
  /** Highlighted (e.g. the current step's parts): placed before the rest and never pushed back as "covered". */
  boost?: boolean
}

export type LabelElements = RefObject<Map<string, HTMLElement>>

/** Overlays drawn over the stage that labels must stay clear of (QA N-7). */
const AVOID_SELECTOR = '.stage-tools, .playback, .dev-badges, .view-panel, .gesture-hint, .o2-legend'
/** Visibility pass: regular refresh, and the soonest re-run after the view changed. */
const PASS_INTERVAL = 400
const PASS_MIN_GAP = 90
const MAX_NUDGES = 2
/** Highlighted labels (the step's parts) may climb further to find room (QA S-6). */
const MAX_NUDGES_BOOST = 5
const DOT = 10

type Rect = { x: number; y: number; w: number; h: number }
const overlaps = (a: Rect, list: Rect[]) => {
  for (let i = 0; i < list.length; i++) {
    const b = list[i]
    if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) return true
  }
  return false
}

const tmp = new Vector3()
const restTmp = new Vector3()
/** Is this vertex of the part removed by the cut (QA C-3: no label on a cut-away half)? */
const cutAway = (runtime: LayerRuntime | null, id: string, a: PartAnchor, vertex: number) =>
  !!runtime && runtime.isClipped(id) && runtime.pointClipped(id, restWorld(a.mesh, vertex, restTmp))
const placedText: Rect[] = []
const placedDots: Rect[] = []
const rects: Rect[] = []
const dots: Rect[] = []
const leaders: Rect[] = []

interface Parts {
  text: HTMLElement | null
  leader: HTMLElement | null
  label: HTMLElement | null
  off: number
  occluded: boolean
}
const partsOf = new WeakMap<HTMLElement, Parts>()
const domOf = (el: HTMLElement) => {
  let p = partsOf.get(el)
  if (!p) {
    p = {
      text: el.querySelector<HTMLElement>('.part-label__text'),
      leader: el.querySelector<HTMLElement>('.part-label__leader'),
      label: el.querySelector<HTMLElement>('.part-label'),
      off: 0,
      occluded: false,
    }
    partsOf.set(el, p)
  }
  return p
}

/** Which vertex a label follows, chosen by the last visibility pass. */
interface Seen {
  anchor: number
  cand: number
  visible: boolean
}

/**
 * Plain-DOM name labels (rendered by Stage outside the canvas). This
 * component lives inside the canvas and moves them every frame. Anchors are
 * skinned vertices, so labels follow animation.
 *
 * A label shows only when its part is actually visible from the camera: a
 * throttled ID render (VisibilityPass) tells which of a few vertices spread
 * over the part own a pixel, and the label follows the first visible one. The
 * selected part keeps its label even when hidden, drawn as "inside".
 * Labels are placed in priority order (selected, highlighted, parts in
 * exposed layers by size, then parts in covered layers), never over another label's text or dot nor
 * over the stage toolbars; a label nudged up gets a leader line to its dot.
 */
export function LabelProjector({
  items,
  elements,
  runtime,
  pass,
}: {
  items: LabelItem[]
  elements: LabelElements
  runtime: LayerRuntime | null
  pass: VisibilityPass | null
}) {
  const seen = useRef(new Map<string, Seen>())
  const st = useRef({ last: -1e9, version: -1, items: null as LabelItem[] | null, have: false, snap: new Float32Array(0), snapN: 0, avoid: [] as Rect[], avoidAt: -1e9 })

  useEffect(() => {
    // New model or new pass: forget what was seen.
    seen.current.clear()
    st.current.have = false
    st.current.version = -1
  }, [pass])

  useFrame(({ gl, camera, size }) => {
    const els = elements.current
    if (!els) return
    const s = st.current
    const now = performance.now()
    const usePass = !!pass && !!runtime && !pass.broken

    // ---- 1. visibility pass (throttled, skipped when nothing moved) ----
    if (usePass && items.length && !pass.busy) {
      const changed = runtime.version !== s.version || items !== s.items
      if ((changed && now - s.last > PASS_MIN_GAP) || now - s.last > PASS_INTERVAL) {
        // Project every candidate now; the async pixels are matched against these positions.
        let n = 0
        for (const item of items) for (const a of item.anchors) n += a.candidates.length
        if (s.snap.length < n * 2) s.snap = new Float32Array(n * 2)
        const snap = s.snap
        let k = 0
        let moved = changed || !s.have || n !== s.snapN
        for (const item of items)
          for (const a of item.anchors)
            for (const c of a.candidates) {
              anchorWorld(a, tmp, c).project(camera)
              if (!moved && (Math.abs(snap[k] - tmp.x) > 1e-3 || Math.abs(snap[k + 1] - tmp.y) > 1e-3)) moved = true
              snap[k++] = tmp.x
              snap[k++] = tmp.y
            }
        s.snapN = n
        s.last = now
        if (moved) {
          s.version = runtime.version
          s.items = items
          const snapItems = items
          const pos = snap.slice(0, n * 2)
          pass.run(gl, camera, size.width, size.height).then((buf) => {
            // Results are matched to the items they were projected for, so a pass that finishes
            // after the list changed still counts (the first pass after load is not thrown away, QA N-18a).
            if (!buf) return
            let q = 0
            for (const item of snapItems) {
              const prev = seen.current.get(item.id)
              let found: Seen | null = null
              const base: number[] = []
              for (const a of item.anchors) {
                base.push(q)
                q += a.candidates.length * 2
              }
              // Keep the vertex we already follow if it is still visible (no jumping labels).
              if (prev?.visible && prev.anchor < item.anchors.length) {
                const p = base[prev.anchor] + prev.cand * 2
                if (pass.sees(buf, item.id, pos[p], pos[p + 1])) found = prev
              }
              for (let ai = 0; !found && ai < item.anchors.length; ai++)
                for (let ci = 0; ci < item.anchors[ai].candidates.length; ci++) {
                  const p = base[ai] + ci * 2
                  if (pass.sees(buf, item.id, pos[p], pos[p + 1])) {
                    found = { anchor: ai, cand: ci, visible: true }
                    break
                  }
                }
              seen.current.set(item.id, found ?? { anchor: 0, cand: 0, visible: false })
            }
            s.have = true
          })
        }
      }
    }

    // ---- 2. overlays to keep clear of (refreshed twice a second) ----
    if (now - s.avoidAt > 500) {
      s.avoidAt = now
      s.avoid.length = 0
      const host = gl.domElement.getBoundingClientRect()
      const stage = gl.domElement.closest('.stage') ?? document
      stage.querySelectorAll<HTMLElement>(AVOID_SELECTOR).forEach((e) => {
        const r = e.getBoundingClientRect()
        if (r.width && r.height) s.avoid.push({ x: r.left - host.left - 4, y: r.top - host.top - 4, w: r.width + 8, h: r.height + 8 })
      })
    }

    // ---- 3. place labels ----
    placedText.length = 0
    placedDots.length = 0
    for (let k = 0; k < s.avoid.length; k++) placedText.push(s.avoid[k])
    const maxLabels = size.width < 600 ? 7 : 14
    let count = 0
    // Pass 0: selected + parts in exposed layers; pass 1: parts in layers under a solid wall.
    for (let round = 0; round < 2; round++)
      for (let k = 0; k < items.length; k++) {
        const item = items[k]
        const covered = !item.emphasis && !item.boost && !!runtime && item.layer !== 'skin' && runtime.isCovered(item.layer)
        if ((round === 1) !== covered) continue
        const el = els.get(item.id)
        if (!el) continue
        const dom = domOf(el)
        let show = !runtime || runtime.factorOf(item.id) >= SEE_THROUGH
        let occluded = false
        let a: PartAnchor | undefined
        let c = 0
        if (show) {
          const v = seen.current.get(item.id)
          if (usePass && (!s.have || !v?.visible)) {
            // The selected part and the step's parts keep their label when hidden (e.g. gills under the
            // operculum, a see-through cavity), drawn as "inside" (QA S-6).
            if (item.emphasis || item.boost) occluded = true
            else show = false
          }
          if (show) {
            a = item.anchors[0]
            c = a?.vertex ?? 0
            if (usePass && v?.visible && item.anchors[v.anchor]) {
              a = item.anchors[v.anchor]
              c = a.candidates[v.cand] ?? a.vertex
            } else if (item.anchors.length > 1 || (a && cutAway(runtime, item.id, a, c))) {
              // Hidden selected part (or no pass): the side nearest the camera, among the points the
              // cut has not removed (in half-cut mode the near half is gone, QA C-3).
              let bestD = Infinity
              for (const b of item.anchors)
                for (let ci = -1; ci < b.candidates.length; ci++) {
                  // -1: the anchor vertex itself, which stands for its half; the spread ones only when it is cut away.
                  const cand = ci < 0 ? b.vertex : b.candidates[ci]
                  if (ci >= 0 && cand === b.vertex) continue
                  if (cutAway(runtime, item.id, b, cand)) continue
                  const d = anchorWorld(b, tmp, cand).distanceToSquared(camera.position)
                  if (d < bestD) {
                    bestD = d
                    a = b
                    c = cand
                  }
                  if (ci < 0) break
                }
            }
            if (!a) show = false
            else {
              anchorWorld(a, tmp, c).project(camera)
              if (tmp.z > 1 || tmp.z < -1) show = false
            }
          }
        }
        if (!show || (!item.emphasis && !item.boost && count >= maxLabels)) {
          el.style.visibility = 'hidden'
          continue
        }
        let x = ((tmp.x + 1) / 2) * size.width
        let y = ((1 - tmp.y) / 2) * size.height
        const w = dom.text ? dom.text.offsetWidth : 0
        const h = dom.text ? dom.text.offsetHeight : 0
        const dot = (dots[k] ??= { x: 0, y: 0, w: DOT, h: DOT })
        const rect = (rects[k] ??= { x: 0, y: 0, w: 0, h: 0 })
        // The leader runs from the top of the dot up to the text; it must not cross other labels' text.
        const lead = (leaders[k] ??= { x: 0, y: 0, w: 2, h: 0 })
        const nudges = item.boost || item.emphasis ? MAX_NUDGES_BOOST : MAX_NUDGES
        /**
         * Lays the label out for a dot at (px, py): straight above, then (step parts only) slid sideways so
         * the dot sits under one end of the text, then nudged up with a leader, and last (step parts only)
         * below the dot with a leader down. Returns how far the text moved up from its usual place
         * (negative: down), or null when it does not fit.
         */
        const slide = item.boost || item.emphasis ? Math.max(0, w / 2 - 12) : 0
        const shifts = slide ? [0, -slide, slide] : [0]
        const home = (py: number) => py - 7 - h
        let sideX = 0
        const tryAt = (px: number, py: number): number | null => {
          sideX = 0
          dot.x = px - DOT / 2
          dot.y = py - DOT / 2
          rect.w = w
          rect.h = h
          lead.x = px - 1
          if (overlaps(dot, placedText)) return null
          const free = (o: number) => {
            if (overlaps(rect, placedText) || overlaps(rect, placedDots) || rect.y < 0 || rect.y + h > size.height) return false
            if (!o) return true
            if (o > 0) {
              lead.y = rect.y + h
              lead.h = py - DOT / 2 - lead.y
            } else {
              lead.y = py + DOT / 2
              lead.h = rect.y - lead.y
            }
            return !overlaps(lead, placedText)
          }
          for (let o = 0; o <= nudges * (h + 4); o += h + 4) {
            rect.y = home(py) - o
            for (const dx of shifts) {
              rect.x = Math.min(Math.max(px - w / 2 + dx, 2), size.width - w - 2)
              if (free(o)) return o
            }
          }
          if (!slide) return null
          for (let o = 0; o <= nudges * (h + 4); o += h + 4) {
            rect.y = py + DOT / 2 + 6 + o
            for (const dx of shifts) {
              rect.x = Math.min(Math.max(px - w / 2 + dx, 2), size.width - w - 2)
              if (free(home(py) - rect.y)) return home(py) - rect.y
            }
          }
          // Last resort for a step's part (small parts squeezed next to bigger ones, e.g. the bile duct
          // beside the gallbladder, QA D-7): text level with the dot, to its right or left.
          rect.y = py - h / 2
          for (const side of [1, -1]) {
            rect.x = side > 0 ? px + DOT / 2 + 4 : px - DOT / 2 - 4 - w
            if (rect.x < 2 || rect.x + w > size.width - 2) continue
            if (free(0)) {
              sideX = side
              return home(py) - rect.y
            }
          }
          return null
        }
        let off = tryAt(x, y)
        // A step's part with no room at its first point: try its other spread vertices (QA S-6).
        if (off === null && item.boost && !item.emphasis && a) {
          search: for (const b of item.anchors)
            for (const cand of b.candidates) {
              if ((b === a && cand === c) || cutAway(runtime, item.id, b, cand)) continue
              anchorWorld(b, tmp, cand).project(camera)
              if (tmp.z > 1 || tmp.z < -1) continue
              const px = ((tmp.x + 1) / 2) * size.width
              const py = ((1 - tmp.y) / 2) * size.height
              const o = tryAt(px, py)
              if (o === null) continue
              x = px
              y = py
              off = o
              // Only the first point is known to be in sight.
              if (usePass) occluded = true
              break search
            }
        }
        if (off === null) {
          if (!item.emphasis) {
            el.style.visibility = 'hidden'
            continue
          }
          off = home(y) - rect.y
        }
        placedText.push(rect)
        placedDots.push(dot)
        if (off && !sideX) placedDots.push(lead)
        count++
        el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`
        el.style.visibility = 'visible'
        const shiftX = rect.x - (x - w / 2)
        if (dom.text) dom.text.style.transform = off || shiftX ? `translate(${shiftX.toFixed(1)}px, ${-off}px)` : ''
        // Text beside the dot: no leader.
        const leadOff = sideX ? 0 : off
        if (dom.off !== leadOff) {
          dom.off = leadOff
          const off = leadOff
          if (dom.leader) {
            // Up: from the dot to the text above. Down (off < 0): from the dot to the text below.
            dom.leader.style.height = off > 0 ? `${off + 3}px` : off < 0 ? `${Math.max(0, -off - h - 11)}px` : '0'
            dom.leader.classList.toggle('part-label__leader--down', off < 0)
            dom.leader.hidden = !off
          }
        }
        if (dom.occluded !== occluded) {
          dom.occluded = occluded
          dom.label?.classList.toggle('part-label--inside', occluded)
        }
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
            <span className="part-label__leader" hidden />
            <span className="part-label__text">{item.text}</span>
          </div>
        </div>
      ))}
    </div>
  )
}

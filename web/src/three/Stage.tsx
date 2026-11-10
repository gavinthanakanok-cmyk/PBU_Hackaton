import { ContactShadows, OrbitControls } from '@react-three/drei'
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { Component, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import { Box3, MathUtils, Vector3, type Intersection, type Object3D, type PerspectiveCamera } from 'three'
import type { LessonContent } from '../content/types'
import { useAssetExists } from '../hooks/useAssetExists'
import { th } from '../i18n/th'
import type { LessonDef } from '../registry'
import GltfModel from './GltfModel'
import { LAYER_RENDER_ORDER, LayerRuntime, SEE_THROUGH, type ViewParams } from './layers'
import { applyHighlights, buildPartIndex, reportMismatches, resolvePart, type PartIndex } from './partIndex'
import { LabelLayer, LabelProjector, type HullProxy, type LabelItem } from './PartLabels'
import type { HighlightKind, ModelComponentProps, ModelKind, ModelPose } from './types'

export interface ModelInfo {
  kind: ModelKind
  animationNames: string[]
  /** Content part ids that exist in the model, in content order. */
  partIds: string[]
}

export interface StageProps {
  lesson: LessonDef
  content: LessonContent
  activeAnimation: string | null
  speed: number
  paused: boolean
  pose: ModelPose | null
  highlights: Map<string, HighlightKind>
  /** Part ids that may get a floating name label (the projector still hides covered / overlapping ones). */
  labelIds: ReadonlySet<string>
  emphasisId: string | null
  hoverEnabled: boolean
  /** Layers, skin opacity, system filter, cutaway. */
  view: ViewParams
  /** Zoom-based skin fade is active (an internal layer is on and the learner did not switch it off). */
  zoomFade: boolean
  onHoverPart: (id: string | null) => void
  onPartTap: (id: string) => void
  onModelInfo: (info: ModelInfo) => void
  resetSignal: number
  /** Pixels on the right / bottom covered by an overlay panel; the model is framed in the free area. */
  inset?: { right: number; bottom: number }
  children?: ReactNode
}

const MIN_DISTANCE = 0.45

const NO_INSET = { right: 0, bottom: 0 }

/** Keeps the whole model in view for the current aspect ratio, in the area not covered by overlay panels. */
function CameraRig({ lesson, resetSignal, fitRef, inset }: { lesson: LessonDef; resetSignal: number; fitRef: RefObject<number>; inset: { right: number; bottom: number } }) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const size = useThree((s) => s.size)
  const controls = useThree((s) => s.controls) as unknown as { target: Vector3; update: () => void } | null
  const last = useRef({ aspect: 0, reset: -1 })
  const inR = Math.min(inset.right, size.width * 0.45)
  const inB = Math.min(inset.bottom, size.height * 0.5)

  // Shift the projection centre into the free area (no camera move): the virtual image is
  // inR px wider and inB px taller, and we render its right / top part.
  useEffect(() => {
    if (inR > 0 || inB > 0) camera.setViewOffset(size.width + inR, size.height + inB, inR, inB, size.width, size.height)
    else camera.clearViewOffset()
    camera.aspect = (size.width + inR) / Math.max(1, size.height + inB)
    camera.updateProjectionMatrix()
  }, [camera, inR, inB, size.width, size.height])

  useEffect(() => {
    const freeW = Math.max(1, size.width - inR)
    const freeH = Math.max(1, size.height - inB)
    const fullH = size.height + inB
    const aspect = freeW / freeH
    const reset = last.current.reset !== resetSignal
    const resized = Math.abs(aspect - last.current.aspect) / Math.max(aspect, 0.01) > 0.08
    if (!reset && !resized) return
    last.current = { aspect, reset: resetSignal }
    const t = Math.tan(MathUtils.degToRad(camera.fov / 2))
    const { halfWidth, halfHeight, from } = lesson.view
    // Visible half-size at distance d over the free area: d*t*freeH/fullH tall, d*t*freeW/fullH wide.
    const dist = Math.max((halfHeight * fullH) / (t * freeH), (halfWidth * fullH) / (t * freeW)) + 0.15
    fitRef.current = dist
    // On reset look from the lesson's default side; on resize keep the learner's angle, refit the zoom.
    const dir = reset || camera.position.lengthSq() === 0 ? new Vector3(...from) : camera.position.clone().sub(controls?.target ?? new Vector3())
    camera.position.copy(dir.normalize().multiplyScalar(dist))
    camera.lookAt(0, 0, 0)
    if (controls) {
      controls.target.set(0, 0, 0)
      controls.update()
    }
  }, [camera, controls, size.width, size.height, resetSignal, lesson, fitRef, inR, inB])
  return null
}

/**
 * Per-frame view work: zoom-based skin fade and the camera-facing cut side.
 * Both are cheap no-ops when nothing changed.
 */
function ViewDriver({ runtime, zoomFade, fitRef }: { runtime: LayerRuntime | null; zoomFade: boolean; fitRef: RefObject<number> }) {
  const controls = useThree((s) => s.controls) as unknown as { target: Vector3 } | null
  useFrame(({ camera }) => {
    if (!runtime) return
    runtime.updateCut(camera.position)
    let f = 1
    if (zoomFade) {
      const fit = fitRef.current
      const d = controls ? camera.position.distanceTo(controls.target) : camera.position.length()
      const start = fit * 0.92
      const end = Math.max(MIN_DISTANCE, fit * 0.42)
      const t = MathUtils.clamp((start - d) / Math.max(1e-3, start - end), 0, 1)
      f = 1 - 0.88 * t * t * (3 - 2 * t)
    }
    runtime.setZoomFactor(f)
  })
  return null
}

class ModelErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode; url: string; onError: () => void }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: unknown) {
    console.error(`[model] failed to load ${this.props.url}${this.props.fallback ? '; falling back to the placeholder.' : '.'}`, error)
    if (!this.props.fallback) this.props.onError()
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

/** DEV only: ?model=placeholder forces the primitive stand-in model (e.g. to test internal layers). */
const FORCE_PLACEHOLDER = import.meta.env.DEV && new URLSearchParams(window.location.search).get('model') === 'placeholder'

/** Chooses the real model when it exists, otherwise (dev only) the lesson's placeholder. */
function LessonModel({
  lesson,
  onReady,
  onError,
  ...rest
}: Omit<ModelComponentProps, 'onReady'> & { lesson: LessonDef; onReady: (root: Object3D, names: string[], kind: ModelKind) => void; onError: () => void }) {
  const status = useAssetExists(lesson.modelUrl)
  const Placeholder = lesson.DevPlaceholder
  const placeholder = Placeholder ? (
    <Suspense fallback={null}>
      <Placeholder {...rest} onReady={(r, n) => onReady(r, n, 'placeholder')} />
    </Suspense>
  ) : null

  useEffect(() => {
    if (FORCE_PLACEHOLDER) console.warn('[model] ?model=placeholder: USING DEV PLACEHOLDER model.')
    else if (status === 'no') {
      console.warn(`[model] ${lesson.modelUrl} not found. ${Placeholder ? 'USING DEV PLACEHOLDER model.' : 'No placeholder registered; nothing to show.'}`)
      if (!Placeholder) onError()
    }
  }, [status, lesson.modelUrl, Placeholder, onError])

  if (FORCE_PLACEHOLDER && placeholder) return placeholder
  if (status === 'checking') return null
  if (status === 'no') return placeholder
  return (
    <ModelErrorBoundary url={lesson.modelUrl} fallback={placeholder} onError={onError}>
      <Suspense fallback={null}>
        <GltfModel url={lesson.modelUrl} {...rest} onReady={(r, n) => onReady(r, n, 'glb')} />
      </Suspense>
    </ModelErrorBoundary>
  )
}

/** The body hull for label occlusion: the largest skin-layer part, shrunk a little. */
function hullFrom(index: PartIndex, content: LessonContent): HullProxy | null {
  let bestVol = 0
  let hull: HullProxy | null = null
  const box = new Box3()
  const size = new Vector3()
  for (const p of content.parts) {
    if (p.layer !== 'skin') continue
    for (const o of index.objects.get(p.id) ?? []) {
      box.setFromObject(o).getSize(size)
      const vol = size.x * size.y * size.z
      if (vol > bestVol) {
        bestVol = vol
        hull = { center: box.getCenter(new Vector3()), radii: size.clone().multiplyScalar(0.425) }
      }
    }
  }
  if (!hull) return null
  // For inner-layer parts, find the vertex farthest out relative to the hull: a part whose
  // outermost point is still inside the hull (an organ) is hidden by a solid body wall,
  // one that reaches the surface (eye) is not.
  const v = new Vector3()
  for (const p of content.parts) {
    if (p.layer === 'skin') continue
    for (const a of index.anchors.get(p.id) ?? []) {
      const n = a.mesh.geometry.attributes.position.count
      let best = a.vertex
      let bestR = -1
      for (let i = 0; i < n; i++) {
        a.mesh.getVertexPosition(i, v)
        a.mesh.localToWorld(v).sub(hull.center).divide(hull.radii)
        const r = v.lengthSq()
        if (r > bestR) {
          bestR = r
          best = i
        }
      }
      a.probe = best
    }
  }
  return hull
}

const isShown = (o: Object3D | null) => {
  for (; o; o = o.parent) if (!o.visible) return false
  return true
}

export default function Stage(props: StageProps) {
  const { lesson, content, highlights, labelIds, emphasisId, hoverEnabled, onHoverPart, onPartTap, onModelInfo, view } = props
  const [model, setModel] = useState<{ index: PartIndex; runtime: LayerRuntime; hull: HullProxy | null } | null>(null)
  const [modelKey, setModelKey] = useState(0)
  const [failed, setFailed] = useState(false)
  const [focusIdx, setFocusIdx] = useState<number | null>(null)
  const [announce, setAnnounce] = useState('')
  const tooltipRef = useRef<HTMLDivElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const hoverRef = useRef<string | null>(null)
  const labelEls = useRef(new Map<string, HTMLElement>())
  const fitRef = useRef(1.5)
  const index = model?.index ?? null
  const runtime = model?.runtime ?? null

  const partName = useCallback((id: string) => content.parts.find((p) => p.id === id), [content])

  const handleReady = useCallback(
    (root: Object3D, animationNames: string[], kind: ModelKind) => {
      const idx = buildPartIndex(root, content.parts)
      const label = `${lesson.key} ${kind === 'glb' ? lesson.modelUrl : 'dev placeholder'}`
      reportMismatches(label, root, idx, content.parts, content.animations.map((a) => a.id), animationNames)
      const rt = new LayerRuntime(idx, content.parts, lesson.lateral)
      setModel({ index: idx, runtime: rt, hull: hullFrom(idx, content) })
      setModelKey((k) => k + 1)
      onModelInfo({ kind, animationNames, partIds: content.parts.map((p) => p.id).filter((id) => idx.objects.has(id)) })
    },
    [content, lesson, onModelInfo],
  )
  const onModelError = useCallback(() => setFailed(true), [])

  useEffect(() => {
    runtime?.setParams(view)
  }, [runtime, view])

  useEffect(() => {
    if (index) applyHighlights(index, highlights)
  }, [index, highlights, modelKey])

  const orderedIds = useMemo(
    () =>
      index
        ? content.parts
            .filter((p) => index.objects.has(p.id) && view.visible[p.layer] && !(view.systemMembers && !view.systemMembers.has(p.id)))
            .map((p) => p.id)
        : [],
    [index, content, view],
  )

  const labelItems: LabelItem[] = useMemo(() => {
    if (!index) return []
    const order = new Map(content.parts.map((p, i) => [p.id, i]))
    return content.parts
      .filter((p) => labelIds.has(p.id) && index.anchors.has(p.id) && view.visible[p.layer])
      .map((p) => ({ id: p.id, text: p.name_th, layer: p.layer, anchors: index.anchors.get(p.id)!, emphasis: p.id === emphasisId }))
      .sort(
        (a, b) =>
          Number(b.emphasis) - Number(a.emphasis) || LAYER_RENDER_ORDER[a.layer] - LAYER_RENDER_ORDER[b.layer] || order.get(a.id)! - order.get(b.id)!,
      )
  }, [index, content, labelIds, emphasisId, view.visible])

  /** First hit that is shown, solid enough, and not cut away: clicks pass through hidden or faded layers. */
  const pick = (hits: Intersection[]): string | null => {
    if (!index || !runtime) return null
    for (const h of hits) {
      if (!isShown(h.object)) continue
      const id = resolvePart(index, h.object)
      if (!id) continue
      if (runtime.factorOf(id) < SEE_THROUGH) continue
      if (runtime.pointClipped(id, h.point)) continue
      return id
    }
    return null
  }

  const showTooltip = (text: string | null, x = 0, y = 0) => {
    const el = tooltipRef.current
    if (!el) return
    if (!text) {
      el.hidden = true
      return
    }
    el.hidden = false
    el.textContent = text
    el.style.transform = `translate(${Math.round(x + 14)}px, ${Math.round(y + 16)}px)`
  }

  const setHover = (id: string | null) => {
    if (hoverRef.current === id) return
    hoverRef.current = id
    onHoverPart(id)
  }

  const onPointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (!index || !hoverEnabled || e.pointerType !== 'mouse') return
    e.stopPropagation()
    const id = pick(e.intersections)
    setHover(id)
    const rect = wrapRef.current?.getBoundingClientRect()
    const p = id ? partName(id) : null
    if (p && rect) showTooltip(`${p.name_th} · ${p.name_en}`, e.nativeEvent.clientX - rect.left, e.nativeEvent.clientY - rect.top)
    else showTooltip(null)
    document.body.style.cursor = id ? 'pointer' : ''
  }

  const onPointerOut = () => {
    setHover(null)
    showTooltip(null)
    document.body.style.cursor = ''
  }

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    // R3F calls this once per intersection; handle the whole list on the first call.
    e.stopPropagation()
    if (!index || e.delta > 8) return // a drag to rotate, not a tap
    const id = pick(e.intersections)
    if (id) onPartTap(id)
  }

  // Keyboard: arrows move a focus ring through the parts, Enter picks it.
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!orderedIds.length) return
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault()
      const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1
      const cur = focusIdx !== null && focusIdx < orderedIds.length ? focusIdx : null
      const next = cur === null ? (step > 0 ? 0 : orderedIds.length - 1) : (cur + step + orderedIds.length) % orderedIds.length
      setFocusIdx(next)
      const id = orderedIds[next]
      setHover(id)
      const p = partName(id)
      setAnnounce(p ? `${p.name_th} (${p.name_en})` : '')
    } else if ((e.key === 'Enter' || e.key === ' ') && focusIdx !== null && orderedIds[focusIdx]) {
      e.preventDefault()
      onPartTap(orderedIds[focusIdx])
    } else if (e.key === 'Escape') {
      setFocusIdx(null)
      setHover(null)
      setAnnounce('')
    }
  }

  useEffect(() => () => void (document.body.style.cursor = ''), [])

  return (
    <div
      ref={wrapRef}
      className="stage"
      tabIndex={0}
      role="application"
      aria-label={th.stage.canvasLabel}
      aria-describedby="stage-announce"
      onKeyDown={onKeyDown}
      onBlur={() => {
        if (focusIdx !== null) {
          setFocusIdx(null)
          setHover(null)
          setAnnounce('')
        }
      }}
    >
      <Canvas
        dpr={[1, 1.75]}
        camera={{ fov: 35, near: 0.01, far: 50, position: [0.3, 0.2, -2] }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.localClippingEnabled = true
        }}
        onPointerMissed={() => showTooltip(null)}
      >
        <hemisphereLight args={['#ffffff', '#6fa9bd', 1.6]} />
        <directionalLight position={[1.2, 2.2, -1.6]} intensity={1.8} />
        <directionalLight position={[-1.5, 0.6, 1.8]} intensity={0.7} />
        <OrbitControls makeDefault enablePan={false} enableDamping minDistance={MIN_DISTANCE} maxDistance={5} />
        <CameraRig lesson={lesson} resetSignal={props.resetSignal} fitRef={fitRef} inset={props.inset ?? NO_INSET} />
        <ViewDriver runtime={runtime} zoomFade={props.zoomFade} fitRef={fitRef} />
        <group onPointerMove={onPointerMove} onPointerOut={onPointerOut} onClick={onClick}>
          <LessonModel
            key={lesson.key}
            lesson={lesson}
            activeAnimation={props.activeAnimation}
            speed={props.speed}
            paused={props.paused}
            pose={props.pose}
            onReady={handleReady}
            onError={onModelError}
          />
        </group>
        {index && <ContactShadows key={modelKey} position={[0, -0.32, 0]} opacity={0.28} scale={1.8} blur={2.6} far={0.8} frames={1} />}
        <LabelProjector items={labelItems} elements={labelEls} runtime={runtime} hull={model?.hull ?? null} />
      </Canvas>
      <LabelLayer items={labelItems} elements={labelEls} />
      {!index && (
        <div className="stage-loading" role="status">
          {failed ? th.stage.loadFailed : th.stage.loading}
        </div>
      )}
      <div ref={tooltipRef} className="hover-tip" hidden aria-hidden="true" />
      <div id="stage-announce" className={announce ? 'kbd-focus' : 'visually-hidden'} aria-live="polite">
        {announce}
      </div>
      {props.children}
    </div>
  )
}

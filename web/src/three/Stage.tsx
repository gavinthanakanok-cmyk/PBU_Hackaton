import { ContactShadows, OrbitControls } from '@react-three/drei'
import { Canvas, useThree, type ThreeEvent } from '@react-three/fiber'
import { Component, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { MathUtils, Vector3, type Object3D, type PerspectiveCamera } from 'three'
import type { LessonContent } from '../content/types'
import { useAssetExists } from '../hooks/useAssetExists'
import { th } from '../i18n/th'
import type { LessonDef } from '../registry'
import GltfModel from './GltfModel'
import { applyHighlights, buildPartIndex, reportMismatches, resolvePart, type PartIndex } from './partIndex'
import { LabelLayer, LabelProjector, type LabelItem } from './PartLabels'
import type { HighlightKind, ModelComponentProps, ModelKind } from './types'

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
  focusPart: string | null
  showHiddenParts: boolean
  highlights: Map<string, HighlightKind>
  /** Part ids that get a floating name label. */
  labelIds: ReadonlySet<string>
  emphasisId: string | null
  /** Show part names on hover / keyboard focus (off during the quiz). */
  revealNames: boolean
  hoverEnabled: boolean
  onHoverPart: (id: string | null) => void
  onPartTap: (id: string) => void
  onModelInfo: (info: ModelInfo) => void
  resetSignal: number
  children?: ReactNode
}

/** Keeps the whole model in view for the current aspect ratio. */
function CameraRig({ lesson, resetSignal }: { lesson: LessonDef; resetSignal: number }) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const size = useThree((s) => s.size)
  const controls = useThree((s) => s.controls) as unknown as { target: Vector3; update: () => void } | null
  const last = useRef({ aspect: 0, reset: -1 })

  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height)
    const reset = last.current.reset !== resetSignal
    const resized = Math.abs(aspect - last.current.aspect) / Math.max(aspect, 0.01) > 0.08
    if (!reset && !resized) return
    last.current = { aspect, reset: resetSignal }
    const t = Math.tan(MathUtils.degToRad(camera.fov / 2))
    const { halfWidth, halfHeight, from } = lesson.view
    const dist = Math.max(halfHeight / t, halfWidth / (t * aspect)) + 0.15
    // On reset look from the lesson's default side; on resize keep the learner's angle, refit the zoom.
    const dir = reset || camera.position.lengthSq() === 0 ? new Vector3(...from) : camera.position.clone().sub(controls?.target ?? new Vector3())
    camera.position.copy(dir.normalize().multiplyScalar(dist))
    camera.lookAt(0, 0, 0)
    if (controls) {
      controls.target.set(0, 0, 0)
      controls.update()
    }
  }, [camera, controls, size.width, size.height, resetSignal, lesson])
  return null
}

class ModelErrorBoundary extends Component<{ fallback: ReactNode; children: ReactNode; url: string }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: unknown) {
    console.error(`[model] failed to load ${this.props.url}; falling back to the placeholder.`, error)
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}


/** Chooses the real .glb when it exists, otherwise the lesson's dev placeholder. */
function LessonModel({ lesson, onReady, ...rest }: Omit<ModelComponentProps, 'onReady'> & { lesson: LessonDef; onReady: (root: Object3D, names: string[], kind: ModelKind) => void }) {
  const status = useAssetExists(lesson.modelUrl)
  const Placeholder = lesson.DevPlaceholder
  const placeholder = Placeholder ? <Placeholder {...rest} onReady={(r, n) => onReady(r, n, 'placeholder')} /> : null

  useEffect(() => {
    if (status === 'no') {
      console.warn(
        `[model] ${lesson.modelUrl} not found. ${Placeholder ? 'USING DEV PLACEHOLDER model.' : 'No placeholder registered; nothing to show.'}`,
      )
    }
  }, [status, lesson.modelUrl, Placeholder])

  if (status === 'checking') return null
  if (status === 'no') return placeholder
  return (
    <ModelErrorBoundary url={lesson.modelUrl} fallback={placeholder}>
      <Suspense fallback={null}>
        <GltfModel url={lesson.modelUrl} {...rest} onReady={(r, n) => onReady(r, n, 'glb')} />
      </Suspense>
    </ModelErrorBoundary>
  )
}

export default function Stage(props: StageProps) {
  const { lesson, content, highlights, labelIds, emphasisId, revealNames, hoverEnabled, onHoverPart, onPartTap, onModelInfo } = props
  const [index, setIndex] = useState<PartIndex | null>(null)
  const [modelKey, setModelKey] = useState(0)
  const [focusIdx, setFocusIdx] = useState<number | null>(null)
  const [announce, setAnnounce] = useState('')
  const tooltipRef = useRef<HTMLDivElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const hoverRef = useRef<string | null>(null)
  const labelEls = useRef(new Map<string, HTMLElement>())

  const partName = useCallback((id: string) => content.parts.find((p) => p.id === id), [content])

  const handleReady = useCallback(
    (root: Object3D, animationNames: string[], kind: ModelKind) => {
      const idx = buildPartIndex(root, content.parts)
      const label = `${lesson.key} ${kind === 'glb' ? lesson.modelUrl : 'dev placeholder'}`
      reportMismatches(label, root, idx, content.parts, content.animations.map((a) => a.id), animationNames)
      setIndex(idx)
      setModelKey((k) => k + 1)
      onModelInfo({ kind, animationNames, partIds: content.parts.map((p) => p.id).filter((id) => idx.objects.has(id)) })
    },
    [content, lesson, onModelInfo],
  )

  useEffect(() => {
    if (index) applyHighlights(index, highlights)
  }, [index, highlights, modelKey])

  const orderedIds = useMemo(() => (index ? content.parts.map((p) => p.id).filter((id) => index.objects.has(id)) : []), [index, content])

  const labelItems: LabelItem[] = useMemo(() => {
    if (!index) return []
    return content.parts
      .filter((p) => labelIds.has(p.id) && index.anchors.has(p.id))
      .map((p) => ({ id: p.id, text: p.name_th, anchors: index.anchors.get(p.id)!, emphasis: p.id === emphasisId }))
  }, [index, content, labelIds, emphasisId])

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
    const id = resolvePart(index, e.object)
    setHover(id)
    const rect = wrapRef.current?.getBoundingClientRect()
    const p = id ? partName(id) : null
    if (p && rect && revealNames) showTooltip(`${p.name_th} · ${p.name_en}`, e.nativeEvent.clientX - rect.left, e.nativeEvent.clientY - rect.top)
    else showTooltip(null)
    document.body.style.cursor = id ? 'pointer' : ''
  }

  const onPointerOut = () => {
    setHover(null)
    showTooltip(null)
    document.body.style.cursor = ''
  }

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (!index || e.delta > 8) return // a drag to rotate, not a tap
    const id = resolvePart(index, e.object)
    if (!id) return
    e.stopPropagation()
    onPartTap(id)
  }

  // Keyboard: arrows move a focus ring through the parts, Enter picks it.
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!orderedIds.length) return
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault()
      const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1
      const next = focusIdx === null ? (step > 0 ? 0 : orderedIds.length - 1) : (focusIdx + step + orderedIds.length) % orderedIds.length
      setFocusIdx(next)
      const id = orderedIds[next]
      setHover(id)
      const p = partName(id)
      setAnnounce(revealNames && p ? `${p.name_th} (${p.name_en})` : th.stage.partOf(next + 1, orderedIds.length))
    } else if ((e.key === 'Enter' || e.key === ' ') && focusIdx !== null) {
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
        onPointerMissed={() => showTooltip(null)}
      >
        <hemisphereLight args={['#ffffff', '#6fa9bd', 1.6]} />
        <directionalLight position={[1.2, 2.2, -1.6]} intensity={1.8} />
        <directionalLight position={[-1.5, 0.6, 1.8]} intensity={0.7} />
        <OrbitControls makeDefault enablePan={false} enableDamping minDistance={0.45} maxDistance={5} />
        <CameraRig lesson={lesson} resetSignal={props.resetSignal} />
        <group onPointerMove={onPointerMove} onPointerOut={onPointerOut} onClick={onClick}>
          <LessonModel
            key={lesson.key}
            lesson={lesson}
            activeAnimation={props.activeAnimation}
            speed={props.speed}
            paused={props.paused}
            focusPart={props.focusPart}
            showHiddenParts={props.showHiddenParts}
            onReady={handleReady}
          />
        </group>
        {index && <ContactShadows key={modelKey} position={[0, -0.32, 0]} opacity={0.28} scale={1.8} blur={2.6} far={0.8} frames={1} />}
        <LabelProjector items={labelItems} elements={labelEls} />
      </Canvas>
      <LabelLayer items={labelItems} elements={labelEls} />
      {!index && (
        <div className="stage-loading" role="status">
          {th.stage.loading}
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

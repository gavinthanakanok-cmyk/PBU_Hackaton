import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { LoadedContent } from './content/load'
import { LAYER_IDS, type LayerId, type Level } from './content/types'
import { MOBILE_QUERY, HOVER_QUERY, useMediaQuery } from './hooks/useMediaQuery'
import { th } from './i18n/th'
import type { LessonDef } from './registry'
import { useStepPlayer } from './systems/useStepPlayer'
import type { CutMode, ViewParams } from './three/layers'
import Stage, { type CameraRequest, type ModelInfo, type SceneContext } from './three/Stage'
import type { HighlightKind } from './three/types'
import { animatePanel } from './ui/AnimatePanel'
import O2Legend from './ui/O2Legend'
import { systemsPanel } from './ui/SystemsPanel'
import { explorePanel } from './ui/ExplorePanel'
import Segmented from './ui/Segmented'
import Sheet from './ui/Sheet'
import StageOverlay, { Playback } from './ui/StageOverlay'
import ViewPanel, { type LayerAvailability } from './ui/ViewPanel'

type Mode = 'explore' | 'animate' | 'systems'

// System-mode 3D code and the inset load on demand (QA N-17: smaller first bundle).
const SystemSim = lazy(() => import('./systems/SystemSim'))
const CountercurrentInset = lazy(() => import('./ui/CountercurrentInset'))

/** Skin opacity while a system simulation is on (spec section 5: about 25 %). */
const SIM_SKIN_OPACITY = 0.25
const NO_IDS: readonly string[] = []

/** View settings the simulation mode changes on entry and puts back on exit. */
interface ViewSnapshot {
  layersOn: Record<LayerId, boolean>
  skinOpacity: number
  zoomFadeOn: boolean
  cut: CutMode
  system: string | null
  viewOpen: boolean
}

/** Spec section 5: only skin and fins are on at first. */
const DEFAULT_LAYERS: Record<LayerId, boolean> = { skin: true, muscle: false, skeleton: false, organ: false }
const INTERNAL: LayerId[] = ['muscle', 'skeleton', 'organ']

/** One animal: all its content files in a single view with layers, cutaways and a system filter. */
export default function LessonView({ lesson, loaded, level }: { lesson: LessonDef; loaded: LoadedContent; level: Level }) {
  const { content } = loaded
  const mobile = useMediaQuery(MOBILE_QUERY)
  const canHover = useMediaQuery(HOVER_QUERY)

  const [mode, setMode] = useState<Mode>('explore')
  const [selected, setSelected] = useState<string | null>(null)
  const [hover, setHover] = useState<string | null>(null)
  const [labelsOn, setLabelsOn] = useState(() => !window.matchMedia(MOBILE_QUERY).matches)
  const [activeAnim, setActiveAnim] = useState<string | null>(null)
  const [speed, setSpeed] = useState(1)
  const [paused, setPaused] = useState(false)
  const [modelInfo, setModelInfo] = useState<ModelInfo | null>(null)
  const [resetSignal, setResetSignal] = useState(0)
  const [sheetOpen, setSheetOpen] = useState(false)

  // ----- layers and view -----
  const [layersOn, setLayersOn] = useState(DEFAULT_LAYERS)
  const [skinOpacity, setSkinOpacity] = useState(1)
  const [zoomFadeOn, setZoomFadeOn] = useState(true)
  const [cut, setCut] = useState<CutMode>('none')
  const [system, setSystemState] = useState<string | null>(null)
  const [viewOpen, setViewOpen] = useState(() => !window.matchMedia(MOBILE_QUERY).matches)
  const [panelH, setPanelH] = useState(0)

  // ----- system simulation -----
  const sim = lesson.simulation
  const sims = loaded.sims
  const [simId, setSimId] = useState<string | null>(() => sims[0]?.system.id ?? null)
  const activeSim = sims.find((x) => x.system.id === simId) ?? null
  const player = useStepPlayer(activeSim?.steps ?? [], level, speed)
  const step = mode === 'systems' ? player.step : null
  const snapshot = useRef<ViewSnapshot | null>(null)
  const [camKey, setCamKey] = useState(0)

  const availableAnimations = useMemo(
    () => new Set(content.animations.map((a) => a.id).filter((id) => modelInfo?.animationNames.includes(id))),
    [content, modelInfo],
  )
  const modelPartIds = useMemo(() => (modelInfo ? new Set(modelInfo.partIds) : null), [modelInfo])
  const partById = useMemo(() => new Map(content.parts.map((p) => [p.id, p])), [content])

  /** A layer can be switched on when content has parts for it and (once loaded) the model has at least one of them. */
  const availability = useMemo(() => {
    const out = {} as Record<LayerId, LayerAvailability>
    for (const id of LAYER_IDS) {
      const parts = content.parts.filter((p) => p.layer === id)
      if (!parts.length) out[id] = { available: false, reason: 'noContent' }
      else if (modelPartIds && !parts.some((p) => modelPartIds.has(p.id))) out[id] = { available: false, reason: 'notInModel' }
      else out[id] = { available: true, reason: null }
    }
    return out
  }, [content, modelPartIds])

  const warned = useRef(false)
  useEffect(() => {
    if (!modelPartIds || warned.current) return
    warned.current = true
    const off = LAYER_IDS.filter((id) => !availability[id].available)
    if (off.length)
      console.warn(
        `[layers ${lesson.key}] layer(s) switched off in the UI: ${off.map((id) => `${id} (${availability[id].reason === 'notInModel' ? 'no objects in the model' : 'no content parts'})`).join(', ')}`,
      )
  }, [modelPartIds, availability, lesson.key])

  const visible = useMemo(() => {
    const v = {} as Record<LayerId, boolean>
    for (const id of LAYER_IDS) v[id] = layersOn[id] && availability[id].available
    return v
  }, [layersOn, availability])
  const internalOn = INTERNAL.some((id) => visible[id])

  const showLayers = useCallback((ids: LayerId[]) => {
    setLayersOn((cur) => (ids.every((id) => cur[id]) ? cur : { ...cur, ...Object.fromEntries(ids.map((id) => [id, true])) }))
  }, [])

  /** Systems with at least one part that can be shown. */
  const systems = useMemo(
    () =>
      content.systems_info.filter((s) =>
        content.parts.some((p) => p.systems.includes(s.id) && availability[p.layer].available && (!modelPartIds || modelPartIds.has(p.id))),
      ),
    [content, availability, modelPartIds],
  )
  const filterMembers = useMemo(() => (system ? new Set(content.parts.filter((p) => p.systems.includes(system)).map((p) => p.id)) : null), [content, system])
  /** Simulation: the parts that belong to the system (others are ghosted, except what the step points at). */
  const membersOf = useCallback(
    (id: string | null) => (sims.some((x) => x.system.id === id) ? new Set(content.parts.filter((p) => p.systems.includes(id!)).map((p) => p.id)) : null),
    [sims, content],
  )
  const simMembers = useMemo(() => membersOf(simId), [membersOf, simId])
  const systemMembers = mode === 'systems' ? simMembers : filterMembers

  /** Choosing a system also switches on the layers that hold its parts. */
  const setSystem = useCallback(
    (id: string | null) => {
      setSystemState(id)
      if (id) showLayers([...new Set(content.parts.filter((p) => p.systems.includes(id) && availability[p.layer].available).map((p) => p.layer))])
    },
    [content, availability, showLayers],
  )

  const stepHighlight = step?.highlight ?? NO_IDS
  const liftIds = useMemo(() => (stepHighlight.length ? new Set(stepHighlight) : null), [stepHighlight])
  const contextIds = useMemo(() => {
    const out = stepHighlight.filter((id) => !simMembers?.has(id))
    return out.length ? new Set(out) : null
  }, [stepHighlight, simMembers])
  const view: ViewParams = useMemo(
    () => ({ visible, skinOpacity, systemMembers, cut, liftIds, contextIds }),
    [visible, skinOpacity, systemMembers, cut, liftIds, contextIds],
  )

  // A step may point at parts in a layer that is off (e.g. muscles that receive blood): switch it on.
  useEffect(() => {
    if (!stepHighlight.length) return
    const ls = new Set<LayerId>()
    for (const id of stepHighlight) {
      const p = partById.get(id)
      if (p && availability[p.layer].available && (!modelPartIds || modelPartIds.has(id))) ls.add(p.layer)
    }
    if (ls.size) showLayers([...ls])
  }, [stepHighlight, partById, availability, modelPartIds, showLayers])

  /** Layers that hold a simulated system's parts, plus the (ghosted) skin. */
  const simLayers = useCallback(
    (members: ReadonlySet<string> | null) => {
      const on: Record<LayerId, boolean> = { skin: true, muscle: false, skeleton: false, organ: false }
      for (const id of members ?? []) {
        const p = partById.get(id)
        if (p && availability[p.layer].available) on[p.layer] = true
      }
      return on
    },
    [partById, availability],
  )

  /** Select a part; if its layer is off, switch the layer on so the part can be seen. */
  const pickPart = useCallback(
    (id: string | null) => {
      setSelected(id)
      const p = id ? partById.get(id) : null
      if (p && availability[p.layer].available) showLayers([p.layer])
    },
    [partById, availability, showLayers],
  )

  const firstAvailable = content.animations.find((a) => availableAnimations.has(a.id))?.id ?? null

  /** Entering the simulation saves the view and sets it up; leaving restores it. */
  const enterSystems = () => {
    snapshot.current = { layersOn, skinOpacity, zoomFadeOn, cut, system, viewOpen }
    // The layers panel would cover the fish; the step sets the layers anyway.
    setViewOpen(false)
    setLayersOn(simLayers(simMembers))
    setSkinOpacity(SIM_SKIN_OPACITY)
    setZoomFadeOn(false)
    setCut('none')
    setSystemState(null)
    setSelected(null)
    setSheetOpen(false)
    setCamKey((k) => k + 1)
  }
  const leaveSystems = () => {
    const s = snapshot.current
    snapshot.current = null
    if (!s) return
    setLayersOn(s.layersOn)
    setSkinOpacity(s.skinOpacity)
    setZoomFadeOn(s.zoomFadeOn)
    setCut(s.cut)
    setSystemState(s.system)
    setViewOpen(s.viewOpen)
    setResetSignal((n) => n + 1)
  }
  const chooseSim = (id: string) => {
    if (id === simId || !sims.some((x) => x.system.id === id)) return
    setSimId(id)
    player.reset()
    setLayersOn(simLayers(membersOf(id)))
    setSelected(null)
    setCamKey((k) => k + 1)
  }

  const changeMode = (m: Mode) => {
    if (m === mode) return
    if (m === 'systems') enterSystems()
    else if (mode === 'systems') leaveSystems()
    setMode(m)
    if (m === 'animate') {
      if (!activeAnim || !availableAnimations.has(activeAnim)) setActiveAnim(firstAvailable)
      setPaused(false)
      setSheetOpen(false)
    }
    if (m === 'explore') setSheetOpen(selected !== null)
  }

  const onPartTap = useCallback(
    (id: string) => {
      setSelected(id)
      if (mode === 'explore') setSheetOpen(true)
    },
    [mode],
  )

  const selectFromList = (id: string | null) => {
    pickPart(id)
    if (id) setSheetOpen(true)
  }

  const showAnimation = (animId: string) => {
    if (mode === 'systems') leaveSystems()
    setActiveAnim(animId)
    setPaused(false)
    setMode('animate')
    setSheetOpen(false)
  }

  const openPart = (id: string) => {
    if (mode === 'systems') leaveSystems()
    pickPart(id)
    setMode('explore')
    setSheetOpen(true)
  }

  const onModelInfo = useCallback((info: ModelInfo) => setModelInfo(info), [])
  const closeView = useCallback(() => setViewOpen(false), [])

  // ----- what the 3D stage shows -----
  const animParts = useMemo(
    () => (mode === 'animate' && activeAnim ? (content.animations.find((a) => a.id === activeAnim)?.parts ?? []) : []),
    [mode, activeAnim, content],
  )

  const highlights = useMemo(() => {
    const m = new Map<string, HighlightKind>()
    if (systemMembers) for (const id of systemMembers) m.set(id, 'system')
    for (const id of animParts) m.set(id, 'related')
    for (const id of stepHighlight) m.set(id, 'related')
    if (hover && hover !== selected) m.set(hover, 'hover')
    if (selected) m.set(selected, 'selected')
    return m
  }, [systemMembers, animParts, stepHighlight, hover, selected])

  const labelIds = useMemo(() => {
    const s = new Set<string>()
    if (mode === 'systems') {
      if (labelsOn) for (const id of stepHighlight) s.add(id)
    } else if (labelsOn) {
      for (const p of content.parts) if (visible[p.layer] && (!systemMembers || systemMembers.has(p.id))) s.add(p.id)
    } else {
      for (const id of animParts) s.add(id)
    }
    if (selected) s.add(selected)
    return s
  }, [mode, labelsOn, stepHighlight, content, visible, systemMembers, animParts, selected])

  // ----- simulation: actions, camera, scene -----
  const modelAnims = modelInfo?.animationNames
  const overlay = sim?.overlayAnimations ?? NO_IDS
  const stepFlows = useMemo(
    () => (step && activeSim ? step.flows.map((id) => activeSim.flows.find((f) => f.id === id)).filter((f) => !!f) : []),
    [step, activeSim],
  )
  const hasWater = stepFlows.some((f) => f.kind === 'water')
  // Base action: the step's first non-overlay action the model has; water needs the breathing pump.
  const simBase = step
    ? (step.animations.find((a) => !overlay.includes(a) && (!modelAnims || modelAnims.includes(a))) ?? (hasWater ? (sim?.breathe?.action ?? 'breathe') : null))
    : null
  const simExtras = useMemo(() => (step ? step.animations.filter((a) => overlay.includes(a)) : NO_IDS), [step, overlay])
  const heartOn = !!sim?.heart && simExtras.includes(sim.heart.action)

  useEffect(() => {
    if (!step || !modelAnims) return
    const missing = step.animations.filter((a) => !modelAnims.includes(a) && a !== sim?.heart?.action)
    if (missing.length) console.warn(`[systems] step "${step.id}" asks for action(s) the model does not have: ${missing.join(', ')}`)
  }, [step, modelAnims, sim])

  const camPreset = step?.camera && sim ? sim.cameraPresets[step.camera] : null
  const stepKey = `${simId}:${step?.id}:${camKey}`
  // A new step (or re-entering) replays the move even when the preset is the same.
  const cameraRequest: CameraRequest | null = useMemo(() => (camPreset ? { preset: camPreset, key: camKey } : null), [camPreset, stepKey, camKey])

  const pathIds = useMemo(() => [...new Set(sims.flatMap((x) => x.flows.flatMap((f) => f.paths)))], [sims])
  const simPaused = player.paused
  const sceneExtras = useCallback(
    (ctx: SceneContext) =>
      mode === 'systems' && sim && activeSim ? (
        <Suspense fallback={null}>
          <SystemSim
          root={ctx.root}
          index={ctx.index}
          def={sim}
          pathIds={pathIds}
          flows={stepFlows}
          heartOn={heartOn}
          modelAnimations={ctx.animationNames}
          clock={ctx.clock}
          speed={speed}
          paused={simPaused}
          />
        </Suspense>
      ) : null,
    [mode, sim, activeSim, pathIds, stepFlows, heartOn, speed, simPaused],
  )

  // A selected part that is normally covered (e.g. gill) is shown by freezing an action at a set frame.
  const pose = mode === 'explore' && selected ? (lesson.revealPoses?.[selected] ?? null) : null

  const playback = {
    paused,
    speed,
    onPaused: setPaused,
    onSpeed: setSpeed,
    disabled: !activeAnim || !availableAnimations.has(activeAnim),
  }

  // ----- panel content per mode -----
  const panel =
    mode === 'systems'
      ? systemsPanel({
          sims,
          systems: content.systems_info,
          active: activeSim,
          onChoose: chooseSim,
          player,
          speed,
          onSpeed: setSpeed,
          mobile,
          level,
          partById,
          modelPartIds,
          selected,
          onSelectPart: setSelected,
          onOpenPart: openPart,
        })
      : mode === 'explore'
      ? explorePanel({
          content,
          level,
          selected,
          onSelect: selectFromList,
          onShowAnimation: showAnimation,
          availableAnimations,
          modelPartIds,
          visible,
          systems,
          system,
          onSystem: setSystem,
          onShowLayers: showLayers,
        })
      : animatePanel({
          content,
          level,
          active: activeAnim,
          onChoose: (id) => {
            setActiveAnim(id)
            setPaused(false)
          },
          availableAnimations,
          selected,
          onSelectPart: pickPart,
          onOpenPart: openPart,
          modelKind: modelInfo?.kind ?? null,
          playback: mobile ? <Playback {...playback} className="playback playback--inline" /> : undefined,
        })

  // Frame the fish beside (desktop) or above (phone) the open view panel.
  const inset = useMemo(() => ({ right: viewOpen && !mobile ? 340 : 0, bottom: viewOpen && mobile ? panelH + 8 : 0 }), [viewOpen, mobile, panelH])

  const bodyKey = `${mode}:${mode === 'explore' ? `${selected}:${system}` : mode === 'systems' ? `${simId}:${step?.id}` : activeAnim}`
  const layerCount = LAYER_IDS.filter((id) => visible[id]).length

  return (
    <main className={`layout mode-${mode}${mobile && sheetOpen ? ' sheet-open' : ''}`}>
      <Segmented
        className="mode-tabs"
        label={th.modes.label}
        value={mode}
        onChange={changeMode}
        options={[
          { value: 'explore', label: th.modes.explore.th, sub: th.modes.explore.en },
          { value: 'animate', label: th.modes.animate.th, sub: th.modes.animate.en },
          ...(sim ? [{ value: 'systems' as const, label: th.modes.systems.th, sub: th.modes.systems.en }] : []),
        ]}
      />
      <Stage
        lesson={lesson}
        content={content}
        activeAnimation={mode === 'animate' ? activeAnim : mode === 'systems' ? simBase : null}
        extraAnimations={mode === 'systems' ? simExtras : undefined}
        speed={speed}
        paused={(mode === 'animate' && paused) || (mode === 'systems' && simPaused)}
        cameraRequest={mode === 'systems' ? cameraRequest : null}
        sceneExtras={sceneExtras}
        pose={pose}
        highlights={highlights}
        labelIds={labelIds}
        emphasisId={selected}
        hoverEnabled={canHover}
        view={view}
        zoomFade={zoomFadeOn && internalOn && visible.skin}
        onHoverPart={setHover}
        onPartTap={onPartTap}
        onModelInfo={onModelInfo}
        resetSignal={resetSignal}
        inset={inset}
      >
        <StageOverlay
          labelsOn={labelsOn}
          onLabels={setLabelsOn}
          onReset={() => setResetSignal((n) => n + 1)}
          playback={mode === 'animate' && !mobile ? playback : null}
          devModel={modelInfo?.kind === 'placeholder'}
          devContent={loaded.usesFixture}
          viewOpen={viewOpen}
          onViewOpen={setViewOpen}
          viewSummary={`${layerCount}/${LAYER_IDS.length}`}
        />
        {mode === 'systems' && stepFlows.length > 0 && <O2Legend water={hasWater} />}
        {mode === 'systems' && !mobile && step?.inset === 'countercurrent' && (
          <Suspense fallback={null}>
            <CountercurrentInset allowCompare={level === 'upper'} className="cc-inset--stage" />
          </Suspense>
        )}
        {viewOpen && (
          <ViewPanel
            layers={content.layers}
            availability={availability}
            visible={visible}
            onToggleLayer={(id) => setLayersOn((cur) => ({ ...cur, [id]: !visible[id] }))}
            skinOpacity={skinOpacity}
            onSkinOpacity={setSkinOpacity}
            zoomFade={zoomFadeOn}
            onZoomFade={setZoomFadeOn}
            internalOn={internalOn}
            cut={cut}
            onCut={setCut}
            systems={mode === 'systems' ? systems.filter((x) => sims.some((m) => m.system.id === x.id)) : systems}
            system={mode === 'systems' ? simId : system}
            onSystem={mode === 'systems' ? (id) => void (id && chooseSim(id)) : setSystem}
            mobile={mobile}
            onClose={closeView}
            onHeight={setPanelH}
          />
        )}
      </Stage>
      <Sheet header={panel.header} open={sheetOpen || !mobile} onOpenChange={setSheetOpen} mobile={mobile} label={th.modes[mode].th} bodyKey={bodyKey}>
        {panel.body}
      </Sheet>
    </main>
  )
}

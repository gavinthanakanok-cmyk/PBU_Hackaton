import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { LoadedContent } from './content/load'
import { LAYER_IDS, type LayerId, type Level } from './content/types'
import { MOBILE_QUERY, HOVER_QUERY, useMediaQuery } from './hooks/useMediaQuery'
import { th } from './i18n/th'
import type { LessonDef } from './registry'
import type { CutMode, ViewParams } from './three/layers'
import Stage, { type ModelInfo } from './three/Stage'
import type { HighlightKind } from './three/types'
import { animatePanel } from './ui/AnimatePanel'
import { explorePanel } from './ui/ExplorePanel'
import Segmented from './ui/Segmented'
import Sheet from './ui/Sheet'
import StageOverlay, { Playback } from './ui/StageOverlay'
import ViewPanel, { type LayerAvailability } from './ui/ViewPanel'

type Mode = 'explore' | 'animate'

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
  const systemMembers = useMemo(() => (system ? new Set(content.parts.filter((p) => p.systems.includes(system)).map((p) => p.id)) : null), [content, system])

  /** Choosing a system also switches on the layers that hold its parts. */
  const setSystem = useCallback(
    (id: string | null) => {
      setSystemState(id)
      if (id) showLayers([...new Set(content.parts.filter((p) => p.systems.includes(id) && availability[p.layer].available).map((p) => p.layer))])
    },
    [content, availability, showLayers],
  )

  const view: ViewParams = useMemo(() => ({ visible, skinOpacity, systemMembers, cut }), [visible, skinOpacity, systemMembers, cut])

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

  const changeMode = (m: Mode) => {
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
    setActiveAnim(animId)
    setPaused(false)
    setMode('animate')
    setSheetOpen(false)
  }

  const openPart = (id: string) => {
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
    if (hover && hover !== selected) m.set(hover, 'hover')
    if (selected) m.set(selected, 'selected')
    return m
  }, [systemMembers, animParts, hover, selected])

  const labelIds = useMemo(() => {
    const s = new Set<string>()
    if (labelsOn) {
      for (const p of content.parts) if (visible[p.layer] && (!systemMembers || systemMembers.has(p.id))) s.add(p.id)
    } else {
      for (const id of animParts) s.add(id)
    }
    if (selected) s.add(selected)
    return s
  }, [labelsOn, content, visible, systemMembers, animParts, selected])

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
    mode === 'explore'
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

  const bodyKey = `${mode}:${mode === 'explore' ? `${selected}:${system}` : activeAnim}`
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
        ]}
      />
      <Stage
        lesson={lesson}
        content={content}
        activeAnimation={mode === 'animate' ? activeAnim : null}
        speed={speed}
        paused={mode === 'animate' && paused}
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
            systems={systems}
            system={system}
            onSystem={setSystem}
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

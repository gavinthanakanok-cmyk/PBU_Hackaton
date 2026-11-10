import { useCallback, useEffect, useMemo, useState } from 'react'
import { loadLessonContent, type LoadedContent } from './content/load'
import type { Level } from './content/types'
import { MOBILE_QUERY, HOVER_QUERY, useMediaQuery } from './hooks/useMediaQuery'
import { th } from './i18n/th'
import { findLesson, type LessonDef } from './registry'
import Stage, { type ModelInfo } from './three/Stage'
import type { HighlightKind } from './three/types'
import { animatePanel } from './ui/AnimatePanel'
import { explorePanel } from './ui/ExplorePanel'
import Header from './ui/Header'
import Segmented from './ui/Segmented'
import Sheet from './ui/Sheet'
import StageOverlay from './ui/StageOverlay'

type Mode = 'explore' | 'animate'

const LEVEL_KEY = 'abs.level'
function readLevel(): Level {
  try {
    return localStorage.getItem(LEVEL_KEY) === 'upper' ? 'upper' : 'lower'
  } catch {
    return 'lower'
  }
}

function lessonKeyFromHash() {
  return decodeURIComponent(window.location.hash.replace(/^#\/?/, '')) || null
}

export default function App() {
  const [lessonKey, setLessonKey] = useState(() => findLesson(lessonKeyFromHash()).key)
  const [level, setLevel] = useState<Level>(readLevel)
  const lesson = findLesson(lessonKey)
  const loaded = useMemo(() => loadLessonContent(lesson), [lesson])

  useEffect(() => {
    const onHash = () => setLessonKey(findLesson(lessonKeyFromHash()).key)
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const selectLesson = useCallback((key: string) => {
    window.location.hash = `/${key}`
    setLessonKey(findLesson(key).key)
  }, [])

  const changeLevel = useCallback((l: Level) => {
    setLevel(l)
    try {
      localStorage.setItem(LEVEL_KEY, l)
    } catch {
      /* storage unavailable: keep in memory only */
    }
  }, [])

  useEffect(() => {
    document.title = loaded ? `${loaded.content.animal.name_th} · ${loaded.content.system.name_th} | ${th.appTitle}` : th.appTitle
  }, [loaded])

  return (
    <div className="app">
      <Header lesson={lesson} level={level} onLevel={changeLevel} onSelectLesson={selectLesson} />
      {loaded ? (
        <LessonView key={lesson.key} lesson={lesson} loaded={loaded} level={level} />
      ) : (
        <main className="fatal">
          <p>Content for “{lesson.key}” could not be loaded. See the browser console.</p>
        </main>
      )}
    </div>
  )
}

function LessonView({ lesson, loaded, level }: { lesson: LessonDef; loaded: LoadedContent; level: Level }) {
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

  const availableAnimations = useMemo(
    () => new Set(content.animations.map((a) => a.id).filter((id) => modelInfo?.animationNames.includes(id))),
    [content, modelInfo],
  )
  const modelPartIds = useMemo(() => (modelInfo ? new Set(modelInfo.partIds) : null), [modelInfo])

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
    setSelected(id)
    if (id) setSheetOpen(true)
  }

  const showAnimation = (animId: string) => {
    setActiveAnim(animId)
    setPaused(false)
    setMode('animate')
    setSheetOpen(false)
  }

  const openPart = (id: string) => {
    setSelected(id)
    setMode('explore')
    setSheetOpen(true)
  }

  const onModelInfo = useCallback((info: ModelInfo) => setModelInfo(info), [])

  // ----- what the 3D stage shows -----
  const highlights = useMemo(() => {
    const m = new Map<string, HighlightKind>()
    if (mode === 'animate' && activeAnim) {
      for (const id of content.animations.find((a) => a.id === activeAnim)?.parts ?? []) m.set(id, 'related')
    }
    if (hover && hover !== selected) m.set(hover, 'hover')
    if (selected) m.set(selected, 'selected')
    return m
  }, [mode, activeAnim, content, hover, selected])

  const labelIds = useMemo(() => {
    if (labelsOn) return new Set(content.parts.map((p) => p.id))
    const s = new Set<string>()
    if (selected) s.add(selected)
    if (mode === 'animate' && activeAnim) for (const id of content.animations.find((a) => a.id === activeAnim)?.parts ?? []) s.add(id)
    return s
  }, [mode, labelsOn, content, selected, activeAnim])

  // A selected part that is normally covered (e.g. gill) is shown by freezing an action at a set frame.
  const pose = mode === 'explore' && selected ? (lesson.revealPoses?.[selected] ?? null) : null

  // ----- panel content per mode -----
  const panel =
    mode === 'explore'
      ? explorePanel({ content, level, selected, onSelect: selectFromList, onShowAnimation: showAnimation, availableAnimations, modelPartIds })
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
          onSelectPart: setSelected,
          onOpenPart: openPart,
          modelKind: modelInfo?.kind ?? null,
        })

  const bodyKey = `${mode}:${mode === 'explore' ? selected : activeAnim}`

  return (
    <main className={mobile && sheetOpen ? 'layout sheet-open' : 'layout'}>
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
        onHoverPart={setHover}
        onPartTap={onPartTap}
        onModelInfo={onModelInfo}
        resetSignal={resetSignal}
      >
        <StageOverlay
          labelsOn={labelsOn}
          onLabels={setLabelsOn}
          onReset={() => setResetSignal((n) => n + 1)}
          playback={
            mode === 'animate'
              ? { paused, speed, onPaused: setPaused, onSpeed: setSpeed, disabled: !activeAnim || !availableAnimations.has(activeAnim) }
              : null
          }
          devModel={modelInfo?.kind === 'placeholder'}
          devContent={loaded.source === 'fixture'}
        />
      </Stage>
      <Sheet header={panel.header} open={sheetOpen || !mobile} onOpenChange={setSheetOpen} mobile={mobile} label={th.modes[mode].th} bodyKey={bodyKey}>
        {panel.body}
      </Sheet>
    </main>
  )
}

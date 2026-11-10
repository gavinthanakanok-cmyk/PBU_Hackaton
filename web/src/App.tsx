import { useCallback, useEffect, useMemo, useState } from 'react'
import { loadLessonContent, type LoadedContent } from './content/load'
import type { Level } from './content/types'
import { MOBILE_QUERY, HOVER_QUERY, useMediaQuery } from './hooks/useMediaQuery'
import { useQuiz } from './hooks/useQuiz'
import { th } from './i18n/th'
import { findLesson, type LessonDef } from './registry'
import Stage, { type ModelInfo } from './three/Stage'
import type { HighlightKind } from './three/types'
import { animatePanel } from './ui/AnimatePanel'
import { explorePanel } from './ui/ExplorePanel'
import Header from './ui/Header'
import { quizPanel } from './ui/QuizPanel'
import Segmented from './ui/Segmented'
import Sheet from './ui/Sheet'
import StageOverlay from './ui/StageOverlay'

type Mode = 'explore' | 'animate' | 'quiz'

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

  const questions = useMemo(() => content.quiz.filter((q) => q.level === level || q.level === 'both'), [content, level])
  const quiz = useQuiz(questions)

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
    if (m === 'quiz') setSheetOpen(quiz.current?.type === 'mcq' || quiz.done)
    if (m === 'explore') setSheetOpen(selected !== null)
  }

  // Mobile sheet: keep the model visible while the learner needs to tap it.
  const quizPhase = mode === 'quiz' ? `${quiz.index}:${quiz.current?.type}:${!!quiz.answer}:${quiz.done}` : ''
  useEffect(() => {
    if (mode !== 'quiz') return
    setSheetOpen(quiz.done || !!quiz.answer || quiz.current?.type === 'mcq')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quizPhase])

  const onPartTap = useCallback(
    (id: string) => {
      if (mode === 'quiz') {
        if (quiz.current?.type === 'identify' && !quiz.answer) quiz.answerIdentify(id)
        return
      }
      setSelected(id)
      if (mode === 'explore') setSheetOpen(true)
    },
    [mode, quiz],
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
    if (mode === 'quiz') {
      const q = quiz.current
      if (q?.type === 'identify' && quiz.answer) {
        if (!quiz.answer.correct && quiz.answer.tappedPart) m.set(quiz.answer.tappedPart, 'wrong')
        m.set(q.answer_part, 'correct')
      } else if (q?.type === 'identify' && hover) m.set(hover, 'hover')
      return m
    }
    if (hover && hover !== selected) m.set(hover, 'hover')
    if (selected) m.set(selected, 'selected')
    return m
  }, [mode, activeAnim, content, quiz, hover, selected])

  const labelIds = useMemo(() => {
    if (mode === 'quiz') {
      // After answering an identify question, name the correct part.
      const q = quiz.current
      return new Set<string>(q?.type === 'identify' && quiz.answer ? [q.answer_part] : [])
    }
    if (labelsOn) return new Set(content.parts.map((p) => p.id))
    const s = new Set<string>()
    if (selected) s.add(selected)
    if (mode === 'animate' && activeAnim) for (const id of content.animations.find((a) => a.id === activeAnim)?.parts ?? []) s.add(id)
    return s
  }, [mode, quiz, labelsOn, content, selected, activeAnim])

  // ----- panel content per mode -----
  const panel =
    mode === 'explore'
      ? explorePanel({ content, level, selected, onSelect: selectFromList, onShowAnimation: showAnimation, availableAnimations, modelPartIds })
      : mode === 'animate'
        ? animatePanel({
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
        : quizPanel({ content, quiz })

  const bodyKey = `${mode}:${mode === 'explore' ? selected : mode === 'quiz' ? quiz.index : activeAnim}`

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
          { value: 'quiz', label: th.modes.quiz.th, sub: th.modes.quiz.en },
        ]}
      />
      <Stage
        lesson={lesson}
        content={content}
        activeAnimation={mode === 'animate' ? activeAnim : null}
        speed={speed}
        paused={mode === 'animate' && paused}
        focusPart={mode === 'quiz' ? null : selected}
        showHiddenParts={mode === 'quiz'}
        highlights={highlights}
        labelIds={labelIds}
        emphasisId={mode === 'quiz' ? null : selected}
        revealNames={mode !== 'quiz'}
        hoverEnabled={canHover && (mode !== 'quiz' || quiz.current?.type === 'identify')}
        onHoverPart={setHover}
        onPartTap={onPartTap}
        onModelInfo={onModelInfo}
        resetSignal={resetSignal}
      >
        <StageOverlay
          showLabelsToggle={mode !== 'quiz'}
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

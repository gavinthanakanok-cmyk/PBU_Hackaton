import { useCallback, useEffect, useRef, useState } from 'react'
import type { Level } from '../content/types'
import type { StepDef } from '../content/systemTypes'

/** Seconds a step stays on screen in "play all" at 1x: its own duration, else from the text length. */
export function stepSeconds(step: StepDef, level: Level): number {
  if (step.duration) return step.duration
  const chars = (step[level] || step.lower || '').length + step.title_th.length
  return Math.min(22, Math.max(7, chars * 0.085))
}

/**
 * Step player state. "Play all" advances by itself and stops after the last
 * step; "pause" stops both the advance and the motion. The progress of the
 * current step is written straight to `progressRef` (no re-render per frame).
 */
export function useStepPlayer(steps: StepDef[], level: Level, speed: number) {
  const [index, setIndexState] = useState(0)
  const [autoPlay, setAutoPlay] = useState(false)
  const [paused, setPaused] = useState(false)
  const elapsed = useRef(0)
  const progressRef = useRef<HTMLElement | null>(null)
  const count = steps.length
  const i = Math.min(index, Math.max(0, count - 1))
  const step = steps[i] ?? null

  const setIndex = useCallback(
    (n: number) => {
      elapsed.current = 0
      setIndexState(Math.max(0, Math.min(count - 1, n)))
      setPaused(false)
    },
    [count],
  )

  useEffect(() => {
    elapsed.current = 0
  }, [steps])

  useEffect(() => {
    if (!autoPlay || paused || !step) {
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${autoPlay ? Math.min(1, elapsed.current / stepSeconds(step ?? steps[0], level)) : 0})`
      return
    }
    const total = stepSeconds(step, level)
    let last = performance.now()
    let raf = 0
    const tick = (now: number) => {
      elapsed.current += ((now - last) / 1000) * speed
      last = now
      const f = Math.min(1, elapsed.current / total)
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${f})`
      if (f >= 1) {
        elapsed.current = 0
        if (i >= count - 1) setAutoPlay(false)
        else setIndexState(i + 1)
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [autoPlay, paused, step, i, count, level, speed, steps])

  const playAll = useCallback(() => {
    if (!autoPlay && i >= count - 1) setIndex(0)
    setAutoPlay(true)
    setPaused(false)
  }, [autoPlay, i, count, setIndex])

  const pause = useCallback(() => {
    setAutoPlay(false)
    setPaused(true)
  }, [])

  return {
    index: i,
    step,
    count,
    autoPlay,
    paused,
    progressRef,
    setIndex,
    next: () => setIndex(i + 1),
    prev: () => setIndex(i - 1),
    playAll,
    pause,
    /** Continue the motion after a pause without starting "play all". */
    resume: () => setPaused(false),
    reset: () => {
      setAutoPlay(false)
      setPaused(false)
      setIndex(0)
    },
  }
}

export type StepPlayerState = ReturnType<typeof useStepPlayer>

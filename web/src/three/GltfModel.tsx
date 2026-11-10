import { useAnimations } from '@react-three/drei'
import { useEffect, useMemo, useRef } from 'react'
import { LoopRepeat } from 'three'
import { useModelGLTF } from './loader'
import type { AnimationClock, ModelComponentProps } from './types'

const FADE = 0.3
const NONE: readonly string[] = []

/** Loads a .glb and plays its glTF actions by name (spec section 2), optionally several at once. */
export default function GltfModel({ url, activeAnimation, extraAnimations = NONE, speed, paused, pose, onReady, onClock }: ModelComponentProps & { url: string }) {
  const { scene, animations } = useModelGLTF(url)
  const { actions, mixer } = useAnimations(animations, scene)
  const onReadyRef = useRef(onReady)
  onReadyRef.current = onReady

  useEffect(() => {
    onReadyRef.current(
      scene,
      animations.map((a) => a.name),
    )
  }, [scene, animations])

  const clock: AnimationClock = useMemo(
    () => ({
      time: (name) => {
        const a = actions[name]
        return a && a.isScheduled() && a.getEffectiveWeight() > 0 ? a.time : null
      },
      clip: (name) => animations.find((c) => c.name === name) ?? null,
    }),
    [actions, animations],
  )
  useEffect(() => {
    onClock?.(clock)
    return () => onClock?.(null)
  }, [clock, onClock])

  const extrasKey = extraAnimations.join('|')
  const poseAction = activeAnimation ? null : (pose?.action ?? null)
  const poseTime = pose?.time ?? 0
  useEffect(() => {
    const name = activeAnimation ?? poseAction
    const extras = new Set(extrasKey ? extrasKey.split('|') : [])
    if (name) extras.delete(name)
    const next = name ? actions[name] : null
    if (poseAction && !next) console.warn(`[model] pose action "${poseAction}" is not in the model`)
    // Fade out every other action that still has weight, including a paused (posed) one:
    // isRunning() is false for paused actions, which left the gill pose stuck (QA I-1).
    for (const [n, action] of Object.entries(actions)) {
      if (action && n !== name && !extras.has(n) && action.isScheduled() && action.getEffectiveWeight() > 0) {
        action.paused = false
        action.timeScale = 0
        action.fadeOut(FADE)
      }
    }
    // Overlay actions (e.g. heartbeat) keep running if already on; otherwise start them.
    for (const n of extras) {
      const a = actions[n]
      if (!a) continue
      if (a.isScheduled() && a.getEffectiveWeight() > 0 && a.timeScale !== 0) continue
      a.reset().setEffectiveTimeScale(1).setLoop(LoopRepeat, Infinity).fadeIn(FADE).play()
    }
    // Fading every action to weight 0 lets the mixer blend back to the rest pose.
    if (!next) return
    if (next.isScheduled() && next.getEffectiveWeight() > 0 && next.timeScale !== 0 && !poseAction && !next.paused) return
    next.reset().setEffectiveTimeScale(1).setLoop(LoopRepeat, Infinity).fadeIn(FADE).play()
    if (poseAction) {
      // Hold one frame (e.g. breathe with the opercula widest) while the weight still fades in.
      next.time = Math.min(poseTime, next.getClip().duration)
      next.paused = true
    }
  }, [activeAnimation, poseAction, poseTime, actions, extrasKey])

  useEffect(() => {
    mixer.timeScale = paused ? 0 : speed
  }, [mixer, speed, paused])

  return <primitive object={scene} />
}

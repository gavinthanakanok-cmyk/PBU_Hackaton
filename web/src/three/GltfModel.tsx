import { useAnimations } from '@react-three/drei'
import { useEffect, useRef } from 'react'
import { LoopRepeat } from 'three'
import { useModelGLTF } from './loader'
import type { ModelComponentProps } from './types'

const FADE = 0.3

/** Loads a .glb and plays its glTF actions by name (spec section 2). */
export default function GltfModel({ url, activeAnimation, speed, paused, pose, onReady }: ModelComponentProps & { url: string }) {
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

  const poseAction = activeAnimation ? null : (pose?.action ?? null)
  const poseTime = pose?.time ?? 0
  useEffect(() => {
    const name = activeAnimation ?? poseAction
    const next = name ? actions[name] : null
    if (poseAction && !next) console.warn(`[model] pose action "${poseAction}" is not in the model`)
    // Fade out every other action that still has weight, including a paused (posed) one:
    // isRunning() is false for paused actions, which left the gill pose stuck (QA I-1).
    for (const [n, action] of Object.entries(actions)) {
      if (action && n !== name && action.isScheduled() && action.getEffectiveWeight() > 0) {
        action.paused = false
        action.timeScale = 0
        action.fadeOut(FADE)
      }
    }
    // Fading every action to weight 0 lets the mixer blend back to the rest pose.
    if (!next) return
    next.reset().setEffectiveTimeScale(1).setLoop(LoopRepeat, Infinity).fadeIn(FADE).play()
    if (poseAction) {
      // Hold one frame (e.g. breathe with the opercula widest) while the weight still fades in.
      next.time = Math.min(poseTime, next.getClip().duration)
      next.paused = true
    }
  }, [activeAnimation, poseAction, poseTime, actions])

  useEffect(() => {
    mixer.timeScale = paused ? 0 : speed
  }, [mixer, speed, paused])

  return <primitive object={scene} />
}

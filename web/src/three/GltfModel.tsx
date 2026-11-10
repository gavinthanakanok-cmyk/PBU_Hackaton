import { useAnimations, useGLTF } from '@react-three/drei'
import { useEffect, useRef } from 'react'
import { LoopRepeat } from 'three'
import type { ModelComponentProps } from './types'

const FADE = 0.3

/** Loads a .glb and plays its glTF actions by name (spec section 2). */
export default function GltfModel({ url, activeAnimation, speed, paused, onReady }: ModelComponentProps & { url: string }) {
  const { scene, animations } = useGLTF(url)
  const { actions, mixer } = useAnimations(animations, scene)
  const onReadyRef = useRef(onReady)
  onReadyRef.current = onReady

  useEffect(() => {
    onReadyRef.current(
      scene,
      animations.map((a) => a.name),
    )
  }, [scene, animations])

  useEffect(() => {
    const next = activeAnimation ? actions[activeAnimation] : null
    for (const [name, action] of Object.entries(actions)) {
      if (action && name !== activeAnimation && action.isRunning()) action.fadeOut(FADE)
    }
    // Fading every action to weight 0 lets the mixer blend back to the rest pose.
    if (next) next.reset().setLoop(LoopRepeat, Infinity).fadeIn(FADE).play()
  }, [activeAnimation, actions])

  useEffect(() => {
    mixer.timeScale = paused ? 0 : speed
  }, [mixer, speed, paused])

  return <primitive object={scene} />
}

import { useAnimations } from '@react-three/drei'
import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimationClip, LoopRepeat, type AnimationAction, type AnimationMixer, type Object3D } from 'three'
import { useModelGLTF } from './loader'
import type { AnimationClock, LayeredAction, ModelComponentProps } from './types'

const FADE = 0.3
const NONE: readonly string[] = []
/** Suffixes of the clips built at load for a layered action (see ModelComponentProps.layered). */
const ONLY = '~only'
const WITHOUT = '~without'
/** `<layered>~only@<base>`: the layer without the bones that `base` keys (LayeredAction.yieldTo). */
const YIELD = '@'
/** The clip an action was built from (`breathe~only@feed` -> `breathe`). */
const clipOf = (actionName: string) => actionName.split('~')[0]

const boneOf = (trackName: string) => trackName.slice(0, trackName.lastIndexOf('.'))

/**
 * Filtered copies of the clips for one layered action, built once per bone set:
 * `<layered>~only` keeps just the tracks of the bones, `<other>~without` drops them.
 */
function buildLayers(clips: readonly AnimationClip[], layered: LayeredAction, mixer: AnimationMixer, root: Object3D) {
  const bones = new Set(layered.bones)
  const out = new Map<string, AnimationAction>()
  const src = clips.find((c) => c.name === layered.action)
  if (!src) return out
  const only = src.tracks.filter((t) => bones.has(boneOf(t.name)))
  if (!only.length) {
    console.warn(`[model] layered action "${layered.action}" keys none of: ${layered.bones.join(', ')}`)
    return out
  }
  out.set(layered.action + ONLY, mixer.clipAction(new AnimationClip(layered.action + ONLY, src.duration, only), root))
  for (const y of layered.yieldTo ?? []) {
    const yc = clips.find((c) => c.name === y)
    if (!yc) continue
    const keyed = new Set(yc.tracks.map((t) => boneOf(t.name)))
    const rest = only.filter((t) => !keyed.has(boneOf(t.name)))
    const name = layered.action + ONLY + YIELD + y
    if (rest.length) out.set(name, mixer.clipAction(new AnimationClip(name, src.duration, rest), root))
  }
  for (const c of clips) {
    if (c === src || !c.tracks.some((t) => bones.has(boneOf(t.name)))) continue
    const rest = c.tracks.filter((t) => !bones.has(boneOf(t.name)))
    out.set(c.name + WITHOUT, mixer.clipAction(new AnimationClip(c.name + WITHOUT, c.duration, rest), root))
  }
  return out
}

/** Loads a .glb and plays its glTF actions by name (spec section 2), optionally several at once. */
export default function GltfModel({ url, activeAnimation, extraAnimations = NONE, layered, speed, paused, pose, onReady, onClock }: ModelComponentProps & { url: string }) {
  const { scene, animations } = useModelGLTF(url)
  const { actions: clipActions, mixer } = useAnimations(animations, scene)

  // Built the first time a layer is asked for, then kept (switching it off must not drop running actions).
  const keyOf = (l: LayeredAction) => `${l.action}:${l.bones.join(',')}:${(l.yieldTo ?? []).join(',')}`
  const layerKey = layered ? keyOf(layered) : ''
  const [layerSpec, setLayerSpec] = useState<LayeredAction | null>(null)
  useEffect(() => {
    if (layered && layerKey !== (layerSpec ? keyOf(layerSpec) : '')) setLayerSpec(layered)
  }, [layerKey]) // eslint-disable-line react-hooks/exhaustive-deps
  const layerActions = useMemo(
    () => (layerSpec ? buildLayers(animations, layerSpec, mixer, scene) : new Map<string, AnimationAction>()),
    [layerSpec, animations, mixer, scene],
  )
  useEffect(
    () => () => {
      for (const a of layerActions.values()) {
        a.stop()
        mixer.uncacheAction(a.getClip(), scene)
        mixer.uncacheClip(a.getClip())
      }
    },
    [layerActions, mixer, scene],
  )
  const actions = useMemo(() => {
    const all: Record<string, AnimationAction | null | undefined> = {}
    for (const c of animations) all[c.name] = clipActions[c.name]
    for (const [n, a] of layerActions) all[n] = a
    return all
  }, [clipActions, animations, layerActions])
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
        // The layered copies (e.g. breathe on the jaw only) count as the action itself.
        for (const [n, a] of Object.entries(actions)) if (a && clipOf(n) === name && a.isScheduled() && a.getEffectiveWeight() > 0) return a.time
        return null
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
  const activeLayer = layered && layerSpec && layered.action === layerSpec.action ? layered.action : null
  useEffect(() => {
    let name = activeAnimation ?? poseAction
    const extras = new Set(extrasKey ? extrasKey.split('|') : [])
    // Layer: the base without the layer's bones, plus the layer action on those bones only.
    if (activeLayer && activeAnimation && activeAnimation !== activeLayer && actions[activeLayer + ONLY]) {
      const yielded = actions[activeLayer + ONLY + YIELD + activeAnimation] ? activeLayer + ONLY + YIELD + activeAnimation : null
      // A base the layer yields to keeps all its own tracks.
      if (!yielded && actions[activeAnimation + WITHOUT]) name = activeAnimation + WITHOUT
      extras.delete(activeLayer)
      extras.add(yielded ?? activeLayer + ONLY)
    }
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
      // Keep the phase of a running copy of the same clip (e.g. breathe -> breathe~only).
      const twinOf = Object.entries(actions).find(([k, x]) => k !== n && x && clipOf(k) === clipOf(n) && x.isScheduled() && x.getEffectiveWeight() > 0)?.[1]
      a.reset().setEffectiveTimeScale(1).setLoop(LoopRepeat, Infinity).fadeIn(FADE).play()
      if (twinOf) a.time = twinOf.time
    }
    // Fading every action to weight 0 lets the mixer blend back to the rest pose.
    if (!next) return
    if (next.isScheduled() && next.getEffectiveWeight() > 0 && next.timeScale !== 0 && !poseAction && !next.paused) return
    // Switching between a clip and its filtered copy keeps the body's phase (no jump back to frame 0).
    const base = name!.endsWith(WITHOUT) ? name!.slice(0, -WITHOUT.length) : name!
    const twin = [actions[base], actions[base + WITHOUT]].find((a) => a && a !== next && a.isScheduled() && a.getEffectiveWeight() > 0)
    next.reset().setEffectiveTimeScale(1).setLoop(LoopRepeat, Infinity).fadeIn(FADE).play()
    if (twin && !poseAction) next.time = twin.time
    if (poseAction) {
      // Hold one frame (e.g. breathe with the opercula widest) while the weight still fades in.
      next.time = Math.min(poseTime, next.getClip().duration)
      next.paused = true
    }
  }, [activeAnimation, poseAction, poseTime, actions, extrasKey, activeLayer])

  useEffect(() => {
    mixer.timeScale = paused ? 0 : speed
  }, [mixer, speed, paused])

  return <primitive object={scene} />
}

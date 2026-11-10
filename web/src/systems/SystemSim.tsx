/**
 * The 3D side of the system simulations, mounted inside the Canvas while a simulated system is checked:
 * flow paths (from the model or stand-ins), the particles, the breathing pump
 * timing, and the heartbeat (the model's action, or a code pulse of the
 * chambers while the model has none).
 */
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import type { Object3D } from 'three'
import type { PartIndex } from '../three/partIndex'
import type { AnimationClock } from '../three/types'
import { BreathCurve } from './breath'
import type { FlowDraw } from './combine'
import FlowParticles, { type FlowTiming } from './FlowParticles'
import { GutWave } from './gut'
import { bump, HeartPulse } from './heart'
import { PathRig } from './paths'
import type { SimulationDef } from './types'

export interface SystemSimProps {
  root: Object3D
  index: PartIndex
  def: SimulationDef
  /** Every path id any system's flows use (resolved once per model). */
  pathIds: readonly string[]
  /** Flows of every shown system (see combineFlows). */
  flows: FlowDraw[]
  /** A shown system or the current step asks for the heartbeat. */
  heartOn: boolean
  /** The digestive system is checked: run peristalsis on the gut. */
  gutOn?: boolean
  /** Actions the model has. */
  modelAnimations: readonly string[]
  clock: AnimationClock | null
  speed: number
  paused: boolean
}

/** Water zones when the lesson gives none (fractions of the path length). */
const DEFAULT_ZONES = { gills: 0.6, cavity: 0.75 }

export default function SystemSim({ root, index, def, pathIds, flows, heartOn, gutOn = false, modelAnimations, clock, speed, paused }: SystemSimProps) {
  const rig = useMemo(
    () => new PathRig(root, pathIds, { fallback: def.fallbackPaths, excludeMeshes: def.anchorExclude?.meshes, excludeBones: def.anchorExclude?.bones }),
    [root, pathIds, def],
  )
  useEffect(() => {
    if (rig.fromFallback.length)
      console.warn(`[systems] ${rig.fromFallback.length} flow path(s) not in the model; USING STAND-IN WAYPOINTS (src/dev/): ${rig.fromFallback.join(', ')}`)
    if (rig.missing.length) console.warn(`[systems] flow path(s) missing from the model and from the stand-ins (not drawn): ${rig.missing.join(', ')}`)
  }, [rig])

  const breatheName = def.breathe?.action ?? 'breathe'
  const breath = useMemo(
    () => new BreathCurve(clock?.clip(breatheName) ?? null, root, def.breathe?.mouthBones ?? [], def.breathe?.operculumBones ?? []),
    [clock, breatheName, root, def],
  )

  const heart = def.heart
  const realHeart = !!heart && modelAnimations.includes(heart.action)
  const pulse = useMemo(() => (heart && heartOn && !realHeart ? new HeartPulse((id) => index.meshes.get(id), heart.chambers) : null), [heart, heartOn, realHeart, index])
  useEffect(() => {
    if (pulse) console.warn(`[systems] model has no "${heart?.action}" action; USING CODE HEARTBEAT (chamber scaling)`)
    return () => pulse?.dispose()
  }, [pulse, heart])

  const gutParts = def.gut?.parts
  // Built in an effect (it patches materials), so a StrictMode re-mount disposes and rebuilds it cleanly.
  const gut = useRef<GutWave | null>(null)
  useEffect(() => {
    if (!gutOn || !gutParts?.length) return
    const meshes = gutParts.flatMap((id) => index.meshes.get(id) ?? [])
    if (!meshes.length) return void console.warn(`[systems] gut part(s) not in the model (no peristalsis): ${gutParts.join(', ')}`)
    const g = new GutWave(meshes)
    if (!g.wave) console.warn('[systems] gut meshes have no _GUT_T attribute; USING A SIMPLE SWELL instead of the peristaltic wave')
    gut.current = g
    return () => {
      g.dispose()
      if (gut.current === g) gut.current = null
    }
  }, [gutOn, gutParts, index])

  /** The chamber that sets the arterial pulse: the elastic one that swells (bulbus), else the last that squeezes. */
  const driver = useMemo(
    () => (heart ? (heart.chambers.find((ch) => ch.scale > 1) ?? [...heart.chambers].reverse().find((ch) => ch.scale < 1)) : undefined),
    [heart],
  )

  const timing = useRef<FlowTiming>({ pump: { mouth: 0, operculum: 0 }, surge: 1 })
  const clocks = useRef({ heart: 0, breath: 0, gut: 0 })

  useFrame((_, delta) => {
    const dt = paused ? 0 : Math.min(delta, 0.05) * speed
    const k = clocks.current
    k.heart += dt
    k.breath += dt
    k.gut += dt
    gut.current?.update(k.gut)
    let phase = 0
    if (heart && heartOn) {
      const real = realHeart ? clock?.time(heart.action) : null
      const dur = realHeart ? (clock?.clip(heart.action)?.duration ?? heart.period) : heart.period
      phase = ((((real ?? k.heart) / dur) % 1) + 1) % 1
      pulse?.apply(phase)
    }
    const t = timing.current
    // Blood leaves the bulbus at a steadier rate: x0.6 between beats, x1.4 at its fullest (reference C-4).
    t.surge = heartOn && driver ? 0.6 + 0.8 * bump(phase, driver.start, driver.peak, driver.end) : 1
    const bt = clock?.time(breatheName) ?? k.breath
    t.pump.mouth = breath.at(bt, 'mouth')
    t.pump.operculum = breath.at(bt, 'operculum')
  })

  return <FlowParticles rig={rig} flows={flows} timing={timing} speed={speed} paused={paused} zones={def.waterZones ?? DEFAULT_ZONES} />
}

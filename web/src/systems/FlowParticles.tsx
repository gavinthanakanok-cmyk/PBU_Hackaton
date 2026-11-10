/**
 * Particles moving along flow paths: one InstancedMesh for blood (colour from
 * oxygen) and one for water (pale, translucent, gated by the breathing pump).
 * At most MAX_BLOOD + MAX_WATER = 600 instances. All per-particle state lives
 * in typed arrays sized once; the frame loop allocates nothing.
 */
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Color, IcosahedronGeometry, Matrix4, MeshBasicMaterial, Vector3, type InstancedMesh } from 'three'
import type { FlowDef } from '../content/systemTypes'
import { BLOOD_OXY, o2Color, WATER, WATER_OPACITY } from './colors'
import type { PathRig, RigPath } from './paths'

export const MAX_BLOOD = 450
export const MAX_WATER = 150
/** World units per second at speed 1 (model TL = 1). */
const BLOOD_SPEED = 0.11
const WATER_SPEED = 0.2
/** Target spacing between particles along a path. */
const BLOOD_SPACING = 0.0055
const WATER_SPACING = 0.007
const BLOOD_RADIUS = 0.0034
const WATER_RADIUS = 0.0042
/** Particles sit within this distance of the path centre line (reads as a stream, not a string). */
const SPREAD = 0.0032
/** Water particles started per second at a fully open mouth, per path. */
const WATER_EMIT = 26

export interface FlowTiming {
  /** Mouth and operculum opening 0..1 right now. */
  pump: { mouth: number; operculum: number }
  /** Blood speed multiplier from the heartbeat (around 1). */
  surge: number
}

interface Slot {
  path: RigPath
  flow: FlowDef
  water: boolean
  first: number
  count: number
  emitAcc: number
}

const sphere = new IcosahedronGeometry(1, 1)
const m = new Matrix4()
const p = new Vector3()
const col = new Color()
const noRaycast = () => {}

function plan(rig: PathRig, flows: FlowDef[]) {
  const blood: Slot[] = []
  const water: Slot[] = []
  for (const f of flows)
    for (const id of f.paths) {
      const path = rig.paths.get(id)
      if (!path) continue
      const water_ = f.kind === 'water'
      const s: Slot = { path, flow: f, water: water_, first: 0, count: 0, emitAcc: 0 }
      if (water_) water.push(s)
      else blood.push(s)
    }
  const share = (slots: Slot[], max: number, spacing: number) => {
    const want = slots.map((s) => Math.max(6, Math.round(s.path.curve.length / spacing)))
    const total = want.reduce((a, b) => a + b, 0)
    const k = total > max ? max / total : 1
    let at = 0
    slots.forEach((s, i) => {
      s.first = at
      s.count = Math.max(1, Math.floor(want[i] * k))
      at += s.count
    })
    return at
  }
  return { blood, water, nBlood: share(blood, MAX_BLOOD, BLOOD_SPACING), nWater: share(water, MAX_WATER, WATER_SPACING) }
}

export default function FlowParticles({
  rig,
  flows,
  timing,
  speed,
  paused,
  zones,
}: {
  rig: PathRig
  flows: FlowDef[]
  /** Read every frame; owned by the caller. */
  timing: { current: FlowTiming }
  speed: number
  paused: boolean
  /** Water path zones (fractions of length): gill sieve start, opercular cavity start. */
  zones: { gills: number; cavity: number }
}) {
  const bloodRef = useRef<InstancedMesh>(null)
  const waterRef = useRef<InstancedMesh>(null)
  const bloodMat = useMemo(() => new MeshBasicMaterial({ color: '#ffffff', depthTest: false, depthWrite: false, toneMapped: false }), [])
  const waterMat = useMemo(
    () => new MeshBasicMaterial({ color: WATER, transparent: true, opacity: WATER_OPACITY, depthTest: false, depthWrite: false, toneMapped: false }),
    [],
  )
  useEffect(
    () => () => {
      bloodMat.dispose()
      waterMat.dispose()
    },
    [bloodMat, waterMat],
  )

  // Fixed-size state for all instances.
  const state = useMemo(
    () => ({
      bu: new Float32Array(MAX_BLOOD),
      wu: new Float32Array(MAX_WATER),
      walive: new Uint8Array(MAX_WATER),
      boff: Float32Array.from({ length: MAX_BLOOD * 3 }, () => (Math.random() * 2 - 1) * SPREAD),
      woff: Float32Array.from({ length: MAX_WATER * 3 }, () => (Math.random() * 2 - 1) * SPREAD),
    }),
    [],
  )

  const layout = useMemo(() => plan(rig, flows), [rig, flows])

  // New step: spread blood evenly along each path; start water part-way through the pump.
  useEffect(() => {
    for (const s of layout.blood) for (let i = 0; i < s.count; i++) state.bu[s.first + i] = (i + Math.random() * 0.8) / s.count
    for (const s of layout.water)
      for (let i = 0; i < s.count; i++) {
        state.wu[s.first + i] = i / s.count
        state.walive[s.first + i] = i % 2
      }
    const b = bloodRef.current
    const w = waterRef.current
    if (b) {
      b.count = layout.nBlood
      // instanceColor exists only after the first setColorAt.
      for (let i = 0; i < layout.nBlood; i++) b.setColorAt(i, col.set(BLOOD_OXY))
    }
    if (w) w.count = layout.nWater
  }, [layout, state])

  useFrame(({ camera }, delta) => {
    const dt = paused ? 0 : Math.min(delta, 0.05) * speed
    const t = timing.current
    for (const s of layout.blood) rig.refresh(s.path)
    for (const s of layout.water) rig.refresh(s.path)
    // Keep dots a few pixels wide at any zoom.
    const zoom = Math.min(1.7, Math.max(0.65, camera.position.length() / 1.1))

    const b = bloodRef.current
    if (b && layout.nBlood) {
      const r = BLOOD_RADIUS * zoom
      for (const s of layout.blood) {
        const c = s.path.curve
        const du = c.length > 1e-6 ? (BLOOD_SPEED * s.flow.speed * t.surge * dt) / c.length : 0
        const o2a = s.flow.o2_start
        const o2b = s.flow.o2_end
        for (let i = s.first; i < s.first + s.count; i++) {
          let u = state.bu[i] + du
          if (u >= 1) u -= 1
          state.bu[i] = u
          c.pointAt(u, p)
          p.x += state.boff[i * 3]
          p.y += state.boff[i * 3 + 1]
          p.z += state.boff[i * 3 + 2]
          m.makeScale(r, r, r).setPosition(p)
          b.setMatrixAt(i, m)
          b.setColorAt(i, o2Color(o2a + (o2b - o2a) * u, col))
        }
      }
      b.instanceMatrix.needsUpdate = true
      if (b.instanceColor) b.instanceColor.needsUpdate = true
    }

    const w = waterRef.current
    if (w && layout.nWater) {
      const r = WATER_RADIUS * zoom
      // Two-stroke pump (anatomy reference C-5): m = mouth opening, 1 - m ~ operculum opening.
      const mouth = t.pump.mouth
      const operc = t.pump.operculum
      const vBuccal = 0.6 + 0.4 * mouth
      const vGills = 0.4 + 0.6 * operc
      const vOut = operc > 0.5 ? 1.3 * operc : 0.1
      const emit = mouth > 0.5 ? mouth : 0
      for (const s of layout.water) {
        const c = s.path.curve
        const base = c.length > 1e-6 ? (WATER_SPEED * s.flow.speed * dt) / c.length : 0
        // New water enters at the mouth only while it is open.
        s.emitAcc = Math.min(2, s.emitAcc + WATER_EMIT * emit * dt)
        for (let i = s.first; i < s.first + s.count; i++) {
          if (!state.walive[i]) {
            if (s.emitAcc < 1) {
              m.makeScale(0, 0, 0)
              w.setMatrixAt(i, m)
              continue
            }
            s.emitAcc -= 1
            state.walive[i] = 1
            state.wu[i] = Math.random() * 0.02
          }
          const u0 = state.wu[i]
          // In through the open mouth, across the gills all the time, out only while the operculum is open.
          const u = u0 + base * (u0 < zones.gills ? vBuccal : u0 < zones.cavity ? vGills : vOut)
          if (u >= 1) {
            state.walive[i] = 0
            m.makeScale(0, 0, 0)
            w.setMatrixAt(i, m)
            continue
          }
          state.wu[i] = u
          c.pointAt(u, p)
          p.x += state.woff[i * 3]
          p.y += state.woff[i * 3 + 1]
          p.z += state.woff[i * 3 + 2]
          m.makeScale(r, r, r).setPosition(p)
          w.setMatrixAt(i, m)
        }
      }
      w.instanceMatrix.needsUpdate = true
    }
  })

  return (
    <>
      <instancedMesh ref={bloodRef} args={[sphere, bloodMat, MAX_BLOOD]} frustumCulled={false} renderOrder={20} raycast={noRaycast} />
      <instancedMesh ref={waterRef} args={[sphere, waterMat, MAX_WATER]} frustumCulled={false} renderOrder={21} raycast={noRaycast} />
    </>
  )
}

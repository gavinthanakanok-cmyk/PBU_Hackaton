/**
 * Particles moving along flow paths: one InstancedMesh for the steady streams
 * (blood coloured from oxygen, food from its digestion stage, bile) and one for
 * water (gated by the breathing pump). At most
 * MAX_BLOOD + MAX_WATER = 600 instances, shared by every shown system. All
 * per-particle state lives in typed arrays sized once; the frame loop
 * allocates nothing.
 */
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Color, IcosahedronGeometry, Matrix4, MeshBasicMaterial, Vector3, type InstancedMesh } from 'three'
import type { FlowDef } from '../content/systemTypes'
import { BILE, BLOOD_OXY, foodColor, o2Color, waterColor, WATER, WATER_OPACITY } from './colors'
import type { FlowDraw } from './combine'
import type { PathRig, RigPath } from './paths'

export const MAX_BLOOD = 450
export const MAX_WATER = 150
/** World units per second at speed 1 (model TL = 1). */
const BLOOD_SPEED = 0.11
const WATER_SPEED = 0.2
/** Target spacing between particles along a path. */
const BLOOD_SPACING = 0.0045
const WATER_SPACING = 0.007
/**
 * Particle radius and the farthest a particle sits from the path centre line,
 * per kind (QA S-4). Vessels are 0.0011-0.0023 TL in radius, so a blood stream
 * stays inside its vessel and the artery and vein streams in the tail stay
 * apart; water fills the much wider buccal and opercular cavities.
 */
const BLOOD_RADIUS = 0.0016
const BLOOD_SPREAD = 0.0008
const WATER_RADIUS = 0.0034
const WATER_SPREAD = 0.0026
/** Food fills the much wider gut; bile runs in a thin duct (digestive spec), drawn a bit fatter than blood to stand out (QA D-6). */
const FOOD_RADIUS = 0.003
const FOOD_SPREAD = 0.0018
const FOOD_SPACING = 0.006
const BILE_RADIUS = 0.0024
const BILE_SPREAD = 0.0006
const BILE_SPACING = 0.003
/** Per stream kind: dot radius, spread (as a multiple of the stored blood offsets), spacing, follows the heartbeat. */
const STREAM = {
  blood: { radius: BLOOD_RADIUS, spread: 1, spacing: BLOOD_SPACING, surge: true },
  food: { radius: FOOD_RADIUS, spread: FOOD_SPREAD / BLOOD_SPREAD, spacing: FOOD_SPACING, surge: false },
  bile: { radius: BILE_RADIUS, spread: BILE_SPREAD / BLOOD_SPREAD, spacing: BILE_SPACING, surge: false },
} as const
const DEFAULT_STAGE = Float32Array.from([0, 0, 1, 1])
/** Dot size follows the camera distance within these factors (a few pixels wide, never wider than a vessel close up). */
const ZOOM_MIN = 0.6
const ZOOM_MAX = 1.35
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
  /** Stream kind (water slots: 'blood', unused). */
  kind: 'blood' | 'food' | 'bile'
  first: number
  count: number
  emitAcc: number
  /** Position along the whole flow: t = t0 + u * ts (sequential paths add up; _l/_r twins share a span). */
  t0: number
  ts: number
  /** Oxygen (or food stage) profile as flat [t0, v0, t1, v1, ...], or null for o2_start -> o2_end. */
  profile: Float32Array | null
}

const sphere = new IcosahedronGeometry(1, 1)
const m = new Matrix4()
const p = new Vector3()
const col = new Color()
const bileCol = new Color(BILE)
const noRaycast = () => {}

/** Paths whose ids differ only by _l / _r run side by side (spec section 4). */
const twinKey = (id: string) => id.replace(/_[lr]$/, '')

/** Oxygen at fraction t of the whole flow (linear between profile points). */
function o2At(s: Slot, t: number): number {
  const pr = s.profile
  if (!pr) return s.flow.o2_start + (s.flow.o2_end - s.flow.o2_start) * t
  const n = pr.length
  if (t <= pr[0]) return pr[1]
  for (let i = 2; i < n; i += 2) {
    if (t <= pr[i]) {
      const ta = pr[i - 2]
      const span = pr[i] - ta
      return span > 1e-6 ? pr[i - 1] + ((pr[i + 1] - pr[i - 1]) * (t - ta)) / span : pr[i + 1]
    }
  }
  return pr[n - 1]
}

/**
 * Where each path sits in its flow: the flow's paths in order, twins (_l/_r)
 * as one span measured along each twin separately; t runs over the summed
 * length of the spans (spec section 4).
 */
function spans(rig: PathRig, flow: FlowDef): Map<string, { t0: number; ts: number }> {
  const groups: { key: string; len: number; ids: string[] }[] = []
  for (const id of flow.paths) {
    const key = twinKey(id)
    const len = rig.paths.get(id)?.curve.length ?? 0
    const g = groups.find((x) => x.key === key)
    if (g) {
      g.ids.push(id)
      g.len = Math.max(g.len, len)
    } else groups.push({ key, len, ids: [id] })
  }
  const total = groups.reduce((a, g) => a + g.len, 0)
  const out = new Map<string, { t0: number; ts: number }>()
  let at = 0
  for (const g of groups) {
    const t0 = total > 1e-9 ? at / total : 0
    const ts = total > 1e-9 ? g.len / total : 1 / groups.length
    for (const id of g.ids) out.set(id, { t0, ts })
    at += g.len
  }
  return out
}

function plan(rig: PathRig, draws: FlowDraw[]) {
  const blood: Slot[] = []
  const water: Slot[] = []
  for (const { flow: f, paths } of draws) {
    const where = spans(rig, f)
    const kind = f.kind === 'food' || f.kind === 'bile' ? f.kind : 'blood'
    const profile =
      kind === 'food'
        ? f.stage_profile?.length
          ? Float32Array.from(f.stage_profile.flat())
          : DEFAULT_STAGE
        : f.o2_profile?.length
          ? Float32Array.from(f.o2_profile.flat())
          : null
    for (const id of paths) {
      const path = rig.paths.get(id)
      if (!path) continue
      const water_ = f.kind === 'water'
      const w = where.get(id) ?? { t0: 0, ts: 1 }
      const s: Slot = { path, flow: f, water: water_, kind, first: 0, count: 0, emitAcc: 0, t0: w.t0, ts: w.ts, profile }
      if (water_) water.push(s)
      else blood.push(s)
    }
  }
  // The budget is shared by every shown flow: when they want more, each gets the same fraction.
  const share = (slots: Slot[], max: number, spacing: number | null) => {
    const want = slots.map((s) => Math.max(6, Math.round(s.path.curve.length / (spacing ?? STREAM[s.kind].spacing))))
    const total = want.reduce((a, b) => a + b, 0)
    const k = total > max ? max / total : 1
    let at = 0
    slots.forEach((s, i) => {
      s.first = at
      s.count = Math.max(1, Math.min(max - at, Math.floor(want[i] * k)))
      at += s.count
    })
    return at
  }
  return { blood, water, nBlood: share(blood, MAX_BLOOD, null), nWater: share(water, MAX_WATER, WATER_SPACING) }
}

/** Random offsets inside a ball of radius r (per instance, xyz). */
function ballOffsets(n: number, r: number) {
  const out = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    let x = 0
    let y = 0
    let z = 0
    do {
      x = Math.random() * 2 - 1
      y = Math.random() * 2 - 1
      z = Math.random() * 2 - 1
    } while (x * x + y * y + z * z > 1)
    out[i * 3] = x * r
    out[i * 3 + 1] = y * r
    out[i * 3 + 2] = z * r
  }
  return out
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
  flows: FlowDraw[]
  /** Read every frame; owned by the caller. */
  timing: { current: FlowTiming }
  speed: number
  paused: boolean
  /** Water path zones (fractions of length): gill sieve start, opercular cavity start. */
  zones: { gills: number; cavity: number }
}) {
  const bloodRef = useRef<InstancedMesh>(null)
  const waterRef = useRef<InstancedMesh>(null)
  // Both transparent (QA S-1): transparent objects draw after every opaque one and in renderOrder
  // after the faded skin, gills and muscles (layer orders 0-3), so nothing see-through hides the blood.
  const bloodMat = useMemo(
    () => new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 1, depthTest: false, depthWrite: false, toneMapped: false }),
    [],
  )
  const waterMat = useMemo(
    () => new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: WATER_OPACITY, depthTest: false, depthWrite: false, toneMapped: false }),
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
      boff: ballOffsets(MAX_BLOOD, BLOOD_SPREAD),
      woff: ballOffsets(MAX_WATER, WATER_SPREAD),
    }),
    [],
  )

  const layout = useMemo(() => plan(rig, flows), [rig, flows])

  // New flows: spread blood evenly along each path; start water part-way through the pump.
  useEffect(() => {
    for (const s of layout.blood) for (let i = 0; i < s.count; i++) state.bu[s.first + i] = (i + Math.random() * 0.8) / s.count
    for (const s of layout.water)
      for (let i = 0; i < s.count; i++) {
        state.wu[s.first + i] = i / s.count
        state.walive[s.first + i] = i % 2
      }
    const b = bloodRef.current
    const w = waterRef.current
    // instanceColor exists only after the first setColorAt.
    if (b) {
      b.count = layout.nBlood
      for (let i = 0; i < layout.nBlood; i++) b.setColorAt(i, col.set(BLOOD_OXY))
    }
    if (w) {
      w.count = layout.nWater
      for (let i = 0; i < layout.nWater; i++) w.setColorAt(i, col.set(WATER))
    }
  }, [layout, state])

  useFrame(({ camera }, delta) => {
    const dt = paused ? 0 : Math.min(delta, 0.05) * speed
    const t = timing.current
    // Runs after the mixer's useFrame (the model mounts first, same priority), so this frame's pose is read.
    rig.syncMatrices()
    for (const s of layout.blood) rig.refresh(s.path)
    for (const s of layout.water) rig.refresh(s.path)
    // Keep dots a few pixels wide at any zoom.
    const zoom = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, camera.position.length() / 1.1))

    const b = bloodRef.current
    if (b && layout.nBlood) {
      for (const s of layout.blood) {
        const c = s.path.curve
        const k = STREAM[s.kind]
        const r = k.radius * zoom
        const du = c.length > 1e-6 ? (BLOOD_SPEED * s.flow.speed * (k.surge ? t.surge : 1) * dt) / c.length : 0
        for (let i = s.first; i < s.first + s.count; i++) {
          let u = state.bu[i] + du
          if (u >= 1) u -= 1
          state.bu[i] = u
          c.pointAt(u, p)
          p.x += state.boff[i * 3] * k.spread
          p.y += state.boff[i * 3 + 1] * k.spread
          p.z += state.boff[i * 3 + 2] * k.spread
          m.makeScale(r, r, r).setPosition(p)
          b.setMatrixAt(i, m)
          if (s.kind === 'blood') b.setColorAt(i, o2Color(o2At(s, s.t0 + u * s.ts), col))
          else if (s.kind === 'food') b.setColorAt(i, foodColor(o2At(s, s.t0 + u * s.ts), col))
          else b.setColorAt(i, bileCol)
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
          w.setColorAt(i, waterColor(o2At(s, s.t0 + u * s.ts), col))
        }
      }
      w.instanceMatrix.needsUpdate = true
      if (w.instanceColor) w.instanceColor.needsUpdate = true
    }
  })

  return (
    <>
      <instancedMesh ref={bloodRef} args={[sphere, bloodMat, MAX_BLOOD]} frustumCulled={false} renderOrder={20} raycast={noRaycast} />
      <instancedMesh ref={waterRef} args={[sphere, waterMat, MAX_WATER]} frustumCulled={false} renderOrder={21} raycast={noRaycast} />
    </>
  )
}

/**
 * DEV PLACEHOLDER. Stand-in for web/public/models/tilapia.glb until the
 * model-3d agent delivers it. Built from simple primitives whose object names
 * match every model object name in specs/tilapia-external.md section 1, so
 * picking, highlighting, labels and animation UI can all be tested.
 *
 * Orientation follows the glTF export of the spec (Blender head +X, up +Z):
 * in three.js the head points +X, up is +Y, the fish's right side is +Z.
 * Total length is 1 unit, origin at mid-body.
 *
 * Motion is procedural (useFrame), approximating the glTF actions
 * swim / breathe / hover. The real model plays its own actions instead.
 * gill_l / gill_r sit under the opercula: visible while breathe opens them,
 * or when a frozen pose (e.g. breathe at its most-open time) is requested.
 * Internal parts (specs/tilapia-internal.md section 2) come from
 * PlaceholderInternal. Loaded only on the dev server (lazy import in registry.ts).
 */
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { CatmullRomCurve3, DoubleSide, MathUtils, Shape, ShapeGeometry, TubeGeometry, Vector3, type Group } from 'three'
import type { ModelComponentProps } from '../three/types'
import PlaceholderInternal from './PlaceholderInternal'

const PLACEHOLDER_ANIMATIONS = ['swim', 'breathe', 'hover']

// Body ellipsoid: centre x, semi-axes (length, height, half-thickness).
const B = { cx: 0.04, a: 0.4, b: 0.17, c: 0.075 }
const topY = (x: number) => B.b * Math.sqrt(Math.max(0, 1 - ((x - B.cx) / B.a) ** 2))
const surfZ = (x: number, y: number) => B.c * Math.sqrt(Math.max(0, 1 - ((x - B.cx) / B.a) ** 2 - (y / B.b) ** 2))

const COLORS = {
  body: '#8c9e98',
  fin: '#a7b3ad',
  finWarm: '#c99a8a',
  gill: '#728a84',
  gillRed: '#c7303c',
  eye: '#e8b04a',
  dark: '#1d2422',
  mouth: '#a08f86',
  vent: '#b36d66',
  line: '#33413e',
}

function FinMaterial({ color }: { color: string }) {
  return <meshStandardMaterial color={color} roughness={0.7} side={DoubleSide} transparent opacity={0.92} />
}

function makeFinGeometries() {
  // Dorsal: one long fin, spiny front, soft rounded rear.
  const dorsal = new Shape()
  const x0 = 0.3
  const x1 = -0.27
  dorsal.moveTo(x0, topY(x0) - 0.015)
  const spines = 9
  for (let i = 0; i <= spines; i++) {
    const x = MathUtils.lerp(0.28, -0.06, i / spines)
    dorsal.lineTo(x, topY(x) + 0.065)
    if (i < spines) dorsal.lineTo(x - 0.018, topY(x - 0.018) + 0.045)
  }
  dorsal.quadraticCurveTo(-0.2, topY(-0.2) + 0.12, x1, topY(x1) - 0.005)
  for (let i = 0; i <= 10; i++) {
    const x = MathUtils.lerp(x1, x0, i / 10)
    dorsal.lineTo(x, topY(x) - 0.015)
  }

  const anal = new Shape()
  anal.moveTo(-0.11, -topY(-0.11) + 0.012)
  anal.lineTo(-0.13, -topY(-0.13) - 0.06)
  anal.quadraticCurveTo(-0.24, -topY(-0.24) - 0.09, -0.3, -topY(-0.3) + 0.005)
  anal.lineTo(-0.11, -topY(-0.11) + 0.012)

  // Caudal: local to its pivot at the tail base, squared-off (truncate) edge.
  const caudal = new Shape()
  caudal.moveTo(0.03, 0.045)
  caudal.lineTo(-0.15, 0.11)
  caudal.quadraticCurveTo(-0.175, 0, -0.15, -0.11)
  caudal.lineTo(0.03, -0.045)
  caudal.lineTo(0.03, 0.045)

  const pectoral = new Shape()
  pectoral.moveTo(0, 0.015)
  pectoral.lineTo(-0.11, 0.045)
  pectoral.quadraticCurveTo(-0.14, 0.005, -0.1, -0.03)
  pectoral.lineTo(0, -0.015)

  const pelvic = new Shape()
  pelvic.moveTo(0.005, 0.008)
  pelvic.lineTo(-0.08, -0.035)
  pelvic.lineTo(-0.1, -0.06)
  pelvic.lineTo(-0.005, -0.012)

  return {
    dorsal: new ShapeGeometry(dorsal),
    anal: new ShapeGeometry(anal),
    caudal: new ShapeGeometry(caudal),
    pectoral: new ShapeGeometry(pectoral),
    pelvic: new ShapeGeometry(pelvic),
  }
}
type FinGeometries = ReturnType<typeof makeFinGeometries>

/** Lateral line: two segments per side (upper front, lower rear), one object. */
function makeLateralLine(side: 1 | -1) {
  const seg = (xa: number, xb: number, y: (x: number) => number) => {
    const pts: Vector3[] = []
    for (let i = 0; i <= 14; i++) {
      const x = MathUtils.lerp(xa, xb, i / 14)
      const yy = y(x)
      pts.push(new Vector3(x, yy, side * (surfZ(x, yy) + 0.0025)))
    }
    return new TubeGeometry(new CatmullRomCurve3(pts), 40, 0.0035, 6, false)
  }
  return [seg(0.27, -0.1, (x) => topY(x) * 0.55), seg(-0.04, -0.33, () => 0.002)]
}

type LR = { l: Group | null; r: Group | null }
interface SideRefs {
  operculum: LR
  pectoral: LR
  pelvic: LR
}

function Side({ side, refs, geo }: { side: 1 | -1; refs: SideRefs; geo: FinGeometries }) {
  const s = side === 1 ? 'r' : 'l'
  const line = useMemo(() => makeLateralLine(side), [side])
  const eyeZ = surfZ(0.335, 0.035)
  const nosZ = surfZ(0.395, 0.05)
  const pecZ = surfZ(0.17, -0.035) + 0.002
  return (
    <>
      <mesh name={`eye_${s}`} position={[0.335, 0.035, side * (eyeZ - 0.004)]}>
        <sphereGeometry args={[0.024, 20, 14]} />
        <meshStandardMaterial color={COLORS.eye} roughness={0.35} />
        <mesh position={[0.002, 0, side * 0.016]}>
          <sphereGeometry args={[0.013, 16, 12]} />
          <meshStandardMaterial color={COLORS.dark} roughness={0.2} />
        </mesh>
      </mesh>

      <mesh name={`nostril_${s}`} position={[0.395, 0.05, side * nosZ]} scale={[1, 0.8, 0.6]}>
        <sphereGeometry args={[0.008, 12, 8]} />
        <meshStandardMaterial color={COLORS.dark} roughness={0.8} />
      </mesh>

      {/* Gill: red patch between the body and the operculum; seen only when the operculum opens. */}
      <mesh name={`gill_${s}`} position={[B.cx, 0, 0]} scale={[B.a * 1.01, B.b * 1.0, B.c * 1.05]}>
        <sphereGeometry args={[1, 12, 10, side === 1 ? Math.PI - 1.15 : Math.PI + 0.97, 0.18, 1.08, 1.0]} />
        <meshStandardMaterial color={COLORS.gillRed} roughness={0.5} side={DoubleSide} />
      </mesh>

      {/* Operculum: a patch of a slightly larger ellipsoid, hinged at its front edge. */}
      <group
        ref={(g) => {
          refs.operculum[s] = g
        }}
        position={[0.28, 0, side * 0.06]}
      >
        <mesh name={`operculum_${s}`} position={[B.cx - 0.28, 0, -side * 0.06]} scale={[B.a * 1.03, B.b * 1.04, B.c * 1.1]}>
          <sphereGeometry args={[1, 16, 12, side === 1 ? Math.PI - 1.2 : Math.PI + 0.93, 0.27, 0.95, 1.25]} />
          <meshStandardMaterial color={COLORS.gill} roughness={0.55} side={DoubleSide} />
        </mesh>
      </group>

      <group name={`lateral_line_${s}`}>
        {line.map((g, i) => (
          <mesh key={i} geometry={g}>
            <meshStandardMaterial color={COLORS.line} roughness={0.6} />
          </mesh>
        ))}
      </group>

      <group
        ref={(g) => {
          refs.pectoral[s] = g
        }}
        position={[0.17, -0.035, side * pecZ]}
      >
        <mesh name={`fin_pectoral_${s}`} geometry={geo.pectoral}>
          <FinMaterial color={COLORS.fin} />
        </mesh>
      </group>

      <group
        ref={(g) => {
          refs.pelvic[s] = g
        }}
        position={[0.15, -0.15, side * 0.028]}
      >
        <mesh name={`fin_pelvic_${s}`} geometry={geo.pelvic}>
          <FinMaterial color={COLORS.fin} />
        </mesh>
      </group>
    </>
  )
}

export default function PlaceholderFish({ activeAnimation, speed, paused, pose, onReady }: ModelComponentProps) {
  const root = useRef<Group>(null)
  const jaw = useRef<Group>(null)
  const caudal = useRef<Group>(null)
  const sides = useRef<SideRefs>({ operculum: { l: null, r: null }, pectoral: { l: null, r: null }, pelvic: { l: null, r: null } })
  const t = useRef(0)
  const geo = useMemo(makeFinGeometries, [])
  const onReadyRef = useRef(onReady)
  onReadyRef.current = onReady

  useEffect(() => {
    if (root.current) onReadyRef.current(root.current, PLACEHOLDER_ANIMATIONS)
  }, [])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1)
    if (paused) return
    t.current += dt * speed
    // A frozen pose evaluates the same procedural motion at a fixed time.
    const frozen = !activeAnimation && pose ? pose : null
    const time = frozen ? frozen.time : t.current
    const k = 1 - Math.exp(-18 * dt * Math.max(speed, 0.5))
    const damp = (cur: number, target: number) => MathUtils.lerp(cur, target, k)
    const sr = sides.current
    const a = activeAnimation ?? frozen?.action ?? null

    // swim: 1 s loop. Whole-body sway with the tail beating hardest.
    const w = Math.PI * 2 * time
    const swim = a === 'swim'
    if (root.current) {
      root.current.rotation.y = damp(root.current.rotation.y, swim ? 0.1 * Math.sin(w) : 0)
      root.current.position.z = damp(root.current.position.z, swim ? 0.02 * Math.sin(w - 0.6) : 0)
    }
    if (caudal.current) caudal.current.rotation.y = damp(caudal.current.rotation.y, swim ? 0.55 * Math.sin(w - 1.4) : 0)

    // breathe: 2 s loop, phased like tilapia.glb: mouth open / opercula shut at 0 s,
    // mouth shut / opercula widest at 1 s. Opening is exaggerated so the gills show.
    const breathe = a === 'breathe'
    const open = breathe ? (1 - Math.cos(Math.PI * time)) / 2 : 0
    if (jaw.current) jaw.current.rotation.z = damp(jaw.current.rotation.z, breathe ? -0.4 * (1 - open) : 0)
    const gill = 1.2 * open
    if (sr.operculum.r) sr.operculum.r.rotation.y = damp(sr.operculum.r.rotation.y, gill)
    if (sr.operculum.l) sr.operculum.l.rotation.y = damp(sr.operculum.l.rotation.y, -gill)

    // hover: 1.5 s loop. Pectoral fins scull alternately, body still.
    const hv = a === 'hover' ? 1 : 0
    const h = (Math.PI * 2 * time) / 1.5
    const pecBase = 0.35
    if (sr.pectoral.r) sr.pectoral.r.rotation.y = damp(sr.pectoral.r.rotation.y, pecBase + hv * 0.55 * Math.sin(h))
    if (sr.pectoral.l) sr.pectoral.l.rotation.y = damp(sr.pectoral.l.rotation.y, -(pecBase + hv * 0.55 * Math.sin(h + Math.PI)))
    if (sr.pelvic.r) sr.pelvic.r.rotation.y = damp(sr.pelvic.r.rotation.y, 0.25 + hv * 0.15 * Math.sin(h + 0.8))
    if (sr.pelvic.l) sr.pelvic.l.rotation.y = damp(sr.pelvic.l.rotation.y, -(0.25 + hv * 0.15 * Math.sin(h + 0.8 + Math.PI)))
  })

  const ventY = -topY(-0.09) + 0.003
  return (
    <group ref={root} name="placeholder_tilapia">
      <mesh name="body" position={[B.cx, 0, 0]} scale={[B.a, B.b, B.c]}>
        <sphereGeometry args={[1, 48, 32]} />
        <meshStandardMaterial color={COLORS.body} roughness={0.55} metalness={0.05} />
      </mesh>

      <group name="mouth">
        <mesh position={[0.432, -0.004, 0]} scale={[0.034, 0.015, 0.032]}>
          <sphereGeometry args={[1, 16, 12]} />
          <meshStandardMaterial color={COLORS.mouth} roughness={0.6} />
        </mesh>
        <group ref={jaw} position={[0.4, -0.02, 0]}>
          <mesh position={[0.035, -0.008, 0]} scale={[0.036, 0.013, 0.029]}>
            <sphereGeometry args={[1, 16, 12]} />
            <meshStandardMaterial color={COLORS.mouth} roughness={0.6} />
          </mesh>
        </group>
      </group>

      <mesh name="fin_dorsal" geometry={geo.dorsal}>
        <FinMaterial color={COLORS.fin} />
      </mesh>
      <mesh name="fin_anal" geometry={geo.anal}>
        <FinMaterial color={COLORS.finWarm} />
      </mesh>
      <group position={[-0.33, 0, 0]} ref={caudal}>
        <mesh name="fin_caudal" geometry={geo.caudal}>
          <FinMaterial color={COLORS.finWarm} />
        </mesh>
      </group>

      <mesh name="vent" position={[-0.09, ventY, 0]} scale={[1.4, 0.6, 1]}>
        <sphereGeometry args={[0.009, 12, 8]} />
        <meshStandardMaterial color={COLORS.vent} roughness={0.7} />
      </mesh>

      <Side side={1} refs={sides.current} geo={geo} />
      <Side side={-1} refs={sides.current} geo={geo} />
      <PlaceholderInternal />
    </group>
  )
}

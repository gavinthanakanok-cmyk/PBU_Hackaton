/**
 * DEV PLACEHOLDER. Primitive stand-ins for every internal object name in
 * specs/tilapia-internal.md section 2, roughly in anatomical position inside
 * PlaceholderFish's body ellipsoid, so layers, cutaways, the system filter
 * and click-through can be built and tested before the real tilapia.glb has
 * internal parts. Shapes and colours are approximate, not anatomy.
 *
 * Axes as in PlaceholderFish: head +X, up +Y, the fish's right side +Z.
 */
import { useMemo } from 'react'
import { CatmullRomCurve3, MathUtils, TubeGeometry, Vector3 } from 'three'

// Same body ellipsoid as PlaceholderFish.
const B = { cx: 0.04, a: 0.4, b: 0.17, c: 0.075 }
const topY = (x: number) => B.b * Math.sqrt(Math.max(0, 1 - ((x - B.cx) / B.a) ** 2))

const COL = {
  bone: '#ece2c6',
  muscle: '#eab8ac',
  red: '#8e1f2a',
  brain: '#e9b7b0',
  cord: '#f1dca2',
  sinus: '#5b2a4a',
  atrium: '#8a1f2e',
  ventricle: '#b3283a',
  bulbus: '#f0d4d0',
  gut: '#e2b48f',
  stomach: '#d99a8a',
  liver: '#7a3326',
  gall: '#4f8a3c',
  spleen: '#5a1e2a',
  bladder: '#e9eef0',
  kidney: '#6d2028',
  urine: '#efe39a',
  gonad: '#f2c177',
}

function Std({ color, roughness = 0.6 }: { color: string; roughness?: number }) {
  return <meshStandardMaterial color={color} roughness={roughness} />
}

const tube = (pts: [number, number, number][], r: number, seg = 24) =>
  new TubeGeometry(new CatmullRomCurve3(pts.map((p) => new Vector3(...p))), seg, r, 6, false)

function makeGeometries() {
  const ribs = (s: 1 | -1) =>
    [0.17, 0.13, 0.09, 0.05, 0.01, -0.03, -0.07].map((x) =>
      tube(
        [
          [x, 0.066, s * 0.006],
          [x - 0.008, 0.035, s * 0.05],
          [x - 0.016, -0.03, s * 0.058],
          [x - 0.024, -0.085, s * 0.032],
        ],
        0.0022,
        12,
      ),
    )
  // Long coiled intestine (herbivore), packed in the lower body cavity.
  const gut: [number, number, number][] = []
  for (let i = 0; i <= 60; i++) {
    const t = i / 60
    const a = t * Math.PI * 9
    gut.push([0.07 - 0.15 * t + 0.03 * Math.cos(a), -0.075 + 0.028 * Math.sin(a), 0.03 * Math.sin(a * 0.5)])
  }
  const dorsalRays = []
  for (let i = 0; i <= 12; i++) {
    const x = MathUtils.lerp(0.27, -0.24, i / 12)
    const h = i < 9 ? 0.058 : 0.085
    dorsalRays.push({ x, y: topY(x) + h / 2 - 0.01, h })
  }
  return {
    ribsL: ribs(-1),
    ribsR: ribs(1),
    intestine: tube(gut, 0.0065, 160),
    esophagus: tube(
      [
        [0.3, -0.005, 0],
        [0.24, 0.0, 0],
        [0.16, -0.005, 0],
      ],
      0.008,
    ),
    dorsalRays,
  }
}

/** Half-ellipsoid shell of one body side (z > 0 for side 1). */
function SideShell({ name, side, scale, color }: { name: string; side: 1 | -1; scale: number; color: string }) {
  return (
    <mesh name={name} position={[B.cx, 0, 0]} scale={[B.a * scale, B.b * scale, B.c * scale]}>
      <sphereGeometry args={[1, 40, 24, side === 1 ? 0 : Math.PI, Math.PI]} />
      <Std color={color} roughness={0.75} />
    </mesh>
  )
}

export default function PlaceholderInternal() {
  const g = useMemo(makeGeometries, [])
  return (
    <group name="placeholder_internal">
      {/* ---------- muscle ---------- */}
      <SideShell name="myomeres_l" side={-1} scale={0.955} color={COL.muscle} />
      <SideShell name="myomeres_r" side={1} scale={0.955} color={COL.muscle} />
      {([-1, 1] as const).map((s) => (
        <mesh key={s} name={`red_muscle_${s === 1 ? 'r' : 'l'}`} position={[-0.02, 0.012, s * 0.0705]} scale={[0.3, 0.014, 0.004]}>
          <sphereGeometry args={[1, 24, 10]} />
          <Std color={COL.red} />
        </mesh>
      ))}

      {/* ---------- skeleton ---------- */}
      <mesh name="skull" position={[0.355, 0.035, 0]} scale={[0.075, 0.07, 0.045]}>
        <sphereGeometry args={[1, 24, 16]} />
        <Std color={COL.bone} roughness={0.5} />
      </mesh>
      <mesh name="vertebral_column" position={[-0.02, 0.068, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.0075, 0.005, 0.6, 10]} />
        <Std color={COL.bone} roughness={0.5} />
      </mesh>
      <group name="ribs_l">
        {g.ribsL.map((geo, i) => (
          <mesh key={i} geometry={geo}>
            <Std color={COL.bone} roughness={0.5} />
          </mesh>
        ))}
      </group>
      <group name="ribs_r">
        {g.ribsR.map((geo, i) => (
          <mesh key={i} geometry={geo}>
            <Std color={COL.bone} roughness={0.5} />
          </mesh>
        ))}
      </group>
      <group name="fin_rays">
        {g.dorsalRays.map((r, i) => (
          <mesh key={`d${i}`} position={[r.x, r.y, 0]}>
            <boxGeometry args={[0.0025, r.h, 0.003]} />
            <Std color={COL.bone} />
          </mesh>
        ))}
        {[-0.13, -0.17, -0.21, -0.25].map((x, i) => (
          <mesh key={`a${i}`} position={[x, -topY(x) - 0.03, 0]}>
            <boxGeometry args={[0.0025, 0.06, 0.003]} />
            <Std color={COL.bone} />
          </mesh>
        ))}
        {[-0.5, -0.25, 0, 0.25, 0.5].map((a, i) => (
          <mesh key={`c${i}`} position={[-0.4, a * 0.16, 0]} rotation={[0, 0, a * 0.5]}>
            <boxGeometry args={[0.14, 0.0025, 0.003]} />
            <Std color={COL.bone} />
          </mesh>
        ))}
      </group>
      <group name="fin_supports">
        {g.dorsalRays.slice(0, 11).map((r, i) => (
          <mesh key={i} position={[r.x, topY(r.x) - 0.035, 0]} rotation={[0, 0, -0.25]}>
            <boxGeometry args={[0.003, 0.05, 0.004]} />
            <Std color={COL.bone} />
          </mesh>
        ))}
        {[-0.13, -0.17, -0.21].map((x, i) => (
          <mesh key={`a${i}`} position={[x, -topY(x) + 0.03, 0]} rotation={[0, 0, 0.25]}>
            <boxGeometry args={[0.003, 0.045, 0.004]} />
            <Std color={COL.bone} />
          </mesh>
        ))}
        <mesh position={[-0.33, 0, 0]}>
          <boxGeometry args={[0.012, 0.07, 0.006]} />
          <Std color={COL.bone} />
        </mesh>
      </group>
      {([-1, 1] as const).map((s) => (
        <mesh key={s} name={`pectoral_girdle_${s === 1 ? 'r' : 'l'}`} position={[0.215, -0.01, s * 0.05]} rotation={[0, 0, -0.2]}>
          <boxGeometry args={[0.008, 0.15, 0.006]} />
          <Std color={COL.bone} roughness={0.5} />
        </mesh>
      ))}
      <mesh name="pelvic_girdle" position={[0.17, -0.128, 0]}>
        <boxGeometry args={[0.05, 0.007, 0.03]} />
        <Std color={COL.bone} roughness={0.5} />
      </mesh>

      {/* ---------- organs ---------- */}
      <mesh name="brain" position={[0.355, 0.045, 0]} scale={[0.032, 0.017, 0.017]}>
        <sphereGeometry args={[1, 20, 12]} />
        <Std color={COL.brain} />
      </mesh>
      <mesh name="spinal_cord" position={[0.0, 0.081, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.0035, 0.0025, 0.62, 8]} />
        <Std color={COL.cord} />
      </mesh>
      <mesh name="sinus_venosus" position={[0.19, -0.095, 0]} scale={[0.012, 0.01, 0.016]}>
        <sphereGeometry args={[1, 14, 10]} />
        <Std color={COL.sinus} />
      </mesh>
      <mesh name="atrium" position={[0.214, -0.082, 0]} scale={[0.016, 0.014, 0.018]}>
        <sphereGeometry args={[1, 16, 12]} />
        <Std color={COL.atrium} />
      </mesh>
      <mesh name="ventricle" position={[0.236, -0.108, 0]} scale={[0.016, 0.015, 0.015]}>
        <sphereGeometry args={[1, 16, 12]} />
        <Std color={COL.ventricle} />
      </mesh>
      <mesh name="bulbus_arteriosus" position={[0.262, -0.094, 0]} rotation={[0, 0, -0.9]} scale={[0.008, 0.016, 0.008]}>
        <sphereGeometry args={[1, 14, 10]} />
        <Std color={COL.bulbus} />
      </mesh>
      <mesh name="esophagus" geometry={g.esophagus}>
        <Std color={COL.stomach} />
      </mesh>
      <mesh name="stomach" position={[0.105, -0.012, 0.004]} scale={[0.048, 0.024, 0.024]}>
        <sphereGeometry args={[1, 20, 14]} />
        <Std color={COL.stomach} />
      </mesh>
      <mesh name="intestine" geometry={g.intestine}>
        <Std color={COL.gut} />
      </mesh>
      <mesh name="liver" position={[0.15, -0.062, 0]} scale={[0.04, 0.028, 0.05]}>
        <sphereGeometry args={[1, 20, 14]} />
        <Std color={COL.liver} roughness={0.45} />
      </mesh>
      <mesh name="gallbladder" position={[0.128, -0.07, -0.042]}>
        <sphereGeometry args={[0.009, 12, 10]} />
        <Std color={COL.gall} roughness={0.3} />
      </mesh>
      <mesh name="spleen" position={[0.055, -0.028, 0.034]} scale={[0.016, 0.009, 0.009]}>
        <sphereGeometry args={[1, 14, 10]} />
        <Std color={COL.spleen} />
      </mesh>
      <mesh name="swim_bladder" position={[0.0, 0.022, 0]} scale={[0.17, 0.028, 0.034]}>
        <sphereGeometry args={[1, 28, 16]} />
        <Std color={COL.bladder} roughness={0.25} />
      </mesh>
      <mesh name="kidney" position={[0.04, 0.056, 0]} scale={[0.2, 0.007, 0.011]}>
        <sphereGeometry args={[1, 24, 10]} />
        <Std color={COL.kidney} />
      </mesh>
      <mesh name="urinary_bladder" position={[-0.075, -0.09, 0]}>
        <sphereGeometry args={[0.011, 12, 10]} />
        <Std color={COL.urine} roughness={0.35} />
      </mesh>
      {([-1, 1] as const).map((s) => (
        <mesh key={s} name={`gonad_${s === 1 ? 'r' : 'l'}`} position={[-0.02, -0.022, s * 0.022]} scale={[0.065, 0.012, 0.01]}>
          <sphereGeometry args={[1, 18, 10]} />
          <Std color={COL.gonad} />
        </mesh>
      ))}
    </group>
  )
}

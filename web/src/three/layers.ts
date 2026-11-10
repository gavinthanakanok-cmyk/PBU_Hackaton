/**
 * Layer runtime: per-layer visibility, skin fade, system dimming, cutaway
 * clipping with solid-looking cut faces, and click-through (raycast on/off).
 *
 * All material changes go through applyPart(), which only writes what
 * changed and calls material.needsUpdate only when the shader program must
 * change (opaque <-> transparent, cut cap on/off). The per-frame entry points
 * (setZoomFactor, updateCut) allocate nothing.
 */
import { Color, DoubleSide, FrontSide, Mesh, Plane, Vector3, type Material, type Object3D, type Side } from 'three'
import type { LayerId, PartContent } from '../content/types'
import type { PartIndex } from './partIndex'

export type CutMode = 'none' | 'window' | 'half'

/** Inner layers draw first (renderOrder), so faded outer layers blend over finished inner ones. */
export const LAYER_RENDER_ORDER: Record<LayerId, number> = { organ: 0, skeleton: 1, muscle: 2, skin: 3 }
/** Layers that cover what is inside them, and that "open the body wall" cuts. */
const WALL_LAYERS: ReadonlySet<LayerId> = new Set<LayerId>(['skin', 'muscle'])
/** Opacity of parts outside the chosen system. */
export const SYSTEM_DIM = 0.2
/** Below this opacity factor a part no longer blocks clicks, labels or the view. */
export const SEE_THROUGH = 0.5
/** Cut plane sits this far toward the camera from the midline, so flat midline fins are not sliced edge-on. */
const MIDLINE_EPS = 0.002

/** Flat colour of cut faces per layer (organs use their own colour, darkened). */
const CAP_COLORS: Partial<Record<LayerId, Color>> = {
  skin: new Color('#e3b5a8'),
  muscle: new Color('#e9a597'),
  skeleton: new Color('#efe6cc'),
}

export interface ViewParams {
  visible: Record<LayerId, boolean>
  /** Skin slider value, 0..1 (multiplies the material's own opacity). */
  skinOpacity: number
  /** Parts of the chosen system, or null for no filter. */
  systemMembers: ReadonlySet<string> | null
  cut: CutMode
}

interface MatRt {
  m: Material & { color?: Color }
  opacity: number
  transparent: boolean
  depthWrite: boolean
  side: Side
  /** Closed front-sided surface: may show a flat cap colour on its back faces when cut. */
  cappable: boolean
  capColor: Color
  capOn: boolean
}

interface PartRt {
  id: string
  layer: LayerId
  objects: Object3D[]
  meshes: Mesh[]
  mats: MatRt[]
  /** Current opacity factor (layer fade x system dim). */
  factor: number
  visible: boolean
  clipped: boolean
  pickable: boolean
}

const noRaycast = () => {}
/** Each mesh's own raycast (SkinnedMesh overrides Mesh's), kept while it is switched off. */
const ownRaycast = new WeakMap<Mesh, Mesh['raycast']>()

/** Shader patch: when CUT_CAP is defined, back faces (seen only through a cut) get a flat colour. */
function patchCap(m: Material, capColor: Color) {
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uCapColor = { value: capColor }
    shader.fragmentShader =
      'uniform vec3 uCapColor;\n' +
      shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        '#include <dithering_fragment>\n#ifdef CUT_CAP\n  if (!gl_FrontFacing) gl_FragColor = vec4(uCapColor, gl_FragColor.a);\n#endif',
      )
  }
}

export class LayerRuntime {
  readonly parts = new Map<string, PartRt>()
  /** Layers that have at least one part in the model. */
  readonly presentLayers = new Set<LayerId>()
  /** Cut plane, world space. Points with negative distance are clipped. */
  readonly plane = new Plane(new Vector3(0, 0, -1), MIDLINE_EPS)
  private readonly clipArr = [this.plane]
  private readonly axis: Vector3
  private readonly midline: number
  private side = 0
  private zoomFactor = 1
  private params: ViewParams | null = null
  /** Per layer, the part with the most vertices: it stands for the layer's wall. */
  private readonly mainPart = new Map<LayerId, PartRt>()

  constructor(index: PartIndex, parts: PartContent[], lateral: { axis: [number, number, number]; midline: number }) {
    this.axis = new Vector3(...lateral.axis).normalize()
    this.midline = lateral.midline
    for (const p of parts) {
      const objects = index.objects.get(p.id)
      if (!objects) continue
      this.presentLayers.add(p.layer)
      const meshes = index.meshes.get(p.id) ?? []
      const mats: MatRt[] = []
      for (const mesh of meshes) {
        if (!ownRaycast.has(mesh)) ownRaycast.set(mesh, mesh.raycast)
        mesh.renderOrder = LAYER_RENDER_ORDER[p.layer]
        for (const m of (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) as MatRt['m'][]) {
          if (mats.some((x) => x.m === m)) continue
          const capColor = CAP_COLORS[p.layer]?.clone() ?? (m.color ? m.color.clone().multiplyScalar(0.72) : new Color('#b07070'))
          const cappable = m.side === FrontSide
          if (cappable) patchCap(m, capColor)
          mats.push({ m, opacity: m.opacity, transparent: m.transparent, depthWrite: m.depthWrite, side: m.side, cappable, capColor, capOn: false })
        }
      }
      const proxies = index.proxies.get(p.id) ?? []
      for (const m of proxies) if (!ownRaycast.has(m)) ownRaycast.set(m, m.raycast)
      const rt: PartRt = { id: p.id, layer: p.layer, objects, meshes: [...meshes, ...proxies], mats, factor: 1, visible: true, clipped: false, pickable: true }
      this.parts.set(p.id, rt)
      const verts = (r: PartRt) => r.meshes.reduce((n, m) => n + (m.userData.__pickProxy ? 0 : m.geometry.attributes.position.count), 0)
      const cur = this.mainPart.get(p.layer)
      if (!cur || verts(rt) > verts(cur)) this.mainPart.set(p.layer, rt)
    }
  }

  setParams(params: ViewParams) {
    this.params = params
    for (const pr of this.parts.values()) this.applyPart(pr)
  }

  /** Zoom-based skin fade multiplier (1 = no fade). Cheap when unchanged. */
  setZoomFactor(f: number) {
    if (Math.abs(f - this.zoomFactor) < 0.004 && !(f === 1 && this.zoomFactor !== 1)) return
    this.zoomFactor = f
    if (!this.params) return
    for (const pr of this.parts.values()) if (pr.layer === 'skin') this.applyPart(pr)
  }

  /** Point the cut at the body side facing the camera (with hysteresis near the midline). */
  updateCut(cameraPos: Vector3) {
    const d = cameraPos.dot(this.axis) - this.midline
    const s = d >= 0 ? 1 : -1
    if (this.side === s) return
    if (this.side !== 0 && Math.abs(d) < 0.04 * cameraPos.length()) return
    this.side = s
    // Keep points with s * lateral <= EPS:  n = -s * axis, constant = s * midline + EPS.
    this.plane.normal.copy(this.axis).multiplyScalar(-s)
    this.plane.constant = s * this.midline + MIDLINE_EPS
  }

  /** Effective opacity factor of a part (0 when its layer is hidden). */
  factorOf(id: string): number {
    const pr = this.parts.get(id)
    return pr && pr.visible ? pr.factor : 0
  }

  layerOf(id: string): LayerId | undefined {
    return this.parts.get(id)?.layer
  }

  isClipped(id: string): boolean {
    return this.parts.get(id)?.clipped ?? false
  }

  /**
   * True when an outer wall layer (skin, muscle) that is visible, solid
   * enough and not cut away hides this layer.
   */
  isCovered(layer: LayerId): boolean {
    const p = this.params
    if (!p) return false
    for (const wall of WALL_LAYERS) {
      if (LAYER_RENDER_ORDER[wall] <= LAYER_RENDER_ORDER[layer]) continue
      if (!p.visible[wall] || p.cut !== 'none') continue
      if (this.layerFactor(wall) >= SEE_THROUGH) return true
    }
    return false
  }

  /** Opacity factor of a layer's largest part (e.g. body, myomeres): skin fade and system dimming both count. */
  private layerFactor(layer: LayerId): number {
    return this.mainPart.get(layer)?.factor ?? 0
  }

  /** Is the body wall (skin/muscle) solid and closed? Used for label occlusion by the body hull. */
  wallSolid(): boolean {
    return this.isCovered('organ')
  }

  private applyPart(pr: PartRt) {
    const p = this.params!
    const visible = p.visible[pr.layer]
    if (visible !== pr.visible) {
      pr.visible = visible
      for (const o of pr.objects) o.visible = visible
    }
    let factor = pr.layer === 'skin' ? p.skinOpacity * this.zoomFactor : 1
    if (p.systemMembers && !p.systemMembers.has(pr.id)) factor = Math.min(factor, SYSTEM_DIM)
    pr.factor = factor
    const clipped = p.cut === 'half' || (p.cut === 'window' && WALL_LAYERS.has(pr.layer))
    pr.clipped = clipped
    const faded = factor < 0.995

    for (const r of pr.mats) {
      const m = r.m
      let program = false
      const transparent = r.transparent || faded
      if (m.transparent !== transparent) {
        m.transparent = transparent
        program = true
      }
      m.opacity = r.opacity * factor
      m.depthWrite = faded ? false : r.depthWrite
      const planes = clipped ? this.clipArr : null
      if (m.clippingPlanes !== planes) m.clippingPlanes = planes
      const capOn = clipped && r.cappable
      if (capOn !== r.capOn) {
        r.capOn = capOn
        m.side = capOn ? DoubleSide : r.side
        m.defines ??= {}
        if (capOn) m.defines.CUT_CAP = ''
        else delete m.defines.CUT_CAP
        program = true
      }
      if (program) m.needsUpdate = true
    }

    const pickable = visible && factor >= SEE_THROUGH
    if (pickable !== pr.pickable) {
      pr.pickable = pickable
      for (const mesh of pr.meshes) mesh.raycast = pickable ? (ownRaycast.get(mesh) ?? Mesh.prototype.raycast) : noRaycast
    }
  }

  /** Is this world point removed by the cut for this part? */
  pointClipped(id: string, point: Vector3): boolean {
    const pr = this.parts.get(id)
    return !!pr?.clipped && this.plane.distanceToPoint(point) < 0
  }
}

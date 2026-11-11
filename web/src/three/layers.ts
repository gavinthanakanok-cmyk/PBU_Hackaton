/**
 * Layer runtime: per-layer visibility, skin fade, system dimming, cutaway
 * clipping with solid-looking cut faces, and click-through (raycast on/off).
 *
 * All material changes go through applyPart(), which only writes what
 * changed and calls material.needsUpdate only when the shader program must
 * change (opaque <-> transparent, cut on/off). The per-frame entry points
 * (setZoomFactor, updateCut) allocate nothing.
 *
 * The cut is done in the model's rest pose (QA N-3): every part mesh gets an
 * `aRest` attribute with its vertices' skinned positions at load (mesh-local),
 * and the shader discards fragments whose rest position is on the cut side of
 * the plane. The cut therefore follows the body while it swims: a tail that
 * bends toward the camera stays half-cut instead of vanishing, and midline fins
 * never cross the plane. Picking and labels test the same rest positions.
 */
import {
  BufferAttribute,
  Color,
  DoubleSide,
  FrontSide,
  Mesh,
  Plane,
  Vector3,
  Vector4,
  type Intersection,
  type Material,
  type Object3D,
  type Side,
  type Texture,
  type WebGLProgramParametersWithUniforms,
} from 'three'
import type { LayerId, PartContent } from '../content/types'
import type { PartIndex } from './partIndex'

export type CutMode = 'none' | 'window' | 'half'

/** Inner layers draw first (renderOrder), so faded outer layers blend over finished inner ones. */
export const LAYER_RENDER_ORDER: Record<LayerId, number> = { organ: 0, skeleton: 1, muscle: 2, skin: 3 }
/** Layers that cover what is inside them, and that "open the body wall" cuts. */
const WALL_LAYERS: ReadonlySet<LayerId> = new Set<LayerId>(['skin', 'muscle'])
/** Opacity of parts outside the chosen system. */
export const SYSTEM_DIM = 0.2
/** Opacity of skin parts a simulation step points at (gill, operculum, mouth): visible, yet see-through. */
const LIFTED_SKIN = 0.7
/** Opacity of context parts (see ViewParams.contextIds); at SEE_THROUGH so they can still be tapped. */
const CONTEXT_OPACITY = 0.5
/** Below this opacity factor a part no longer blocks clicks, labels or the view. */
export const SEE_THROUGH = 0.5
/** Cut plane sits this far toward the camera from the midline, so flat midline fins are not sliced edge-on. */
const MIDLINE_EPS = 0.002
/** Camera layer for parts that cannot be seen at all (inside an opaque, uncut skin): not drawn, not picked. */
const CULLED_LAYER = 31

/**
 * Flat colour of cut faces for textured parts, per layer (sRGB hex). Untextured
 * parts use their own colour. Skin has no thickness: its inside is drawn as
 * shaded, darkened skin instead of a flat "meat" colour (QA N-11).
 */
const CAP_COLORS: Partial<Record<LayerId, string>> = {
  muscle: '#e9a597',
  skeleton: '#efe6cc',
}
/** Skin seen from inside: its own shading times this. */
const SKIN_INSIDE_SHADE = 0.62
/** Untextured parts: cut face = own colour times this (organs a little darker, so the cut reads as a section). */
const OWN_CAP_SHADE: Record<LayerId, number> = { organ: 0.72, skeleton: 0.95, muscle: 0.85, skin: 0.8 }

/** Side of the canvas a colour map is shrunk to before averaging. */
const AVG_SIZE = 32
const mapAverage = new WeakMap<Texture, Color | null>()
let avgCanvas: HTMLCanvasElement | null = null
const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4))

/**
 * Average colour of a colour map (linear working space), computed once per
 * texture at load. Textured organs keep a white material colour, so their cut
 * face takes this instead (QA R-1). Null when the image cannot be read.
 */
function averageMapColor(tex: Texture): Color | null {
  if (mapAverage.has(tex)) return mapAverage.get(tex)!
  let out: Color | null = null
  const img = tex.image as CanvasImageSource | undefined
  try {
    if (img && typeof document !== 'undefined') {
      avgCanvas ??= document.createElement('canvas')
      avgCanvas.width = avgCanvas.height = AVG_SIZE
      const ctx = avgCanvas.getContext('2d', { willReadFrequently: true })
      if (ctx) {
        ctx.clearRect(0, 0, AVG_SIZE, AVG_SIZE)
        ctx.drawImage(img, 0, 0, AVG_SIZE, AVG_SIZE)
        const d = ctx.getImageData(0, 0, AVG_SIZE, AVG_SIZE).data
        let r = 0, g = 0, b = 0, w = 0
        for (let i = 0; i < d.length; i += 4) {
          const a = d[i + 3] / 255
          r += toLinear(d[i] / 255) * a
          g += toLinear(d[i + 1] / 255) * a
          b += toLinear(d[i + 2] / 255) * a
          w += a
        }
        // Colour maps are sRGB; a non-colour (linear) map is averaged as stored.
        if (w > 0) out = new Color().setRGB(r / w, g / w, b / w)
      }
    }
  } catch {
    out = null
  }
  mapAverage.set(tex, out)
  return out
}

/** Cut-face colour of a cappable material (linear). */
function capColorOf(m: MatRt['m'], layer: LayerId): Color {
  const hex = m.map ? CAP_COLORS[layer] : undefined
  if (hex) return new Color(hex)
  if (!m.color) return new Color('#b07070')
  const own = m.color.clone()
  if (m.map) {
    const avg = averageMapColor(m.map)
    if (avg) own.multiply(avg)
  }
  return own.multiplyScalar(OWN_CAP_SHADE[layer])
}

export interface ViewParams {
  visible: Record<LayerId, boolean>
  /** Skin slider value, 0..1 (multiplies the material's own opacity). */
  skinOpacity: number
  /** Parts of the chosen system, or null for no filter. */
  systemMembers: ReadonlySet<string> | null
  cut: CutMode
  /** Skin-layer parts kept at least LIFTED_SKIN opaque despite the skin slider (e.g. the gill in a simulation step). */
  liftIds?: ReadonlySet<string> | null
  /** Parts outside the system that a step points at (e.g. muscles that receive blood): half see-through, not dimmed. */
  contextIds?: ReadonlySet<string> | null
}

interface MatRt {
  m: Material & { color?: Color; map?: Texture | null }
  opacity: number
  transparent: boolean
  depthWrite: boolean
  side: Side
  /** Closed front-sided surface: may show a cap on its back faces when cut. */
  cappable: boolean
  cutOn: boolean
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
  /** Entirely inside the body's bounds: can be skipped when the skin is opaque and uncut. */
  enclosed: boolean
  culled: boolean
}

/** A material's look as loaded, kept on the material so a re-mounted cached scene starts clean. */
interface OrigLook {
  opacity: number
  transparent: boolean
  depthWrite: boolean
  side: Side
}
function origLook(m: Material): OrigLook {
  const o = (m.userData.__layerOrig ??= { opacity: m.opacity, transparent: m.transparent, depthWrite: m.depthWrite, side: m.side }) as OrigLook
  return o
}
/** See-through by design (e.g. fins with alpha), as opposed to faded by the skin slider. */
export function isDesignTransparent(m: Material): boolean {
  return origLook(m).transparent
}

const noRaycast = () => {}
/** Each mesh's own raycast (SkinnedMesh overrides Mesh's), kept while it is switched off. */
const ownRaycast = new WeakMap<Mesh, Mesh['raycast']>()

/** Shared GLSL patch source; one function so all patched materials share a program cache key. */
export interface CutUniforms {
  uCutPlane: { value: Vector4 }
}
export interface CapUniforms {
  uCapColor: { value: Color }
  uCapShade: { value: number }
}

/**
 * Shader patch used by the visible materials and by the label visibility pass:
 * - CUT_ON: discard fragments whose rest-pose world position is on the cut side.
 * - CUT_CAP: back faces (seen only through the cut) get a flat cap colour, or
 *   (uCapShade > 0) their own shading darkened. Written after tone mapping and
 *   before the sRGB output conversion, so uCapColor shows as its hex (QA N-2).
 */
export function patchCutShader(shader: WebGLProgramParametersWithUniforms, cut: CutUniforms, cap: CapUniforms | null) {
  Object.assign(shader.uniforms, cut, cap ?? {})
  shader.vertexShader =
    '#ifdef CUT_ON\nattribute vec3 aRest;\nvarying vec3 vCutPos;\n#endif\n' +
    shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n#ifdef CUT_ON\n  vCutPos = (modelMatrix * vec4(aRest, 1.0)).xyz;\n#endif')
  shader.fragmentShader =
    '#ifdef CUT_ON\nuniform vec4 uCutPlane;\nvarying vec3 vCutPos;\n#endif\n#ifdef CUT_CAP\nuniform vec3 uCapColor;\nuniform float uCapShade;\n#endif\n' +
    shader.fragmentShader
      .replace('void main() {', 'void main() {\n#ifdef CUT_ON\n  if (dot(uCutPlane.xyz, vCutPos) + uCutPlane.w < 0.0) discard;\n#endif')
      .replace(
        '#include <colorspace_fragment>',
        '#ifdef CUT_CAP\n  if (!gl_FrontFacing) gl_FragColor.rgb = uCapShade > 0.0 ? gl_FragColor.rgb * uCapShade : uCapColor;\n#endif\n#include <colorspace_fragment>',
      )
}

const v = new Vector3()

/**
 * Store each vertex's skinned position at the current (rest) pose as `aRest`.
 * Cached on the geometry, so a re-mounted, already-animated cached scene keeps
 * the positions from its first load.
 */
function ensureRest(mesh: Mesh) {
  const g = mesh.geometry
  if (g.getAttribute('aRest')) return
  const n = g.attributes.position.count
  const arr = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    mesh.getVertexPosition(i, v)
    arr[i * 3] = v.x
    arr[i * 3 + 1] = v.y
    arr[i * 3 + 2] = v.z
  }
  g.setAttribute('aRest', new BufferAttribute(arr, 3))
}

/** Rest-pose world position of a vertex (falls back to the live position if the mesh has no `aRest`). */
export function restWorld(mesh: Mesh, vertex: number, target: Vector3): Vector3 {
  const rest = mesh.geometry.getAttribute('aRest')
  if (!rest) return mesh.localToWorld(mesh.getVertexPosition(vertex, target))
  return target.fromBufferAttribute(rest, vertex).applyMatrix4(mesh.matrixWorld)
}

const ta = new Vector3()
const tb = new Vector3()
/** Rest-pose world position of a raycast hit on a part mesh. */
export function restPointOfHit(h: Intersection, target: Vector3): Vector3 {
  const mesh = h.object as Mesh
  const rest = mesh.isMesh ? mesh.geometry.getAttribute('aRest') : undefined
  if (!rest || !h.face || !h.barycoord) return target.copy(h.point)
  const { a, b, c } = h.face
  target.fromBufferAttribute(rest, a).multiplyScalar(h.barycoord.x)
  target.add(ta.fromBufferAttribute(rest, b).multiplyScalar(h.barycoord.y))
  target.add(tb.fromBufferAttribute(rest, c).multiplyScalar(h.barycoord.z))
  return target.applyMatrix4(mesh.matrixWorld)
}

export class LayerRuntime {
  readonly parts = new Map<string, PartRt>()
  /** Layers that have at least one part in the model. */
  readonly presentLayers = new Set<LayerId>()
  /** Cut plane, rest-pose world space. Points with negative distance are clipped. */
  readonly plane = new Plane(new Vector3(0, 0, -1), MIDLINE_EPS)
  /** The same plane as a shader uniform, shared by every patched material. */
  readonly cutUniforms: CutUniforms = { uCutPlane: { value: new Vector4(0, 0, -1, MIDLINE_EPS) } }
  /** Bumped whenever what is drawn changes (layers, fade, cut, cull): the label visibility pass re-runs. */
  version = 0
  private readonly axis: Vector3
  private readonly midline: number
  private side = 0
  private zoomFactor = 1
  private params: ViewParams | null = null
  private culled = false
  /** Per layer, the part with the most vertices: it stands for the layer's wall. */
  private readonly mainPart = new Map<LayerId, PartRt>()

  constructor(index: PartIndex, parts: PartContent[], lateral: { axis: [number, number, number]; midline: number }) {
    this.axis = new Vector3(...lateral.axis).normalize()
    this.midline = lateral.midline
    const cut = this.cutUniforms
    for (const p of parts) {
      const objects = index.objects.get(p.id)
      if (!objects) continue
      this.presentLayers.add(p.layer)
      const meshes = index.meshes.get(p.id) ?? []
      const mats: MatRt[] = []
      for (const mesh of meshes) {
        if (!ownRaycast.has(mesh)) ownRaycast.set(mesh, mesh.raycast)
        mesh.raycast = ownRaycast.get(mesh)!
        mesh.renderOrder = LAYER_RENDER_ORDER[p.layer]
        mesh.layers.set(0)
        ensureRest(mesh)
        for (const m of (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) as MatRt['m'][]) {
          if (mats.some((x) => x.m === m)) continue
          // Start from the loaded look (a cached scene may still carry a previous runtime's state).
          const o = origLook(m)
          m.opacity = o.opacity
          m.transparent = o.transparent
          m.depthWrite = o.depthWrite
          m.side = o.side
          if (m.defines) {
            delete m.defines.CUT_ON
            delete m.defines.CUT_CAP
          }
          m.needsUpdate = true
          const cappable = m.side === FrontSide
          const textured = !!m.map
          let cap: CapUniforms | null = null
          if (cappable) {
            cap = { uCapColor: { value: capColorOf(m, p.layer) }, uCapShade: { value: textured && p.layer === 'skin' ? SKIN_INSIDE_SHADE : 0 } }
          }
          m.onBeforeCompile = (shader) => patchCutShader(shader, cut, cap)
          mats.push({ m, opacity: o.opacity, transparent: o.transparent, depthWrite: o.depthWrite, side: o.side, cappable, cutOn: false })
        }
      }
      const proxies = index.proxies.get(p.id) ?? []
      for (const m of proxies) {
        if (!ownRaycast.has(m)) ownRaycast.set(m, m.raycast)
        m.raycast = ownRaycast.get(m)!
        m.layers.set(0)
      }
      const rt: PartRt = {
        id: p.id,
        layer: p.layer,
        objects,
        meshes: [...meshes, ...proxies],
        mats,
        factor: 1,
        visible: true,
        clipped: false,
        pickable: true,
        enclosed: false,
        culled: false,
      }
      this.parts.set(p.id, rt)
      const verts = (r: PartRt) => r.meshes.reduce((n, m) => n + (m.userData.__pickProxy ? 0 : m.geometry.attributes.position.count), 0)
      const cur = this.mainPart.get(p.layer)
      if (!cur || verts(rt) > verts(cur)) this.mainPart.set(p.layer, rt)
    }
    this.markEnclosed(index)
  }

  /** Inner-layer parts whose bounds lie inside the main skin part's bounds (e.g. not the fin rays inside see-through fins). */
  private markEnclosed(index: PartIndex) {
    const skin = this.mainPart.get('skin')
    const outer = skin ? index.boxes.get(skin.id) : undefined
    if (!outer) return
    const tol = 0.002
    for (const pr of this.parts.values()) {
      if (pr.layer === 'skin') continue
      const b = index.boxes.get(pr.id)
      pr.enclosed =
        !!b &&
        b.min.x >= outer.min.x - tol &&
        b.min.y >= outer.min.y - tol &&
        b.min.z >= outer.min.z - tol &&
        b.max.x <= outer.max.x + tol &&
        b.max.y <= outer.max.y + tol &&
        b.max.z <= outer.max.z + tol
    }
  }

  setParams(params: ViewParams) {
    this.params = params
    for (const pr of this.parts.values()) this.applyPart(pr)
    this.updateCull()
    this.version++
  }

  /** Zoom-based skin fade multiplier (1 = no fade). Cheap when unchanged. */
  setZoomFactor(f: number) {
    if (Math.abs(f - this.zoomFactor) < 0.004 && !(f === 1 && this.zoomFactor !== 1)) return
    this.zoomFactor = f
    if (!this.params) return
    for (const pr of this.parts.values()) if (pr.layer === 'skin') this.applyPart(pr)
    this.updateCull()
    this.version++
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
    this.cutUniforms.uCutPlane.value.set(this.plane.normal.x, this.plane.normal.y, this.plane.normal.z, this.plane.constant)
    this.version++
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

  /** Not drawn this frame because it is sealed inside an opaque, uncut skin. */
  isCulled(id: string): boolean {
    return this.parts.get(id)?.culled ?? false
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

  /**
   * Perf (QA N-5): with the skin fully opaque and uncut, nothing sealed inside it
   * can be seen, so those parts move to a camera layer that is neither drawn nor
   * raycast. Cheap: only Object3D.layers changes, no shader recompiles.
   */
  private updateCull() {
    const p = this.params
    if (!p) return
    const cull = p.visible.skin && p.cut === 'none' && this.layerFactor('skin') >= 0.995
    if (cull === this.culled) return
    this.culled = cull
    for (const pr of this.parts.values()) {
      const c = cull && pr.enclosed
      if (c === pr.culled) continue
      pr.culled = c
      for (const mesh of pr.meshes) mesh.layers.set(c ? CULLED_LAYER : 0)
    }
  }

  private applyPart(pr: PartRt) {
    const p = this.params!
    const visible = p.visible[pr.layer]
    if (visible !== pr.visible) {
      pr.visible = visible
      for (const o of pr.objects) o.visible = visible
    }
    const skin = pr.layer === 'skin'
    let factor = skin ? p.skinOpacity * this.zoomFactor : 1
    if (p.contextIds?.has(pr.id)) factor = skin ? Math.max(factor, CONTEXT_OPACITY) : CONTEXT_OPACITY
    else if (p.systemMembers && !p.systemMembers.has(pr.id)) factor = Math.min(factor, SYSTEM_DIM)
    if (skin && p.liftIds?.has(pr.id)) factor = Math.max(factor, LIFTED_SKIN)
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
      if (clipped !== r.cutOn) {
        r.cutOn = clipped
        const capOn = clipped && r.cappable
        m.side = capOn ? DoubleSide : r.side
        m.defines ??= {}
        if (clipped) m.defines.CUT_ON = ''
        else delete m.defines.CUT_ON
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

  /** Is this rest-pose world point removed by the cut for this part? */
  pointClipped(id: string, restPoint: Vector3): boolean {
    const pr = this.parts.get(id)
    return !!pr?.clipped && this.plane.distanceToPoint(restPoint) < 0
  }
}

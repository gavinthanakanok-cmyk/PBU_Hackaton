/**
 * Label visibility pass (QA N-1, N-8): a small, throttled ID render of the
 * model. Each part is drawn in a flat colour that encodes its index, with the
 * same cut, culling and fading rules as the real view, into a low-resolution
 * render target that is read back asynchronously. A label is shown only when
 * its part actually owns a pixel near the label point, so organs sealed inside
 * an opaque skin, or a gill under a closed operculum, get no label.
 *
 * Encoding: opaque parts write their index to R (with depth). Parts that are
 * see-through by design (fins with alpha, the urinary bladder) write their
 * index to G additively without depth, so what lies behind them (fin rays)
 * keeps its R value and both count as visible.
 */
import {
  AdditiveBlending,
  Color,
  LinearSRGBColorSpace,
  MeshBasicMaterial,
  NoBlending,
  WebGLRenderTarget,
  type Camera,
  type Material,
  type Mesh,
  type Object3D,
  type WebGLRenderer,
} from 'three'
import { SEE_THROUGH, isDesignTransparent, patchCutShader, type LayerRuntime } from './layers'
import type { PartIndex } from './partIndex'

/** Longest side of the ID buffer, in pixels. */
const MAX_SIDE = 320
const OCCLUDER_ID = 255

interface Entry {
  mesh: Mesh
  part: string | null
  saved: Material | Material[] | null
}

export class VisibilityPass {
  /** Part id -> index written to the ID buffer (1..254). */
  readonly ids = new Map<string, number>()
  /** Part id -> channel (0 = R for opaque parts, 1 = G for see-through ones). */
  readonly channel = new Map<string, 0 | 1>()
  width = 0
  height = 0
  busy = false
  private readonly entries: Entry[] = []
  private readonly idMats = new Map<Material, MeshBasicMaterial>()
  private readonly hidden = new MeshBasicMaterial({ visible: false })
  private readonly occluder: MeshBasicMaterial
  private readonly rt = new WebGLRenderTarget(1, 1, { depthBuffer: true })
  private buf = new Uint8Array(4)
  private readonly clear = new Color()
  private failed = false

  private readonly root: Object3D
  private readonly runtime: LayerRuntime

  constructor(root: Object3D, index: PartIndex, runtime: LayerRuntime) {
    this.root = root
    this.runtime = runtime
    let n = 0
    for (const [id, meshes] of index.meshes) {
      if (n >= OCCLUDER_ID - 1) break
      this.ids.set(id, ++n)
      const m0 = meshes[0]?.material
      const first = Array.isArray(m0) ? m0[0] : m0
      this.channel.set(id, first && isDesignTransparent(first) ? 1 : 0)
    }
    const partOf = new Map<Mesh, string>()
    for (const [id, meshes] of index.meshes) for (const m of meshes) partOf.set(m, id)
    root.traverse((o) => {
      const mesh = o as Mesh
      if (!mesh.isMesh || mesh.userData.__pickProxy) return
      this.entries.push({ mesh, part: partOf.get(mesh) ?? null, saved: null })
    })
    this.occluder = this.makeMat(OCCLUDER_ID, 0)
  }

  private makeMat(id: number, channel: 0 | 1): MeshBasicMaterial {
    const m = new MeshBasicMaterial({ toneMapped: false, fog: false })
    m.color.setRGB(channel === 0 ? id / 255 : 0, channel === 1 ? id / 255 : 0, 0, LinearSRGBColorSpace)
    if (channel === 1) {
      m.transparent = true
      m.blending = AdditiveBlending
      m.depthWrite = false
    } else m.blending = NoBlending
    const cut = this.runtime.cutUniforms
    m.onBeforeCompile = (shader) => patchCutShader(shader, cut, null)
    return m
  }

  /** ID material standing in for `orig`, synced to its side and cut state. */
  private idMat(orig: Material, part: string): Material {
    let m = this.idMats.get(orig)
    if (!m) {
      m = this.makeMat(this.ids.get(part) ?? OCCLUDER_ID, this.channel.get(part) ?? 0)
      this.idMats.set(orig, m)
    }
    m.side = orig.side
    const cutOn = orig.defines?.CUT_ON !== undefined
    if (cutOn !== (m.defines?.CUT_ON !== undefined)) {
      m.defines ??= {}
      if (cutOn) m.defines.CUT_ON = ''
      else delete m.defines.CUT_ON
      m.needsUpdate = true
    }
    return m
  }

  /** Render the ID buffer for this camera and read it back. Resolves with the pixels (bottom row first). */
  async run(gl: WebGLRenderer, camera: Camera, cssW: number, cssH: number): Promise<Uint8Array | null> {
    if (this.busy || this.failed) return null
    this.busy = true
    try {
      const s = Math.min(1, MAX_SIDE / Math.max(1, cssW, cssH))
      const w = Math.max(1, Math.round(cssW * s))
      const h = Math.max(1, Math.round(cssH * s))
      if (w !== this.width || h !== this.height) {
        this.rt.setSize(w, h)
        this.width = w
        this.height = h
        this.buf = new Uint8Array(w * h * 4)
      }
      const rt = this.runtime
      for (const e of this.entries) {
        const mesh = e.mesh
        e.saved = mesh.material
        if (!e.part) mesh.material = this.occluder
        else if (rt.factorOf(e.part) < SEE_THROUGH) mesh.material = this.hidden
        else {
          const part = e.part
          mesh.material = Array.isArray(e.saved) ? e.saved.map((m) => this.idMat(m, part)) : this.idMat(e.saved, part)
        }
      }
      const prevTarget = gl.getRenderTarget()
      gl.getClearColor(this.clear)
      const prevAlpha = gl.getClearAlpha()
      try {
        gl.setRenderTarget(this.rt)
        gl.setClearColor(0x000000, 0)
        gl.clear()
        gl.render(this.root, camera)
      } finally {
        gl.setRenderTarget(prevTarget)
        gl.setClearColor(this.clear, prevAlpha)
        for (const e of this.entries) {
          if (e.saved) e.mesh.material = e.saved
          e.saved = null
        }
      }
      const buf = this.buf
      if (typeof gl.readRenderTargetPixelsAsync === 'function') await gl.readRenderTargetPixelsAsync(this.rt, 0, 0, w, h, buf)
      else gl.readRenderTargetPixels(this.rt, 0, 0, w, h, buf)
      return buf !== this.buf ? null : buf
    } catch (err) {
      console.warn('[labels] visibility pass failed; labels fall back to showing every part.', err)
      this.failed = true
      return null
    } finally {
      this.busy = false
    }
  }

  /** Did the last buffer show this part within one pixel of NDC (x, y)? */
  sees(buf: Uint8Array, part: string, ndcX: number, ndcY: number): boolean {
    const id = this.ids.get(part)
    if (!id) return false
    const ch = this.channel.get(part) ?? 0
    const w = this.width
    const h = this.height
    const cx = Math.floor(((ndcX + 1) / 2) * w)
    const cy = Math.floor(((ndcY + 1) / 2) * h)
    for (let dy = -1; dy <= 1; dy++) {
      const y = cy + dy
      if (y < 0 || y >= h) continue
      for (let dx = -1; dx <= 1; dx++) {
        const x = cx + dx
        if (x < 0 || x >= w) continue
        const i = (y * w + x) * 4
        if (buf[i + ch] === id) return true
      }
    }
    return false
  }

  /** True once the pass has failed (e.g. no readback support): callers should not rely on it. */
  get broken() {
    return this.failed
  }

  /** Frees GPU resources; they are re-created if the pass runs again (StrictMode re-mounts). */
  dispose() {
    this.rt.dispose()
    this.hidden.dispose()
    this.occluder.dispose()
    for (const m of this.idMats.values()) m.dispose()
  }
}

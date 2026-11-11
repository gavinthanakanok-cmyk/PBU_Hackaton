/**
 * Peristalsis (digestive spec section 3), drawn in the vertex shader: the gut
 * meshes bulge outward along their normals before skinning, so the bulge rides
 * on the swimming body, the cut shader and the layer fading keep working.
 * With the model's `_GUT_T` vertex attribute (0..1 along the gut) the bulge is
 * a wave that travels from the oesophagus to the vent; without it every gut
 * mesh swells and relaxes gently together.
 */
import { Color, type BufferAttribute, type Material, type Mesh, type WebGLProgramParametersWithUniforms, type WebGLRenderer } from 'three'

/** World units (TL = 1): the wave's bulge (about a third to half the tube radius, QA D-2), and the softer uniform swell used without `_GUT_T`. */
const WAVE_AMP = 0.003
const PULSE_AMP = 0.0012
/** Waves along the whole gut at once, and waves passing a point per second. */
const WAVES = 5
const FREQ = 0.45
/** Tint at the crest of the wave (contracting muscle, warm pink) and how far toward it the crest goes. */
const GLOW = new Color('#d8573f')
const GLOW_MIX = 0.6
/** glTF custom attributes keep their underscore; three's GLTFLoader lower-cases the name. */
const GUT_T_NAMES = ['_gut_t', '_GUT_T']

type Compile = (shader: WebGLProgramParametersWithUniforms, renderer: WebGLRenderer) => void

interface Patched {
  m: Material
  prev: Compile
}

const VERT = `
#ifdef GUT_WAVE
#ifdef GUT_T
  float gutW = sin(6.2831853 * (aGutT * uGutWaves - uGutTime * uGutFreq));
  gutW = gutW > 0.0 ? gutW * gutW * gutW : 0.0;
#else
  float gutW = 0.5 + 0.5 * sin(6.2831853 * uGutTime * uGutFreq);
#endif
  transformed += normalize(normal) * uGutAmp * gutW;
  vGutW = gutW;
#endif
`

/** The bulge is also tinted, so the wave reads at a glance even where it is only a few pixels wide (QA D-2). */
const FRAG = `
#ifdef GUT_WAVE
  diffuseColor.rgb = mix(diffuseColor.rgb, uGutGlow, clamp(vGutW, 0.0, 1.0) * uGutGlowMix);
#endif
`

export class GutWave {
  /** True when at least one mesh carries `_GUT_T` (travelling wave). */
  readonly wave: boolean
  private readonly time = { value: 0 }
  private readonly patched: Patched[] = []

  constructor(meshes: Mesh[]) {
    let any = false
    for (const mesh of meshes) {
      const g = mesh.geometry
      const attr = GUT_T_NAMES.map((n) => g.getAttribute(n)).find((a) => !!a) as BufferAttribute | undefined
      if (attr && !g.getAttribute('aGutT')) g.setAttribute('aGutT', attr)
      const hasT = !!g.getAttribute('aGutT')
      any ||= hasT
      mesh.updateWorldMatrix(true, false)
      const scale = Math.max(1e-6, mesh.matrixWorld.getMaxScaleOnAxis())
      const amp = { value: (hasT ? WAVE_AMP : PULSE_AMP) / scale }
      for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        if (this.patched.some((x) => x.m === m)) continue
        const prev = m.onBeforeCompile as Compile
        const uniforms = { uGutTime: this.time, uGutAmp: amp, uGutWaves: { value: WAVES }, uGutFreq: { value: FREQ }, uGutGlow: { value: GLOW }, uGutGlowMix: { value: GLOW_MIX } }
        m.onBeforeCompile = (shader, renderer) => {
          prev.call(m, shader, renderer)
          Object.assign(shader.uniforms, uniforms)
          shader.vertexShader =
            '#ifdef GUT_WAVE\nvarying float vGutW;\nuniform float uGutTime;\nuniform float uGutAmp;\nuniform float uGutWaves;\nuniform float uGutFreq;\n#ifdef GUT_T\nattribute float aGutT;\n#endif\n#endif\n' +
            shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERT)
          shader.fragmentShader =
            '#ifdef GUT_WAVE\nuniform vec3 uGutGlow;\nuniform float uGutGlowMix;\nvarying float vGutW;\n#endif\n' +
            shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + FRAG)
        }
        m.defines ??= {}
        m.defines.GUT_WAVE = ''
        if (hasT) m.defines.GUT_T = ''
        m.needsUpdate = true
        this.patched.push({ m, prev })
      }
    }
    this.wave = any
  }

  /** Advance the wave (seconds of simulation time). */
  update(t: number) {
    this.time.value = t
  }

  dispose() {
    for (const { m, prev } of this.patched) {
      m.onBeforeCompile = prev
      if (m.defines) {
        delete m.defines.GUT_WAVE
        delete m.defines.GUT_T
      }
      m.needsUpdate = true
    }
    this.patched.length = 0
  }
}

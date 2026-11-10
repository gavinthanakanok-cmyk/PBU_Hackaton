/**
 * Breathing pump timing. The opening of the mouth and of the opercula over one
 * `breathe` loop is sampled from the action's own bone tracks (angle away from
 * the rest pose, normalised to 0..1), so water timing follows whatever
 * model-3d animates. Without the action, a simple alternating curve is used.
 */
import { Quaternion, type AnimationClip, type Bone, type Object3D } from 'three'

const N = 64

export class BreathCurve {
  readonly period: number
  readonly mouth = new Float32Array(N)
  readonly operculum = new Float32Array(N)
  readonly fromModel: boolean

  constructor(clip: AnimationClip | null, root: Object3D, mouthBones: readonly string[], operculumBones: readonly string[]) {
    this.period = clip?.duration || 2
    const okM = clip ? sample(clip, root, mouthBones, this.mouth) : false
    const okO = clip ? sample(clip, root, operculumBones, this.operculum) : false
    this.fromModel = okM && okO
    if (!this.fromModel) {
      if (clip) console.warn(`[systems] breathe: could not read mouth/operculum bones (${[...mouthBones, ...operculumBones].join(', ')}); using a simple pump curve`)
      for (let i = 0; i < N; i++) {
        const s = Math.sin((2 * Math.PI * i) / N)
        this.mouth[i] = Math.max(0, s)
        this.operculum[i] = Math.max(0, -s)
      }
    }
  }

  /** Mouth and operculum opening (0..1) at a time in the loop (seconds). */
  at(time: number, which: 'mouth' | 'operculum'): number {
    const arr = which === 'mouth' ? this.mouth : this.operculum
    const f = (((time / this.period) % 1) + 1) % 1
    const x = f * N
    const i = Math.floor(x) % N
    const j = (i + 1) % N
    return arr[i] + (arr[j] - arr[i]) * (x - Math.floor(x))
  }
}

const q = new Quaternion()

function sample(clip: AnimationClip, root: Object3D, bones: readonly string[], out: Float32Array): boolean {
  out.fill(0)
  let used = 0
  for (const name of bones) {
    const track = clip.tracks.find((t) => t.name === `${name}.quaternion`)
    let bone: Bone | null = null
    root.traverse((o) => {
      if (!bone && o.name === name && (o as Bone).isBone) bone = o as Bone
    })
    const rest = (bone as Bone | null)?.userData.__restQuat as Quaternion | undefined
    if (!track || !rest) continue
    const interp = (track as unknown as { createInterpolant(): { evaluate(t: number): ArrayLike<number> } }).createInterpolant()
    for (let i = 0; i < N; i++) {
      const r = interp.evaluate((i / N) * clip.duration)
      q.set(r[0], r[1], r[2], r[3])
      out[i] += q.angleTo(rest)
    }
    used++
  }
  if (!used) return false
  let min = Infinity
  let max = -Infinity
  for (let i = 0; i < N; i++) {
    min = Math.min(min, out[i])
    max = Math.max(max, out[i])
  }
  if (max - min < 1e-4) return false
  for (let i = 0; i < N; i++) out[i] = (out[i] - min) / (max - min)
  return true
}

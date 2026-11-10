/**
 * Centripetal Catmull-Rom through moving waypoints, resampled into fixed
 * buffers with an arc-length table, so a particle can be placed at a fraction
 * of the path's length. update() and pointAt() allocate nothing; the buffers
 * are sized once for the waypoint count.
 */
import type { Vector3 } from 'three'

const SAMPLES_PER_SEGMENT = 10

export class FlowCurve {
  readonly n: number
  /** Waypoint positions (world), written by the caller before update(). */
  readonly pts: Float32Array
  private readonly samples: Float32Array
  private readonly cum: Float32Array
  private readonly count: number
  length = 0

  constructor(waypoints: number) {
    this.n = Math.max(2, waypoints)
    this.pts = new Float32Array(this.n * 3)
    this.count = (this.n - 1) * SAMPLES_PER_SEGMENT + 1
    this.samples = new Float32Array(this.count * 3)
    this.cum = new Float32Array(this.count)
  }

  /** Recompute the samples and arc lengths from `pts`. */
  update() {
    const P = this.pts
    const n = this.n
    const S = this.samples
    let k = 0
    for (let seg = 0; seg < n - 1; seg++) {
      const i0 = Math.max(0, seg - 1)
      const i1 = seg
      const i2 = seg + 1
      const i3 = Math.min(n - 1, seg + 2)
      const last = seg === n - 2
      const steps = last ? SAMPLES_PER_SEGMENT + 1 : SAMPLES_PER_SEGMENT
      // Centripetal knot spacing (alpha 0.5), with end points extrapolated like three.js.
      let d01 = Math.sqrt(dist(P, i0, i1))
      let d12 = Math.sqrt(dist(P, i1, i2))
      let d23 = Math.sqrt(dist(P, i2, i3))
      if (d12 < 1e-4) d12 = 1
      if (d01 < 1e-4) d01 = d12
      if (d23 < 1e-4) d23 = d12
      for (let c = 0; c < 3; c++) {
        let x0 = P[i0 * 3 + c]
        const x1 = P[i1 * 3 + c]
        const x2 = P[i2 * 3 + c]
        let x3 = P[i3 * 3 + c]
        if (i0 === i1) x0 = 2 * x1 - x2
        if (i3 === i2) x3 = 2 * x2 - x1
        let t1 = (x1 - x0) / d01 - (x2 - x0) / (d01 + d12) + (x2 - x1) / d12
        let t2 = (x2 - x1) / d12 - (x3 - x1) / (d12 + d23) + (x3 - x2) / d23
        t1 *= d12
        t2 *= d12
        const c2 = -3 * x1 + 3 * x2 - 2 * t1 - t2
        const c3 = 2 * x1 - 2 * x2 + t1 + t2
        for (let s = 0; s < steps; s++) {
          const t = s / SAMPLES_PER_SEGMENT
          S[(k + s) * 3 + c] = x1 + t1 * t + c2 * t * t + c3 * t * t * t
        }
      }
      k += steps
    }
    const cum = this.cum
    cum[0] = 0
    for (let i = 1; i < this.count; i++) {
      const dx = S[i * 3] - S[i * 3 - 3]
      const dy = S[i * 3 + 1] - S[i * 3 - 2]
      const dz = S[i * 3 + 2] - S[i * 3 - 1]
      cum[i] = cum[i - 1] + Math.sqrt(dx * dx + dy * dy + dz * dz)
    }
    this.length = cum[this.count - 1]
  }

  /** Point at fraction u (0..1) of the length. */
  pointAt(u: number, target: Vector3): Vector3 {
    const cum = this.cum
    const want = Math.min(1, Math.max(0, u)) * this.length
    let lo = 0
    let hi = this.count - 1
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (cum[mid] < want) lo = mid
      else hi = mid
    }
    const span = cum[hi] - cum[lo]
    const f = span > 1e-9 ? (want - cum[lo]) / span : 0
    const S = this.samples
    return target.set(
      S[lo * 3] + (S[hi * 3] - S[lo * 3]) * f,
      S[lo * 3 + 1] + (S[hi * 3 + 1] - S[lo * 3 + 1]) * f,
      S[lo * 3 + 2] + (S[hi * 3 + 2] - S[lo * 3 + 2]) * f,
    )
  }
}

function dist(P: Float32Array, a: number, b: number) {
  const dx = P[a * 3] - P[b * 3]
  const dy = P[a * 3 + 1] - P[b * 3 + 1]
  const dz = P[a * 3 + 2] - P[b * 3 + 2]
  return dx * dx + dy * dy + dz * dz
}

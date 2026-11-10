/**
 * Code-driven heartbeat, used only while the model has no `heartbeat` action:
 * each chamber mesh is squeezed (or, for the bulbus, swollen) in turn by
 * scaling it about its own centre. Skinned meshes are scaled through their
 * bind matrix (before skinning), so the chamber still follows the body.
 * The original bind matrices are restored on dispose().
 */
import { Box3, Matrix4, Vector3, type Mesh, type SkinnedMesh } from 'three'
import type { HeartChamber } from './types'

interface Target {
  mesh: Mesh
  chamber: HeartChamber
  center: Vector3
  orig: Matrix4 | null
  origScale: Vector3
}

const ease = (t: number) => t * t * (3 - 2 * t)

/** 0 outside [start, end]; eases up to 1 at `peak` and back down by `end`. */
export function bump(phase: number, start: number, peak: number, end: number): number {
  if (phase <= start || phase >= end) return 0
  if (phase < peak) return ease((phase - start) / Math.max(1e-6, peak - start))
  return ease((end - phase) / Math.max(1e-6, end - peak))
}

const m1 = new Matrix4()
const m2 = new Matrix4()

export class HeartPulse {
  private readonly targets: Target[] = []

  constructor(meshesOf: (id: string) => Mesh[] | undefined, chambers: HeartChamber[]) {
    const missing: string[] = []
    for (const ch of chambers) {
      const meshes = meshesOf(ch.id)
      if (!meshes?.length) {
        missing.push(ch.id)
        continue
      }
      for (const mesh of meshes) {
        const g = mesh.geometry
        if (!g.boundingBox) g.computeBoundingBox()
        const center = (g.boundingBox ?? new Box3()).getCenter(new Vector3())
        const sk = mesh as SkinnedMesh
        this.targets.push({ mesh, chamber: ch, center, orig: sk.isSkinnedMesh ? sk.bindMatrix.clone() : null, origScale: mesh.scale.clone() })
      }
    }
    if (missing.length) console.warn(`[systems] heartbeat stand-in: chamber object(s) not in the model: ${missing.join(', ')}`)
  }

  /** Apply the pulse for a phase 0..1 of the beat. */
  apply(phase: number) {
    for (const t of this.targets) {
      const s = 1 + (t.chamber.scale - 1) * bump(phase, t.chamber.start, t.chamber.peak, t.chamber.end)
      if (t.orig) {
        const sk = t.mesh as SkinnedMesh
        // bind * T(c) * S * T(-c)
        m1.makeTranslation(t.center.x, t.center.y, t.center.z)
        m2.makeScale(s, s, s)
        m1.multiply(m2)
        m2.makeTranslation(-t.center.x, -t.center.y, -t.center.z)
        m1.multiply(m2)
        sk.bindMatrix.multiplyMatrices(t.orig, m1)
      } else {
        t.mesh.scale.copy(t.origScale).multiplyScalar(s)
      }
    }
  }

  dispose() {
    for (const t of this.targets) {
      if (t.orig) (t.mesh as SkinnedMesh).bindMatrix.copy(t.orig)
      else t.mesh.scale.copy(t.origScale)
    }
  }
}

/**
 * Flow path rig. Reads the empties path_<path_id>_<NN> from the model (sorted
 * by NN); for a path the model does not have, uses the lesson's stand-in
 * waypoints and attaches each to the bone that most influences the nearest
 * skinned vertex, so stand-ins move with the animations like real empties.
 * update() reads every waypoint's world position (follows bones) and refits
 * the curves; it allocates nothing.
 */
import { Matrix4, Vector3, type Bone, type Object3D, type SkinnedMesh } from 'three'
import { FlowCurve } from './curve'
import type { Vec3 } from './types'

const PATH_RE = /^path_(.+)_(\d+)$/

interface Waypoint {
  parent: Object3D
  local: Vector3
}

export interface RigPath {
  id: string
  source: 'model' | 'fallback'
  waypoints: Waypoint[]
  curve: FlowCurve
}

const ZERO = new Vector3()
const tmp = new Vector3()

interface AnchorCloud {
  pos: Float32Array
  mesh: SkinnedMesh[]
  vertex: Int32Array
}

function buildCloud(root: Object3D, excludeMeshes: RegExp | undefined): AnchorCloud {
  const meshes: SkinnedMesh[] = []
  root.traverse((o) => {
    const m = o as SkinnedMesh
    if (!m.isSkinnedMesh || m.userData.__pickProxy) return
    const name = m.name || m.parent?.name || ''
    if (excludeMeshes && excludeMeshes.test(name)) return
    meshes.push(m)
  })
  let total = 0
  const STEP = 2
  for (const m of meshes) total += Math.ceil(m.geometry.attributes.position.count / STEP)
  const pos = new Float32Array(total * 3)
  const mesh: SkinnedMesh[] = new Array(total)
  const vertex = new Int32Array(total)
  let k = 0
  for (const m of meshes) {
    m.updateWorldMatrix(true, false)
    const rest = m.geometry.getAttribute('aRest')
    const n = m.geometry.attributes.position.count
    for (let i = 0; i < n; i += STEP) {
      if (rest) tmp.fromBufferAttribute(rest, i).applyMatrix4(m.matrixWorld)
      else m.localToWorld(m.getVertexPosition(i, tmp))
      pos[k * 3] = tmp.x
      pos[k * 3 + 1] = tmp.y
      pos[k * 3 + 2] = tmp.z
      mesh[k] = m
      vertex[k] = i
      k++
    }
  }
  return { pos, mesh, vertex }
}

/** Bone with the largest skin weight at the vertex nearest `p` (rest pose), and p in that bone's rest frame. */
function attach(cloud: AnchorCloud, p: Vector3, root: Object3D, excludeBones: ReadonlySet<string>): Waypoint {
  let best = -1
  let bestD = Infinity
  const P = cloud.pos
  for (let i = 0, n = cloud.vertex.length; i < n; i++) {
    const dx = P[i * 3] - p.x
    const dy = P[i * 3 + 1] - p.y
    const dz = P[i * 3 + 2] - p.z
    const d = dx * dx + dy * dy + dz * dz
    if (d < bestD) {
      bestD = d
      best = i
    }
  }
  if (best < 0) return { parent: root, local: root.worldToLocal(p.clone()) }
  const mesh = cloud.mesh[best]
  const v = cloud.vertex[best]
  const si = mesh.geometry.getAttribute('skinIndex')
  const sw = mesh.geometry.getAttribute('skinWeight')
  let boneIdx = -1
  let w = -1
  if (si && sw)
    for (let c = 0; c < 4; c++) {
      const bi = si.getComponent(v, c)
      const bw = sw.getComponent(v, c)
      const bone = mesh.skeleton.bones[bi]
      if (bone && bw > w && !excludeBones.has(bone.name)) {
        w = bw
        boneIdx = bi
      }
    }
  if (boneIdx < 0) return { parent: root, local: root.worldToLocal(p.clone()) }
  const bone: Bone = mesh.skeleton.bones[boneIdx]
  const rest = bone.userData.__restWorld as Matrix4 | undefined
  if (!rest) return { parent: root, local: root.worldToLocal(p.clone()) }
  return { parent: bone, local: p.clone().applyMatrix4(rest.clone().invert()) }
}

/**
 * Remember every bone's world matrix in the rest pose (call once when the model
 * is first ready, before any action has played). Kept on the bone, so a cached
 * scene that is re-mounted mid-animation keeps its first values.
 */
export function recordRestPose(root: Object3D) {
  root.updateWorldMatrix(true, true)
  root.traverse((o) => {
    if (!(o as Bone).isBone || o.userData.__restWorld) return
    o.userData.__restWorld = o.matrixWorld.clone()
    o.userData.__restQuat = o.quaternion.clone()
  })
}

export class PathRig {
  readonly paths = new Map<string, RigPath>()
  readonly missing: string[] = []
  readonly fromFallback: string[] = []
  private readonly root: Object3D

  constructor(
    root: Object3D,
    wanted: readonly string[],
    opts: { fallback?: Record<string, Vec3[]>; excludeMeshes?: RegExp; excludeBones?: readonly string[] },
  ) {
    this.root = root
    const found = new Map<string, { nn: number; o: Object3D }[]>()
    root.traverse((o) => {
      const m = PATH_RE.exec(o.name)
      if (!m) return
      const list = found.get(m[1]) ?? []
      list.push({ nn: Number(m[2]), o })
      found.set(m[1], list)
    })
    let cloud: AnchorCloud | null = null
    const exclude = new Set(opts.excludeBones ?? [])
    root.updateWorldMatrix(true, true)
    for (const id of new Set(wanted)) {
      const model = found.get(id)
      let waypoints: Waypoint[] | null = null
      let source: RigPath['source'] = 'model'
      if (model && model.length >= 2) {
        model.sort((a, b) => a.nn - b.nn)
        waypoints = model.map(({ o }) => ({ parent: o, local: ZERO }))
      } else if (opts.fallback?.[id]) {
        cloud ??= buildCloud(root, opts.excludeMeshes)
        const c = cloud
        waypoints = opts.fallback[id].map((pt) => attach(c, new Vector3(...pt), root, exclude))
        source = 'fallback'
        this.fromFallback.push(id)
      }
      if (!waypoints) {
        this.missing.push(id)
        continue
      }
      this.paths.set(id, { id, source, waypoints, curve: new FlowCurve(waypoints.length) })
    }
    this.update()
  }

  /** Read waypoint world positions (they follow their bones) and refit every curve. */
  update() {
    this.syncMatrices()
    for (const p of this.paths.values()) this.refresh(p)
  }

  /**
   * Bring the model's world matrices up to this frame's pose (the mixer has already
   * moved the bones, but the renderer only updates matrices when it draws). Call once
   * per frame before refresh(), else the dots trail the bones by one frame (QA S-10).
   */
  syncMatrices() {
    this.root.updateMatrixWorld()
  }

  /** Same for one path (call once per frame for each path in use). */
  refresh(p: RigPath) {
    p.waypoints.forEach(writeWaypoint, p.curve.pts)
    p.curve.update()
  }
}

function writeWaypoint(this: Float32Array, w: Waypoint, i: number) {
  tmp.copy(w.local).applyMatrix4(w.parent.matrixWorld)
  this[i * 3] = tmp.x
  this[i * 3 + 1] = tmp.y
  this[i * 3 + 2] = tmp.z
}

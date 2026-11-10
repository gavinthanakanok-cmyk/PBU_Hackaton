import { useGLTF } from '@react-three/drei'

/**
 * One place for how lesson models load, shared by the component and the early
 * preload (both must pass the same options).
 * - Draco off: the spec forbids it, and drei would point its decoder at a CDN.
 * - Meshopt on: EXT_meshopt_compression is decoded by the MeshoptDecoder bundled
 *   in three-stdlib (wasm inlined in the JS bundle, nothing fetched).
 * - KHR_mesh_quantization needs no decoder; GLTFLoader reads it natively.
 */
const USE_DRACO = false
const USE_MESHOPT = true

export const useModelGLTF = (url: string) => useGLTF(url, USE_DRACO, USE_MESHOPT)
export const preloadModelGLTF = (url: string) => useGLTF.preload(url, USE_DRACO, USE_MESHOPT)

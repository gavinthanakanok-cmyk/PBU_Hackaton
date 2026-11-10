import { useEffect, useState } from 'react'

export type AssetStatus = 'checking' | 'yes' | 'no'

const cache = new Map<string, Promise<boolean>>()

/**
 * HEAD-checks a static file. Guards against SPA fallbacks (dev server or
 * static hosts answering 200 with index.html for missing files).
 */
function check(url: string): Promise<boolean> {
  const looksReal = (res: Response) => res.ok && !(res.headers.get('content-type') ?? '').includes('text/html')
  return fetch(url, { method: 'HEAD', cache: 'no-store', headers: { Accept: 'model/gltf-binary,application/octet-stream,application/json' } })
    .then(async (res) => {
      if (res.status !== 405 && res.status !== 501) return looksReal(res)
      // Host does not allow HEAD: read the first bytes and look for the GLB magic or a JSON glTF.
      const r = await fetch(url, { headers: { Range: 'bytes=0-3' }, cache: 'no-store' })
      if (!looksReal(r)) return false
      const magic = new TextDecoder().decode((await r.arrayBuffer()).slice(0, 4))
      return magic === 'glTF' || magic.trimStart().startsWith('{')
    })
    .catch(() => false)
}

export function useAssetExists(url: string): AssetStatus {
  const [state, setState] = useState<{ url: string; status: AssetStatus }>({ url, status: 'checking' })
  useEffect(() => {
    let alive = true
    if (!cache.has(url)) cache.set(url, check(url))
    cache.get(url)!.then((ok) => alive && setState({ url, status: ok ? 'yes' : 'no' }))
    return () => {
      alive = false
    }
  }, [url])
  return state.url === url ? state.status : 'checking'
}

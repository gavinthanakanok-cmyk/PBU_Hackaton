import { useSyncExternalStore } from 'react'

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(query)
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}

/** Layout breakpoint shared with styles.css (side panel vs bottom sheet). */
export const MOBILE_QUERY = '(max-width: 899px)'
/** Devices with a real hover pointer get hover name tooltips. */
export const HOVER_QUERY = '(hover: hover) and (pointer: fine)'

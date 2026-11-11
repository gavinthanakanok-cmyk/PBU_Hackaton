import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { th } from '../i18n/th'

/**
 * Info panel. Desktop: a side column. Mobile: a bottom sheet whose header
 * stays visible ("peek") and which slides up when opened. The peek height is
 * published as the CSS variable --peek so the 3D stage sits above it.
 */
export default function Sheet({
  header,
  children,
  open,
  onOpenChange,
  mobile,
  label,
  bodyKey,
  hint,
}: {
  header: ReactNode
  children: ReactNode
  open: boolean
  onOpenChange: (open: boolean) => void
  mobile: boolean
  label: string
  /** Changing this scrolls the body back to the top. */
  bodyKey?: string
  /** Phones, sheet closed: a small badge on the handle saying what waits inside (e.g. a picture, QA D-5). */
  hint?: { th: string; en: string } | null
}) {
  const topRef = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const drag = useRef<{ y: number; id: number } | null>(null)

  useLayoutEffect(() => {
    const el = topRef.current
    if (!el) return
    const root = document.documentElement
    const update = () => root.style.setProperty('--peek', `${Math.ceil(el.getBoundingClientRect().height)}px`)
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [mobile])

  useLayoutEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 })
  }, [bodyKey])

  const onPointerDown = (e: React.PointerEvent) => {
    if (!mobile) return
    drag.current = { y: e.clientY, id: e.pointerId }
  }
  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current
    drag.current = null
    if (!mobile || !d || d.id !== e.pointerId) return
    const dy = e.clientY - d.y
    if (dy < -28) onOpenChange(true)
    else if (dy > 28) onOpenChange(false)
  }

  return (
    <aside className={`sheet${open ? ' is-open' : ''}`} aria-label={label}>
      <div className="sheet__top" ref={topRef} onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={() => (drag.current = null)}>
        {mobile && (
          <button
            type="button"
            className="sheet__handle"
            aria-expanded={open}
            aria-label={open ? th.sheet.collapse : hint ? `${th.sheet.expand} (${hint.th})` : th.sheet.expand}
            onClick={() => onOpenChange(!open)}
          >
            <span className="sheet__grip" aria-hidden="true" />
            {!open && hint && (
              <span className="sheet__hint" aria-hidden="true">
                <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="3" width="12" height="10" rx="1.5" />
                  <path d="M2.5 11.5 6 8l2.5 2.5L10.5 8.5l3 3" />
                  <circle cx="10.5" cy="6" r="1" />
                </svg>
                {hint.th}
                <span className="en">{hint.en}</span>
              </span>
            )}
          </button>
        )}
        <div className="sheet__header">{header}</div>
      </div>
      <div className="sheet__body" ref={bodyRef} inert={mobile && !open}>
        {children}
      </div>
    </aside>
  )
}

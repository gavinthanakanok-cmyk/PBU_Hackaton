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
}: {
  header: ReactNode
  children: ReactNode
  open: boolean
  onOpenChange: (open: boolean) => void
  mobile: boolean
  label: string
  /** Changing this scrolls the body back to the top. */
  bodyKey?: string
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
            aria-label={open ? th.sheet.collapse : th.sheet.expand}
            onClick={() => onOpenChange(!open)}
          >
            <span aria-hidden="true" />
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

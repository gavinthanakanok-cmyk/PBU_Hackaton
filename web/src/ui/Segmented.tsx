export interface SegmentOption<T extends string> {
  value: T
  label: string
  sub?: string
}

/** Accessible segmented control (radio group semantics, arrow keys move). */
export default function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  className = '',
}: {
  options: SegmentOption<T>[]
  value: T
  onChange: (v: T) => void
  label: string
  className?: string
}) {
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const i = options.findIndex((o) => o.value === value)
    let n = -1
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = (i + 1) % options.length
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = (i - 1 + options.length) % options.length
    if (n < 0) return
    e.preventDefault()
    onChange(options[n].value)
    const btns = e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]')
    btns[n]?.focus()
  }
  return (
    <div className={`segmented ${className}`} role="radiogroup" aria-label={label} onKeyDown={onKeyDown}>
      {options.map((o) => {
        const on = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            className={on ? 'segmented__btn is-on' : 'segmented__btn'}
            onClick={() => onChange(o.value)}
          >
            <span className="segmented__label">{o.label}</span>
            {o.sub && <span className="segmented__sub">{o.sub}</span>}
          </button>
        )
      })}
    </div>
  )
}

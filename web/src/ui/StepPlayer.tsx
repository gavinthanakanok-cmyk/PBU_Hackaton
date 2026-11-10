import type { StepDef } from '../content/systemTypes'
import { th } from '../i18n/th'
import type { StepPlayerState } from '../systems/useStepPlayer'
import { IconChevronLeft, IconChevronRight, IconPause, IconPlay } from './icons'

const SPEEDS = [0.5, 1, 1.5, 2]

/** Previous / play all / pause / next, speed, and a step progress bar. */
export default function StepPlayer({
  player,
  steps,
  speed,
  onSpeed,
  compact,
  noSpeed = false,
}: {
  player: StepPlayerState
  steps: StepDef[]
  speed: number
  onSpeed: (s: number) => void
  /** Phones: speed is one button that cycles. */
  compact: boolean
  /** Leave the speed out (another control on screen already sets it). */
  noSpeed?: boolean
}) {
  const { index, count, autoPlay, paused } = player
  const running = autoPlay && !paused
  return (
    <div className="step-player">
      <div className="step-player__row">
        <button type="button" className="sp-btn" onClick={player.prev} disabled={index === 0} aria-label={th.systems.prev} title={th.systems.prev}>
          <IconChevronLeft />
        </button>
        <button
          type="button"
          className={running ? 'sp-btn sp-btn--main is-on' : 'sp-btn sp-btn--main'}
          onClick={running ? player.pause : player.playAll}
          aria-pressed={running}
        >
          {running ? <IconPause /> : <IconPlay />}
          <span>{running ? th.systems.pause : th.systems.playAll}</span>
        </button>
        <button type="button" className="sp-btn" onClick={player.next} disabled={index >= count - 1} aria-label={th.systems.next} title={th.systems.next}>
          <IconChevronRight />
        </button>
        {noSpeed ? null : compact ? (
          <button
            type="button"
            className="sp-btn sp-btn--speed"
            onClick={() => onSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length] ?? 1)}
            aria-label={th.systems.speedValue(speed)}
            title={th.systems.speed}
          >
            {speed}×
          </button>
        ) : (
          <div className="speed" role="radiogroup" aria-label={th.systems.speed}>
            {SPEEDS.map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={speed === s}
                className={speed === s ? 'speed__btn is-on' : 'speed__btn'}
                onClick={() => onSpeed(s)}
              >
                {s}×
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="step-progress">
        <span className="step-progress__label" aria-live="polite">
          {th.systems.step(index + 1, count)}
          {paused && <span className="step-progress__paused"> · {th.systems.pause}</span>}
        </span>
        <ol className="step-dots" aria-label={th.systems.steps}>
          {steps.map((s, i) => (
            <li key={s.id}>
              <button
                type="button"
                className={i === index ? 'step-dot is-on' : i < index ? 'step-dot is-done' : 'step-dot'}
                aria-current={i === index ? 'step' : undefined}
                aria-label={th.systems.goToStep(i + 1, s.title_th)}
                title={s.title_th}
                onClick={() => player.setIndex(i)}
              >
                {i === index && <span className="step-dot__fill" ref={player.progressRef as React.Ref<HTMLSpanElement>} />}
              </button>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}

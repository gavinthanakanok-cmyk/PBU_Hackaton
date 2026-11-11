import { th } from '../i18n/th'
import { IconLayers, IconPause, IconPlay, IconReset, IconTag } from './icons'

const SPEEDS = [0.25, 0.5, 1, 1.5, 2]

export interface PlaybackProps {
  paused: boolean
  speed: number
  onPaused: (p: boolean) => void
  onSpeed: (s: number) => void
  disabled: boolean
}

/** Play / pause and speed. Floats over the stage on wide screens; sits in the sheet header on phones. */
export function Playback({ paused, speed, onPaused, onSpeed, disabled, className = 'playback' }: PlaybackProps & { className?: string }) {
  return (
    <div className={className} role="group" aria-label={th.animate.speed}>
      <button type="button" className="play-btn" disabled={disabled} onClick={() => onPaused(!paused)} aria-label={paused ? th.animate.play : th.animate.pause}>
        {paused ? <IconPlay /> : <IconPause />}
      </button>
      <div className="speed" role="radiogroup" aria-label={th.animate.speed}>
        {SPEEDS.map((s) => (
          <button
            key={s}
            type="button"
            role="radio"
            aria-checked={speed === s}
            disabled={disabled}
            className={speed === s ? 'speed__btn is-on' : 'speed__btn'}
            onClick={() => onSpeed(s)}
          >
            {s}×
          </button>
        ))}
      </div>
    </div>
  )
}

export default function StageOverlay({
  labelsOn,
  onLabels,
  onReset,
  playback,
  devModel,
  devContent,
  viewOpen,
  onViewOpen,
  viewSummary,
}: {
  labelsOn: boolean
  onLabels: (on: boolean) => void
  onReset: () => void
  playback: PlaybackProps | null
  devModel: boolean
  devContent: boolean
  viewOpen: boolean
  onViewOpen: (open: boolean) => void
  /** Short state shown on the closed panel button, e.g. "2 ชั้น". */
  viewSummary: string
}) {
  return (
    <>
      {(devModel || devContent) && (
        <div className="dev-badges" role="note">
          {devModel && <span className="badge badge--dev">{th.stage.placeholderModel}</span>}
          {devContent && <span className="badge badge--dev">{th.stage.placeholderContent}</span>}
        </div>
      )}
      <div className="stage-tools">
        <button
          type="button"
          className={viewOpen ? 'tool-btn tool-btn--view is-on' : 'tool-btn tool-btn--view'}
          aria-expanded={viewOpen}
          onClick={() => onViewOpen(!viewOpen)}
        >
          <IconLayers />
          <span className="tool-btn__text tool-btn__text--keep">{th.view.open}</span>
          {viewSummary && <span className="tool-btn__count">{viewSummary}</span>}
        </button>
        <button type="button" className={labelsOn ? 'tool-btn is-on' : 'tool-btn'} aria-pressed={labelsOn} onClick={() => onLabels(!labelsOn)}>
          <IconTag />
          <span className="tool-btn__text">{labelsOn ? th.stage.labelsOn : th.stage.labelsOff}</span>
        </button>
        <button type="button" className="tool-btn" onClick={onReset} aria-label={th.stage.resetView} title={th.stage.resetView}>
          <IconReset />
        </button>
      </div>
      {playback && <Playback {...playback} />}
      <p className="gesture-hint" aria-hidden="true">
        {th.stage.gestureHint}
      </p>
    </>
  )
}

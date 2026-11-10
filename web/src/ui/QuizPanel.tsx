import type { LessonContent } from '../content/types'
import type { QuizApi } from '../hooks/useQuiz'
import { th } from '../i18n/th'
import { IconCheck, IconHand, IconX } from './icons'

export function quizPanel({ content, quiz }: { content: LessonContent; quiz: QuizApi }) {
  const partName = (id?: string) => (id ? content.parts.find((p) => p.id === id) : undefined)

  if (quiz.total === 0) {
    return {
      header: (
        <div className="ph">
          <h2 className="ph__title">{th.modes.quiz.th}</h2>
        </div>
      ),
      body: <p className="intro">{th.quiz.empty}</p>,
    }
  }

  if (quiz.done) {
    const pct = quiz.score / quiz.total
    return {
      header: (
        <div className="ph">
          <p className="ph__eyebrow">{th.quiz.scoreTitle}</p>
          <h2 className="ph__title">{th.quiz.score(quiz.score, quiz.total)}</h2>
        </div>
      ),
      body: (
        <>
          <div className="score">
            <div className="score__ring" style={{ '--pct': pct } as React.CSSProperties} aria-hidden="true">
              <span>{Math.round(pct * 100)}%</span>
            </div>
            <p className="score__msg">{pct >= 0.8 ? th.quiz.great : pct >= 0.5 ? th.quiz.good : th.quiz.tryAgain}</p>
          </div>
          <ol className="review">
            {quiz.questions.map((q) => {
              const a = quiz.answers.find((x) => x.questionId === q.id)
              return (
                <li key={q.id} className={a?.correct ? 'review__item is-ok' : 'review__item is-bad'}>
                  <span className="review__icon">{a?.correct ? <IconCheck /> : <IconX />}</span>
                  <span>{q.prompt_th}</span>
                </li>
              )
            })}
          </ol>
          <button type="button" className="btn btn--primary btn--block" onClick={quiz.restart}>
            {th.quiz.restart}
          </button>
        </>
      ),
    }
  }

  const q = quiz.current!
  const a = quiz.answer
  const progress = (
    <div className="progress" aria-hidden="true">
      {quiz.questions.map((x, i) => {
        const ans = quiz.answers.find((y) => y.questionId === x.id)
        const cls = ans ? (ans.correct ? 'is-ok' : 'is-bad') : i === quiz.index ? 'is-now' : ''
        return <span key={x.id} className={cls} />
      })}
    </div>
  )

  const feedback = a && (
    <div className={a.correct ? 'feedback is-ok' : 'feedback is-bad'} role="status">
      <p className="feedback__title">
        {a.correct ? <IconCheck /> : <IconX />} {a.correct ? th.quiz.correct : th.quiz.incorrect}
      </p>
      {q.type === 'identify' && !a.correct && (
        <p>
          {th.quiz.youTapped}: <b>{partName(a.tappedPart)?.name_th ?? a.tappedPart}</b> · {th.quiz.answerIs}:{' '}
          <b>{partName(q.answer_part)?.name_th ?? q.answer_part}</b>
        </p>
      )}
      <p lang="th">{q.explanation_th}</p>
      {q.explanation_en && (
        <p className="en-block" lang="en">
          {q.explanation_en}
        </p>
      )}
      <button type="button" className="btn btn--primary btn--block" onClick={quiz.next} autoFocus>
        {quiz.isLast ? th.quiz.finish : th.quiz.next}
      </button>
    </div>
  )

  return {
    header: (
      <div className="ph">
        <p className="ph__eyebrow">
          {th.quiz.question(quiz.index + 1, quiz.total)}
          <span className={q.type === 'identify' ? 'badge badge--tap' : 'badge'}>
            {q.type === 'identify' ? th.quiz.tapModel : th.quiz.chooseAnswer}
          </span>
        </p>
        <h2 className="ph__title ph__title--q">{q.prompt_th}</h2>
        {q.prompt_en && (
          <p className="ph__en-line" lang="en">
            {q.prompt_en}
          </p>
        )}
        {q.type === 'identify' && !a && (
          <p className="ph__hint">
            <IconHand /> {th.quiz.tapHint}
          </p>
        )}
      </div>
    ),
    body: (
      <>
        {progress}
        {q.type === 'mcq' && (
          <div className="choices" role="group" aria-label={th.quiz.chooseAnswer}>
            {q.choices_th.map((c, i) => {
              let cls = 'choice'
              if (a) {
                if (i === q.answer_index) cls += ' is-ok'
                else if (i === a.choice) cls += ' is-bad'
                else cls += ' is-dim'
              }
              return (
                <button key={i} type="button" className={cls} disabled={!!a} onClick={() => quiz.answerMcq(i)}>
                  <span className="choice__key" aria-hidden="true">
                    {th.quiz.choiceKeys[i] ?? i + 1}
                  </span>
                  <span className="choice__text">
                    {c}
                    {q.choices_en?.[i] && <span className="en">{q.choices_en[i]}</span>}
                  </span>
                </button>
              )
            })}
          </div>
        )}
        {feedback}
      </>
    ),
  }
}

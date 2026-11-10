import { useCallback, useState } from 'react'
import type { QuizQuestion } from '../content/types'

export interface QuizAnswer {
  questionId: string
  correct: boolean
  /** identify: the part the learner tapped */
  tappedPart?: string
  /** mcq: the chosen index */
  choice?: number
}

interface QuizState {
  questions: QuizQuestion[]
  index: number
  answers: QuizAnswer[]
  done: boolean
}

const fresh = (questions: QuizQuestion[]): QuizState => ({ questions, index: 0, answers: [], done: false })

/** Quiz progress for one question list. Resets whenever the list changes (e.g. level switch). */
export function useQuiz(questions: QuizQuestion[]) {
  const [state, setState] = useState<QuizState>(() => fresh(questions))
  const s = state.questions === questions ? state : fresh(questions)
  if (s !== state) setState(s)

  const current = s.done ? null : (s.questions[s.index] ?? null)
  const answer = current ? s.answers.find((a) => a.questionId === current.id) ?? null : null

  const record = useCallback((a: QuizAnswer) => {
    setState((prev) => (prev.answers.some((x) => x.questionId === a.questionId) ? prev : { ...prev, answers: [...prev.answers, a] }))
  }, [])

  const answerIdentify = useCallback(
    (partId: string) => {
      if (!current || current.type !== 'identify' || answer) return
      record({ questionId: current.id, correct: partId === current.answer_part, tappedPart: partId })
    },
    [current, answer, record],
  )

  const answerMcq = useCallback(
    (choice: number) => {
      if (!current || current.type !== 'mcq' || answer) return
      record({ questionId: current.id, correct: choice === current.answer_index, choice })
    },
    [current, answer, record],
  )

  const next = useCallback(() => {
    setState((prev) => (prev.index + 1 >= prev.questions.length ? { ...prev, done: true } : { ...prev, index: prev.index + 1 }))
  }, [])

  const restart = useCallback(() => setState(fresh(questions)), [questions])

  return {
    questions: s.questions,
    index: s.index,
    total: s.questions.length,
    current,
    answer,
    answers: s.answers,
    done: s.done,
    score: s.answers.filter((a) => a.correct).length,
    isLast: s.index + 1 >= s.questions.length,
    answerIdentify,
    answerMcq,
    next,
    restart,
  }
}

export type QuizApi = ReturnType<typeof useQuiz>

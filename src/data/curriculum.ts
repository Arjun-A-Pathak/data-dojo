import { mergeQuestions } from './questionBank'
import type { BankQuestion } from '../types'

export type TrackLevel = 'basic' | 'intermediate' | 'advanced'

export interface CurriculumLesson {
  lessonCode: string
  level: TrackLevel
  emoji: string
  title: string
  blurb: string
  question: BankQuestion
}

export interface CurriculumSection {
  level: TrackLevel
  heading: string
  blurb: string
  lessons: CurriculumLesson[]
}

const LEVEL_META: Record<
  TrackLevel,
  { heading: string; blurb: string; start: number }
> = {
  basic: {
    heading: 'Basic SQL',
    blurb: 'SELECT, filters, sorting — the foundations every interview expects.',
    start: 101,
  },
  intermediate: {
    heading: 'Intermediate SQL',
    blurb: 'Aggregations, joins, dates, and CASE — real analytics workhorses.',
    start: 201,
  },
  advanced: {
    heading: 'Advanced SQL',
    blurb: 'Windows, CTEs, ranking, and interview-hard patterns.',
    start: 301,
  },
}

function levelFor(q: BankQuestion): TrackLevel {
  if (q.difficulty === 'Beginner') return 'basic'
  if (q.difficulty === 'Intermediate') return 'intermediate'
  return 'advanced'
}

const EMOJIS = [
  '🔦', '📍', '❌', '🖖', '🔎', '❤️', '🔁', '↕️', '⚙️', '📊', '🤏', '⭐', '🔢', '📈',
  '➗', '🚫', '💼', '🤝', '📅', '🥊', '🪟', '🥇', '🐢', '🙏', '🧼', '🔨', '🔤', '🥕', '😎', '🥵',
]

/** Build lesson tracks from the DB/catalog question list. */
export function buildCurriculum(catalog: BankQuestion[] = []): {
  lessons: CurriculumLesson[]
  sections: CurriculumSection[]
} {
  const buckets: Record<TrackLevel, BankQuestion[]> = {
    basic: [],
    intermediate: [],
    advanced: [],
  }
  for (const q of mergeQuestions(catalog)) {
    buckets[levelFor(q)].push(q)
  }

  const lessons: CurriculumLesson[] = []
  ;(['basic', 'intermediate', 'advanced'] as TrackLevel[]).forEach((level) => {
    buckets[level].forEach((question, index) => {
      const code = String(LEVEL_META[level].start + index)
      lessons.push({
        lessonCode: code,
        level,
        emoji: EMOJIS[index % EMOJIS.length],
        title: question.title,
        blurb: question.prompt.slice(0, 90) + (question.prompt.length > 90 ? '…' : ''),
        question,
      })
    })
  })

  const sections = (['basic', 'intermediate', 'advanced'] as TrackLevel[]).map((level) => ({
    level,
    heading: LEVEL_META[level].heading,
    blurb: LEVEL_META[level].blurb,
    lessons: lessons.filter((l) => l.level === level),
  }))

  return { lessons, sections }
}

export function getLessonByQuestionId(
  id: string,
  catalog: BankQuestion[] = [],
): CurriculumLesson | undefined {
  return buildCurriculum(catalog).lessons.find((l) => l.question.id === id)
}

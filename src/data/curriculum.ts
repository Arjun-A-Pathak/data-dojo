import { bankQuestions } from './questionBank'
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

const EMOJIS = ['🔦', '📍', '❌', '🖖', '🔎', '❤️', '🔁', '↕️', '⚙️', '📊', '🤏', '⭐', '🔢', '📈', '➗', '🚫', '💼', '🤝', '📅', '🥊', '🪟', '🥇', '🐢', '🙏', '🧼', '🔨', '🔤', '🥕', '😎', '🥵']

function buildLessons(): CurriculumLesson[] {
  const buckets: Record<TrackLevel, BankQuestion[]> = {
    basic: [],
    intermediate: [],
    advanced: [],
  }
  for (const q of bankQuestions) {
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
  return lessons
}

export const curriculumLessons = buildLessons()

export const curriculumSections = (['basic', 'intermediate', 'advanced'] as TrackLevel[]).map(
  (level) => ({
    level,
    heading: LEVEL_META[level].heading,
    blurb: LEVEL_META[level].blurb,
    lessons: curriculumLessons.filter((l) => l.level === level),
  }),
)

export function getLessonByQuestionId(id: string): CurriculumLesson | undefined {
  return curriculumLessons.find((l) => l.question.id === id)
}

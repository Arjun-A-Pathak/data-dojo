import { parseAsInteger, parseAsString, parseAsStringLiteral } from 'nuqs'

export const VIEWS = ['catalog', 'practice', 'progress', 'admin'] as const
export type AppView = (typeof VIEWS)[number]

export const ADMIN_TABS = ['overview', 'problems', 'add', 'dataset'] as const
export type AdminTab = (typeof ADMIN_TABS)[number]

export const DIFFICULTIES = ['All', 'Beginner', 'Intermediate', 'Advanced'] as const
export type DifficultyFilter = (typeof DIFFICULTIES)[number]

export const urlView = parseAsStringLiteral(VIEWS).withDefault('catalog')
export const urlQuestion = parseAsString.withDefault('')
export const urlAdminTab = parseAsStringLiteral(ADMIN_TABS).withDefault('overview')
export const urlSearch = parseAsString.withDefault('').withOptions({
  history: 'replace',
})
export const urlDifficulty = parseAsStringLiteral(DIFFICULTIES).withDefault('All').withOptions({
  history: 'replace',
})
export const urlPage = parseAsInteger.withDefault(1).withOptions({ history: 'replace' })
export const urlDatasetId = parseAsString.withDefault('')

export const PAGE_SIZES = [12, 25, 50, 100] as const
export type PageSize = (typeof PAGE_SIZES)[number]
export const DEFAULT_PAGE_SIZE: PageSize = 12

export const urlPageSize = parseAsInteger.withDefault(DEFAULT_PAGE_SIZE).withOptions({
  history: 'replace',
})

export const SOLVE_LANGUAGES = ['sql', 'pandas', 'pyspark'] as const
export const urlLang = parseAsStringLiteral(SOLVE_LANGUAGES).withDefault('sql')

export function resolvePageSize(value: number): PageSize {
  return (PAGE_SIZES as readonly number[]).includes(value) ? (value as PageSize) : DEFAULT_PAGE_SIZE
}

export type CellValue = string | number | null | boolean

export interface QueryResult {
  columns: string[]
  rows: CellValue[][]
}

export interface TableSnapshot {
  name: string
  columns: string[]
  rows: CellValue[][]
}

export interface WhereEvaluation {
  columns: string[]
  rows: Array<{
    values: CellValue[]
    conditionDisplay: string
    passed: boolean
  }>
}

export type ExecutionStep =
  | {
      id: string
      kind: 'raw'
      title: string
      description: string
      tables: TableSnapshot[]
    }
  | {
      id: string
      kind: 'table'
      title: string
      description: string
      sql?: string
      result: QueryResult
    }
  | {
      id: string
      kind: 'where'
      title: string
      description: string
      condition: string
      evaluation: WhereEvaluation
      kept: QueryResult
    }
  | {
      id: string
      kind: 'final'
      title: string
      description: string
      result: QueryResult
      matchesExpected?: boolean | null
    }

export interface BankQuestion {
  id: string
  number: number
  title: string
  prompt: string
  explanation: string
  solutionSql: string
  starterSql: string
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced'
  topic: string
  tags: string[]
  inputNote: string
  expectedOutputNote: string
  /** Tables needed for this question; inferred from solution SQL if omitted. */
  relatedTables?: string[]
  custom?: boolean
  expectedColumns?: string[]
  expectedRows?: CellValue[][]
}

/** @deprecated use BankQuestion — kept for older challenge helpers */
export interface Challenge extends BankQuestion {
  setupSql: string
}

export interface DemoUser {
  email: string
  name: string
  password: string
  isAdmin?: boolean
}

export type AppMode = 'challenge' | 'sandbox' | 'progress' | 'admin'

export interface SessionUser {
  id: string
  email: string
  name: string
  isAdmin: boolean
  isPremium: boolean
  isGuest?: boolean
}

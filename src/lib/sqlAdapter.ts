import { adaptSqlForEngine, type SqlDialect } from './sqlDialect'

/** @deprecated prefer adaptSqlForEngine(sql, dialect) */
export function adaptSqlForSqlite(sql: string, dialect: SqlDialect = 'postgresql'): string {
  return adaptSqlForEngine(sql, dialect)
}

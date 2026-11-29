import type { BankQuestion } from '../types'
import { inferRelatedTables } from './relatedTables'
import { formatSolutionForDialect, type SqlDialect } from './sqlDialect'

export type SolveLanguage = 'sql' | 'pandas' | 'pyspark'

export function starterFor(
  question: BankQuestion,
  language: SolveLanguage,
  dialect: SqlDialect = 'postgresql',
): string {
  const tables = inferRelatedTables(question)
  const tableList = tables.length ? tables.join(', ') : 'employees'

  if (language === 'sql') {
    return question.starterSql?.trim()
      ? question.starterSql
      : `-- Write your ${dialect === 'mysql' ? 'MySQL' : 'PostgreSQL'} query\n-- Tables: ${tableList}\n\n`
  }

  if (language === 'pandas') {
    return `# Solve with Pandas. Tables are DataFrames: ${tableList}
# Assign your final answer to \`result\` (a DataFrame).

import pandas as pd

# Example: result = ${tables[0] ?? 'employees'}.head()
result = None
`
  }

  return `# Solve with PySpark-style API (practice runtime).
# Tables available: ${tableList}
# Assign your final answer to \`result\` (a DataFrame).

from pyspark.sql import functions as F

# Example: result = ${tables[0] ?? 'employees'}.orderBy(F.desc("salary")).limit(5)
result = None
`
}

export function solutionFor(
  question: BankQuestion,
  language: SolveLanguage,
  dialect: SqlDialect = 'postgresql',
): string {
  const tables = inferRelatedTables(question)
  const primary = tables[0] ?? 'employees'
  const sql = formatSolutionForDialect(question.solutionSql, dialect)

  if (language === 'sql') return sql

  if (language === 'pandas') {
    return `# Reference Pandas approach for: ${question.title}
# Tables: ${tables.join(', ') || primary}
# Tip: mirror the SQL logic below using DataFrame ops, then:
#   result = <your dataframe>

"""
Equivalent SQL:
${sql}
"""

import pandas as pd

# Starter scaffold — replace with a full Pandas translation of the SQL above.
result = ${primary}.copy()
`
  }

  return `# Reference PySpark-style approach for: ${question.title}
# Tables: ${tables.join(', ') || primary}

"""
Equivalent SQL:
${sql}
"""

from pyspark.sql import functions as F

# Starter scaffold — replace with a full PySpark translation of the SQL above.
result = ${primary}
`
}

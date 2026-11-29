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
  const primary = tables[0] ?? 'employees'

  if (language === 'sql') {
    return question.starterSql?.trim()
      ? question.starterSql
      : `-- Write your ${dialect === 'mysql' ? 'MySQL' : 'PostgreSQL'} query\n-- Tables: ${tableList}\n\n`
  }

  if (language === 'pandas') {
    return `# Real pandas (Python in your browser via Pyodide)
# Tables available as DataFrames: ${tableList}
# Assign your final answer to \`result\`.

import pandas as pd

# Example:
# result = ${primary}.sort_values("salary", ascending=False).head(5)
result = ${primary}.head()
`
  }

  return `# PySpark-style API backed by real pandas (in-browser Python)
# Tables: ${tableList}  (SparkDF wrappers — .toPandas() available)
# Assign your final answer to \`result\`.

from pyspark.sql import functions as F

# Example:
# result = ${primary}.orderBy(F.desc("salary")).limit(5)
result = ${primary}.limit(5)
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

"""
Equivalent SQL:
${sql}
"""

import pandas as pd

# Translate the SQL above into pandas, then:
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

result = ${primary}
`
}

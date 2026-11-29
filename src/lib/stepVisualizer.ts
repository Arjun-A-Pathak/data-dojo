import type { Database } from 'sql.js'
import nodeSqlParser from 'node-sql-parser'
import type { CellValue, ExecutionStep, QueryResult, WhereEvaluation } from '../types'
import { runQuery } from './sqlEngine'

const { Parser } = nodeSqlParser
const parser = new Parser()

type AnyNode = Record<string, unknown>

function asArray<T>(value: T | T[] | null | undefined): T[] {
  if (!value) return []
  return Array.isArray(value) ? value : [value]
}

function exprToSql(node: unknown): string {
  if (!node) return ''
  try {
    return parser.exprToSQL(node as never, { database: 'Sqlite' })
  } catch {
    return JSON.stringify(node)
  }
}

function buildFromJoinSql(ast: AnyNode): { fromSql: string; joinDescriptions: string[] } {
  const fromList = asArray(ast.from as AnyNode | AnyNode[])
  if (!fromList.length) {
    return { fromSql: '', joinDescriptions: [] }
  }

  const parts: string[] = []
  const joinDescriptions: string[] = []

  fromList.forEach((item, index) => {
    const table = String(item.table ?? '')
    const alias = item.as ? ` AS ${item.as}` : ''
    const base = `${table}${alias}`

    if (index === 0 || !item.join) {
      parts.push(base)
      return
    }

    const rawJoin = String(item.join).toUpperCase().trim()
    const joinClause = rawJoin.includes('JOIN') ? rawJoin : `${rawJoin || 'INNER'} JOIN`
    const onSql = item.on ? exprToSql(item.on) : ''
    parts.push(`${joinClause} ${base}${onSql ? ` ON ${onSql}` : ''}`)
    joinDescriptions.push(
      onSql
        ? `${joinClause} ${table}${alias} ON ${onSql}`
        : `${joinClause} ${table}${alias}`,
    )
  })

  return { fromSql: parts.join('\n'), joinDescriptions }
}

function buildLabeledSelect(db: Database, fromList: AnyNode[]): string {
  const projections: string[] = []
  fromList.forEach((item) => {
    const table = String(item.table ?? '')
    const alias = String(item.as ?? table)
    if (!table) return
    try {
      const info = runQuery(db, `PRAGMA table_info("${table.replace(/"/g, '""')}")`)
      const nameIdx = info.columns.indexOf('name')
      info.rows.forEach((row) => {
        const col = String(row[nameIdx])
        projections.push(`"${alias}"."${col}" AS "${alias}.${col}"`)
      })
    } catch {
      projections.push(`"${alias}".*`)
    }
  })
  return projections.length ? projections.join(',\n    ') : '*'
}

function selectListSql(ast: AnyNode): string {
  const columns = asArray(ast.columns as AnyNode | AnyNode[])
  const firstExpr = columns[0]?.expr as AnyNode | undefined
  if (
    !columns.length ||
    (columns.length === 1 && columns[0].as === null && firstExpr?.column === '*')
  ) {
    return '*'
  }
  return columns
    .map((col) => {
      const exprNode = col.expr as AnyNode | undefined
      if (exprNode?.type === 'column_ref' && exprNode.column === '*' && !col.as) {
        return exprNode.table ? `${exprNode.table}.*` : '*'
      }
      const expr = exprToSql(col.expr)
      return col.as ? `${expr} AS ${col.as}` : expr
    })
    .join(',\n    ')
}

function hasGroupBy(ast: AnyNode): boolean {
  return asArray(ast.groupby as unknown[]).length > 0
}

function hasAggregates(ast: AnyNode): boolean {
  const columns = asArray(ast.columns as AnyNode | AnyNode[])
  return columns.some((col) => {
    const type = (col.expr as AnyNode | undefined)?.type
    return type === 'aggr_func' || type === 'function'
  })
}

function buildWhereEvaluation(
  db: Database,
  fromJoinSql: string,
  whereSql: string,
  selectList = '*',
): { evaluation: WhereEvaluation; kept: QueryResult } {
  const probeSql = `
    SELECT
      ${selectList},
      CASE WHEN ${whereSql} THEN 1 ELSE 0 END AS __passes,
      '${whereSql.replace(/'/g, "''")}' AS __condition
    FROM ${fromJoinSql}
  `

  let probe: QueryResult
  try {
    probe = runQuery(db, probeSql)
  } catch {
    const fallback = runQuery(db, `SELECT * FROM ${fromJoinSql}`)
    return {
      evaluation: {
        columns: [...fallback.columns, 'Condition', 'Result'],
        rows: fallback.rows.map((values) => ({
          values: [...values, whereSql, false],
          conditionDisplay: whereSql,
          passed: false,
        })),
      },
      kept: { columns: fallback.columns, rows: [] },
    }
  }

  const passIdx = probe.columns.indexOf('__passes')
  const condIdx = probe.columns.indexOf('__condition')
  const dataColumns = probe.columns.filter((c) => c !== '__passes' && c !== '__condition')

  const evaluationRows = probe.rows.map((row) => {
    const values = row.filter((_, i) => i !== passIdx && i !== condIdx)
    const passed = Number(row[passIdx]) === 1
    return {
      values,
      conditionDisplay: String(row[condIdx] ?? whereSql),
      passed,
    }
  })

  const keptRows = evaluationRows.filter((r) => r.passed).map((r) => r.values)

  return {
    evaluation: {
      columns: [...dataColumns, 'Condition', 'Result'],
      rows: evaluationRows.map((r) => ({
        ...r,
        values: [...r.values, r.conditionDisplay, r.passed ? 'TRUE' : 'FALSE'],
      })),
    },
    kept: { columns: dataColumns, rows: keptRows },
  }
}

function formatCell(value: CellValue): string {
  if (value === null || value === undefined) return 'NULL'
  return String(value)
}

export function explainQuerySteps(
  db: Database,
  sql: string,
): { steps: ExecutionStep[]; final: QueryResult; error?: string } {
  const trimmed = sql.trim().replace(/;+\s*$/, '')
  const steps: ExecutionStep[] = []

  if (!trimmed) {
    return {
      steps,
      final: { columns: [], rows: [] },
      error: 'Write a SQL query to see JOIN / WHERE / aggregation steps.',
    }
  }

  let final: QueryResult
  try {
    final = runQuery(db, trimmed)
  } catch (err) {
    return {
      steps,
      final: { columns: [], rows: [] },
      error: err instanceof Error ? err.message : 'Query failed',
    }
  }

  let ast: AnyNode
  try {
    const parsed = parser.astify(trimmed, { database: 'Sqlite' })
    ast = (Array.isArray(parsed) ? parsed[0] : parsed) as unknown as AnyNode
  } catch {
    return { steps, final }
  }

  if (String(ast.type).toLowerCase() !== 'select') {
    return { steps, final }
  }

  const { fromSql, joinDescriptions } = buildFromJoinSql(ast)
  if (!fromSql) {
    return { steps, final }
  }

  const fromList = asArray(ast.from as AnyNode | AnyNode[])
  const labeledSelect = buildLabeledSelect(db, fromList)
  const joinSql = `SELECT\n    ${labeledSelect}\nFROM ${fromSql}`
  let afterJoin: QueryResult
  try {
    afterJoin = runQuery(db, joinSql)
  } catch {
    return { steps, final }
  }

  // Only show JOIN when a join method is used (skip plain FROM / SELECT dumps)
  if (joinDescriptions.length) {
    steps.push({
      id: 'join',
      kind: 'table',
      title: `Step ${steps.length + 1} — JOIN`,
      description: [
        'Join method — rows are matched using:',
        ...joinDescriptions.map((d) => `• ${d}`),
      ].join('\n'),
      sql: joinSql,
      result: afterJoin,
    })
  }

  const whereNode = ast.where as unknown
  if (whereNode) {
    const whereSql = exprToSql(whereNode)
    const { evaluation, kept } = buildWhereEvaluation(db, fromSql, whereSql, labeledSelect)
    steps.push({
      id: 'where',
      kind: 'where',
      title: `Step ${steps.length + 1} — WHERE filter`,
      description: `Filter method — evaluate:\nWHERE ${whereSql}`,
      condition: whereSql,
      evaluation,
      kept,
    })
  }

  const needsGroup = hasGroupBy(ast) || hasAggregates(ast)
  if (needsGroup) {
    const groupCols = asArray(ast.groupby as AnyNode[]).map((g) => exprToSql(g)).join(', ')
    const selectSql = selectListSql(ast)
    const groupSql = `
      SELECT
        ${selectSql}
      FROM ${fromSql}
      ${whereNode ? `WHERE ${exprToSql(whereNode)}` : ''}
      ${groupCols ? `GROUP BY ${groupCols}` : ''}
    `
    try {
      const grouped = runQuery(db, groupSql)
      steps.push({
        id: 'group',
        kind: 'table',
        title: `Step ${steps.length + 1} — Aggregation`,
        description: groupCols
          ? `Aggregation — group by ${groupCols} and compute aggregates.`
          : 'Aggregation — aggregate functions collapse the filtered rows.',
        sql: groupSql.trim(),
        result: grouped,
      })
    } catch {
      // ignore aggregation preview failures
    }
  }

  // Skip SELECT projection, ORDER BY dump, and final SELECT output by design.
  return { steps, final }
}

export function summarizeWherePass(evaluation: WhereEvaluation): string {
  const passed = evaluation.rows.filter((r) => r.passed).length
  return `${passed} of ${evaluation.rows.length} rows satisfy the condition.`
}

export { formatCell }

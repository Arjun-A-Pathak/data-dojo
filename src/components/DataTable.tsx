import type { CellValue } from '../types'
import { formatCell } from '../lib/stepVisualizer'

function displayColumn(name: string, columns: string[]): string {
  const short = name.includes('.') ? name.slice(name.lastIndexOf('.') + 1) : name
  const clashes = columns.filter((col) => {
    const other = col.includes('.') ? col.slice(col.lastIndexOf('.') + 1) : col
    return other === short
  }).length
  return clashes > 1 ? name : short
}

interface DataTableProps {
  columns: string[]
  rows: CellValue[][]
  highlightPassColumn?: boolean
  compact?: boolean
  emptyMessage?: string
}

export function DataTable({
  columns,
  rows,
  highlightPassColumn = false,
  compact = false,
  emptyMessage = 'No rows',
}: DataTableProps) {
  if (!columns.length) {
    return <div className="empty-table">{emptyMessage}</div>
  }

  const resultIdx = highlightPassColumn ? columns.findIndex((c) => c.toLowerCase() === 'result') : -1

  return (
    <div className={`table-wrap ${compact ? 'compact' : ''}`}>
      <table>
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col} title={col}>
                {displayColumn(col, columns)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="empty-cell">
                {emptyMessage}
              </td>
            </tr>
          ) : (
            rows.map((row, rowIndex) => {
              const passed =
                resultIdx >= 0 && String(row[resultIdx]).toUpperCase() === 'TRUE'
              const failed =
                resultIdx >= 0 && String(row[resultIdx]).toUpperCase() === 'FALSE'
              return (
                <tr
                  key={rowIndex}
                  className={passed ? 'row-pass' : failed ? 'row-fail' : undefined}
                >
                  {row.map((cell, cellIndex) => (
                    <td
                      key={cellIndex}
                      className={
                        cellIndex === resultIdx
                          ? passed
                            ? 'cell-true'
                            : 'cell-false'
                          : cell === null
                            ? 'cell-null'
                            : undefined
                      }
                    >
                      {formatCell(cell)}
                    </td>
                  ))}
                </tr>
              )
            })
          )}
        </tbody>
      </table>
    </div>
  )
}

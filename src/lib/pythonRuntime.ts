import { loadPyodide, type PyodideInterface } from 'pyodide'
import type { CellValue, QueryResult, TableSnapshot } from '../types'
import { runPythonOnServer } from './pythonApi'

export type PythonEngine = 'server-pandas' | 'pyodide-pandas'

export interface PythonPracticeOutcome {
  result: QueryResult
  engine: PythonEngine
}

const PYODIDE_INDEX = 'https://cdn.jsdelivr.net/pyodide/v0.27.5/full/'

let pyodideReady: Promise<PyodideInterface> | null = null

export function isPythonRuntimeLoading(): boolean {
  return Boolean(pyodideReady)
}

/** Load CPython (Pyodide) + real pandas once, then reuse. */
export async function getPyodideRuntime(): Promise<PyodideInterface> {
  if (!pyodideReady) {
    pyodideReady = (async () => {
      const py = await loadPyodide({ indexURL: PYODIDE_INDEX })
      await py.loadPackage(['numpy', 'pandas'])
      // Helpers shared by pandas + pyspark-compat modes
      py.runPython(`
import json
import math
import pandas as pd
import numpy as np

def __dd_tables_from_json(raw: str):
    payload = json.loads(raw)
    out = {}
    for name, table in payload.items():
        cols = table.get("columns") or []
        rows = table.get("rows") or []
        out[name] = pd.DataFrame(rows, columns=cols)
    return out

def __dd_to_result(obj):
    if obj is None:
        raise ValueError("Assign your final answer to \`result\` before running.")
    if isinstance(obj, SparkDF):
        obj = obj.toPandas()
    if not isinstance(obj, pd.DataFrame):
        if isinstance(obj, (list, tuple)) and obj and isinstance(obj[0], dict):
            obj = pd.DataFrame(list(obj))
        else:
            raise TypeError("\`result\` must be a pandas DataFrame (or SparkDF).")
    df = obj.copy()
    columns = [str(c) for c in df.columns.tolist()]
    rows = []
    for row in df.itertuples(index=False, name=None):
        cells = []
        for v in row:
            if v is None or (isinstance(v, float) and math.isnan(v)):
                cells.append(None)
            elif isinstance(v, (np.integer,)):
                cells.append(int(v))
            elif isinstance(v, (np.floating,)):
                fv = float(v)
                cells.append(None if math.isnan(fv) else fv)
            elif isinstance(v, (np.bool_,)):
                cells.append(bool(v))
            elif hasattr(v, "isoformat"):
                cells.append(v.isoformat())
            else:
                cells.append(v)
        rows.append(cells)
    return {"columns": columns, "rows": rows}

class F:
    @staticmethod
    def col(name):
        return str(name)
    @staticmethod
    def desc(name):
        return (str(name), False)
    @staticmethod
    def asc(name):
        return (str(name), True)

class SparkDF:
    """Spark-like DataFrame API backed by real pandas (in-browser Python)."""
    def __init__(self, data):
        if isinstance(data, SparkDF):
            self._pdf = data._pdf.copy()
        elif isinstance(data, pd.DataFrame):
            self._pdf = data.copy()
        else:
            self._pdf = pd.DataFrame(data)

    def toPandas(self):
        return self._pdf.copy()

    def select(self, *cols):
        names = []
        for c in cols:
            names.append(c if isinstance(c, str) else str(c))
        return SparkDF(self._pdf.loc[:, names])

    def filter(self, cond):
        if callable(cond):
            mask = self._pdf.apply(lambda row: bool(cond(row)), axis=1)
            return SparkDF(self._pdf[mask])
        if isinstance(cond, str):
            return SparkDF(self._pdf.query(cond, engine="python"))
        raise TypeError("filter() expects a string expression or callable")

    def where(self, cond):
        return self.filter(cond)

    def orderBy(self, *cols):
        by, ascending = [], []
        for c in cols:
            if isinstance(c, tuple) and len(c) == 2:
                by.append(c[0]); ascending.append(bool(c[1]))
            else:
                by.append(str(c)); ascending.append(True)
        return SparkDF(self._pdf.sort_values(by=by, ascending=ascending))

    def sort(self, *cols):
        return self.orderBy(*cols)

    def limit(self, n):
        return SparkDF(self._pdf.head(int(n)))

    def offset(self, n):
        return SparkDF(self._pdf.iloc[int(n):])

    def distinct(self):
        return SparkDF(self._pdf.drop_duplicates())

    def dropDuplicates(self):
        return self.distinct()

    def withColumnRenamed(self, old, new):
        return SparkDF(self._pdf.rename(columns={old: new}))

    def withColumn(self, name, value):
        pdf = self._pdf.copy()
        pdf[name] = value
        return SparkDF(pdf)

    def groupBy(self, *cols):
        names = [c if isinstance(c, str) else str(c) for c in cols]
        return SparkGrouped(self._pdf, names)

    def join(self, other, on=None, how="inner"):
        right = other.toPandas() if isinstance(other, SparkDF) else other
        return SparkDF(self._pdf.merge(right, on=on, how=how))

    def count(self):
        return int(len(self._pdf))

    def show(self, n=20):
        print(self._pdf.head(n))
        return self

    def __repr__(self):
        return f"SparkDF[{list(self._pdf.columns)}]"

class SparkGrouped:
    def __init__(self, pdf, cols):
        self._pdf = pdf
        self._cols = cols
    def agg(self, **kwargs):
        # e.g. .agg(salary="max", emp_id="count")
        return SparkDF(self._pdf.groupby(self._cols, as_index=False).agg(kwargs))
    def count(self):
        out = self._pdf.groupby(self._cols, as_index=False).size().rename(columns={"size": "count"})
        return SparkDF(out)
`)
      return py
    })()
  }
  return pyodideReady
}

function tablesPayload(tables: TableSnapshot[]) {
  const out: Record<string, { columns: string[]; rows: CellValue[][] }> = {}
  for (const t of tables) {
    out[t.name] = { columns: t.columns, rows: t.rows }
  }
  return JSON.stringify(out)
}

/**
 * Prefer backend CPython + pandas (`/api/python/run`). Fall back to in-browser
 * Pyodide when the API isn't available. PySpark mode uses a Spark-like API on
 * real pandas in both cases.
 */
export async function runPythonPractice(
  code: string,
  tables: TableSnapshot[],
  language: 'pandas' | 'pyspark',
): Promise<PythonPracticeOutcome> {
  const server = await runPythonOnServer({ code, language, tables })
  if (server.result && !server.error) {
    return { result: server.result, engine: 'server-pandas' }
  }
  if (server.error && server.code !== 'NO_PYTHON' && server.code !== 'NO_RUNNER' && server.code !== 'NO_PANDAS') {
    // Real user/code error from the backend — surface it (don't hide behind Pyodide)
    throw new Error(server.error)
  }

  const py = await getPyodideRuntime()
  const payload = tablesPayload(tables)

  // Fresh bindings each run
  py.globals.set('__dd_payload__', payload)
  py.runPython(`
__tables__ = __dd_tables_from_json(__dd_payload__)
for __name__, __df__ in __tables__.items():
    globals()[__name__] = __df__ if ${language === 'pandas' ? 'True' : 'False'} else SparkDF(__df__)
pd = __import__('pandas')
`)

  if (language === 'pyspark') {
    // Honor common imports without requiring real Spark packages
    py.runPython(`
import types
import sys
pyspark = types.ModuleType('pyspark')
sql_mod = types.ModuleType('pyspark.sql')
sql_mod.functions = F
sys.modules['pyspark'] = pyspark
sys.modules['pyspark.sql'] = sql_mod
sys.modules['pyspark.sql.functions'] = F
`)
  }

  const userCode = code.trim()
  if (!userCode) {
    throw new Error('Write some Python, then assign the final DataFrame to `result`.')
  }

  // Execute user code in the same globals
  try {
    await py.runPythonAsync(`
result = None
${userCode}
__dd_out__ = __dd_to_result(result)
`)
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    throw new Error(message.replace(/^PythonError:\s*/i, ''))
  }

  const out = py.globals.get('__dd_out__')
  try {
    const js = out.toJs ? out.toJs({ dict_converter: Object.fromEntries }) : out
    // toJs may produce Map for dict
    const columns: string[] = Array.isArray(js.columns)
      ? js.columns.map(String)
      : Array.from(js.get?.('columns') ?? []).map(String)
    const rowsRaw = Array.isArray(js.rows) ? js.rows : Array.from(js.get?.('rows') ?? [])
    const rows: CellValue[][] = rowsRaw.map((row: unknown) => {
      const cells = Array.isArray(row) ? row : Array.from(row as Iterable<unknown>)
      return cells.map((c) => {
        if (c === undefined) return null
        if (typeof c === 'bigint') return Number(c)
        return c as CellValue
      })
    })
    return { result: { columns, rows }, engine: 'pyodide-pandas' }
  } finally {
    if (out && typeof out.destroy === 'function') out.destroy()
  }
}

/** @deprecated use runPythonPractice */
export async function runPracticeScript(
  code: string,
  tables: TableSnapshot[],
  language: 'pandas' | 'pyspark',
): Promise<QueryResult> {
  const { result } = await runPythonPractice(code, tables, language)
  return result
}

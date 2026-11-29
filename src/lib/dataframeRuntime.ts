/**
 * Practice DataFrame execution — prefers backend CPython + pandas, falls back to
 * in-browser Pyodide. PySpark mode uses a Spark-like API on real pandas.
 */
export {
  getPyodideRuntime,
  runPracticeScript,
  runPythonPractice,
  isPythonRuntimeLoading,
  type PythonEngine,
  type PythonPracticeOutcome,
} from './pythonRuntime'

/** Learner-facing status — never expose env vars, CLIs, or vendor admin steps. */

export const LIVE_TABLES = 'Tables loaded from live PostgreSQL.'
export const LIVE_RUN = 'Ran on live PostgreSQL.'
export const OFFLINE_TABLES =
  'Using the offline practice engine — results still check against expected output.'
export const OFFLINE_RUN =
  'Ran on the offline practice engine — results still check against expected output.'
export const ENGINE_DOWN = 'Practice engine is unavailable. Try again in a moment.'
export const ENGINE_SIGN_IN =
  'Your session expired. Log in again, then run the query.'
export const MATCH_OK = 'Correct — matches expected output.'
export const MISMATCH =
  'Ran, but the result doesn’t match expected output. Compare Your output with Expected, then edit and Run again.'
export const EXPECTED_MISSING =
  'We couldn’t load expected output for this question. Run your query, then mark solved when you’re confident.'
export const PANDAS_HINT = 'Write pandas and assign your final DataFrame to result.'
export const PYSPARK_HINT =
  'PySpark-style API on pandas (not a Spark cluster). Assign your final DataFrame to result.'
export const PANDAS_LIVE = 'Ran pandas on the practice server.'
export const PANDAS_OFFLINE = 'Ran pandas in this browser.'
export const PYSPARK_LIVE = 'Ran the PySpark-style API on the practice server.'
export const PYSPARK_OFFLINE = 'Ran the PySpark-style API in this browser.'
export const PYTHON_DOWN = 'The pandas engine is unavailable. Try SQL, or try again in a moment.'

#!/usr/bin/env python3
"""Sandboxed pandas / SparkDF practice runner. Reads JSON stdin, writes JSON stdout."""
from __future__ import annotations

import json
import math
import sys
import traceback
from typing import Any


def main() -> None:
    try:
        import numpy as np
        import pandas as pd
    except ImportError as exc:
        print(
            json.dumps(
                {
                    "error": "pandas/numpy not installed on the server. Run: pip install pandas numpy",
                    "code": "NO_PANDAS",
                }
            )
        )
        sys.exit(0)

    try:
        payload = json.load(sys.stdin)
    except Exception as exc:  # noqa: BLE001
        print(json.dumps({"error": f"Invalid JSON body: {exc}"}))
        sys.exit(0)

    code = (payload.get("code") or "").strip()
    language = payload.get("language") or "pandas"
    tables = payload.get("tables") or {}

    if not code:
        print(json.dumps({"error": "Write some Python, then assign the final DataFrame to `result`."}))
        sys.exit(0)

    class F:
        @staticmethod
        def col(name: str) -> str:
            return str(name)

        @staticmethod
        def desc(name: str) -> tuple[str, bool]:
            return (str(name), False)

        @staticmethod
        def asc(name: str) -> tuple[str, bool]:
            return (str(name), True)

    class SparkDF:
        """Spark-like API backed by real pandas."""

        def __init__(self, data: Any):
            if isinstance(data, SparkDF):
                self._pdf = data._pdf.copy()
            elif isinstance(data, pd.DataFrame):
                self._pdf = data.copy()
            else:
                self._pdf = pd.DataFrame(data)

        def toPandas(self) -> pd.DataFrame:
            return self._pdf.copy()

        def select(self, *cols: Any) -> "SparkDF":
            names = [c if isinstance(c, str) else str(c) for c in cols]
            return SparkDF(self._pdf.loc[:, names])

        def filter(self, cond: Any) -> "SparkDF":
            if callable(cond):
                mask = self._pdf.apply(lambda row: bool(cond(row)), axis=1)
                return SparkDF(self._pdf[mask])
            if isinstance(cond, str):
                return SparkDF(self._pdf.query(cond, engine="python"))
            raise TypeError("filter() expects a string expression or callable")

        def where(self, cond: Any) -> "SparkDF":
            return self.filter(cond)

        def orderBy(self, *cols: Any) -> "SparkDF":
            by: list[str] = []
            ascending: list[bool] = []
            for c in cols:
                if isinstance(c, tuple) and len(c) == 2:
                    by.append(str(c[0]))
                    ascending.append(bool(c[1]))
                else:
                    by.append(str(c))
                    ascending.append(True)
            return SparkDF(self._pdf.sort_values(by=by, ascending=ascending))

        def sort(self, *cols: Any) -> "SparkDF":
            return self.orderBy(*cols)

        def limit(self, n: int) -> "SparkDF":
            return SparkDF(self._pdf.head(int(n)))

        def offset(self, n: int) -> "SparkDF":
            return SparkDF(self._pdf.iloc[int(n) :])

        def distinct(self) -> "SparkDF":
            return SparkDF(self._pdf.drop_duplicates())

        def dropDuplicates(self) -> "SparkDF":
            return self.distinct()

        def withColumnRenamed(self, old: str, new: str) -> "SparkDF":
            return SparkDF(self._pdf.rename(columns={old: new}))

        def withColumn(self, name: str, value: Any) -> "SparkDF":
            pdf = self._pdf.copy()
            pdf[name] = value
            return SparkDF(pdf)

        def groupBy(self, *cols: Any) -> "SparkGrouped":
            names = [c if isinstance(c, str) else str(c) for c in cols]
            return SparkGrouped(self._pdf, names)

        def join(self, other: Any, on: Any = None, how: str = "inner") -> "SparkDF":
            right = other.toPandas() if isinstance(other, SparkDF) else other
            return SparkDF(self._pdf.merge(right, on=on, how=how))

        def count(self) -> int:
            return int(len(self._pdf))

        def show(self, n: int = 20) -> "SparkDF":
            print(self._pdf.head(n))
            return self

    class SparkGrouped:
        def __init__(self, pdf: pd.DataFrame, cols: list[str]):
            self._pdf = pdf
            self._cols = cols

        def agg(self, **kwargs: Any) -> SparkDF:
            return SparkDF(self._pdf.groupby(self._cols, as_index=False).agg(kwargs))

        def count(self) -> SparkDF:
            out = self._pdf.groupby(self._cols, as_index=False).size().rename(columns={"size": "count"})
            return SparkDF(out)

    def to_result(obj: Any) -> dict[str, Any]:
        if obj is None:
            raise ValueError("Assign your final answer to `result` before running.")
        if isinstance(obj, SparkDF):
            obj = obj.toPandas()
        if not isinstance(obj, pd.DataFrame):
            if isinstance(obj, (list, tuple)) and obj and isinstance(obj[0], dict):
                obj = pd.DataFrame(list(obj))
            else:
                raise TypeError("`result` must be a pandas DataFrame (or SparkDF).")
        df = obj.copy()
        columns = [str(c) for c in df.columns.tolist()]
        rows: list[list[Any]] = []
        for row in df.itertuples(index=False, name=None):
            cells: list[Any] = []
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
                    cells.append(v.item() if hasattr(v, "item") else v)
            rows.append(cells)
        return {"columns": columns, "rows": rows}

    # Build table bindings
    scope: dict[str, Any] = {
        "pd": pd,
        "np": np,
        "F": F,
        "SparkDF": SparkDF,
        "result": None,
        "__builtins__": __builtins__,
    }

    for name, table in tables.items():
        cols = table.get("columns") or []
        rows = table.get("rows") or []
        pdf = pd.DataFrame(rows, columns=cols)
        scope[name] = pdf if language == "pandas" else SparkDF(pdf)

    if language == "pyspark":
        import types

        pyspark = types.ModuleType("pyspark")
        sql_mod = types.ModuleType("pyspark.sql")
        sql_mod.functions = F  # type: ignore[attr-defined]
        sys.modules["pyspark"] = pyspark
        sys.modules["pyspark.sql"] = sql_mod
        sys.modules["pyspark.sql.functions"] = F  # type: ignore[assignment]

    # Mild sandbox: block obvious escapes
    banned = (
        "os.system",
        "subprocess",
        "shutil.rmtree",
        "__import__('os')",
        "__import__(\"os\")",
        "eval(",
        "exec(",
        "compile(",
    )
    lowered = code.lower()
    for token in banned:
        if token.lower() in lowered:
            print(json.dumps({"error": f"For safety, `{token}` is not allowed in practice code."}))
            sys.exit(0)

    try:
        compiled = compile(code, "<practice>", "exec")
        exec(compiled, scope, scope)  # noqa: S102
        out = to_result(scope.get("result"))
        print(json.dumps({"result": out, "engine": "cpython-pandas"}))
    except Exception as exc:  # noqa: BLE001
        print(
            json.dumps(
                {
                    "error": f"{type(exc).__name__}: {exc}",
                    "traceback": traceback.format_exc()[-2000:],
                }
            )
        )


if __name__ == "__main__":
    main()

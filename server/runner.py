"""Runs a candidate solution against tests. Reads a JSON payload on stdin, writes one JSON result.

payload = {"code": str, "fn": str, "mode": "tests" | "perf", "tests": [...], "perf": "<python expr>"}
"""
import contextlib
import io
import json
import linecache
import random
import sys
import time
import traceback

MARK = "\n@@OA_RESULT@@"
SOURCE = "solution.py"


def emit(obj):
    sys.__stdout__.write(MARK + json.dumps(obj))
    sys.__stdout__.flush()


def norm(v):
    if isinstance(v, (list, tuple)):
        return [norm(x) for x in v]
    return v


def close(a, b, tol):
    if tol and isinstance(a, (int, float)) and isinstance(b, (int, float)) and not isinstance(a, bool):
        return abs(a - b) <= tol * max(1.0, abs(b))
    if isinstance(a, list) and isinstance(b, list):
        return len(a) == len(b) and all(close(x, y, tol) for x, y in zip(a, b))
    return a == b


def show(v):
    try:
        s = json.dumps(norm(v))
    except (TypeError, ValueError):
        s = repr(v)
    return s if len(s) <= 3000 else s[:3000] + " …(truncated)"


def user_traceback():
    etype, err, tb = sys.exc_info()
    frames = [f for f in traceback.extract_tb(tb) if f.filename == SOURCE]
    text = "".join(traceback.format_exception_only(etype, err))
    if frames:
        text = "Traceback (most recent call last):\n" + "".join(traceback.format_list(frames)) + text
    return text


def main():
    sys.setrecursionlimit(200_000)
    payload = json.load(sys.stdin)
    code = payload["code"]
    linecache.cache[SOURCE] = (len(code), None, code.splitlines(True), SOURCE)
    ns = {"__name__": "solution"}
    out = io.StringIO()
    try:
        with contextlib.redirect_stdout(out):
            exec(compile(code, SOURCE, "exec"), ns)
    except BaseException:
        emit({"error": user_traceback(), "stdout": out.getvalue()[-4000:]})
        return
    fn = ns.get(payload["fn"])
    if not callable(fn):
        emit({"error": f"Function '{payload['fn']}' was not found. Keep the function name from the starter code."})
        return

    if payload.get("mode") == "perf":
        random.seed(7)
        args = eval(payload["perf"], {"random": random})
        start = time.perf_counter()
        try:
            with contextlib.redirect_stdout(io.StringIO()):
                fn(*args)
        except BaseException:
            emit({"error": user_traceback()})
            return
        emit({"seconds": round(time.perf_counter() - start, 3)})
        return

    results = []
    for t in payload["tests"]:
        out = io.StringIO()
        start = time.perf_counter()
        try:
            with contextlib.redirect_stdout(out):
                got = fn(*json.loads(json.dumps(t["args"])))
            ms = (time.perf_counter() - start) * 1000
            results.append({"ok": close(norm(got), norm(t["expected"]), payload.get("tol")), "got": show(got), "ms": round(ms, 2),
                            "stdout": out.getvalue()[:4000]})
        except BaseException:
            ms = (time.perf_counter() - start) * 1000
            results.append({"ok": False, "error": user_traceback(), "ms": round(ms, 2), "stdout": out.getvalue()[:4000]})
    emit({"results": results})


if __name__ == "__main__":
    main()

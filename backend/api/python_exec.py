from http.server import BaseHTTPRequestHandler
import contextlib
import io
import json
import linecache
import os
import random
import sys
import time
import traceback

SOURCE = "solution.py"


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


def run_python_payload(payload, mode):
    started = time.perf_counter()
    sys.setrecursionlimit(200_000)
    code = str(payload.get("code") or "")
    fn_name = str(payload.get("fn") or "")
    linecache.cache[SOURCE] = (len(code), None, code.splitlines(True), SOURCE)
    ns = {"__name__": "solution"}
    out = io.StringIO()
    try:
        with contextlib.redirect_stdout(out):
            exec(compile(code, SOURCE, "exec"), ns)
    except BaseException:
        return {"error": user_traceback(), "stdout": out.getvalue()[-4000:], "wallMs": round((time.perf_counter() - started) * 1000)}

    fn = ns.get(fn_name)
    if not callable(fn):
        return {"error": f"Function '{fn_name}' was not found. Keep the function name from the starter code."}

    if mode == "perf":
        random.seed(7)
        args = eval(payload.get("perf") or "()", {"random": random})
        t0 = time.perf_counter()
        try:
            with contextlib.redirect_stdout(io.StringIO()):
                fn(*args)
        except BaseException:
            return {"error": user_traceback(), "wallMs": round((time.perf_counter() - started) * 1000)}
        return {"seconds": round(time.perf_counter() - t0, 3), "wallMs": round((time.perf_counter() - started) * 1000)}

    tol = float(payload.get("tol") or 0)
    results = []
    for t in payload.get("tests") or []:
        t_out = io.StringIO()
        t0 = time.perf_counter()
        try:
            with contextlib.redirect_stdout(t_out):
                got = fn(*json.loads(json.dumps(t["args"])))
            ms = (time.perf_counter() - t0) * 1000
            results.append({
                "ok": close(norm(got), norm(t["expected"]), tol),
                "got": show(got),
                "ms": round(ms, 2),
                "stdout": t_out.getvalue()[:4000],
            })
        except BaseException:
            ms = (time.perf_counter() - t0) * 1000
            results.append({
                "ok": False,
                "error": user_traceback(),
                "ms": round(ms, 2),
                "stdout": t_out.getvalue()[:4000],
            })
    return {"results": results, "wallMs": round((time.perf_counter() - started) * 1000)}


class handler(BaseHTTPRequestHandler):
    def _cors(self):
        origin = os.environ.get("ALLOWED_ORIGIN", "*")
        self.send_header("Access-Control-Allow-Origin", origin)
        self.send_header("Access-Control-Allow-Methods", "GET,POST,OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")

    def _send_json(self, status, data):
        body = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self._cors()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.end_headers()

    def do_GET(self):
        path = self.path.split("?")[0]
        if path == "/api/health":
            try:
                import django
                import rest_framework  # noqa: F401
                djv = django.get_version()
                pyv = sys.version.split()[0]
                self._send_json(200, {"ok": True, "python": pyv, "django": djv, "interpreter": sys.executable, "detail": ""})
            except Exception as e:
                self._send_json(200, {"ok": False, "python": sys.version.split()[0], "django": None, "interpreter": sys.executable, "detail": str(e)})
            return
        self._send_json(404, {"error": "Not found"})

    def do_POST(self):
        path = self.path.split("?")[0]
        if path not in ("/api/python/run", "/api/python/perf"):
            self._send_json(404, {"error": "Not found"})
            return
        length = int(self.headers.get("Content-Length") or 0)
        raw = self.rfile.read(length) if length > 0 else b"{}"
        payload = json.loads(raw.decode("utf-8") or "{}")
        mode = "perf" if path.endswith("/perf") else "tests"
        self._send_json(200, run_python_payload(payload, mode))

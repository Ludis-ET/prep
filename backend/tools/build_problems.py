"""Verify problem definitions and emit app-ready JSON entries.

For each problem: run the reference on its examples (and check the outputs the source reported),
cross-check against the brute force on random inputs, build 12 hidden tests, and compute named
edge cases (brute-checked when the brute force finishes within 2 seconds).

Usage: python3 backend/tools/build_problems.py backend/tools/problems_2027.py out.json
"""
import importlib.util, inspect, json, random, signal, sys

sys.setrecursionlimit(100000)


def norm(v):
    return [norm(x) for x in v] if isinstance(v, (list, tuple)) else v


def close(a, b, tol):
    """Equal, or within tol (relative for large magnitudes) when tol is set."""
    if tol and isinstance(a, (int, float)) and isinstance(b, (int, float)) and not isinstance(a, bool):
        return abs(a - b) <= tol * max(1.0, abs(b))
    if isinstance(a, list) and isinstance(b, list):
        return len(a) == len(b) and all(close(x, y, tol) for x, y in zip(a, b))
    return a == b


def deep(v):
    return json.loads(json.dumps(v))


class Timeout(Exception):
    pass


def _alarm(*_):
    raise Timeout()


signal.signal(signal.SIGALRM, _alarm)


def timed(fn, args, seconds=2.0):
    signal.setitimer(signal.ITIMER_REAL, seconds)
    try:
        return fn(*deep(args))
    finally:
        signal.setitimer(signal.ITIMER_REAL, 0)


def build(p):
    ns = {}
    exec(p["solution"], ns)
    ref = ns[p["fn"]]
    params = list(inspect.signature(ref).parameters)
    brute = None
    if p.get("brute"):
        bns = {}
        exec(p["brute"], bns)
        brute = bns["brute"]
    examples, samples = [], []
    for ex, known in zip(p["examples"], p["known"]):
        got = norm(ref(*deep(ex["args"])))
        assert known is None or close(got, norm(known), p.get("tolerance")), (p["id"], "example", ex["args"], got, known)
        if brute:
            assert close(norm(timed(brute, ex["args"], 10)), got, p.get("tolerance")), (p["id"], "brute example", ex["args"])
        examples.append({"input": ", ".join(f"{n} = {json.dumps(v)}" for n, v in zip(params, ex["args"])),
                         "output": json.dumps(got), "why": ex.get("why", "")})
        samples.append({"args": deep(ex["args"]), "expected": got})
    R = random.Random(hash(p["id"]) % 10 ** 6)
    seen = {json.dumps(s["args"]) for s in samples}
    hidden, checks = [], 0
    gen = p.get("gen")
    if gen:
        for t in range(400 if brute else 80):
            args = deep(list(gen(R)))
            exp = norm(ref(*deep(args)))
            if brute:
                try:
                    b = norm(timed(brute, args, 2))
                    assert close(b, exp, p.get("tolerance")), (p["id"], "random", args, exp, b)
                    checks += 1
                except Timeout:
                    pass
            key = json.dumps(args)
            if key not in seen and len(hidden) < 12:
                seen.add(key)
                hidden.append({"args": args, "expected": exp})
    edge, echecked = [], 0
    for name, args in p["edges"]:
        args = deep(args)
        exp = norm(ref(*deep(args)))
        if brute:
            try:
                b = norm(timed(brute, args, 2))
                assert close(b, exp, p.get("tolerance")), (p["id"], "edge", name, exp, b)
                echecked += 1
            except (Timeout, TimeoutError):
                pass
        edge.append({"name": name, "args": args, "expected": exp})
    if len(hidden) < 12:   # top up hidden tests from edge-style variety when the generator space is small
        for e in edge:
            if len(hidden) >= 12:
                break
            if json.dumps(e["args"]) not in seen and len(json.dumps(e["args"])) < 400:
                seen.add(json.dumps(e["args"]))
                hidden.append({"args": e["args"], "expected": e["expected"]})
    entry = {
        "id": p["id"], "title": p["title"], "fn": p["fn"], "params": params, "difficulty": p["difficulty"],
        "tags": p["tags"], "seen": p["seen"], "status": p["status"], "note": p.get("note", ""),
        "statement": p["statement"], "constraints": p["constraints"], "examples": examples,
        "samples": samples, "edge": edge, "hidden": hidden,
        "starter": f"def {p['fn']}({', '.join(params)}):\n    # Write your code here\n    pass\n",
        "hints": p["hints"], "solution": p["solution"], "complexity": p["complexity"], "perf": p.get("perf", ""),
        "verified": "brute force" if brute else "examples", "year": p["year"], "tolerance": p.get("tolerance"),
    }
    print(f"ok {p['id']:26s} samples={len(samples)} edge={len(edge)} (brute {echecked}) hidden={len(hidden)} random-checked={checks}")
    return entry


if __name__ == "__main__":
    spec = importlib.util.spec_from_file_location("defs", sys.argv[1])
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    out = [build(p) for p in mod.PROBLEMS]
    json.dump(out, open(sys.argv[2], "w"), separators=(",", ":"))
    print(len(out), "problems built")

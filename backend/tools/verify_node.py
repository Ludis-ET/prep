"""Check every Node practice repo: the starter must fail some visible tests, and the reference fix in
backend/tools/fixed/node/<repo> must pass tests/, edge/ and grader/. Runs in a scratch copy inside the app folder
(.verify/) so the app's node_modules resolve; never touches backend/workspace/.

    python3 backend/tools/verify_node.py            # all Node repos
    python3 backend/tools/verify_node.py 07 04      # repos whose name starts with 07 or 04
"""
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PROJECT_ROOT = ROOT.parent
REPOS = ROOT / "repos" / "node"
FIXED = Path(__file__).resolve().parent / "fixed" / "node"
JEST = PROJECT_ROOT / "node_modules" / "jest" / "bin" / "jest.js"
SCRATCH = ROOT / ".verify" / "node"


def jest(work, suite):
    with tempfile.NamedTemporaryFile(suffix=".json", delete=False) as f:
        out = Path(f.name)
    p = subprocess.run(["node", str(JEST), f"{suite}/", "--json", f"--outputFile={out}"], cwd=work,
                       capture_output=True, text=True, timeout=300, env={**__import__("os").environ, "FORCE_COLOR": "0"})
    try:
        data = json.loads(out.read_text())
    except Exception:
        return 0, 0, p.stdout + p.stderr, []
    finally:
        out.unlink(missing_ok=True)
    tests = [(t["title"], t["status"]) for r in data["testResults"] for t in r["assertionResults"]]
    crashed = [r["message"] for r in data["testResults"] if r.get("status") == "failed" and not r["assertionResults"]]
    total = data["numTotalTests"]
    passed = data["numPassedTests"]
    return total, passed, p.stderr + "\n".join(crashed), tests


def check(repo, show=False):
    ok = True
    work = SCRATCH / repo.name
    shutil.rmtree(work, ignore_errors=True)
    shutil.copytree(repo, work)
    try:
        total, passed, log, _ = jest(work, "tests")
        print(f"  starter  tests      {passed}/{total} pass")
        if total == 0 or passed == total:
            ok = False
            print("  !! starter should fail some visible tests")
            print(log[-3000:])
        fix = FIXED / repo.name
        if not fix.is_dir():
            print("  (no reference fix)")
            return False
        shutil.copytree(fix, work, dirs_exist_ok=True)
        for suite in ("tests", "edge", "grader"):
            total, passed, log, tests = jest(work, suite)
            print(f"  fixed    {suite:<10} {passed}/{total} pass")
            if total == 0 or passed != total:
                ok = False
                print("    failing:", [t for t, s in tests if s != "passed"])
                print(log[-4000:])
            elif show:
                print(log[-2000:])
    finally:
        shutil.rmtree(work, ignore_errors=True)
    return ok


def main():
    prefixes = [a for a in sys.argv[1:] if not a.startswith("-")]
    repos = [r for r in sorted(REPOS.iterdir()) if (r / "package.json").exists() and (not prefixes or r.name.startswith(tuple(prefixes)))]
    failed = []
    for repo in repos:
        print(repo.name)
        if not check(repo, "-v" in sys.argv):
            failed.append(repo.name)
    shutil.rmtree(ROOT / ".verify", ignore_errors=True)
    print("\nALL OK" if not failed else f"\nFAILED: {', '.join(failed)}")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()

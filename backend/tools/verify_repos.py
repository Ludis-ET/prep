"""Check every practice repo: the starter code must fail its visible tests,
and the reference fix in backend/tools/fixed/<repo> must pass visible, grader and edge.

Never touches backend/workspace/: each run copies backend/repos/<repo> to a temp folder.

    backend/.venv/bin/python backend/tools/verify_repos.py            # all repos
    backend/.venv/bin/python backend/tools/verify_repos.py 04 07      # repos whose name starts with 04 or 07
"""
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REPOS = ROOT / "repos"
FIXED = Path(__file__).resolve().parent / "fixed"
PY = sys.executable


def app_label(repo):
    return next(p.parent.name for p in sorted(repo.glob("*/tests")) if p.parent.name not in ("grader", "edge"))


def run(cwd, label):
    p = subprocess.run([PY, "manage.py", "test", label, "-v", "2"], cwd=cwd, capture_output=True, text=True, timeout=300)
    out = p.stdout + p.stderr
    m = re.search(r"Ran (\d+) tests?", out)
    total = int(m.group(1)) if m else 0
    bad = len(re.findall(r"\.\.\. (FAIL|ERROR)$", out, re.M))
    return total, bad, out


def check(repo, show):
    label = app_label(repo)
    ok = True
    with tempfile.TemporaryDirectory() as tmp:
        work = Path(tmp) / repo.name
        shutil.copytree(repo, work, ignore=shutil.ignore_patterns("__pycache__", "db.sqlite3"))
        mig = subprocess.run([PY, "manage.py", "makemigrations", "--check", "--dry-run"], cwd=work, capture_output=True, text=True)
        if mig.returncode != 0:
            ok = False
            print(f"  migrations out of date:\n{mig.stdout}{mig.stderr}")
        total, bad, out = run(work, label)
        print(f"  starter  {label:<10} {total - bad}/{total} pass")
        if total == 0 or bad == 0:
            ok = False
            print("  !! starter should fail some visible tests")
        if show:
            print(out)
        fix = FIXED / repo.name
        if not fix.is_dir():
            print("  (no reference fix in backend/tools/fixed: starter checks only)")
            return ok
        shutil.copytree(fix, work, dirs_exist_ok=True)
        for suite in (label, "grader", "edge"):
            total, bad, out = run(work, suite)
            print(f"  fixed    {suite:<10} {total - bad}/{total} pass")
            if total == 0 or bad:
                ok = False
                print(out[-4000:])
    return ok


def main():
    prefixes = sys.argv[1:]
    show = "-v" in prefixes
    prefixes = [p for p in prefixes if p != "-v"]
    repos = [r for r in sorted(REPOS.iterdir()) if (r / "manage.py").exists() and (not prefixes or r.name.startswith(tuple(prefixes)))]
    failed = []
    for repo in repos:
        print(repo.name)
        if not check(repo, show):
            failed.append(repo.name)
    print("\nALL OK" if not failed else f"\nFAILED: {', '.join(failed)}")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    os.environ.setdefault("PYTHONDONTWRITEBYTECODE", "1")
    main()

# OA Prep Room

Offline practice app for the Amazon SDE 2027 online assessment (Python + Django).

## Start it

```bash
cd ~/Downloads/"New Folder"/oa-prep-app
./start.sh          # or: npm start
```

It opens http://127.0.0.1:5178 in your browser. You can also double-click `start.sh`: it opens in a terminal window that stays open while the app runs. Stop the app with Ctrl+C in that window, or by closing it. Starting it again restarts a copy that's already running, and `stop.sh` stops one that has no window.
The app is organized into `frontend/` (React/Vite) and `backend/` (local API, Python runner, practice repos and workspace). The root npm scripts and `start.sh` run both together.
Everything runs on your machine with no internet after setup: your Python code runs on your real Python 3,
the Django repos run on the Django installed in `backend/.venv/`, and the fonts and editor are bundled.

## What's inside

| Section | What you do there |
|---|---|
| Game plan | Format, timing, scoring, a Mon–Wed plan, day-of checklist. Your progress shows here. |
| DSA practice | 54 problems, each labelled by where it comes from: 25 reported in the 2027 cycle (intern and new-grad candidates from July 2026 on), 20 other 2026 reports, 2 earlier, 7 classic practice. Each has a diagram of its examples. Write Python and run samples, a named edge-case suite (395 cases in total), or submit everything including hidden tests; plus a time check at the real input sizes, hints, solutions and a 40-minute mock mode. |
| Repo lab | 7 repos with seeded bugs (4 from 2027-cycle reports, 1 from a reported task title, 2 for extra practice), each in **Django** and in **Node.js** (Express 5 + Mongoose + Jest; switch at the top of the Repo lab), in an editor with file explorer, autosave, read-only README/tests, **Run tests**, **Edge cases** (readable suite in `edge/`), **Submit hidden tests**, a 60-minute timer, and per-bug hints and fixes. |
| AI assistant | In each repo's workspace (the **AI assistant** tab): chat about the open file like the OA's assistant. **OA mode** explains and points without writing the fix; **Tutor mode** shows full fixes after your attempt. Set it up once with a free key: Google Gemini (recommended, works in Ethiopia), Groq, OpenRouter's free models, or Ollama on this computer. The key stays in `.ai-config.json` here. |
| Django guide | Exactly how much Django you need, a cheat sheet, the bug patterns, and AI-assistant prompts. |
| Quick-fire bugs | 23 short Django bug snippets. |
| Work simulation | 22 scenarios: pick the most and least effective response, then see the ratings and reasoning. |
| Work style | 27 statements showing which way each leans under the Leadership Principles. |
| Leadership Principles | All 16, with an SDE example of each. |

## Good to know

- Progress (solved problems, code, answers) is saved in your browser's local storage for this address.
- Repo edits are saved in `backend/workspace/`. **Reset repo** (or **Fresh start**) restores the original buggy code.
- Your code is limited to 12 seconds per run; the time check gets 8 seconds.
- Checking the content: `python3 backend/tools/verify_node.py` (same check for the Node.js repos, with fixes in `backend/tools/fixed/node/`), `backend/.venv/bin/python backend/tools/verify_repos.py` (each repo's starter fails and its reference fix in `backend/tools/fixed/` passes every suite), `python3 backend/tools/build_problems.py backend/tools/problems_2027.py out.json` (DSA tests cross-checked against a brute force).
- Developing the app itself: `npm run dev` (hot reload on port 5177), `npm run build` to rebuild `frontend/dist/`.

The backend remains localhost-only. It runs code submitted in the practice editor, so do not expose it on a public host without adding an isolated execution environment first.

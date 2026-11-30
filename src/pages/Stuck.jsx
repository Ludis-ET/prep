import { LifeBuoy, Timer, CodeXml, FolderGit2, MessagesSquare, TriangleAlert } from "lucide-react";
import PROBLEMS from "../data/problems.json";
import { PATTERNS } from "./DjangoGuide.jsx";

const RECENT = PROBLEMS.filter(p => p.year === "2027");

const SIZES = [
  ["n ≤ 20", "try every subset or order (2ⁿ, backtracking)"],
  ["n ≤ 500", "O(n³) or an O(n²·k) DP"],
  ["n ≤ 5,000", "O(n²): two nested loops are fine"],
  ["n ≤ 2·10⁵", "O(n log n) or O(n): sort, heap, hash map, two pointers, prefix sums, binary search"],
  ["values up to 10⁹", "binary search on the answer, or math; never loop over the values"],
];

const SIGNALS = [
  ["“minimize the maximum” / “maximize the minimum”", "binary search the answer D, with a greedy check “is D possible?”"],
  ["grid, spreading, nearest, distance to the closest", "BFS from all sources at once (multi-source BFS); 8 neighbours if diagonal moves count"],
  ["contiguous subarray with a sum or count condition", "sliding window (if all values ≥ 0) or prefix sums + hash map"],
  ["pairs adding to a target, “seen before”", "one pass with a set or dict"],
  ["repeatedly take the cheapest / largest", "heap (heapq; negate values for a max-heap)"],
  ["intervals, meetings, ranges", "sort by start, then merge or sweep"],
  ["dependencies, “must happen before”", "topological sort (Kahn's algorithm with a queue or heap)"],
  ["lexicographically smallest / largest result", "greedy from the left; often a monotonic stack"],
  ["count ways, minimum cost over a prefix", "DP: define dp[i] in words first, then the transition"],
  ["maximize a bitwise AND / OR", "greedy from the highest bit down, keep the bit if still achievable"],
  ["circular array", "fix one point and use prefix sums, or loop over the doubled array"],
  ["“k operations” budget", "binary search on the result + greedy cost check, or a heap"],
];

const STEPS_Q1 = [
  "Read it twice. Work both examples by hand and say the task in one sentence.",
  "Read the constraints and pick the target complexity from the table below.",
  "Look for a signal phrase from the second table. Most OA problems are one pattern plus one twist.",
  "Minute 15 and still no clean idea: write the brute force. A correct slow answer passes the small hidden tests, and partial credit counts.",
  "Submit the brute force, then improve it. Resubmitting is fine; the last submission counts.",
  "Test your own edge cases before submitting: n = 1, all values equal, already sorted, no valid answer, the largest value.",
  "Around minute 40, submit what you have and move on. The repo question is worth as much, and you can't come back to Q1.",
];

const PY = [
  "Return the answer; don't print it.",
  "BFS: collections.deque with popleft(), never list.pop(0).",
  "Deep recursion crashes past ~1000 levels: use an explicit stack or queue.",
  "Use a set or dict for membership, not `x in list` inside a loop.",
  "Don't change the input if you need it again later (copy with a[:] or [row[:] for row in g]).",
  "Hidden tests time out? Look for a loop inside a loop and replace the inner one with a prefix sum, a hash map or sorting.",
];

const STEPS_Q2 = [
  ["0–5 min", "Read the whole README and note every rule: the hidden tests check these. Click Run Tests and let the install finish."],
  ["Everything fails?", "It's usually one shared crash. Read the traceback from the bottom up to the first line in the app's own files (not Django's) and fix that first."],
  ["One test at a time", "Test name → endpoint → urls.py → view → serializer → service → model. The assertion line says what was expected (status code, field, value)."],
  ["After each fix", "Run the full suite again. A fix can break another test."],
  ["Visible tests green", "Re-read the README. Check user scoping (request.user), status codes (201/400/403/404), validation (blank, negative, missing), duplicates, ordering, rounding, update_fields."],
  ["Stuck 15 min on one test", "Move to another and come back."],
  ["Last 5 min", "Run everything once more. A syntax error in any file fails every test."],
];

const DJANGO = [
  "get_object_or_404(queryset, pk=pk)",
  "serializer.is_valid(raise_exception=True)",
  "obj = serializer.save(author=request.user)",
  "return Response(OutputSerializer(obj).data, status=201)",
  "Model.objects.filter(user=request.user)",
  "filter(name__icontains=q).distinct()",
  "if Model.objects.filter(...).exists(): return 400",
  "annotate(n=Count(\"replies\"))",
  "with transaction.atomic(): ...",
  "permission_classes = [IsAdminUser]",
  "obj.save(update_fields=[\"status\", \"closed_at\"])",
];

const PROMPTS = [
  "“Which files handle POST /api/tickets/? Walk me through them. Don't change code yet.”",
  "“This test fails with <paste the assertion>. What does the code return here, and why?”",
  "“What's the Django ORM syntax for <what you need>?”",
  "“Explain this traceback. Which line in the app causes it?”",
];

const NODE_PATTERNS = [
  ["201, but the item never shows up", "new Model() without save(); updateOne() without { upsert: true }"],
  ["500 and E11000 duplicate key in the log", "no exists() check before create() on a unique index"],
  ["404 \"Cannot POST\" (or GET) on a route that exists", "registered with the wrong method, or a /:id route declared before a fixed path like /unread-count"],
  ["The response shows the old value after an update", "findByIdAndUpdate / findOneAndUpdate without { new: true }"],
  ["A field is missing from the JSON", "JSON drops undefined: a missing await, a virtual that was never populated, a Query's .length"],
  ["The owner gets 403 or 404 on their own data", "ObjectIds compared with === or !==; use a.equals(b)"],
  ["\"undefined\" or a whole document inside a message", "the ref was never .populate()d; a document inside a template string"],
  ["Wrong order", "a sort comparator returning true/false; .sort(\"number\") is ascending"],
  ["Numbers compare oddly (\"7.5\" > \"10\")", "query-string values are strings: convert with Number() before comparing"],
  ["The same call gives a different answer the second time", "a regex with the g flag reused with .test() (it keeps lastIndex)"],
  ["Money a cent off", "toFixed() on floats; keep money in whole cents and Math.round()"],
  ["A time hours off", "new Date(\"2027-03-01T10:00:00\") is local time; add \"Z\" for UTC"],
];

const NODE_LINES = [
  "const doc = await Model.create({ ... });",
  "doc.status = \"closed\"; await doc.save();",
  "if (await Model.exists({ user, actor })) throw new HttpError(400, \"...\");",
  "await Model.findOne(filter).sort({ number: -1 });",
  "await Model.findOneAndUpdate(filter, update, { new: true });",
  "await doc.populate([\"author\", \"replyCount\"]);",
  "ticket.author.equals(req.user._id)",
  "router.get(\"/items/count\", ...)  // fixed paths before \"/items/:id\"",
  "Number.isInteger(n) && n >= 1",
  "Math.round((cents * percent) / 100)",
];

const SIM = [
  "Protect the customer first, and back it with data.",
  "Own the problem even across team lines, and loop in the owner.",
  "Tell people early, with options, especially bad news.",
  "Act fast when it's reversible; gather data first when it isn't.",
  "Disagree respectfully with evidence, then commit to the decision.",
  "Prefer the simple, standard, frugal fix over a big rewrite.",
  "Escalate security issues and customer impact promptly. Otherwise talk to the person directly first.",
  "Least effective is almost always: ignore it, blame someone, hide it, or say it's not my job.",
];

export default function Stuck() {
  return (
    <div className="page stuck-page">
      <header className="page-head">
        <p className="eyebrow">Read before you start, not during</p>
        <h1>If you get stuck</h1>
        <p className="lede">The OA is proctored, and you agree to work without outside help, so this has to be in your head before you click Start. Read it tonight and again on the ride tomorrow.</p>
      </header>

      <div className="card stack">
        <div className="row"><Timer size={17} color="var(--accent)" /><h3>Your clock in the coding challenge (one 100-minute timer)</h3></div>
        <div className="tbl-wrap"><table><thead><tr><th>Minute</th><th>Where you should be</th></tr></thead><tbody>
          <tr><td className="mono">0–15</td><td>Q1 understood, examples worked by hand, approach chosen</td></tr>
          <tr><td className="mono">15</td><td>No clean idea yet? Write the brute force now</td></tr>
          <tr><td className="mono">35–40</td><td>Submit Q1 whatever its state, and open the repo</td></tr>
          <tr><td className="mono">40–85</td><td>Repo: README, run tests, fix one failing test at a time</td></tr>
          <tr><td className="mono">85–100</td><td>Re-read the README for hidden-test rules, run everything, no half-typed edits</td></tr>
        </tbody></table></div>
      </div>

      <div className="card stack">
        <div className="row"><CodeXml size={17} color="var(--accent)" /><h3>Q1 algorithm: what to do when you're stuck</h3></div>
        <ol className="clean small">{STEPS_Q1.map(s => <li key={s}>{s}</li>)}</ol>
        <div className="grid-2">
          <div className="stack" style={{ gap: 8 }}>
            <h4>Constraints tell you the complexity</h4>
            <div className="tbl-wrap"><table><tbody>{SIZES.map(([a, b]) => <tr key={a}><td className="mono">{a}</td><td>{b}</td></tr>)}</tbody></table></div>
          </div>
          <div className="stack" style={{ gap: 8 }}>
            <h4>Python traps</h4>
            <ul className="clean small">{PY.map(s => <li key={s}>{s}</li>)}</ul>
          </div>
        </div>
        <h4>Phrases in the statement and the pattern they point to</h4>
        <div className="tbl-wrap"><table><thead><tr><th>If the problem says…</th><th>Try</th></tr></thead><tbody>{SIGNALS.map(([a, b]) => <tr key={a}><td>{a}</td><td>{b}</td></tr>)}</tbody></table></div>
      </div>

      <div className="card stack">
        <h3>The two problems you got stuck on</h3>
        <div className="grid-2">
          <div className="stack" style={{ gap: 8 }}>
            <h4><a href="#dsa/grid-inconvenience">Minimum Grid Inconvenience</a></h4>
            <p className="small">Your 8-direction BFS from every existing center was right: it gives each cell's distance to its nearest center. What's missing is choosing the new center.</p>
            <ol className="clean small">
              <li>Binary search the answer <code>D</code> from 0 to <code>max(n, m)</code>.</li>
              <li>For a given <code>D</code>, the new center must cover, on its own, every cell whose distance is still more than <code>D</code>.</li>
              <li>One point can do that exactly when those cells' bounding box is at most <code>2D</code> tall and <code>2D</code> wide.</li>
              <li>The smallest <code>D</code> that passes is the answer. No cell with a 0 at all? Return 0.</li>
            </ol>
            <pre className="dark">{`def ok(D):
    r0, r1, c0, c1 = n, -1, m, -1
    for r in range(n):
        for c in range(m):
            if dist[r][c] > D:
                r0, r1 = min(r0, r), max(r1, r)
                c0, c1 = min(c0, c), max(c1, c)
    return r1 == -1 or (r1 - r0 <= 2*D and c1 - c0 <= 2*D)`}</pre>
          </div>
          <div className="stack" style={{ gap: 8 }}>
            <h4><a href="#dsa/shipment-window">Maximize Shipment Order by Sorting One Window</a></h4>
            <p className="small">Always sorting the last window is the mistake. Sorting a window ascending can only keep the array the same or make it smaller, so:</p>
            <ol className="clean small">
              <li>If any window of length <code>k</code> is already increasing, the original array is the answer.</li>
              <li>Otherwise every window changes the array first at some position <code>p</code>. Pick the window whose <code>p</code> is furthest right; on a tie, the earlier window wins.</li>
              <li>First, for sure partial credit: try every window. Python compares lists in exactly the right order.</li>
            </ol>
            <pre className="dark">{`best = None
for i in range(n - k + 1):
    b = a[:i] + sorted(a[i:i+k]) + a[i+k:]
    if best is None or b > best:
        best = b
return best          # O(n·k log k): small tests only`}</pre>
          </div>
        </div>
      </div>

      <div className="card stack">
        <h3>2027-cycle problems in one look ({RECENT.length})</h3>
        <p className="small muted">The key idea for each, most reported first. Open one to see the steps; the full statement and tests are on its DSA page.</p>
        <div className="recipes">
          {RECENT.map(p => (
            <details key={p.id} className="recipe">
              <summary><span>{p.title}</span><span className={`pill d-${p.difficulty}`}>{p.difficulty}</span></summary>
              <ol className="clean small">{p.hints.map(h => <li key={h}>{h}</li>)}</ol>
              <p className="small muted">{p.complexity} · <a href={`#dsa/${p.id}`}>Open the problem →</a></p>
            </details>
          ))}
        </div>
      </div>

      <div className="card stack">
        <div className="row"><FolderGit2 size={17} color="var(--accent)" /><h3>Q2 repo: what to do when you're stuck (Django)</h3></div>
        <div className="tbl-wrap"><table><tbody>{STEPS_Q2.map(([a, b]) => <tr key={a}><td><b>{a}</b></td><td>{b}</td></tr>)}</tbody></table></div>
        <h4>Symptom in the test output → where the bug usually is</h4>
        <div className="tbl-wrap"><table><thead><tr><th>Symptom</th><th>Look for</th></tr></thead><tbody>{PATTERNS.map(([s, l]) => <tr key={s}><td>{s}</td><td>{l}</td></tr>)}</tbody></table></div>
        <div className="grid-2">
          <div className="stack" style={{ gap: 8 }}>
            <h4>Django lines you'll likely type</h4>
            <pre className="dark">{DJANGO.join("\n")}</pre>
          </div>
          <div className="stack" style={{ gap: 8 }}>
            <h4>Ask the AI assistant</h4>
            <ul className="clean small">{PROMPTS.map(s => <li key={s}>{s}</li>)}</ul>
            <p className="small muted">Not “fix this repo” or “make the tests pass”: it won't, and evaluators read the transcript. If the assistant errors, keep going by reading the code; it isn't scored.</p>
          </div>
        </div>
      </div>

      <div className="card stack">
        <div className="row"><FolderGit2 size={17} color="var(--accent)" /><h3>Q2 in Node.js (Express + Mongoose)</h3></div>
        <p className="small">Same steps as above: run <code>npm test</code> and read each failure from its <code>expect(...)</code> line. In Node the bugs usually look like this:</p>
        <div className="tbl-wrap"><table><thead><tr><th>Symptom</th><th>Look for</th></tr></thead><tbody>{NODE_PATTERNS.map(([a, b]) => <tr key={a}><td>{a}</td><td>{b}</td></tr>)}</tbody></table></div>
        <h4>Lines you'll likely type</h4>
        <pre className="dark">{NODE_LINES.join("\n")}</pre>
      </div>

      <div className="grid-2">
        <div className="card stack">
          <div className="row"><MessagesSquare size={17} color="var(--accent)" /><h3>Simulation and work style: when unsure</h3></div>
          <ul className="clean small">{SIM.map(s => <li key={s}>{s}</li>)}</ul>
          <p className="small">Work style: answer honestly and consistently, because similar statements come back reworded. Avoid answering “neutral” to everything.</p>
        </div>
        <div className="card stack">
          <div className="row"><TriangleAlert size={17} color="var(--warn)" /><h3>If something breaks</h3></div>
          <ul className="clean small">
            <li>The page freezes: note where you were, log out, and log back in with the same link. Don't keep refreshing.</li>
            <li>Your code autosaves; if time runs out, the last saved version is graded.</li>
            <li>The repo environment is slow to install: read the README while it finishes.</li>
            <li>The session fails completely: take a screenshot and use the support contact in your invite email.</li>
            <li>Partial credit counts. One candidate cleared the OA with 11/15 on Q1 and 6/6 on the repo.</li>
          </ul>
        </div>
      </div>

      <div className="callout row" style={{ gap: 8, alignItems: "flex-start" }}><LifeBuoy size={17} color="var(--accent)" /><span>Breathe, read the README, run the tests. Every failing test is a clue that points to one file.</span></div>
    </div>
  );
}

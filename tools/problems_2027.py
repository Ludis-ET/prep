"""Part C: 2027-cycle problems found in real reports, plus cleaned-up versions of the
problems another agent added. Each entry carries its own named edge cases."""
import random

PROBLEMS = []
R = random.Random(9027)


def P(**kw):
    PROBLEMS.append(kw)


TREE_HELPERS = '''
def build_tree(values):
    """LeetCode-style level order list -> nodes as [val, left, right] lists (None = empty)."""
'''

# ---------------------------------------------------------------- merged: power non-decreasing
P(
    id="range-add-nondecreasing",
    title="Make Power Non-Decreasing",
    fn="minTotalIncrease",
    difficulty="Medium",
    tags=["Greedy", "Arrays"],
    year="2027",
    seen="Reported by 2027-cycle SDE intern candidates: on-campus OA on 2 Sep 2026 and an 'SDE Internship 2027 OA' post (both LeetCode Discuss, Sep 2026, 15/15 tests). Earlier sightings Mar and Oct 2026",
    status="reported",
    note="The reported wording: AWS servers, raise any contiguous segment by x, minimise the sum of all x.",
    statement="""AWS runs `n` servers for one application; server `i` has computational power `power[i]`. The powers should be in **non-decreasing** order.

In one operation you choose any **contiguous** segment of servers and increase the power of every server in it by a positive integer `x`. You may use any number of operations.

Return the **minimum possible sum of all the `x` values** used to make `power` non-decreasing.""",
    constraints=["1 <= n <= 10^5", "1 <= power[i] <= 10^9 (the answer can exceed 32-bit integers)"],
    examples=[
        {"args": [[3, 4, 1, 6, 2]], "why": "Add 3 to the segment [1, 6, 2] to get [3, 4, 4, 9, 5], then add 4 to the last server: [3, 4, 4, 9, 9]. Total 3 + 4 = 7 (the example from the 2027 report)."},
        {"args": [[3, 2, 1]], "why": "Two drops of 1: raise [2, 1] by 1, then the last server by 1."},
        {"args": [[1, 2, 2, 5]], "why": "Already non-decreasing."},
    ],
    known=[7, 2, 0],
    hints=[
        "Look at each adjacent pair. Where power[i] < power[i-1] there is a drop of power[i-1] - power[i].",
        "One operation of size x raises at most one 'difference' by x, so every drop costs at least its size.",
        "Raising the whole suffix starting at the drop never creates new drops, so the answer is exactly the sum of all drops.",
    ],
    solution='''def minTotalIncrease(power):
    total = 0
    for i in range(1, len(power)):
        if power[i] < power[i - 1]:
            total += power[i - 1] - power[i]
    return total
''',
    complexity="O(n) time, O(1) space.",
    brute='''def brute(power):
    # simulate: repeatedly fix the first drop by raising the suffix
    a = list(power)
    total = 0
    for i in range(1, len(a)):
        if a[i] < a[i - 1]:
            d = a[i - 1] - a[i]
            total += d
            for j in range(i, len(a)):
                a[j] += d
    assert all(a[i] <= a[i + 1] for i in range(len(a) - 1))
    return total
''',
    gen=lambda R: ([R.randint(1, 9) for _ in range(R.randint(1, 10))],),
    edges=[
        ("Single server", [[5]]),
        ("Already non-decreasing", [[1, 1, 2, 9]]),
        ("Strictly decreasing", [[5, 4, 3, 2, 1]]),
        ("Huge drop (answer beyond 32-bit)", [[10 ** 9, 1, 10 ** 9, 1, 10 ** 9, 1]]),
        ("Plateau then a drop", [[3, 3, 3, 1, 1, 5]]),
        ("Zig-zag", [[1, 5, 2, 6, 3, 7]]),
        ("All equal", [[7, 7, 7, 7]]),
        ("Larger random n = 20000", [[R.randint(1, 10 ** 9) for _ in range(20000)]]),
    ],
    perf="([random.randint(1, 10**9) for _ in range(10**5)],)",
)

# ---------------------------------------------------------------- Delivery logs & warehouses
P(
    id="delivery-logs-warehouses",
    title="Delivery Logs and Secure Warehouses",
    fn="maxSecureLogs",
    difficulty="Hard",
    tags=["Greedy", "Math", "Sorting"],
    year="2027",
    seen="Reported 1 Sep 2026 by an SDE intern candidate (LeetCode Discuss, 40-minute DSA part); also written up in Apr 2026 as 'Parts Warehouse Distribution'",
    status="reconstructed",
    note="Statement and both examples come from the report; the original limits weren't shared, so these constraints are kept small. Note the report's explanation calls the two smallest warehouses 'the two largest' by mistake: its numbers only work for the smallest.",
    statement="""Delivery unit `i` produced `delivery_logs[i]` logs. There are `k` warehouses (`k` is even), and each warehouse may only store logs from **one** delivery unit. A unit's logs can be split across several warehouses, and logs may be left unstored. A warehouse may also stay empty.

After filling, the `k / 2` warehouses holding the **fewest** logs are the *secure* warehouses.

Return the **maximum total number of logs** that can end up in the secure warehouses.""",
    constraints=["1 <= n <= 100", "1 <= delivery_logs[i] <= 1000", "2 <= k <= 200, k is even"],
    examples=[
        {"args": [[3, 5, 9, 6], 4], "why": "Store 5 from the 9-unit, all 6 from the 6-unit, the other 4 from the 9-unit and all 5 from the 5-unit: [5, 6, 4, 5]. The two smallest are 4 and 5, so 9."},
        {"args": [[5, 5, 5, 5, 5, 5], 4], "why": "Four warehouses of 5. Any two of them are the secure ones: 10."},
    ],
    known=[9, 10],
    hints=[
        "Only the k/2 smallest loads count, so the k/2 largest warehouses only need to be at least as full as the biggest secure one. Make them all exactly some value m.",
        "For a fixed m, unit c can give floor(c / m) warehouses of exactly m plus one leftover warehouse of c mod m. You need at least k/2 full warehouses for the top half.",
        "Spare full warehouses (beyond k/2) go into the secure half first (each worth m), then the largest leftovers fill the rest. Try every m and keep the best.",
    ],
    solution='''def maxSecureLogs(delivery_logs, k):
    half = k // 2
    best = 0
    for m in range(1, max(delivery_logs) + 1):
        full = sum(c // m for c in delivery_logs)
        if full < half:
            break                      # fewer full warehouses as m grows
        spare_full = min(full - half, half)
        need = half - spare_full
        leftovers = sorted((c % m for c in delivery_logs), reverse=True)
        best = max(best, spare_full * m + sum(leftovers[:need]))
    return best
''',
    complexity="O(V · n log n) for V = max(delivery_logs); fine for the reconstructed limits.",
    brute='''def brute(delivery_logs, k):
    from itertools import product
    n = len(delivery_logs)
    options = [(u, x) for u in range(n) for x in range(delivery_logs[u] + 1)]
    best = 0
    for combo in product(options, repeat=k):
        used = [0] * n
        for u, x in combo:
            used[u] += x
        if any(used[u] > delivery_logs[u] for u in range(n)):
            continue
        loads = sorted(x for _, x in combo)
        best = max(best, sum(loads[:k // 2]))
    return best
''',
    gen=lambda R: ([R.randint(1, 4) for _ in range(R.randint(1, 3))], R.choice([2, 2, 4])),
    edges=[
        ("Single unit, two warehouses", [[7], 2]),
        ("Single unit, four warehouses", [[9], 4]),
        ("More warehouses than logs", [[1, 1], 6]),
        ("One huge unit dominates", [[1000, 1, 1], 4]),
        ("All units equal", [[4, 4, 4, 4], 4]),
        ("Many warehouses from one unit", [[100], 10]),
        ("Units smaller than the best cut", [[3, 3, 3, 10], 4]),
        ("Larger random input", [[R.randint(1, 1000) for _ in range(100)], 60]),
    ],
    perf="([random.randint(1, 1000) for _ in range(100)], 200)",
)

# ---------------------------------------------------------------- spread through grid
P(
    id="spread-grid-time",
    title="Minimum Time to Spread Through a Grid",
    fn="minutesToSpread",
    difficulty="Medium",
    tags=["BFS", "Grid"],
    year="2027",
    seen="Reported Sep 2026 (StealthCoder / FastPrep); LeetCode 994 'Rotting Oranges' in Amazon dress. Also listed as practice for a Nov 2026 new-grad SDE I OA",
    status="reported",
    note="",
    statement="""Each cell of `grid` is `0` (empty), `1` (fresh) or `2` (active). Every minute, each active cell activates its fresh neighbours up, down, left and right.

Return the number of minutes until no fresh cell remains, or `-1` if that never happens.""",
    constraints=["1 <= rows, cols <= 200", "grid[r][c] is 0, 1 or 2"],
    examples=[
        {"args": [[[2, 1, 1], [1, 1, 0], [0, 1, 1]]], "why": "The activation reaches the bottom-right cell after 4 minutes."},
        {"args": [[[2, 1, 1], [0, 1, 1], [1, 0, 1]]], "why": "The fresh cell at the bottom-left can never be reached."},
        {"args": [[[0, 2]]], "why": "No fresh cells at all: 0 minutes."},
    ],
    known=[4, -1, 0],
    hints=[
        "Start a BFS from every active cell at once (multi-source BFS). The BFS layer number is the minute.",
        "Count the fresh cells first; if any remain after the BFS, return -1.",
    ],
    solution='''from collections import deque

def minutesToSpread(grid):
    rows, cols = len(grid), len(grid[0])
    q = deque()
    fresh = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == 2:
                q.append((r, c, 0))
            elif grid[r][c] == 1:
                fresh += 1
    seen = [row[:] for row in grid]
    minutes = 0
    while q:
        r, c, t = q.popleft()
        minutes = max(minutes, t)
        for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= nr < rows and 0 <= nc < cols and seen[nr][nc] == 1:
                seen[nr][nc] = 2
                fresh -= 1
                q.append((nr, nc, t + 1))
    return minutes if fresh == 0 else -1
''',
    complexity="O(rows · cols) time and space.",
    brute='''def brute(grid):
    g = [row[:] for row in grid]
    rows, cols = len(g), len(g[0])
    t = 0
    while True:
        if not any(1 in row for row in g):
            return t
        new = [row[:] for row in g]
        changed = False
        for r in range(rows):
            for c in range(cols):
                if g[r][c] == 2:
                    for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                        if 0 <= nr < rows and 0 <= nc < cols and g[nr][nc] == 1:
                            new[nr][nc] = 2
                            changed = True
        if not changed:
            return -1
        g = new
        t += 1
''',
    gen=lambda R: (lambda n, m: ([[R.choice([0, 1, 1, 1, 2]) for _ in range(m)] for _ in range(n)],))(R.randint(1, 6), R.randint(1, 6)),
    edges=[
        ("Single fresh cell, nothing active", [[[1]]]),
        ("Single active cell", [[[2]]]),
        ("Only empty cells", [[[0, 0], [0, 0]]]),
        ("Fresh cell walled off by empties", [[[2, 0, 1]]]),
        ("Two sources meet in the middle", [[[2, 1, 1, 1, 1, 1, 2]]]),
        ("Long snake path", [[[2, 1, 1, 1], [0, 0, 0, 1], [1, 1, 1, 1], [1, 0, 0, 0], [1, 1, 1, 1]]]),
        ("Every cell active already", [[[2, 2], [2, 2]]]),
        ("Larger random 60×60", [[[R.choice([0, 1, 1, 1, 1, 2]) for _ in range(60)] for _ in range(60)]]),
    ],
    perf="([[random.choice((1, 1, 1, 2)) for _ in range(200)] for _ in range(200)],)",
)

# ---------------------------------------------------------------- binary strings within bit budgets
P(
    id="binary-strings-budget",
    title="Largest Binary-String Subset Within Bit Budgets",
    fn="largestBoundedSubset",
    difficulty="Medium",
    tags=["Dynamic programming", "Knapsack"],
    year="2027",
    seen="Reported Sep 2026 (StealthCoder / FastPrep); LeetCode 474 'Ones and Zeroes'",
    status="reported",
    note="",
    statement="""You are given binary strings `strs` and two budgets, `maxOnes` and `maxZeroes`.

Choose as many strings as possible (each position at most once) so that, across all chosen strings, the total number of `1`s is at most `maxOnes` and the total number of `0`s is at most `maxZeroes`. Return how many strings you can choose.""",
    constraints=["1 <= len(strs) <= 600", "1 <= len(strs[i]) <= 100", "0 <= maxOnes, maxZeroes <= 100"],
    examples=[
        {"args": [["100", "10", "1", "11", "111"], 3, 0], "why": "With no zeros allowed, only '1' and '11' fit (3 ones in total)."},
        {"args": [["10", "0001", "111001", "1", "0"], 3, 5], "why": "'10', '0001', '1' and '0' use 3 ones and 5 zeros."},
        {"args": [["10", "0", "1"], 1, 1], "why": "'0' and '1' together use one of each."},
    ],
    known=[2, 4, 2],
    hints=[
        "This is a 0/1 knapsack with two capacities: ones and zeros. Each string has a cost in both.",
        "dp[o][z] = most strings using at most o ones and z zeros. Process strings one by one and loop o and z downwards so each string is used once.",
    ],
    solution='''def largestBoundedSubset(strs, maxOnes, maxZeroes):
    dp = [[0] * (maxZeroes + 1) for _ in range(maxOnes + 1)]
    for s in strs:
        ones = s.count("1")
        zeros = len(s) - ones
        for o in range(maxOnes, ones - 1, -1):
            row, prev = dp[o], dp[o - ones]
            for z in range(maxZeroes, zeros - 1, -1):
                if prev[z - zeros] + 1 > row[z]:
                    row[z] = prev[z - zeros] + 1
    return dp[maxOnes][maxZeroes]
''',
    complexity="O(len(strs) · maxOnes · maxZeroes) time, O(maxOnes · maxZeroes) space.",
    brute='''def brute(strs, maxOnes, maxZeroes):
    from itertools import combinations
    for r in range(len(strs), -1, -1):
        for comb in combinations(strs, r):
            ones = sum(s.count("1") for s in comb)
            zeros = sum(len(s) for s in comb) - ones
            if ones <= maxOnes and zeros <= maxZeroes:
                return r
    return 0
''',
    gen=lambda R: ([("".join(R.choice("01") for _ in range(R.randint(1, 4)))) for _ in range(R.randint(1, 8))], R.randint(0, 6), R.randint(0, 6)),
    edges=[
        ("Zero budgets", [["1", "0"], 0, 0]),
        ("Everything fits", [["1", "0", "10"], 10, 10]),
        ("One long string vs many short ones", [["111000", "1", "0", "1", "0"], 3, 3]),
        ("Duplicate strings", [["10", "10", "10", "10"], 2, 2]),
        ("Only ones allowed", [["1", "11", "111", "0"], 6, 0]),
        ("Single string too big", [["11111"], 4, 4]),
        ("Larger random 150 strings", [["".join(R.choice("01") for _ in range(R.randint(1, 8))) for _ in range(150)], 60, 60]),
    ],
    perf="([''.join(random.choice('01') for _ in range(random.randint(1, 20))) for _ in range(300)], 100, 100)",
)

# ---------------------------------------------------------------- LCA in inserted BST
P(
    id="bst-lca",
    title="Lowest Common Ancestor in an Inserted BST",
    fn="bstLowestCommonAncestor",
    difficulty="Medium",
    tags=["Binary search tree", "Trees"],
    year="2027",
    seen="Reported Sep 2026 (StealthCoder / FastPrep); a LeetCode 235 variant where you build the tree yourself",
    status="reported",
    note="",
    statement="""Build a binary search tree by inserting the distinct values of `insertionOrder` from left to right (smaller values go left, larger go right).

Return the value of the **lowest common ancestor** of the nodes `p` and `q`. A node counts as an ancestor of itself.""",
    constraints=["1 <= len(insertionOrder) <= 10^5", "Values are distinct", "p and q both appear in insertionOrder"],
    examples=[
        {"args": [[6, 2, 8, 0, 4, 7, 9, 3, 5], 2, 8], "why": "2 is in 6's left subtree and 8 in its right, so they split at 6."},
        {"args": [[6, 2, 8, 0, 4, 7, 9, 3, 5], 2, 4], "why": "4 is inside 2's subtree, so 2 is the ancestor."},
        {"args": [[5], 5, 5], "why": "A node is its own ancestor."},
    ],
    known=[6, 2, 5],
    hints=[
        "Building the tree can be O(n^2) for sorted input. Can you avoid building it?",
        "Walking down from the root, the LCA is the first node whose value lies between p and q (inclusive).",
        "In a BST built by insertion, the first node on that path is the earliest-inserted value in [min(p, q), max(p, q)]. So scan insertionOrder once.",
    ],
    solution='''def bstLowestCommonAncestor(insertionOrder, p, q):
    lo, hi = min(p, q), max(p, q)
    for v in insertionOrder:
        if lo <= v <= hi:
            return v
''',
    complexity="O(n) time, O(1) space, with no tree built.",
    brute='''def brute(insertionOrder, p, q):
    left, right = {}, {}
    root = insertionOrder[0]
    for v in insertionOrder[1:]:
        cur = root
        while True:
            side = left if v < cur else right
            if cur in side:
                cur = side[cur]
            else:
                side[cur] = v
                break
    def path(x):
        out, cur = [], root
        while True:
            out.append(cur)
            if cur == x:
                return out
            cur = left[cur] if x < cur else right[cur]
    a, b = path(p), path(q)
    lca = root
    for x, y in zip(a, b):
        if x != y:
            break
        lca = x
    return lca
''',
    gen=lambda R: (lambda vals: (vals, R.choice(vals), R.choice(vals)))(R.sample(range(1, 40), R.randint(1, 12))),
    edges=[
        ("Single node", [[42], 42, 42]),
        ("p is the root", [[10, 5, 15, 3], 10, 3]),
        ("p equals q deep in the tree", [[10, 5, 15, 3, 7], 7, 7]),
        ("Sorted insertion (a long chain)", [list(range(1, 51)), 20, 45]),
        ("Reverse-sorted insertion", [list(range(50, 0, -1)), 3, 30]),
        ("q is an ancestor of p", [[8, 3, 10, 1, 6, 4, 7], 4, 3]),
        ("Negative values", [[0, -5, 5, -8, -2], -8, -2]),
        ("Larger random n = 20000", [R.sample(range(-10 ** 6, 10 ** 6), 20000), None, None]),
    ],
    perf="(list(range(1, 100001)), 99999, 100000)",
)
_e = PROBLEMS[-1]["edges"][-1][1]
_e[1], _e[2] = _e[0][1234], _e[0][19876]

# ---------------------------------------------------------------- evaluate division
P(
    id="evaluate-division",
    title="Evaluate Division",
    fn="calcEquation",
    difficulty="Medium",
    tags=["Graph", "BFS/DFS", "Union-find"],
    year="2027",
    seen="Reported Sep 2026 (StealthCoder / FastPrep); LeetCode 399",
    status="reported",
    note="Answers within 1e-5 (relative for big values) of the correct value are accepted, as on LeetCode.",
    tolerance=1e-5,
    statement="""Each `equations[i] = [a, b]` with `values[i]` means `a / b = values[i]`. For each query `[c, d]`, return `c / d` if it can be worked out from the equations, otherwise `-1.0`.

A variable that appears in no equation is unknown, even when divided by itself. Answers within `1e-5` of the true value are accepted.""",
    constraints=["1 <= len(equations) <= 2000", "0.0 < values[i] <= 10^9", "1 <= len(queries) <= 2000", "Variable names are 1–5 lowercase letters or digits"],
    examples=[
        {"args": [[["a", "b"], ["b", "c"]], [2.0, 3.0], [["a", "c"], ["b", "a"], ["a", "e"], ["a", "a"], ["x", "x"]]], "why": "a/c = 2·3 = 6, b/a = 1/2, e and x are unknown, and a/a = 1."},
        {"args": [[["a", "b"], ["b", "c"], ["bc", "cd"]], [1.5, 2.5, 5.0], [["a", "c"], ["c", "b"], ["bc", "cd"], ["cd", "bc"]]], "why": "a/c = 1.5 · 2.5 = 3.75 and c/b = 1/2.5 = 0.4."},
        {"args": [[["a", "b"]], [0.5], [["a", "b"], ["b", "a"], ["a", "c"], ["x", "y"]]], "why": "b/a = 1/0.5 = 2."},
    ],
    known=[[6.0, 0.5, -1.0, 1.0, -1.0], [3.75, 0.4, 5.0, 0.2], [0.5, 2.0, -1.0, -1.0]],
    hints=[
        "Build a weighted graph: an edge a→b with weight v and b→a with weight 1/v.",
        "For each query, search from c to d multiplying weights along the path. Union-find with weights answers each query in near O(1).",
    ],
    solution='''def calcEquation(equations, values, queries):
    parent, weight = {}, {}          # weight[x] = x / parent[x]

    def find(x):
        if parent[x] != x:
            root = find(parent[x])
            weight[x] *= weight[parent[x]]
            parent[x] = root
        return parent[x]

    for (a, b), v in zip(equations, values):
        for x in (a, b):
            if x not in parent:
                parent[x], weight[x] = x, 1.0
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[ra] = rb
            weight[ra] = v * weight[b] / weight[a]

    out = []
    for c, d in queries:
        if c not in parent or d not in parent or find(c) != find(d):
            out.append(-1.0)
        else:
            out.append(weight[c] / weight[d])
    return out
''',
    complexity="O((E + Q) · α) with weighted union-find; plain BFS per query is O(Q · (V + E)).",
    brute='''def brute(equations, values, queries):
    from collections import defaultdict, deque
    g = defaultdict(list)
    for (a, b), v in zip(equations, values):
        g[a].append((b, v))
        g[b].append((a, 1.0 / v))
    out = []
    for c, d in queries:
        if c not in g or d not in g:
            out.append(-1.0)
            continue
        seen, dq, ans = {c}, deque([(c, 1.0)]), -1.0
        while dq:
            x, w = dq.popleft()
            if x == d:
                ans = w
                break
            for y, v in g[x]:
                if y not in seen:
                    seen.add(y)
                    dq.append((y, w * v))
        out.append(ans)
    return out
''',
    gen=None,
    edges=[
        ("Unknown variable divided by itself", [[["a", "b"]], [2.0], [["z", "z"], ["a", "a"]]]),
        ("Two separate groups", [[["a", "b"], ["c", "d"]], [2.0, 3.0], [["a", "c"], ["b", "a"], ["d", "c"]]]),
        ("Long chain", [[["v%d" % i, "v%d" % (i + 1)] for i in range(10)], [2.0] * 10, [["v0", "v10"], ["v10", "v0"], ["v3", "v7"]]]),
        ("Redundant consistent equations", [[["a", "b"], ["b", "c"], ["a", "c"]], [2.0, 4.0, 8.0], [["c", "a"], ["a", "c"]]]),
        ("Values with decimals", [[["x", "y"], ["y", "z"]], [0.25, 1.25], [["x", "z"], ["z", "x"]]]),
        ("Multi-character names", [[["ab1", "cd2"], ["cd2", "e"]], [3.0, 7.0], [["ab1", "e"], ["e", "cd2"], ["e", "ab1"]]]),
        ("Larger random graph", None),
    ],
    perf="([['v%d' % i, 'v%d' % (i + 1)] for i in range(2000)], [1.0 + random.random() * 0.001 for _ in range(2000)], [['v%d' % random.randint(0, 2000), 'v%d' % random.randint(0, 2000)] for _ in range(2000)])",
)


def _gen_div(R):
    names = ["v%d" % i for i in range(R.randint(2, 7))]
    eqs, vals = [], []
    for i in range(1, len(names)):
        if R.random() < 0.8:
            eqs.append([names[R.randrange(i)], names[i]])
            vals.append(R.choice([0.5, 1.5, 2.0, 2.5, 3.0, 4.0]))
    if not eqs:
        eqs, vals = [[names[0], names[1]]], [2.0]
    qs = [[R.choice(names + ["zz"]), R.choice(names)] for _ in range(R.randint(1, 5))]
    return (eqs, vals, qs)


PROBLEMS[-1]["gen"] = _gen_div
_names = ["v%d" % i for i in range(300)]
PROBLEMS[-1]["edges"][-1] = ("Larger random graph (300 variables)", [
    [[_names[R.randrange(i)], _names[i]] for i in range(1, 300)],
    [R.choice([0.5, 2.0, 1.25, 4.0]) for _ in range(299)],
    [[R.choice(_names), R.choice(_names)] for _ in range(300)],
])

# ---------------------------------------------------------------- Reversi move
P(
    id="reversi-move",
    title="Apply a Reversi Move",
    fn="applyReversiMove",
    difficulty="Medium",
    tags=["Simulation", "Grid"],
    year="2027",
    seen="Reported Sep 2026 (StealthCoder / FastPrep)",
    status="reported",
    note="",
    statement="""`board` is a list of equal-length strings of `'.'` (empty), `'B'` and `'W'`. Player `player` places a piece at `(row, col)`.

In each of the 8 directions, if the cells next to the new piece are a run of one or more **opponent** pieces followed directly by one of the player's own pieces, every piece in that run flips to the player's colour.

Return the new board. If the target cell is occupied, or the move flips nothing, return the board unchanged (the move is illegal). Don't modify the input.""",
    constraints=["1 <= rows, cols <= 50", "Cells are '.', 'B' or 'W'", "player is 'B' or 'W'"],
    examples=[
        {"args": [["....", ".WB.", "...."], 1, 3, "W"], "why": "W at (1,3) traps the B at (1,2) against the W at (1,1)."},
        {"args": [["..B..", "..W..", "BW.WB", "..W..", "..B.."], 2, 2, "B"], "why": "B in the centre traps a W in each of the four straight directions."},
        {"args": [["...", "...", "..."], 1, 1, "B"], "why": "Nothing to flip, so the move is illegal and the board is unchanged."},
    ],
    known=[["....", ".WWW", "...."], ["..B..", "..B..", "BBBBB", "..B..", "..B.."], ["...", "...", "..."]],
    hints=[
        "Check the 8 directions independently. Walk while you see opponent pieces; the run only counts if it ends on one of your own pieces.",
        "Collect every cell to flip first, then apply them. If the list is empty, return the original board.",
    ],
    solution='''def applyReversiMove(board, row, col, player):
    rows, cols = len(board), len(board[0])
    if board[row][col] != ".":
        return list(board)
    other = "W" if player == "B" else "B"
    flips = []
    for dr in (-1, 0, 1):
        for dc in (-1, 0, 1):
            if dr == 0 and dc == 0:
                continue
            r, c, run = row + dr, col + dc, []
            while 0 <= r < rows and 0 <= c < cols and board[r][c] == other:
                run.append((r, c))
                r, c = r + dr, c + dc
            if run and 0 <= r < rows and 0 <= c < cols and board[r][c] == player:
                flips.extend(run)
    if not flips:
        return list(board)
    grid = [list(line) for line in board]
    grid[row][col] = player
    for r, c in flips:
        grid[r][c] = player
    return ["".join(line) for line in grid]
''',
    complexity="O(rows + cols) per direction, O(rows · cols) to copy the board.",
    brute='''def brute(board, row, col, player):
    g = [list(r) for r in board]
    if g[row][col] != ".":
        return list(board)
    other = {"B": "W", "W": "B"}[player]
    flipped = False
    for dr, dc in [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]:
        k = 1
        while True:
            r, c = row + k * dr, col + k * dc
            if not (0 <= r < len(g) and 0 <= c < len(g[0])) or board[r][c] != other:
                break
            k += 1
        r, c = row + k * dr, col + k * dc
        if k > 1 and 0 <= r < len(g) and 0 <= c < len(g[0]) and board[r][c] == player:
            for j in range(1, k):
                g[row + j * dr][col + j * dc] = player
            flipped = True
    if not flipped:
        return list(board)
    g[row][col] = player
    return ["".join(r) for r in g]
''',
    gen=lambda R: (lambda n, m: (lambda b: (b, R.randrange(n), R.randrange(m), R.choice("BW")))(["".join(R.choice("..BW") for _ in range(m)) for _ in range(n)]))(R.randint(1, 6), R.randint(1, 6)),
    edges=[
        ("Target cell already occupied", [["BW", "WB"], 0, 0, "W"]),
        ("Run reaches the edge without a closing piece", [["...", "WBB", "..."], 1, 0, "W"]),
        ("Run interrupted by an empty cell", [[".W.B"], 0, 0, "B"]),
        ("Diagonal capture", [["B...", ".W..", "..W.", "...."], 3, 3, "B"]),
        ("Captures in several directions at once", [["W.W.W", ".BBB.", "WB.BW", ".BBB.", "W.W.W"], 2, 2, "W"]),
        ("1×1 board", [["."], 0, 0, "B"]),
        ("Long run across a 50-wide row", [["W" + "B" * 48 + "."], 0, 49, "W"]),
    ],
    perf="(['B' * 25 + 'W' * 25 for _ in range(50)], 0, 0, 'W')",
)

# ---------------------------------------------------------------- content label window
P(
    id="content-label-window",
    title="Longest Content Window with Bounded Labels",
    fn="longestContentWindow",
    difficulty="Medium",
    tags=["Sliding window", "Hash map"],
    year="2027",
    seen="Reported Sep 2026 (StealthCoder / FastPrep)",
    status="reported",
    note="When no window is valid at all (every item alone has more than k labels), this version returns [-1, -1], the same as for empty input.",
    statement="""`contentLabels[i]` is the list of distinct labels on streaming item `i`. Find the **longest contiguous run of items** whose labels, all together, contain at most `k` distinct labels.

Return it as `[start, end]` (inclusive). On ties, return the one with the smallest `start`. If there are no items, or no item can form a valid window, return `[-1, -1]`.""",
    constraints=["0 <= len(contentLabels) <= 2 * 10^5", "1 <= k <= 2 * 10^5", "Each item has 1 to 20 distinct labels", "Total label occurrences <= 4 * 10^5"],
    examples=[
        {"args": [[["toxic", "ok"], ["toxic", "ok", "spam"]], 2], "why": "Item 1 alone already has 3 labels, so only [0, 0] works."},
        {"args": [[["toxic", "ok"], ["toxic", "ok", "spam"]], 3], "why": "Both items together use 3 distinct labels."},
        {"args": [[["a"], ["b", "c"], ["a", "b"], ["d"]], 3], "why": "Items 0–2 use {a, b, c}; adding item 3 would make 4."},
    ],
    known=[[0, 0], [0, 1], [0, 2]],
    hints=[
        "Sliding window over items. Keep, for every label, how many items in the window carry it; the number of labels with a non-zero count is the window's distinct count.",
        "Grow the right end item by item; while the distinct count exceeds k, shrink from the left. An item with more than k labels empties the window.",
    ],
    solution='''from collections import defaultdict

def longestContentWindow(contentLabels, k):
    count = defaultdict(int)
    distinct = 0
    left = 0
    best = [-1, -1]
    for right, labels in enumerate(contentLabels):
        for lab in labels:
            count[lab] += 1
            if count[lab] == 1:
                distinct += 1
        while distinct > k and left <= right:
            for lab in contentLabels[left]:
                count[lab] -= 1
                if count[lab] == 0:
                    distinct -= 1
            left += 1
        if left <= right and (best[0] == -1 or right - left > best[1] - best[0]):
            best = [left, right]
    return best
''',
    complexity="O(total labels) time, O(distinct labels) space.",
    brute='''def brute(contentLabels, k):
    best = [-1, -1]
    n = len(contentLabels)
    for i in range(n):
        seen = set()
        for j in range(i, n):
            seen |= set(contentLabels[j])
            if len(seen) > k:
                break
            if best[0] == -1 or j - i > best[1] - best[0]:
                best = [i, j]
    return best
''',
    gen=lambda R: ([R.sample(list("abcdef"), R.randint(1, 3)) for _ in range(R.randint(0, 8))], R.randint(1, 4)),
    edges=[
        ("No items", [[], 3]),
        ("Every item has too many labels", [[["a", "b"], ["c", "d"]], 1]),
        ("Single item", [[["x"]], 1]),
        ("All items share one label", [[["a"], ["a"], ["a"], ["a"]], 1]),
        ("Tie between windows keeps the earliest", [[["a"], ["b"], ["c"], ["d"]], 2]),
        ("Bad item in the middle splits the stream", [[["a"], ["a"], ["x", "y", "z"], ["b"], ["b"], ["b"]], 2]),
        ("Larger random stream", [[R.sample([chr(97 + i) for i in range(12)], R.randint(1, 3)) for _ in range(3000)], 5]),
    ],
    perf="([[random.choice('abcdefghijklmnopqrstuvwxyz') + str(random.randint(0, 9))] for _ in range(200000)], 30)",
)

# ---------------------------------------------------------------- smallest package order (window sort variant)
P(
    id="package-order-smallest",
    title="Optimize Package Order by Sorting One Window",
    fn="optimizePackageOrder",
    difficulty="Medium",
    tags=["Greedy", "Arrays", "Sorting"],
    year="2027",
    seen="Reported Sep 2026 (StealthCoder / FastPrep); the 'smallest' twin of Maximize Shipment Order",
    status="reported",
    note="Compare with Maximize Shipment Order: there you want the largest result, here the smallest.",
    statement="""Sort exactly one contiguous window of length `k` of `packages` in ascending order. Return the **lexicographically smallest** array you can get.""",
    constraints=["1 <= len(packages) <= 200", "1 <= k <= len(packages)", "Values fit in a signed 32-bit integer (duplicates allowed)"],
    examples=[
        {"args": [[3, 2, 1, 4], 3], "why": "Sorting the first three gives [1, 2, 3, 4]."},
        {"args": [[1, 4, 3, 2], 2], "why": "Window [4, 3] gives [1, 3, 4, 2], smaller than [1, 4, 2, 3]."},
    ],
    known=[[1, 2, 3, 4], [1, 3, 4, 2]],
    hints=[
        "With n ≤ 200 you can try every window, sort it, and keep the smallest result: O(n · k log k).",
        "Faster idea: the first position where sorting can make the array smaller decides everything. Find the earliest index that has a smaller value within reach of a window, and compare the few windows that reach it.",
    ],
    solution='''def optimizePackageOrder(packages, k):
    best = None
    for i in range(len(packages) - k + 1):
        cand = packages[:i] + sorted(packages[i:i + k]) + packages[i + k:]
        if best is None or cand < best:
            best = cand
    return best
''',
    complexity="O(n · k log k), fine for n ≤ 200.",
    brute='''def brute(packages, k):
    from itertools import permutations
    n = len(packages)
    results = []
    if k > 7:
        raise TimeoutError('brute force only for small windows')
    for i in range(n - k + 1):
        w = packages[i:i + k]
        for perm in set(permutations(w)):
            if all(perm[j] <= perm[j + 1] for j in range(len(perm) - 1)):
                results.append(packages[:i] + list(perm) + packages[i + k:])
    return min(results)
''',
    gen=lambda R: (lambda a: (a, R.randint(1, len(a))))([R.randint(-3, 6) for _ in range(R.randint(1, 7))]),
    edges=[
        ("k = 1 changes nothing", [[5, 3, 1], 1]),
        ("k = n sorts everything", [[5, 3, 1], 3]),
        ("Already sorted", [[1, 2, 3, 4], 2]),
        ("Duplicates", [[2, 2, 1, 1, 2], 2]),
        ("Negative values", [[0, -5, 3, -7], 2]),
        ("Single element", [[9], 1]),
        ("Larger random n = 200", [[R.randint(-1000, 1000) for _ in range(200)], 17]),
    ],
    perf="([random.randint(-10**9, 10**9) for _ in range(200)], 100)",
)

# ---------------------------------------------------------------- frequent item pair
P(
    id="frequent-item-pair",
    title="Frequent Item Pair from Orders",
    fn="mostFrequentPair",
    difficulty="Easy",
    tags=["Hash map", "Counting", "Strings"],
    year="2026",
    seen="Reported Feb 2026 by an SDE intern candidate (interviewexperiences.in) and Mar 2026 as 'Most Common Product Pair' (FastPrep intern list)",
    status="reconstructed",
    note="The report gave the input but no expected output; this version pins down the tie rule and the empty case.",
    statement="""Each string in `orders` lists the distinct product IDs of one order, separated by spaces. Every unordered pair of products inside the same order is bought together once.

Return the pair bought together most often as `[a, b]` with `a < b` (string order). On ties, return the lexicographically smallest pair. If no order has at least two products, return `[]`.""",
    constraints=["1 <= len(orders) <= 1000", "Each order has 1 to 50 distinct product IDs"],
    examples=[
        {"args": [["B03 B06 B08", "B06 B08", "B12 B06"]], "why": "(B06, B08) appears in two orders; every other pair appears once."},
        {"args": [["A1 A2", "A3 A4"]], "why": "Both pairs appear once, so the smaller pair wins."},
    ],
    known=[["B06", "B08"], ["A1", "A2"]],
    hints=["For each order, sort its IDs and count every pair (i < j) in a hash map. Then pick the best count, breaking ties by the pair itself."],
    solution='''from collections import Counter
from itertools import combinations

def mostFrequentPair(orders):
    counts = Counter()
    for order in orders:
        items = sorted(order.split())
        for pair in combinations(items, 2):
            counts[pair] += 1
    if not counts:
        return []
    best = min(counts, key=lambda pair: (-counts[pair], pair))
    return list(best)
''',
    complexity="O(Σ m²) for orders of size m.",
    brute='''def brute(orders):
    pairs = {}
    for o in orders:
        ids = o.split()
        for i in range(len(ids)):
            for j in range(len(ids)):
                if ids[i] < ids[j]:
                    pairs[(ids[i], ids[j])] = pairs.get((ids[i], ids[j]), 0) + 1
    if not pairs:
        return []
    top = max(pairs.values())
    return list(sorted(p for p, c in pairs.items() if c == top)[0])
''',
    gen=lambda R: ([" ".join(R.sample(["P1", "P2", "P3", "P4", "P5", "P6"], R.randint(1, 4))) for _ in range(R.randint(1, 6))],),
    edges=[
        ("Every order has one product", [["X1", "X2", "X3"]]),
        ("Single order with two products", [["Z9 A1"]]),
        ("IDs listed in different orders", [["B A", "A B", "C A"]]),
        ("Tie broken by the smaller pair", [["M N", "A Z", "N M", "Z A"]]),
        ("One big order", [[" ".join("P%02d" % i for i in range(50))]]),
        ("Larger random order log", [[" ".join(R.sample(["S%d" % i for i in range(30)], R.randint(1, 8))) for _ in range(800)]]),
    ],
    perf="([' '.join(random.sample(['S%d' % i for i in range(200)], 50)) for _ in range(1000)],)",
)

# ---------------------------------------------------------------- zigzag tree (2027 intern interview)
P(
    id="zigzag-tree",
    title="Binary Tree Spiral Order",
    fn="spiralOrder",
    difficulty="Medium",
    tags=["Trees", "BFS"],
    year="2027",
    seen="2027-batch SDE intern technical interview (takeuforward, Oct 2026). Interview round, not the OA",
    status="reported",
    note="Asked in the interview after the OA. The tree comes as a LeetCode-style level-order list where null means no node.",
    statement="""The tree is given as a level-order list `root`, where `null` (Python `None`) marks a missing child, as on LeetCode.

Return the node values in **spiral order**: level 0 left to right, level 1 right to left, level 2 left to right, and so on, as one flat list.""",
    constraints=["0 <= number of nodes <= 2000", "-1000 <= node value <= 1000"],
    examples=[
        {"args": [[1, 2, 3, 4, 5, 6, 7]], "why": "Levels [1], [3, 2] (reversed), [4, 5, 6, 7]."},
        {"args": [[3, 9, 20, None, None, 15, 7]], "why": "Levels [3], [20, 9], [15, 7]."},
        {"args": [[]], "why": "An empty tree."},
    ],
    known=[[1, 3, 2, 4, 5, 6, 7], [3, 20, 9, 15, 7], []],
    hints=[
        "First turn the list into nodes: children of the i-th real node come from the next two entries.",
        "Do a level-order BFS and reverse every other level (or append to a deque from alternating ends).",
    ],
    solution='''from collections import deque

def spiralOrder(root):
    if not root or root[0] is None:
        return []
    # build nodes: each node is [value, left, right]
    nodes = [[root[0], None, None]]
    q, i = deque([nodes[0]]), 1
    while q and i < len(root):
        node = q.popleft()
        for side in (1, 2):
            if i < len(root) and root[i] is not None:
                child = [root[i], None, None]
                node[side] = child
                q.append(child)
            i += 1
    out, level, left_to_right = [], [nodes[0]], True
    while level:
        vals = [n[0] for n in level]
        out.extend(vals if left_to_right else vals[::-1])
        level = [c for n in level for c in (n[1], n[2]) if c is not None]
        left_to_right = not left_to_right
    return out
''',
    complexity="O(n) time and space.",
    brute='''def brute(root):
    if not root or root[0] is None:
        return []
    # index-based reconstruction: map each real node to its children positions
    kids = {}
    real = [0]
    i = 1
    pos = 0
    while pos < len(real) and i < len(root):
        p = real[pos]
        for _ in range(2):
            if i < len(root):
                if root[i] is not None:
                    kids.setdefault(p, []).append(i)
                    real.append(i)
                else:
                    kids.setdefault(p, []).append(None)
            i += 1
        pos += 1
    levels = {}
    def dfs(idx, d):
        levels.setdefault(d, []).append(root[idx])
        for c in kids.get(idx, []):
            if c is not None:
                dfs(c, d + 1)
    dfs(0, 0)
    out = []
    for d in sorted(levels):
        out.extend(levels[d] if d % 2 == 0 else levels[d][::-1])
    return out
''',
    gen=None,
    edges=[
        ("Single node", [[42]]),
        ("Left-leaning chain", [[1, 2, None, 3, None, 4]]),
        ("Right-leaning chain", [[1, None, 2, None, 3, None, 4]]),
        ("Full tree of four levels", [list(range(1, 16))]),
        ("Negative values", [[-1, -2, -3, None, -4]]),
        ("Sparse deep tree", [[1, 2, 3, None, 4, None, 5, 6, None, None, 7]]),
        ("Larger random tree", None),
    ],
    perf="([random.randint(-1000, 1000) for _ in range(2000)],)",
)


def _rand_tree(R, n):
    vals = [R.randint(-9, 9)]
    real = 1
    while real < n:
        if R.random() < 0.75:
            vals.append(R.randint(-9, 9))
            real += 1
        else:
            vals.append(None)
    while vals and vals[-1] is None:
        vals.pop()
    return vals


PROBLEMS[-1]["gen"] = lambda R: (_rand_tree(R, R.randint(1, 15)),)
PROBLEMS[-1]["edges"][-1] = ("Larger random tree (1500 nodes)", [_rand_tree(R, 1500)])

# ---------------------------------------------------------------- practice problems kept from the other agent (cleaned up)
P(
    id="distribute-parcels",
    title="Minimize Maximum Parcels",
    fn="minMaxParcels",
    difficulty="Medium",
    tags=["Greedy", "Math", "Binary search"],
    year="earlier",
    seen="A long-running Amazon OA question: r/leetcode Sep 2024 and LeetCode Discuss write-ups; not yet seen in 2027-cycle reports",
    status="reported",
    note="Existing parcels can't be moved; only the extra parcels are assigned. Every extra parcel must be given out.",
    statement="""Agent `i` already holds `agents[i]` parcels. You must hand out all `extraParcels` new parcels, each to exactly one agent; parcels already held can't be moved.

Return the **minimum possible maximum** number of parcels any agent holds afterwards.""",
    constraints=["1 <= n <= 10^5", "1 <= agents[i] <= 10^9", "0 <= extraParcels <= 10^15"],
    examples=[
        {"args": [[1, 5, 1, 7, 9], 25], "why": "48 parcels over 5 agents can't average below 9.6, and 10 is reachable: [10, 10, 10, 8, 10]."},
        {"args": [[7, 1], 2], "why": "Give both to the second agent: [7, 3]. The 7 can't shrink."},
    ],
    known=[10, 7],
    hints=[
        "The answer is at least the current maximum (nothing can be taken away) and at least ceil(total / n).",
        "Both bounds are reachable: fill the smaller agents up towards the target first. So the answer is max(max(agents), ceil((sum + extra) / n)). Binary search on the answer also works.",
    ],
    solution='''def minMaxParcels(agents, extraParcels):
    total = sum(agents) + extraParcels
    n = len(agents)
    return max(max(agents), (total + n - 1) // n)
''',
    complexity="O(n) time. Use integer ceiling division: floats lose precision near 10^15.",
    brute='''def brute(agents, extraParcels):
    import heapq
    h = [(a, i) for i, a in enumerate(agents)]
    heapq.heapify(h)
    for _ in range(extraParcels):
        a, i = heapq.heappop(h)
        heapq.heappush(h, (a + 1, i))
    return max(a for a, _ in h)
''',
    gen=lambda R: ([R.randint(1, 9) for _ in range(R.randint(1, 6))], R.randint(0, 30)),
    edges=[
        ("No extra parcels", [[3, 8, 2], 0]),
        ("Single agent takes everything", [[5], 12]),
        ("Extras only fill the gaps", [[10, 1, 1], 9]),
        ("Extras overflow evenly", [[2, 2, 2], 7]),
        ("Huge extra count (needs integer division)", [[10 ** 9, 1], 10 ** 15]),
        ("Uneven loads stay capped by the max", [[100, 1, 1, 1], 5]),
        ("Larger random n = 20000", [[R.randint(1, 10 ** 9) for _ in range(20000)], R.randint(0, 10 ** 14)]),
    ],
    perf="([random.randint(1, 10**9) for _ in range(10**5)], 10**15)",
)

for pid, title, fn, diff, tags, lc, statement, constraints, examples, known, hints, solution, complexity, brute, gen, edges, perf, note in [
    ("task-scheduler-cooling", "Task Scheduler with Cooling Period", "leastInterval", "Medium", ["Greedy", "Counting"], "LeetCode 621",
     """`tasks` is a list of task letters. Two tasks of the same letter must be at least `n` intervals apart; in between, the CPU can run other tasks or stay idle.

Return the **minimum number of intervals** needed to finish every task.""",
     ["1 <= len(tasks) <= 10^4", "tasks[i] is an uppercase letter", "0 <= n <= 100"],
     [{"args": [["A", "A", "A", "B", "B", "B"], 2], "why": "A → B → idle → A → B → idle → A → B."},
      {"args": [["A", "A", "A", "B", "B", "B"], 0], "why": "No cooling needed: 6 intervals."},
      {"args": [["A", "A", "A", "A", "A", "A", "B", "C", "D", "E", "F", "G"], 2], "why": "A needs 6 slots with 2 gaps each: (6 − 1) · 3 + 1 = 16."}],
     [8, 6, 16],
     ["The most frequent letter decides the skeleton: (maxFreq − 1) blocks of length n + 1, plus one slot per letter that ties for the max.",
      "If there are enough other tasks to fill every gap, no idling is needed and the answer is just len(tasks)."],
     '''from collections import Counter

def leastInterval(tasks, n):
    cnt = Counter(tasks)
    top = max(cnt.values())
    ties = sum(1 for v in cnt.values() if v == top)
    return max(len(tasks), (top - 1) * (n + 1) + ties)
''', "O(len(tasks)) time.",
     '''def brute(tasks, n):
    from collections import Counter
    left = Counter(tasks)
    last = {}
    t = 0
    while sum(left.values()):
        ready = [c for c in left if left[c] and (c not in last or t - last[c] > n)]
        if ready:
            c = max(ready, key=lambda x: (left[x], -ord(x)))
            left[c] -= 1
            last[c] = t
        t += 1
    return t
''',
     lambda R: ([R.choice("ABCD") for _ in range(R.randint(1, 10))], R.randint(0, 4)),
     [("Single task", [["A"], 5]), ("Only one letter", [["A", "A", "A"], 3]), ("n = 0", [["A", "B", "A"], 0]),
      ("Enough variety to avoid idling", [list("AABBCCDDEE"), 2]), ("Several letters tie for the max", [list("AAABBBCCC"), 3]),
      ("Larger random", [[R.choice("ABCDEFGHIJ") for _ in range(5000)], 7])],
     "([random.choice('ABCDEFGHIJKLMNOPQRSTUVWXYZ') for _ in range(10**4)], 100)", ""),
    ("subarray-sum-equals-k", "Number of Subarrays with Sum K", "subarraySum", "Medium", ["Prefix sums", "Hash map"], "LeetCode 560",
     """Given an integer array `nums` (values may be negative) and an integer `k`, return the **number of contiguous subarrays** whose sum is exactly `k`.""",
     ["1 <= len(nums) <= 2 * 10^4", "-1000 <= nums[i] <= 1000", "-10^7 <= k <= 10^7"],
     [{"args": [[1, 1, 1], 2], "why": "[1, 1] at positions 0–1 and 1–2."}, {"args": [[1, 2, 3], 3], "why": "[3] and [1, 2]."}],
     [2, 2],
     ["A subarray i..j sums to k exactly when prefix[j] − prefix[i−1] = k.", "Walk once, keep a hash map of how many times each prefix sum has appeared, and add count[prefix − k] at every step (start with count[0] = 1)."],
     '''from collections import defaultdict

def subarraySum(nums, k):
    count = defaultdict(int)
    count[0] = 1
    prefix = total = 0
    for x in nums:
        prefix += x
        total += count[prefix - k]
        count[prefix] += 1
    return total
''', "O(n) time and space.",
     '''def brute(nums, k):
    return sum(1 for i in range(len(nums)) for j in range(i, len(nums)) if sum(nums[i:j + 1]) == k)
''',
     lambda R: ([R.randint(-3, 3) for _ in range(R.randint(1, 10))], R.randint(-3, 4)),
     [("Single element equal to k", [[5], 5]), ("Single element not equal", [[5], 4]), ("All zeros, k = 0", [[0, 0, 0, 0], 0]),
      ("Negative numbers", [[1, -1, 1, -1], 0]), ("No subarray works", [[1, 2, 3], 100]), ("Negative k", [[-1, -1, 2, -3], -2]),
      ("Larger random n = 20000", [[R.randint(-1000, 1000) for _ in range(20000)], 37])],
     "([random.randint(-1000, 1000) for _ in range(2*10**4)], 50)", ""),
    ("max-consecutive-ones-iii", "Max Consecutive Ones with K Flips", "longestOnes", "Medium", ["Sliding window", "Arrays"], "LeetCode 1004",
     """Given a binary array `nums` and an integer `k`, return the length of the **longest run of consecutive `1`s** you can get by flipping at most `k` zeros.""",
     ["1 <= len(nums) <= 10^5", "nums[i] is 0 or 1", "0 <= k <= len(nums)"],
     [{"args": [[1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 0], 2], "why": "Flip the zeros at indices 5 and 10: indices 5–10 become six 1s."},
      {"args": [[0, 0, 1, 1, 0, 0, 1, 1, 1, 0, 1, 1, 0, 0, 0, 1, 1, 1, 1], 3], "why": "Flip the zeros at indices 4, 5 and 9: indices 2–11 become ten 1s."}],
     [6, 10],
     ["Find the longest window containing at most k zeros.", "Slide a window: extend right, and move left forward while the window has more than k zeros."],
     '''def longestOnes(nums, k):
    left = zeros = best = 0
    for right, x in enumerate(nums):
        zeros += 1 - x
        while zeros > k:
            zeros -= 1 - nums[left]
            left += 1
        best = max(best, right - left + 1)
    return best
''', "O(n) time, O(1) space.",
     '''def brute(nums, k):
    best = 0
    for i in range(len(nums)):
        for j in range(i, len(nums)):
            if nums[i:j + 1].count(0) <= k:
                best = max(best, j - i + 1)
    return best
''',
     lambda R: (lambda a: (a, R.randint(0, len(a))))([R.choice([0, 1, 1]) for _ in range(R.randint(1, 12))]),
     [("All ones", [[1, 1, 1], 0]), ("All zeros, flip all", [[0, 0, 0], 3]), ("All zeros, flip none", [[0, 0, 0], 0]),
      ("k = 0", [[1, 0, 1, 1, 0, 1], 0]), ("Single element", [[0], 1]), ("Larger random n = 50000", [[R.choice([0, 1, 1]) for _ in range(50000)], 300])],
     "([random.choice((0, 1, 1)) for _ in range(10**5)], 1000)", "Compare with the reported 'Fill One Exact-Length Binary Window', which fills one fixed window instead."),
    ("product-except-self", "Product of Array Except Self", "productExceptSelf", "Medium", ["Prefix sums", "Arrays"], "LeetCode 238",
     """Return an array `answer` where `answer[i]` is the product of every element of `nums` **except** `nums[i]`. Solve it in O(n) **without division**.""",
     ["2 <= len(nums) <= 10^5", "-30 <= nums[i] <= 30", "Every prefix and suffix product fits in a 32-bit integer"],
     [{"args": [[1, 2, 3, 4]], "why": "24 = 2·3·4, 12 = 1·3·4, 8 = 1·2·4, 6 = 1·2·3."}, {"args": [[-1, 1, 0, -3, 3]], "why": "Only index 2 skips the zero: (−1)·1·(−3)·3 = 9."}],
     [[24, 12, 8, 6], [0, 0, 9, 0, 0]],
     ["answer[i] = (product of everything before i) × (product of everything after i).", "Fill the prefix products left to right in the output, then multiply in suffix products right to left with one running variable."],
     '''def productExceptSelf(nums):
    n = len(nums)
    out = [1] * n
    prefix = 1
    for i in range(n):
        out[i] = prefix
        prefix *= nums[i]
    suffix = 1
    for i in range(n - 1, -1, -1):
        out[i] *= suffix
        suffix *= nums[i]
    return out
''', "O(n) time, O(1) extra space.",
     '''def brute(nums):
    out = []
    for i in range(len(nums)):
        p = 1
        for j, x in enumerate(nums):
            if j != i:
                p *= x
        out.append(p)
    return out
''',
     lambda R: ([R.randint(-4, 4) for _ in range(R.randint(2, 8))],),
     [("Two elements", [[3, 4]]), ("Two zeros", [[0, 2, 0, 5]]), ("One zero", [[2, 0, 5]]), ("All ones", [[1, 1, 1, 1]]),
      ("Negative numbers", [[-2, -3, 4]]), ("Larger random (small values keep products bounded)", [[R.choice([1, 1, 1, -1, 2]) for _ in range(25)]])],
     "([random.choice((1, -1)) for _ in range(10**5)],)", ""),
    ("kth-largest-stream", "Kth Largest Score in a Stream", "kthLargestInStream", "Easy", ["Heap", "Stream"], "LeetCode 703",
     """Scores arrive in a stream. You start with `initialScores`; then each value of `incomingScores` is added one at a time. After each arrival, record the **k-th largest** score seen so far.

Return the recorded values. It's guaranteed that `len(initialScores) >= k − 1`, so a k-th largest always exists after each arrival.""",
     ["1 <= k <= 10^4", "k − 1 <= len(initialScores) <= 10^4", "1 <= len(incomingScores) <= 10^4", "-10^4 <= scores <= 10^4"],
     [{"args": [3, [4, 5, 8, 2], [3, 5, 10, 9, 4]], "why": "Top 3 after each arrival: {8,5,4} → 4, {8,5,5} → 5, {10,8,5} → 5, {10,9,8} → 8, still 8."}],
     [[4, 5, 5, 8, 8]],
     ["Keep a min-heap of the k largest scores. Its smallest element is the k-th largest.", "Push each new score; if the heap grows beyond k, pop the smallest."],
     '''import heapq

def kthLargestInStream(k, initialScores, incomingScores):
    heap = []
    for s in initialScores:
        heapq.heappush(heap, s)
        if len(heap) > k:
            heapq.heappop(heap)
    out = []
    for s in incomingScores:
        heapq.heappush(heap, s)
        if len(heap) > k:
            heapq.heappop(heap)
        out.append(heap[0])
    return out
''', "O((n + m) log k) time, O(k) space.",
     '''def brute(k, initialScores, incomingScores):
    pool = list(initialScores)
    out = []
    for s in incomingScores:
        pool.append(s)
        out.append(sorted(pool, reverse=True)[k - 1])
    return out
''',
     lambda R: (lambda k: (k, [R.randint(-5, 5) for _ in range(R.randint(k - 1, k + 4))], [R.randint(-5, 5) for _ in range(R.randint(1, 6))]))(R.randint(1, 4)),
     [("k = 1 (running maximum)", [1, [], [3, 1, 4, 1, 5]]), ("Start with exactly k − 1 scores", [3, [10, 20], [5, 30, 1]]),
      ("Duplicates", [2, [5, 5], [5, 5, 5]]), ("Negative scores", [2, [-5, -1], [-3, -10, 0]]),
      ("Larger stream", [50, [R.randint(-10 ** 4, 10 ** 4) for _ in range(100)], [R.randint(-10 ** 4, 10 ** 4) for _ in range(3000)]])],
     "(5000, [random.randint(-10**4, 10**4) for _ in range(10**4)], [random.randint(-10**4, 10**4) for _ in range(10**4)])", ""),
    ("service-dependency-order", "Service Deployment Order", "findDeploymentOrder", "Medium", ["Graph", "Topological sort"], "LeetCode 210",
     """Services are labelled `0` to `numServices − 1`. Each `[a, b]` in `prerequisites` means service `b` must be deployed before service `a`.

Return a deployment order of all services. When several services are ready at the same time, deploy the **smallest label first**, so the answer is unique. If a circular dependency makes it impossible, return `[]`.""",
     ["1 <= numServices <= 2000", "0 <= len(prerequisites) <= 5000", "0 <= a, b < numServices, a != b"],
     [{"args": [2, [[1, 0]]], "why": "0 first, then 1."}, {"args": [4, [[1, 0], [2, 0], [3, 1], [3, 2]]], "why": "0, then 1 and 2 (smallest first), then 3."},
      {"args": [2, [[1, 0], [0, 1]]], "why": "0 and 1 wait for each other: impossible."}],
     [[0, 1], [0, 1, 2, 3], []],
     ["Kahn's algorithm: count incoming edges, start from services with none.", "Use a min-heap instead of a queue so the smallest ready label always goes next. If fewer than numServices come out, there's a cycle."],
     '''import heapq

def findDeploymentOrder(numServices, prerequisites):
    after = [[] for _ in range(numServices)]
    indeg = [0] * numServices
    for a, b in prerequisites:
        after[b].append(a)
        indeg[a] += 1
    ready = [s for s in range(numServices) if indeg[s] == 0]
    heapq.heapify(ready)
    order = []
    while ready:
        s = heapq.heappop(ready)
        order.append(s)
        for t in after[s]:
            indeg[t] -= 1
            if indeg[t] == 0:
                heapq.heappush(ready, t)
    return order if len(order) == numServices else []
''', "O((V + E) log V) time.",
     '''def brute(numServices, prerequisites):
    need = {s: set() for s in range(numServices)}
    for a, b in prerequisites:
        need[a].add(b)
    done, order = set(), []
    while len(order) < numServices:
        ready = [s for s in range(numServices) if s not in done and need[s] <= done]
        if not ready:
            return []
        s = min(ready)
        order.append(s)
        done.add(s)
    return order
''',
     lambda R: (lambda n: (n, [[a, b] for a, b in {(R.randrange(n), R.randrange(n)) for _ in range(R.randint(0, 2 * n))} if a != b]))(R.randint(1, 7)),
     [("Single service", [1, []]), ("No dependencies (sorted order)", [4, []]), ("Self-contained chain", [4, [[1, 0], [2, 1], [3, 2]]]),
      ("Reverse chain", [4, [[0, 1], [1, 2], [2, 3]]]), ("Cycle hidden in a larger graph", [5, [[1, 0], [2, 1], [3, 2], [1, 3], [4, 0]]]),
      ("Duplicate dependency", [3, [[1, 0], [1, 0], [2, 1]]]), ("Larger random DAG", [500, [[b, a] for a, b in {(R.randrange(499), 0) for _ in range(1)}]])],
     "(2000, [[i + 1, i] for i in range(1999)] + [[random.randint(1, 1999), 0] for _ in range(3000)])", ""),
    ("get-dna-sequence", "Repeated DNA Sequences", "findRepeatedDnaSequences", "Medium", ["Hash map", "Strings", "Sliding window"], "LeetCode 187",
     """`s` is a DNA string over the letters `A`, `C`, `G` and `T`. Return every **10-letter substring** that occurs **more than once** (occurrences may overlap), without duplicates and in alphabetical order.""",
     ["1 <= len(s) <= 10^5", "s[i] is 'A', 'C', 'G' or 'T'"],
     [{"args": ["AAAAACCCCCAAAAACCCCCCAAAAAGGGTTT"], "why": "AAAAACCCCC and CCCCCAAAAA each occur twice."}, {"args": ["AAAAAAAAAAAAA"], "why": "The overlapping windows at 0–3 all read AAAAAAAAAA."}],
     [["AAAAACCCCC", "CCCCCAAAAA"], ["AAAAAAAAAA"]],
     ["Slide a window of length 10 and keep a set of windows seen once and a set seen twice or more.", "Encode each letter in 2 bits to turn each window into a 20-bit integer and avoid slicing strings (a rolling hash)."],
     '''def findRepeatedDnaSequences(s):
    seen, repeated = set(), set()
    for i in range(len(s) - 9):
        w = s[i:i + 10]
        if w in seen:
            repeated.add(w)
        else:
            seen.add(w)
    return sorted(repeated)
''', "O(n) windows, each O(10) to slice: O(n) overall.",
     '''def brute(s):
    out = set()
    for i in range(len(s) - 9):
        w = s[i:i + 10]
        if s.count(w) >= 2 or s.find(w, i + 1) != -1:
            out.add(w)
    return sorted(out)
''',
     lambda R: ("".join(R.choice("AC") for _ in range(R.randint(1, 30))),),
     [("Shorter than 10", ["ACGT"]), ("Exactly 10 letters", ["ACGTACGTAC"]), ("Eleven identical letters", ["A" * 11]),
      ("No repeats", ["ACGTTGCAACGGTCA"]), ("Many overlapping repeats", ["ACGT" * 8]), ("Larger random n = 50000", ["".join(R.choice("ACGT") for _ in range(50000))])],
     "(''.join(random.choice('ACGT') for _ in range(10**5)),)", ""),
]:
    P(id=pid, title=title, fn=fn, difficulty=diff, tags=tags, year="practice",
      seen=f"Pattern practice ({lc}). No 2026–27 Amazon OA report of this exact problem was found",
      status="practice", note=note, statement=statement, constraints=constraints, examples=examples, known=known,
      hints=hints, solution=solution, complexity=complexity, brute=brute, gen=gen, edges=edges, perf=perf)

# a real random DAG for the service order edge case
_n = 300
_edges = {(R.randrange(1, _n), 0)}
for _ in range(900):
    a, b = R.randrange(_n), R.randrange(_n)
    if a > b:
        _edges.add((a, b))
for p in PROBLEMS:
    if p["id"] == "service-dependency-order":
        p["edges"][-1] = ("Larger random DAG (300 services)", [_n, [[a, b] for a, b in sorted(_edges)]])

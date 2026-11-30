"""Merge verified problem builds into frontend/src/data/problems.json and set each problem's cycle label.

Cycle labels (field "year"):
  2027      reported by intern / new-grad candidates from July 2026 on (the 2027 hiring cycle)
  2026      reported in 2026 by other roles, before July, or without a stated role
  earlier   reported before 2026
  practice  classic pattern practice with no matching 2026-27 Amazon OA report
"""
import json, sys

data_path, new_path = sys.argv[1], sys.argv[2]
P = json.load(open(data_path))
NEW = {p["id"]: p for p in json.load(open(new_path))}
REMOVE = {"min-packages-max", "power-non-decreasing"}

by_id = {p["id"]: p for p in P if p["id"] not in REMOVE}
by_id.update(NEW)


def run(p, args):
    ns = {}
    exec(p["solution"], ns)
    return ns[p["fn"]](*json.loads(json.dumps(args)))


def add_example(pid, args, why, seen=None, note=None):
    p = by_id[pid]
    if any(s["args"] == args for s in p["samples"]):
        return
    got = run(p, args)
    p["samples"].append({"args": args, "expected": got})
    p["examples"].append({"input": ", ".join(f"{n} = {json.dumps(v)}" for n, v in zip(p["params"], args)),
                          "output": json.dumps(got), "why": why})
    if seen:
        p["seen"] = seen
    if note is not None:
        p["note"] = note
    return got


# real 2027-cycle report examples
assert add_example("fill-binary-window", ["11001", 2],
                   "The example from an Oct 2026 SDE-I intern report: fill positions 2–3 to get '11111'.",
                   seen="Reported by 2027-cycle SDE intern candidates: Nov 2026 (FastPrep, 3 sightings) and an Oct 2026 SDE-I intern OA (LeetCode Discuss), where it was the DSA question") == 5
assert add_example("number-of-islands", [["1100", "1001", "0011", "1000"]],
                   "The 'delivery partners' grid from a 2027-batch intern interview: three separate groups of houses.",
                   seen="Asked as 'minimum delivery partners' (connected groups of houses) in a 2027-batch SDE intern interview (Oct 2026), and reported in OAs in Oct 2026 (LeetCode 200)") == 3
srv = by_id["server-allocation-cost"]
srv["seen"] = "Reported Feb 2026 by an SDE intern candidate as 'EC2 Instance Allocation Cost' (interviewexperiences.in) and Apr 2026 in an OA write-up"
srv["note"] = ("The Feb 2026 report confirms the rules used here: the cost is the current maximum plus the smallest non-zero count, "
               "e.g. instances [1, 3, 2, 4] → first customer pays 4 + 1 = 5. Candidates reported time-outs from rescanning the array every step.")

CYCLE = {
    "2027": ["range-add-nondecreasing", "grid-inconvenience", "merge-conflicts", "shipment-window", "fill-binary-window",
             "delivery-logs-warehouses", "k-element-and", "circular-redistribution", "get-min-amount", "distinct-pairs",
             "merge-intervals", "memory-capacity", "subjects-passed", "least-resource-tasks", "group-students", "binary-swaps",
             "inventory-allocation", "top-k-frequent", "first-unique-char", "rating-threshold", "center-a-benefit",
             "warehouse-distribution", "min-distance-centers", "number-of-islands", "zigzag-tree"],
    "2026": ["spread-grid-time", "binary-strings-budget", "bst-lca", "evaluate-division", "reversi-move", "content-label-window",
             "package-order-smallest", "max-area-island", "lis", "concatenated-words", "squirrel-nuts", "capture-king",
             "streaming-islands", "get-minimum-cost", "k-consecutive-bags", "drone-hub-ring", "server-allocation-cost",
             "permutation-sorter", "count-faults", "frequent-item-pair"],
    "earlier": ["distribute-parcels", "password-strength"],
    "practice": ["task-scheduler-cooling", "subarray-sum-equals-k", "max-consecutive-ones-iii", "product-except-self",
                 "kth-largest-stream", "service-dependency-order", "get-dna-sequence"],
}
order = []
for cycle, ids in CYCLE.items():
    for pid in ids:
        assert pid in by_id, pid
        by_id[pid]["year"] = cycle
        order.append(pid)
missing = set(by_id) - set(order)
assert not missing, missing
out = [by_id[pid] for pid in order]
json.dump(out, open(data_path, "w"), separators=(",", ":"))
counts = {c: len(ids) for c, ids in CYCLE.items()}
print("merged:", len(out), "problems", counts)

"""Applies the rule of the confirmation test in PREREGISTRATION.md."""
import json, pathlib
from collections import Counter

ROOT = pathlib.Path(__file__).resolve().parent
read = lambda name: json.loads((ROOT / name).read_text(encoding="utf-8"))
data, labels, cases = read("results/confirm_claude-haiku-5-5.json"), read("confirm_labels.json"), read("confirm_cases.json")["cases"]


def most(i, arm):
    return Counter(r["step"] for r in data["rows"] if r["id"] == i and r["arm"] == arm).most_common(1)[0][0]


table = [{"id": c["id"], "kind": c["kind"], "ok": {labels[c["id"]]["first"], labels[c["id"]]["second"]} - {None}, "first": labels[c["id"]]["first"], **{a: most(c["id"], a) for a in "ABCD"}} for c in cases]
for t in table:
    print(t["id"], t["kind"], f"reader={'/'.join(sorted(t['ok']))}", *(f"{a}={t[a]}{'*' if t[a] in t['ok'] else ''}" for a in "ABCD"))
for kind in ("stuck", "plain"):
    part = [t for t in table if t["kind"] == kind]
    print(kind, len(part), "| differs from A:", {a: sum(t[a] != t["A"] for t in part) for a in "BCD"}, "| correct:", {a: sum(t[a] in t["ok"] for t in part) for a in "ABCD"}, "| first choice:", {a: sum(t[a] == t["first"] for t in part) for a in "ABCD"})
right = {a: sum(t[a] in t["ok"] for t in table) for a in "ABCD"}
c_only = sum(t["C"] in t["ok"] and t["A"] not in t["ok"] for t in table)
a_only = sum(t["A"] in t["ok"] and t["C"] not in t["ok"] for t in table)
moved = sum(t["C"] != t["A"] for t in table if t["kind"] == "stuck")
moved_plain = sum(t["C"] != t["A"] for t in table if t["kind"] == "plain")
rules = [moved >= 12, all(right["C"] > right[a] for a in "ABD"), c_only + a_only > 0 and c_only / (c_only + a_only) >= 0.75, moved_plain <= 2]
print(f"correct of {len(table)}: {right}; only C correct {c_only}, only A correct {a_only}")
print("Rules 1-4:", rules, "-> CONFIRMED" if all(rules) else "-> NOT CONFIRMED", f"| cost ${data['cost_usd']}")

"""Applies the rule in PREREGISTRATION.md. Usage: python eval/score.py [model]"""
import json, pathlib, sys
from collections import Counter

ROOT = pathlib.Path(__file__).resolve().parent
model = sys.argv[1] if len(sys.argv) > 1 else "claude-opus-5-5"
data = json.loads((ROOT / "results" / f"frozen_{model}.json").read_text(encoding="utf-8"))
labels = json.loads((ROOT / "reader_labels.json").read_text(encoding="utf-8"))
cases = json.loads((ROOT / "frozen_cases.json").read_text(encoding="utf-8"))["cases"]


def most(case_id, arm):
    """The most frequent step. On a tie, the step that came first."""
    return Counter(r["step"] for r in data["rows"] if r["id"] == case_id and r["arm"] == arm).most_common(1)[0][0]


table = []
for c in cases:
    label = labels[c["id"]]
    table.append({"id": c["id"], "kind": c["kind"], "reader": label["first"], "second": label["second"], **{a: most(c["id"], a) for a in "ABC"}})

stuck = [t for t in table if t["kind"] == "stuck"]
plain = [t for t in table if t["kind"] == "plain"]
first = {a: sum(t[a] == t["reader"] for t in table) for a in "ABC"}
either = {a: sum(t[a] in (t["reader"], t["second"]) for t in table) for a in "ABC"}
changed = sum(t["C"] != t["A"] for t in stuck)
changed_plain = sum(t["C"] != t["A"] for t in plain)

for t in table:
    marks = " ".join(f"{a}={t[a]}{'*' if t[a] == t['reader'] else '+' if t[a] == t['second'] else ''}" for a in "ABC")
    print(f"{t['id']} {t['kind']:5} reader={t['reader']}/{t['second']}  {marks}")
print(f"\nC differs from A: stuck {changed}/18, plain {changed_plain}/6. B differs from A: stuck {sum(t['B'] != t['A'] for t in stuck)}/18")
print(f"Agrees with the reader's first choice (of 24): {first}")
print(f"Agrees with the reader's first or second choice (of 24): {either}")
checks = [changed >= 6, either["C"] > either["A"] and either["C"] > either["B"], changed_plain <= 1]
print("Rule 1, 2, 3:", checks, "-> THE IDEA HOLDS" if all(checks) else "-> THE IDEA DOES NOT HOLD")

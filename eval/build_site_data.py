"""Turns the confirmation test into the file that the page shows. Nothing is edited by hand."""
import json, pathlib
from collections import Counter
R = pathlib.Path(__file__).resolve().parent
read = lambda n: json.loads((R / n).read_text(encoding="utf-8"))
rows, labels = read("results/confirm_claude-haiku-5-5.json")["rows"], read("confirm_labels.json")
businesses, cases = read("confirm_businesses.json"), read("confirm_cases.json")["cases"]
NAMES = {"movers": "Moving company", "language": "Language school", "garage": "Car repair garage"}
out = []
for c in cases:
    label = labels[c["id"]]
    ok = {label["first"], label["second"]} - {None}
    item = {"id": c["id"], "business": c["business"], "kind": c["kind"], "message": " ".join(c["messages"]), "reader": {"steps": [label["first"]] + ([label["second"]] if label["second"] else []), "why": label["why"]}}
    for arm, key in (("A", "alone"), ("C", "tool")):
        mine = [r for r in rows if r["id"] == c["id"] and r["arm"] == arm]
        step, n = Counter(r["step"] for r in mine).most_common(1)[0]
        shown = next(r for r in mine if r["step"] == step)
        item[key] = {"step": step, "times": n, "reply": shown["reply"], "right": step in ok}
        if key == "tool" and shown["reading"]:
            g = shown["reading"]
            item[key]["reading"] = {k: g[k] for k in ("asked_for", "is_stopped", "stopped_by", "evidence", "why_this_step", "next_step")}
    out.append(item)
data = {"businesses": {k: {"kind": NAMES[k], "name": v["name"], "about": v["about"], "steps": v["moves"]} for k, v in businesses.items()}, "cases": out}
(R.parent / "site" / "data.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="\n")
print(len(out), "alone right", sum(c["alone"]["right"] for c in out), "with tool right", sum(c["tool"]["right"] for c in out))

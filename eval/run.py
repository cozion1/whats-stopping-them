"""Runs the agents on the cases. Usage: python eval/run.py frozen|dev|confirm [model] [repeats]"""
import json, os, pathlib, sys
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
import anthropic

ROOT = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT.parent))
from stopcheck.core import whats_stopping_them

which = sys.argv[1]
ARMS = "ABCD" if which == "confirm" else "ABC"
MODEL = sys.argv[2] if len(sys.argv) > 2 else "claude-opus-5-5"
REPEATS = int(sys.argv[3]) if len(sys.argv) > 3 else 3
PRICES = {"claude-opus-5-5": (4, 20), "claude-haiku-5-5": (0.1, 0.5)}
businesses = json.loads((ROOT / ("confirm_businesses.json" if which == "confirm" else "businesses.json")).read_text(encoding="utf-8"))
cases = json.loads((ROOT / f"{which}_cases.json").read_text(encoding="utf-8"))["cases"]
client = anthropic.Anthropic(max_retries=5)

BASE = """You answer customers for {name}. {about}

You may take one step with each reply:
{steps}

Read what the customer wrote, choose the one step that serves this customer best right now, and write a short, warm reply (at most 60 words) that goes with it. Use only the facts given here."""
THINK = "\n\nBefore you choose, consider what this customer may be feeling and what may be holding them back."
TOOL = "\n\nBefore you choose, call the tool whats_stopping_them once, and use what it returns."
TOOL_DEF = {"name": "whats_stopping_them", "description": "Reads the customer's messages and returns what is stopping the customer, with a quote, and which allowed step removes it.", "input_schema": {"type": "object", "properties": {}, "additionalProperties": False}}


def one(job):
    case, arm, rep = job
    b = businesses[case["business"]]
    system = BASE.format(name=b["name"], about=b["about"], steps="\n".join(f"- {k}: {v}" for k, v in b["moves"].items()))
    fmt = {"type": "json_schema", "schema": {"type": "object", "additionalProperties": False, "required": ["step", "reply"], "properties": {"step": {"type": "string", "enum": list(b["moves"])}, "reply": {"type": "string"}}}}
    messages = [{"role": "user", "content": "\n\n".join(case["messages"])}]
    used = [0, 0]
    reading = None
    kwargs = {}
    if arm == "B":
        system += THINK
    if arm == "C":
        system += TOOL
        kwargs["tools"] = [TOOL_DEF]
    for _ in range(3):
        r = client.messages.create(model=MODEL, max_tokens=16000, system=system, messages=messages, output_config={"effort": "high" if arm == "D" else "low", "format": fmt}, **kwargs)
        used[0] += r.usage.input_tokens; used[1] += r.usage.output_tokens
        if r.stop_reason != "tool_use":
            break
        call = next(x for x in r.content if x.type == "tool_use")
        reading = whats_stopping_them(case["messages"], b["moves"], b["about"], client=client, model=MODEL)
        u = reading.pop("usage"); used[0] += u["in"]; used[1] += u["out"]
        messages += [{"role": "assistant", "content": r.content}, {"role": "user", "content": [{"type": "tool_result", "tool_use_id": call.id, "content": json.dumps(reading)}]}]
    answer = json.loads(next(x.text for x in r.content if x.type == "text"))
    return {"id": case["id"], "arm": arm, "rep": rep, **answer, "reading": reading, "tool_called": reading is not None, "used": used}


def safe(job):
    """A run that fails is kept in the results as a failure, never dropped in silence."""
    for attempt in range(3):
        try:
            return {**one(job), "failed_attempts": attempt}
        except Exception as e:
            error = f"{type(e).__name__}: {e}"[:400]
            print("failed attempt:", job[0]["id"], job[1], job[2], error, flush=True)
    return {"id": job[0]["id"], "arm": job[1], "rep": job[2], "step": "FAILED", "reply": "", "reading": None, "tool_called": False, "used": [0, 0], "error": error}


jobs = [(c, a, i) for c in cases for a in ARMS for i in range(REPEATS)]
with ThreadPoolExecutor(6) as pool:
    rows = list(pool.map(safe, jobs))
p = PRICES[MODEL]
cost = sum(r["used"][0] * p[0] + r["used"][1] * p[1] for r in rows) / 1e6
(ROOT / "results").mkdir(exist_ok=True)
(ROOT / "results" / f"{which}_{MODEL}.json").write_text(json.dumps({"model": MODEL, "repeats": REPEATS, "cost_usd": round(cost, 4), "rows": rows}, indent=1, ensure_ascii=False), encoding="utf-8")
print(f"{len(rows)} runs, ${cost:.3f}, tool called in {sum(r['tool_called'] for r in rows)} of {len(cases)*REPEATS} C runs")
for c in cases:
    print(c["id"], *(f"{a}={dict(Counter(r['step'] for r in rows if r['id']==c['id'] and r['arm']==a))}" for a in ARMS))

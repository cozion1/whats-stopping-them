"""The text in the live tool must be the text that was tested."""
import json, pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
tested = re.search(r'METHOD = """(.*?)"""', (root / "stopcheck/core.py").read_text(encoding="utf-8"), re.S).group(1)
live = json.loads(re.search(r"METHOD = (.*);\n", (root / "lib/method.mjs").read_text(encoding="utf-8")).group(1))
assert tested == live, "the live method is not the tested method"
print("same method")

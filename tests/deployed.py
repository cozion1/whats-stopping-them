"""Checks a deployed copy. Usage: python tests/deployed.py https://address"""
import json, sys, urllib.request, urllib.error
base = sys.argv[1].rstrip("/")


def post(path, body):
    req = urllib.request.Request(base + path, json.dumps(body).encode(), {"content-type": "application/json", "accept": "application/json, text/event-stream", "user-agent": "check"})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return r.status, json.loads(r.read())
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()[:300]


rpc = lambda method, params, i=1: post("/mcp", {"jsonrpc": "2.0", "id": i, "method": method, "params": params})
print("initialize", json.dumps(rpc("initialize", {"protocolVersion": "2025-06-18", "capabilities": {}, "clientInfo": {"name": "check", "version": "1"}}))[:300])
print("tools", [t["name"] for t in rpc("tools/list", {})[1]["result"]["tools"]])
print("call", rpc("tools/call", {"name": "whats_stopping_them", "arguments": {"customer_messages": ["Do you have a pottery class on Sundays? My hands shake a bit these days, so I may be slower than the others."], "allowed_steps": [{"id": "send_timetable", "does": "Send the class times."}, {"id": "offer_small_class", "does": "Offer a place in a class of three people, where everyone works at their own speed."}, {"id": "book", "does": "Book a place in the regular class."}], "about_business": "A pottery studio."}})[1])
print("bad input", post("/api/try", {"business": "constructor", "message": "hello there"}))
for tool in (False, True):
    print("try", tool, json.dumps(post("/api/try", {"business": "language", "message": "What does the French course cost? I'm 71, I'd probably be the oldest one there.", "withTool": tool}))[:900])

# What's Stopping Them?

**A customer asks a bakery's AI agent: "How much is a chocolate cake for 12? It's for my son's class. Last year a bakery told me 'it should be fine' about the nuts and I ended up baking until 2am."**

A small AI agent often answers only the question, so it sends the price list. But the price is not what is stopping this customer. The customer is afraid that there will be nuts in the cake.

What's Stopping Them? is a tool that the bakery's agent calls before it answers. The agent sends the tool two things: the customer's message, and the steps the agent is allowed to take. The tool tells the agent what is stopping the customer, shows the customer's own words that prove it, and names the step to take first. In this example the agent showed the customer how the kitchen keeps nuts away from the cakes, and only then offered the price. ([Full run](examples/bakery_agent_output.txt))

- **Live page:** https://whats-stopping-them.netlify.app
- **MCP server for your agent:** `https://whats-stopping-them.netlify.app/mcp`
- Built for AGENT STACK 48, Track 2 (Tools & Toolkits for AI Agents), and for the Human+Tech Week track.

## What we found when we tested it

We wrote the rules for passing into [this file](eval/PREREGISTRATION.md) before each test. **Two of our three tests did not pass.**

| Test | Right step, agent alone | Right step, agent with the tool | Result by our own rules |
|---|---|---|---|
| 1. Strong model (Claude Opus 5.5), 24 customers | 22 of 24 | 23 of 24 | Failed. The strong agent already noticed almost everything. |
| 2. Small model (Claude Haiku 5.5), the same 24 customers | 20 of 24 | 21 of 24 | Passed. We asked this question after seeing test 1, so it is only a clue. |
| 3. Small model, 48 new customers | 34 of 48 | 39 of 48 | Failed by one rule of four. We required the tool to change the step for 12 of the 36 customers who were held back. It changed 10. |

In test 3:

- The tool fixed the step for 6 customers and spoiled it for 1.
- We also gave the same agent more thinking time instead of the tool. It was right for 34 of 48, the same as before.
- The tool changed nothing for the 12 customers who only wanted a simple answer.
- One customer (n41) got no majority answer from the agent with the tool, because our test program had a fault. We count that as wrong. The fault is fixed in the live version.

**So we say this and no more:** the tool looks useful for small, cheap agents, and our test is still too small to prove it. If your agent runs on a strong model, you probably do not need this tool.

**Who wrote and judged the test.** We wrote the 24 customers of tests 1 and 2. A separate AI agent wrote the 48 customers of test 3. Two other AI agents, one for each set, chose the right step for every customer. None of these agents was told about the tool. No real customers took part, and no people have checked the answers yet. That is the next thing to do.

## Connect your agent

Any agent that supports MCP (a standard way for AI agents to use outside tools) can use the address above. The server has one tool, `whats_stopping_them`.

Your agent sends:

```json
{
  "customer_messages": ["Do you have a pottery class on Sundays? My hands shake a bit these days, so I may be slower than the others."],
  "allowed_steps": [
    {"id": "send_timetable", "does": "Send the class times."},
    {"id": "offer_small_class", "does": "Offer a place in a class of three people, where everyone works at their own speed."},
    {"id": "book", "does": "Book a place in the regular class."}
  ],
  "about_business": "A pottery studio."
}
```

The tool answers (shortened):

```json
{
  "asked_for": "Whether there is a pottery class on Sundays.",
  "is_stopped": true,
  "stopped_by": "They worry they will be slower than others because their hands shake.",
  "evidence": "My hands shake a bit these days, so I may be slower than the others.",
  "next_step": "offer_small_class",
  "wait_with": "book"
}
```

[examples/bakery_agent.py](examples/bakery_agent.py) is a complete agent that uses the live server.

## What keeps the tool honest

- **It must quote the customer.** The program checks that the quote really appears in the customer's message. If it does not, the program throws the reading away and the agent gets "nothing is stopping them".
- **It can only name a step that the business allowed.** It never invents an offer.
- **It may say that nothing is wrong.** Many customers just want an answer.
- **It does not describe the customer's character or health.** It speaks only about this one decision.
- **The business's agent still writes the reply** and can ignore the advice.
- The program does not save customer messages. They are sent to Anthropic, whose model does the reading.

## How it works

```mermaid
flowchart LR
  C[Customer writes] --> A[Business's AI agent]
  A -- message + allowed steps --> T[whats_stopping_them]
  T --> M[Claude Haiku 5.5 reads the message]
  M --> Q{Is the quote in the customer's words?}
  Q -- yes --> R[What is stopping them, the quote, the next step]
  Q -- no --> N[Nothing is stopping them]
  R --> A
  N --> A
  A --> P[The agent takes one step and writes the reply]
```

| Folder | What is in it |
|---|---|
| `lib/` | The tool and the business agent used on the page |
| `netlify/functions/` | The MCP server (`/mcp`) and the live try-out (`/api/try`) |
| `site/` | The page |
| `eval/` | The rules, the 72 customers, the right steps, every result, and the scoring |
| `stopcheck/` | The Python version of the tool that the tests ran |
| `tests/` | Checks, including one that the live tool uses the same instructions as the tested one |

## Run it yourself

```bash
npm install
npm test
python eval/score.py claude-opus-5-5      # test 1, from the saved results
python eval/score.py claude-haiku-5-5     # test 2
python eval/score_confirm.py              # test 3
```

To run the models again, install `anthropic`, set `ANTHROPIC_API_KEY`, and run `python eval/run.py confirm claude-haiku-5-5 3`. This cost us 17 cents.

## What existed before the hackathon

Nothing in this repository. We wrote the code, the customers and the tests after the hackathon opened on 11 December 2026 at 16:00 UTC, with the help of Claude Code, an AI coding agent. The general idea, that people often say what is stopping them without being asked, comes from earlier work by BEZEN.

All businesses and customers here are made up. MIT licence.

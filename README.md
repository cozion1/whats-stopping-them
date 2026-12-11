# What's Stopping Them?

**A customer writes to a car repair garage's AI agent: "there's a noise from the front left when I turn, sort of a clunk?? took it to a garage twice and both times it didn't do it for them and they charged me for looking. how much is a diagnostic with you"**

The agent runs on a small, cheap model. When it works alone, it sends the price list. But this customer has already paid a garage for two visits where nobody heard the noise, and a price list does not answer the worry that it will happen again.

What's Stopping Them? is a tool that the garage's agent calls before it answers. The agent sends the tool two things: the customer's message, and the steps the agent is allowed to take. The tool tells the agent what is stopping the customer from booking, quotes the customer's own words that show it, and names the step to take first. With the tool, the same agent offered this customer a 10-minute drive with a mechanic, so the mechanic can hear the noise as it happens. We ran the agent three times each way. It chose the drive as its next step in two of the three runs with the tool, and in none of the three runs without it. In the third run with the tool, it chose a written quote with a fixed maximum price. In one of the runs without the tool, it sent the price list and also mentioned that a drive was possible.

This customer is one of 48 in our third test. We chose this example because it shows the difference clearly. The tool does not help with every customer, and below we show where it failed.

- **Live page:** https://whats-stopping-them.netlify.app
- **MCP server for your agent:** `https://whats-stopping-them.netlify.app/mcp`
- Built for AGENT STACK 48, Track 2 (Tools & Toolkits for AI Agents), and for the Human+Tech Week track.

## What we found when we tested it

We tested whether the tool helps a business's agent choose the right next step for a customer. The same agent answered the same customers alone and with the tool. It answered each customer three times, and we counted the step it chose most often. "The right step" is the step that a separate AI agent picked as the best one for that customer before the test. For some customers it also named a second step that is just as acceptable, and we count that as right too.

In every test, some customers had a worry or a problem that was holding them back, and the others only wanted a simple answer. The table counts both kinds.

We wrote the rules for passing into [this file](eval/PREREGISTRATION.md) before each test. **Two of our three tests did not pass.**

| Test | Right step, agent alone | Right step, agent with the tool | Result by our own rules |
|---|---|---|---|
| 1. Strong model (Claude Opus 5.5), 24 customers | 22 of 24 | 23 of 24 | Failed. We required the tool to change the step for at least 6 of the 18 customers who were held back. It changed 3. The strong agent already noticed almost everything. |
| 2. Small model (Claude Haiku 5.5), the same 24 customers | 20 of 24 | 21 of 24 | Passed. We decided to run this test after we saw test 1, so it is only a clue. |
| 3. Small model, 48 new customers | 34 of 48 | 39 of 48 | Failed by one rule of four. We required the tool to change the step for at least 12 of the 36 customers who were held back. It changed 10. |

In test 3:

- For 6 customers the agent was wrong alone and right with the tool. For 1 customer it was right alone and wrong with the tool.
- We also gave the same agent more thinking time instead of the tool. It was right for 34 of 48, the same as the agent alone.
- We also tried one extra sentence instead of the tool. It asked the agent to consider what may be holding the customer back. The agent was right for 35 of 48. For the garage customer at the top of this page, the agent with that sentence chose the drive in one run of three.
- The tool did not change the agent's step for any of the 12 customers who only wanted a simple answer.
- For one customer (n41), two of the agent's three runs with the tool stopped because our test program had a fault. We count that customer as wrong. The scoring script prints 11 changed steps and not 10, because it counts this fault as a change. The fault is fixed in the live version.

**So we say this and no more:** the tool looks useful for small, cheap agents, and our test is still too small to prove it. If your agent runs on a strong model, you probably do not need this tool.

**Who wrote and judged the test.** We wrote the 24 customers of tests 1 and 2. A separate AI agent wrote the 48 customers of test 3. Two other AI agents, one for each set of customers, decided which step was right for every customer. None of these agents was told about the tool. No real customers took part, and no people have checked the answers yet. Asking people to check them is the next thing to do.

## Connect your agent

Any agent that supports MCP (a standard way for AI agents to use outside tools) can use our server at `https://whats-stopping-them.netlify.app/mcp`. The server has one tool, `whats_stopping_them`. This public server answers up to 500 calls a day. After that, please run your own copy.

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

The tool answers (shortened here, and [this file has its full answer](examples/pottery_call_output.txt)):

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

[examples/bakery_agent.py](examples/bakery_agent.py) is a complete agent for another business, a bakery, that uses the live server. [Here is its full output](examples/bakery_agent_output.txt). The example shows how to connect an agent, and it does not show an improvement: the same agent took the same step [without the tool](examples/bakery_agent_alone_output.txt), three times out of three.

## What keeps the tool honest

- **It must quote the customer.** The program checks that the quote really appears in the customer's message. If it does not, the program withholds the whole reading and tells the agent to answer the customer without it. This did not happen in any of the saved test runs. After the tests we made this rule stricter: before, the program withheld the claim about the customer but still passed on the next step.
- **It can only name a next step that the business allowed.** The next step always comes from the list that the agent sent.
- **It may say that nothing is stopping the customer.** Many customers just want an answer. The tool can be wrong about this in both directions: in our tests it sometimes missed what was holding a customer back, and for one customer who only wanted a simple answer it named a problem in 5 of 6 runs.
- **We tell it not to diagnose the customer or describe their character.** Our instructions ask it to speak only about this one decision. It may still repeat something the customer wrote about their health, as in the pottery example above.
- **The business's agent still writes the reply** and can ignore the advice.
- **Our program does not save customer messages.** It sends them to Anthropic, the company whose AI model reads them.

## How it works

```mermaid
flowchart LR
  C[Customer writes] --> A[Business's AI agent]
  A -- message + allowed steps --> T[whats_stopping_them]
  T --> M[Claude Haiku 5.5 reads the message]
  M -- something is stopping the customer --> Q{Is the quote in the customer's words?}
  M -- nothing is stopping the customer --> S[The tool says so and names the next step]
  Q -- yes --> R[What is stopping the customer, the quote, the next step]
  Q -- no --> N[The program withholds the whole reading and tells the agent to answer without it]
  R --> A
  N --> A
  S --> A
  A --> P[The agent takes one step and writes the reply]
```

| Folder | What is in it |
|---|---|
| `lib/` | The tool and the business agent used on the page |
| `netlify/functions/` | The MCP server (`/mcp`) and the live try-out (`/api/try`) |
| `site/` | The live page |
| `eval/` | The rules, the 72 customers (24 in tests 1 and 2, 48 in test 3), the right steps, every result, and the scoring |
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

To run test 3 again with the AI models, install `anthropic`, set `ANTHROPIC_API_KEY`, and run `python eval/run.py confirm claude-haiku-5-5 3`. A new run writes over our saved results for test 3. This test cost us 17 cents.

## What existed before the hackathon

Nothing in this repository. We wrote the code, the customers' messages and the test files after the hackathon opened on 11 December 2026 at 16:00 UTC with the help of Claude Code, an AI coding agent. A few hours earlier we wrote a short plan, without code, that said what we would test. The general idea, that people often say what is stopping them without being asked, comes from earlier work by BEZEN, the project of Zion Cohen, who built this tool.

All businesses and customers here are made up. MIT licence.

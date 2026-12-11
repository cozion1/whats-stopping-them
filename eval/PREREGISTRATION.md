# What we decided before running anything

Written on 11 December 2026, after the hackathon opened and before the tool existed.

**Question.** When a business agent can ask our tool what is stopping a customer, does it choose a different next step, and a better one?

**Three agents, one model, one prompt, one list of allowed steps.**

- A, plain: the business agent alone.
- B, told to think: the same agent, plus one sentence asking it to consider what may be holding the customer back.
- C, with the tool: the same agent as A, which calls our tool before it chooses.

B is there because the improvement could come from any extra thinking, and not from the tool.

**Cases.** 24 customer messages in `frozen_cases.json`: 18 where something holds the customer back and 6 where nothing does. They do not change after this commit. Development uses other messages.

**The right step** is chosen by a reader who sees the messages and the allowed steps, and does not know the tool exists. The reader may name one acceptable second choice.

**Each case runs 3 times per agent.** The most frequent step counts.

**The idea holds only if all three are true:**

1. C chooses a different step from A in at least 6 of the 18 stuck cases.
2. C agrees with the reader more often than A and more often than B.
3. C differs from A in at most 1 of the 6 plain cases.

If one of them is false, we say so.

---

## Added after the first result (11 December 2026, 18:2x)

**First result, Claude Opus 5.5: the idea does not hold.** The tool changed the next step in 3 of 18 stuck cases; we required 6. The plain agent already agreed with the reader in 22 of 24 cases, so there was little left to improve.

**Second question, written before running it.** Does the same rule pass with a small, cheap model (Claude Haiku 5.5) as the business agent and as the model inside the tool? Same cases, same labels, same three conditions. Because we are asking it after seeing the first result, a pass here is only a lead. It would need a new set of messages, written and labelled in advance, before we claim anything.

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

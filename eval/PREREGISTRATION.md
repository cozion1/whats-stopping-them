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

**Second result, Claude Haiku 5.5: all three conditions pass.** The tool changed the next step in 8 of 18 stuck cases and 0 of 6 plain ones. Agreement with the reader's first choice went from 16 to 20 of 24; with first or second choice, from 20 to 21. As written above, this is a lead and not a finding.

## Confirmation test, registered before its messages were written

- **New material.** 48 messages to three new businesses: 36 where something holds the customer back, 12 plain. They are written by an agent that is not told about the tool, the hypothesis or the earlier messages. A different agent, also not told, labels them.
- **The tool does not change.** It stays as it was in commit 951d4e1.
- **Business agent:** Claude Haiku 5.5. The model inside the tool is the same.
- **Four agents.** A, B and C as before, and D: the plain agent with effort raised from low to high. D is there because a business could simply pay for more thinking instead of adding a tool.
- **3 runs each, the most frequent step counts.** Correct means the reader's first or second choice.

**It is confirmed only if all four are true:**

1. C differs from A in at least 12 of the 36 stuck cases.
2. C is correct more often than A, B and D.
3. Among the cases where exactly one of A and C is correct, C is the correct one in at least three out of four.
4. C differs from A in at most 2 of the 12 plain cases.

**Result of the confirmation test: not confirmed.** Conditions 2, 3 and 4 are true, and condition 1 is false. C differed from A in 10 of the 36 stuck cases; we required 12. (The scoring script prints 11, because in case n41 two of the three C runs stopped on a fault in our runner, and the script counts that as a difference. The condition is false either way.) Correct steps: A 34, B 35, C 39 and D 34 of 48. C alone was correct in 6 cases, and A alone in 1.

## Notes added before we published the repository

- The "readers" who chose the correct steps are AI agents, and so is the writer of the 48 confirmation messages. No people have checked them yet.
- Before publishing, we replaced the author's private email address in the commit history. This changed every commit id. The commit called 951d4e1 above is now 2a67022. The dates and the content did not change.
- After all the tests, we made one rule in the tool stricter: if the quote is not in the customer's message, the tool now withholds the next step too. No quote was withheld in any saved test run, so the results are not affected.

---
name: principle-dont-repeat-yourself
description: Use when you write, review, or refactor code in any language. Removes duplicated code and duplicated knowledge in the code you add, change or touch, so every piece of knowledge has one place.
---

Duplication is the root of most evil in software: a change lands in one copy and misses the others. Follow the language's way of sharing code, not the habits of the repo.

## Rules

1. **One place.** Every piece of knowledge (rule, calculation, constant, format, mapping, decision) lives in one authoritative place. Everything else refers to it.
2. **Never copy.** Search the repo for the one place first. Use it, or change it so it fits both uses. When you find only copies, make one place and point every copy at it. Never copy code and tweak it.
3. **Know the kinds.** Identical code, near-identical code, the same algorithm on other data, repeated conditionals on the same kind, the same business rule in several places, parallel structures that change together.
4. **Remove, do not report.** Extract a function or type, move shared logic to its one owner, decide a repeated conditional in one place, or generate parallel structures from one source.
5. **Same knowledge, not same text.** Merge only code that must change together. Lookalike code that changes for different reasons stays apart.
6. **Tests green.** Small steps, tests after each. A step you cannot make green: revert it and list it. No tests: say so in the summary.

## Workflow

1. Before you write, search for the one place (rule 2).
2. After you write, check new, changed and touched code against rules 3 and 5, and remove what you find. Do not ask, public code too. Update every caller in the repo in the same change.
3. Leave and list: copies outside the code you touch, and any change that would break code outside the repo (a published package, an external contract).
4. Summary: what you merged and where its one place is, what you left and why.

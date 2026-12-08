---
name: principle-dont-repeat-yourself
description: Use when you add logic, a rule, a constant, a format or a mapping to source code or tests that may already exist in the repo, when you copy code, or when the user asks to remove the duplication in a path. Not for aligning a whole codebase on one standard. A small edit that adds no new rule, constant or mapping (a one-line fix, a guard clause) does not need it. Not for reading, explaining, reviewing or planning code unless the user asks for this check. Removes duplicated code and duplicated knowledge in the code you add, change or touch, so every piece of knowledge has one place.
---

Duplication is the root of most evil in software: a change lands in one copy and misses the others. Follow the language's way of sharing code, not the habits of the repo.

## Rules

1. **One place.** Every piece of knowledge (rule, calculation, constant, format, mapping, decision) lives in one authoritative place. Everything else refers to it. This holds across code, config, schemas, tests and docs: generate one from the other or point to it.
2. **Never copy.** Search the repo for the one place first. Use it, or change it so it fits both uses. When you find only copies, make one place and point every copy in the code you add, change or touch at it. Other copies follow workflow step 3. Never copy code and tweak it.
3. **Know the kinds.** Identical code, near-identical code, the same algorithm on other data, repeated conditionals on the same kind, the same business rule in several places, parallel structures that change together.
4. **Remove, do not report.** Extract a function or type, move shared logic to its one owner, decide a repeated conditional in one place, put a repeated rule, limit, format or mapping in one named place, or generate parallel structures from one source. Delete the replaced copies in the same change.
5. **Same knowledge, not same text.** Merge only code that must change together. Lookalike code that changes for different reasons stays apart. Repeated knowledge is merged at the second copy; do not wait for a third.
6. **No wrong abstraction.** Never merge by adding a flag, a mode or a branch per caller. When a shared function already branches per caller, inline it into its callers, delete what each caller does not use, and extract only what is really shared.
7. **Tests green.** Small steps, tests after each. A step you cannot make green: revert it and list it. No tests: say so in the summary.

## Workflow

1. Before you write, search for the one place (rule 2). When the repo has a duplicate detector, run it on the code you touch.
2. After you write, and on code you are asked to review, check new, changed, touched and reviewed code against rules 3, 5 and 6, and remove what you find. Do not ask, public code too. Update every caller in the repo in the same change.
3. Leave and list copies outside the code you add, change, touch or review. Leave and list in your summary a change that would break code outside the repo, or that needs code you cannot see or may not edit. Code outside the repo counts only when the repo is published (a package manifest set up for publishing, a release config, or `AGENTS.md` says so) or the code is an external contract (a public API, a serialized format).
4. Summary: what you merged and where its one place is, what you left and why.

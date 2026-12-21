---
name: implement
description: "Implement a piece of work based on a spec or set of tickets, test-first with tdd and test-design, under every nstack principle skill, then commit and review with code-review."
disable-model-invocation: true
---

Implement the spec or tickets the user gives.

## Before you start

- A ticket reference: fetch it and its spec, state its title. Ambiguous: ask.
- Note the commit `HEAD` points at. It is the fixed point for `code-review`.
- Read `AGENTS.md`, the code standards file it names (default `docs/agents/code-standards.md`) and the ADRs (default `docs/adr/`). They win over the habits of the existing code.

## Build

Load `test-design` and follow its whole Flow: plan the situations with the user in one message, build them with the steps below, then extras, after green and its summary. The spec or tickets are the basis, never the code.

When the repo has a test setup, build each situation with `tdd` by [build.md](references/build.md): red, green, refactor, and its rules for a failing test. Without a test setup, follow its No test setup section.

## Finish

1. Typecheck and run single test files as you go. Run the full suite at the end.
2. Commit to the current branch.
3. Load `code-review` with the fixed point and the spec or tickets. Fix each finding by [build.md](references/build.md). Commit on top. Typecheck and run the full suite again.

## Missing pieces

- `tdd` or `code-review` not installed: say so once, name `/setup-nstack-skills`, do the step anyway.
- `test-design` not installed: say so once, pick the situations from the spec or tickets yourself, then build them by [build.md](references/build.md).
- A principle skill not installed: skip it, list it in the summary.
- No test setup in the repo: design the situations, run the checks the repo has, say that no tests ran.

## Summary

- What you built per ticket.
- The test-design summary.
- Each test you changed, with the spec or ticket line it contradicted.
- Each skill you skipped.
- The code-review findings: fixed, or left and why.

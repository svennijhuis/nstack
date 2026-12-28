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
- When the work adds or changes a user interface, load and follow `ui-design` before the first UI decision or line of UI code.

## Build

Load `test-design` and follow its whole Flow: plan the situations with the user in one message, build them with the steps below, then extras, after green and its summary. The spec or tickets are the basis, never the code.

When the repo has a test setup, build each situation with `tdd` in the steps below. They replace the red-then-green loop of `tdd` and `test-design`: refactor is part of the loop here.

1. **Red.** Write the test. Run it. It fails for the reason the situation names.
2. **Green.** Write the fastest code that passes. Ugly is fine: the code standards and principle skills wait until Refactor.
3. **Refactor.** Tests green, clean the code you touched under:
   - the code standards file and the ADRs, which win on a conflict;
   - `principle-simplify`, `principle-functions`, `principle-naming`, `principle-dont-repeat-yourself`, `principle-data-abstraction`, `principle-error-handling`, `principle-boundaries`, `principle-file-placement`;
   - `comment-root-cause` for every comment.

   Run the tests after each change. They stay green.

Ugly code is never committed.

A requirement that does not fit the current design: do not bolt it on. Think through what you would build if it had been there from the start, and get there in small steps, green and refactored after each.

## Fix the code, not the test

A failing test whose expected value comes from the spec or tickets means the code is wrong. Fix the code. Never change the expected value, loosen an assertion, skip or delete the test, or mock away what it tests.

A guard that only hides the failure is not a fix. Fix the cause.

Two fixes fail the same test: do not start a third. Write the premise both share in one sentence and check it against the spec or tickets. Wrong premise: change the approach. It holds: the next fix must not reuse it.

Change a test only when it contradicts the spec or tickets: quote that line and list it in the summary. Not sure which is wrong: ask.

The mutant step of `test-design` is the exception: a surviving fault means the test is weak. Add or fix that test as `skills/test-design/references/mutants.md` says.

## Finish

1. Typecheck and run single test files as you go. Run the full suite at the end.
2. Commit to the current branch.
3. Load `code-review` with the fixed point and the spec or tickets. Fix each finding with the Build steps, or without a test setup fix the code and run the checks the repo has, under the same rules. Commit on top. Typecheck and run the full suite again.

## Missing pieces

- `tdd` or `code-review` not installed: say so once, name `/setup-nstack-skills`, do the step anyway.
- `test-design` not installed: say so once, pick the situations from the spec or tickets yourself, then build them with the Build steps.
- A principle skill not installed: skip it, list it in the summary.
- No test setup in the repo: design the situations, run the checks the repo has, say that no tests ran.

## Summary

- What you built per ticket.
- The test-design summary.
- Each test you changed, with the spec or ticket line it contradicted.
- Each skill you skipped.
- The code-review findings: fixed, or left and why.

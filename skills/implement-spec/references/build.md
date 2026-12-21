# Build one situation

Every implementer builds each situation with these steps, the same ones `implement` uses. When the repo has a test setup, they replace the red-then-green loop of `tdd` and `test-design`: refactor is part of the loop here. Follow `tdd` for seams and its anti-patterns.

## The loop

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

The mutant step of `test-design` is the exception: a surviving fault means the test is weak. Add or fix that test as `references/mutants.md` in the installed `test-design` skill says.

## No test setup

Build the code, then run the checks the repo has (typecheck, lint, build) under the same rules. Say that no tests ran.

## Missing skills

A principle skill not installed: skip it, list it in the summary.

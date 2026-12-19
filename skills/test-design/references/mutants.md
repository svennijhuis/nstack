# Mutants: prove each test can fail

Run this after the tests are green, at `average` and `thorough`. A mutant is one temporary fault planted in a line this behavior added or changed. It shows whether a situation's test really catches the fault it is there for.

This step is the one exception to the `tdd` loop: the fault is the thing under test, so it is never edited to make a test pass.

1. Pick a fault a chosen situation is meant to catch: a boundary `<` changed to `<=`, one condition flipped, a failure no longer raised, or one state transition removed or pointed at the wrong state.
2. Plant it, alone, and run the tests.
3. A test fails: restore the original lines. Next fault.
4. Every test still passes: a situation is missing or its test is weak. Keep the fault. Add or fix the test for that situation (its id, its expected value from the basis). If that test fails, restore the original lines and see it pass. Otherwise restore the original lines and record `still survives` with the reason. Do not edit the fault.

A round is one pass over those faults. Stop after two rounds. In the summary, list each fault with the test that catches it, or `still survives` with the reason.

## Automated pass

At `thorough`, after the planted faults, run an automated mutation pass when the language is C# or TypeScript or JavaScript. Use Stryker.NET for C# and StrykerJS for TypeScript and JavaScript. Scope it to the source files this behavior added or changed, so the run stays short. Do not mutate the whole repo.

- C#: `dotnet stryker --mutate "**/InvoiceTotal.cs"` for each changed source file, or `--since:main` against the branch this change started from.
- TypeScript or JavaScript: `npx stryker run --mutate src/invoice-total.ts` for each changed source file. `--incremental` reuses the last report when the repo already keeps one.

When Stryker is not in the repo, do not add it: finish the planted faults and say the automated pass did not run. When the language is neither C# nor TypeScript nor JavaScript, skip this pass.

A mutant the tests do not kill is a surviving fault: add or fix the test for the situation it belongs to (its id, its expected value from the basis), or record `still survives` with the reason. List each surviving mutant in the summary with its file and line.

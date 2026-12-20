# Mutants: prove each test can fail

Run this after the tests are green, at `average` and `thorough`. A mutant is one temporary fault planted in a line this behavior added or changed. It shows whether a situation's test really catches the fault it is there for.

This step is the one exception to the `tdd` loop: the fault is the thing under test, so it is never edited to make a test pass.

1. Pick a fault a chosen situation is meant to catch: a boundary `<` changed to `<=`, one condition flipped, a failure no longer raised, or one state transition removed or pointed at the wrong state.
2. Plant it, alone, and run the tests.
3. A test fails: restore the original lines. Next fault.
4. Every test still passes: a situation is missing or its test is weak. Keep the fault. Add or fix the test for that situation (its id, its expected value from the basis). If that test fails, restore the original lines and see it pass. Otherwise restore the original lines and record `still survives` with the reason. Do not edit the fault.

A round is one pass over those faults. Stop after two rounds. In the summary, list each fault with the test that catches it, or `still survives` with the reason.

## Automated pass

At `thorough`, when the repo already has Stryker (Stryker.NET for C#, StrykerJS for TypeScript and JavaScript), run it after the planted faults. Mutate only the source files this behavior added or changed:

- C#, from the test project directory: `dotnet stryker --mutate "**/InvoiceTotal.cs"`, or `dotnet stryker --since:<branch this change started from>`.
- TypeScript or JavaScript: `npx stryker run --mutate src/invoice-total.ts`.

For each surviving mutant that maps to a situation in the basis, add or fix the test for that situation (its id, its expected value from the basis); do not leave the mutant in the source. Record a survivor as `still survives` with the reason, and add no test for it, when it is equivalent (no input tells it from the original), when it sits in code the basis does not ask for (logging, for instance), or when it still survives after the test. Stop after two rounds. List each in the summary with its file and line. When the repo has no Stryker, do not add it: say the automated pass did not run.

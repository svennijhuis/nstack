# Mutants: prove each test can fail

Run this after the tests are green, at `average` and `thorough`. A mutant is one temporary fault planted in a line this behavior added or changed. It shows whether a situation's test really catches the fault it is there for.

This step is the one exception to the `tdd` loop: the fault is the thing under test, so it is never edited to make a test pass.

1. Pick a fault a chosen situation is meant to catch: a boundary `<` changed to `<=`, one condition flipped, a failure no longer raised, or one state transition removed or pointed at the wrong state.
2. Plant it, alone, and run the tests.
3. A test fails: restore the original lines. Next fault.
4. Every test still passes: a situation is missing or its test is weak. Keep the fault. Add or fix the test for that situation (its id, its expected value from the basis). If that test fails, restore the original lines and see it pass. If it still passes, restore the original lines and record `still survives` with the reason. Do not edit the fault.

A round is one pass over those faults. Stop after two rounds. In the summary, list each fault with the test that catches it, or `still survives` with the reason.

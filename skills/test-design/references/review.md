# Check the test design

Run this when you review code or tests, or when the user asks to check the test design or the test coverage. Only report: write no test and change no code.

**Scope:** the behaviors the diff adds or changes, or the path the user names. A rename, a comment, or a formatting change that leaves behavior as it is has nothing to check. A test that only forces a failure belongs to `principle-error-handling`, and a learning test of a library belongs to `principle-boundaries`: leave both out.

First, find the behavior with no test at all. List each function, branch, rule, validation, state change or endpoint the diff adds or changes in source code (or in the path the user names). For each, look for a test that calls it through a seam and would fail if it were broken. Report each one without such a test as **untested**, with the file and the line, before anything else. This is the most important finding.

For each behavior, untested or not, report:

1. **Basis.** Quote it, or write `missing`. Without a basis the rest of the report cannot be written: say so and stop for that behavior.
2. **Intensity.** The harm you can see, the intensity that matches it (unknown risk: `average`), and the intensity the tests reach.
3. **Technique.** The row of Choose that fits, a second row when skill rule 5 applies, and whether the tests follow them.
4. **Missing situations.** Build the list with the reference file at the intensity from item 2. Name each executable situation that no test covers, with its id. Do not count extras ([extras.md](extras.md)) as missing.
5. **Test problems.** Name each test that breaks a rule, with its file and name:
   - the same situation and the same check as another test, adding nothing;
   - covers no situation in the list;
   - more than one invalid condition in one case;
   - an expected value computed the way the code computes it, or read from the code;
   - a value that depends on the clock or on random data;
   - a fault test that checks only that something failed, not which error.
6. **Coverage tool.** When the repo has a coverage tool and its report is at hand or cheap to run, name each branch of the changed code that no test runs: a missing situation, or code the basis does not ask for.

Do not report a similar test that adds a check the other does not make. Do not report a missing name or a style problem; that is not this check.

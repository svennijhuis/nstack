# Check the test design

Run this when you review code or tests, or when the user asks to check the test design or the test coverage. Only report: write no test and change no code.

**Scope:** the behaviors the diff adds or changes, or the path the user names, minus what the skill's When table sends elsewhere.

First, find the behavior with no test at all. List each function, branch, rule, validation, state change or endpoint the diff adds or changes in source code (or in the path the user names). For each, look for a test that calls it through a seam and would fail if it were broken. Report each one without such a test as **untested**, with the file and the line, before anything else. This is the most important finding.

For each behavior, untested or not, report:

1. **Basis.** Quote it, or write `missing`. Without a basis the rest of the report cannot be written: say so and stop for that behavior.
2. **Intensity.** The harm and chance you can see, the intensity that matches them (unknown risk: `average`), and the intensity the tests reach.
3. **Technique.** The row of Choose that fits, a second row when skill rule 5 applies, and whether the tests follow them.
4. **Missing situations.** Build the list with the reference file at the intensity from item 2. Name each executable situation that no test covers, with its id. Extras ([extras.md](extras.md)) are never missing. When the [plan.md](plan.md) Basis search finds a file, also name each Code `yes` id with no code test and each UI `yes` id with no recorded run.
5. **Test problems.** Name each test that breaks a rule, with its file and name:
   - breaks skill rule 2 (a repeated check, or no situation);
   - more than one invalid condition in one case;
   - an expected value computed the way the code computes it, or read from the code;
   - a value that depends on the clock, or on random data outside a property test from [properties.md](properties.md);
   - a fault test that checks only that something failed, not which error;
   - a mock, fake, or in-memory stand-in for a database, cache, queue, or other service that a container can stand in for ([containers.md](containers.md));
   - a test that reaches a shared, staging, production, or live service, except a post-release smoke test that runs only against the repo's own deployed test environment, outside the normal test run, at a URL the repo names in its config or `AGENTS.md`.
6. **Coverage tool.** When the repo has a coverage tool and its report is at hand or cheap to run, name each branch of the changed code that no test runs: a missing situation, or code the basis does not ask for.

A missing name or a style problem belongs to other skills.

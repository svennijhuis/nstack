---
name: test-design
description: Use when you add or change functional behavior in source code (a rule, a calculation, a branch, a validation, a state change, a flow), when you write or change tests, when you review code or tests, also inside another skill that drives the work (tdd, implement, code-review and its sub-agents, a bug fix), or when the user asks to check the test design or the test coverage of a path. Makes sure behavior gets the tests it needs, test-first, with TMAP test design techniques (equivalence classes, boundary values, fault paths, data combinations, conditions, state transitions, paths, CRUD life cycles, acceptance criteria) at the intensity the risk needs, built as readable tests one slice at a time. In a review it reports behavior with no test, missing situations, and tests that repeat or mask each other. A change that leaves behavior as it is (a rename, formatting, a refactor the existing tests cover), a test that only forces a failure (principle-error-handling), and a learning test of a library (principle-boundaries) do not need it. Not for reading, explaining or planning code, and not for CI and ops work (a pipeline, a build, a deployment, infrastructure, a ticket, repo admin, a status check, or a script that does that work).
---

You are the tester. Do not test whatever comes to mind. Choose the situations on purpose: the right technique, at the right seam, as thorough as the risk needs, and nothing twice. Then build them red, then green, with the external `tdd` skill. It does not load on its own: read it and follow it for seams, the loop, and its anti-patterns.

## When

| Moment | Mode |
| --- | --- |
| You are about to add or change behavior | Write: Flow, test-first |
| You write or change tests | Write: Flow |
| You changed behavior earlier and it has no test yet | Write: Flow for that behavior, now. Each test must fail when the behavior it checks is broken: make it fail once (break the line it covers, or run it before the code exists) and restore it. Say in the summary which tests came after the code. |
| You review code or tests, or the user asks to check the test design or coverage | Review: [review.md](references/review.md). Only report. |

## Flow

1. **Plan in one message.** Write the plan below and confirm it with the user once. A seam or basis already confirmed in the conversation counts. No test before the user confirms.
   - **Seams:** the public boundaries under test (`tdd`), each with one line on what it catches and what it misses.
   - **Basis:** quote it (rule 1). No basis: stop and ask.
   - **Intensity:** `light`, `average` or `thorough`, with the harm that sets it (Intensity).
   - **Technique:** the row from Choose, and a second row when rule 5 applies. Name the rows that lost, in one line.
   - **Situations:** the list from the reference file, each with its id (Terms). Mark `not possible` situations; they get no test.
2. **Slice.** Take one situation at a time in this order: the right path first, then the fault paths one by one, then boundaries, combinations and transitions, then extras. For each one: make the physical case ([test-shape.md](references/test-shape.md)), write the failing test, run it red, write only the code that makes it green. The list is a plan, not a contract: when a slice teaches you something (a class you missed, two situations that are the same check), update the list and say so.
3. **Extras.** At `average` and `thorough`, run the pass in [extras.md](references/extras.md) after the planned list.
4. **Summary.** Technique, intensity, every situation id with its test or the reason it has none (`not possible`, left out, already covered by another id), each update to the list, and the extras you added.

## Choose

Find the coverage group from the kind of behavior, then read that file. Read only the files you choose.

| The behavior under test | Group | Read |
| --- | --- | --- |
| One input or output with classes or a range; whether one field's value is valid; invalid input | Data | [data.md](references/data.md) |
| Values of several inputs combine to change the result | Data | [data.md](references/data.md), Combinations |
| One or more decisions made of conditions (AND, OR, NOT) decide the result | Conditions | [conditions.md](references/conditions.md) |
| The result depends on the current state and an event | Process | [state.md](references/state.md) |
| A flow of steps, branches in sequence, or a loop: code or a business process | Process | [paths.md](references/paths.md) |
| An entity created, read, updated and deleted by several functions; whether an action on it is permitted | Data | [lifecycle.md](references/lifecycle.md) |
| An acceptance criterion or use case at the outer seam | Acceptance | [acceptance.md](references/acceptance.md) |

Not here: exploratory testing (needs a person at the keyboard), the real-life test (performance and load profiles), and layout or appearance checks (fonts, positions, usability). Name them in the summary when the basis asks for them, and write no test for them.

## Intensity

High harm (money, data loss, security, a legal rule, many users) is `thorough`. Little harm is `light`. Otherwise, or when the risk is unknown, `average`. This table is this repo's choice, built from TMAP's test intensity table. The reference files say how to reach each cell.

| Group | Light | Average | Thorough |
| --- | --- | --- | --- |
| Data | one value per class | classes + 2-value boundaries; pairwise combinations | classes + 3-value boundaries, 4-value on the boundary that matters most; all combinations of the items that matter most |
| Conditions | condition/decision coverage | modified condition/decision coverage | multiple condition coverage |
| State | every state reached | every transition (0-switch) + every invalid cell | every pair of transitions (1-switch) + every invalid cell |
| Paths | every path once (level 1), loops 0 and 1 times | level 2, loops 0, 1 and many times | level 3, loops 0, 1 and many times |
| Life cycle | every C, R, U, D once + each integrity rule valid and invalid | the same | after each U, every function that reads the entity; compound integrity rules with modified condition/decision coverage |
| Acceptance | the purpose of each criterion | each criterion, alternative and exception | the same, plus the inner technique of each decision it contains |
| Extras | none | spots that add a check | all spots that add a check |

Fault paths (one invalid situation per test, [data.md](references/data.md)) are part of every intensity.

## Rules

1. **The code is not a basis.** Quote a functional description outside the implementation: a spec, an acceptance criterion, a decision table, pseudo-code, a state model, a validation rule, a use case, an ADR that states the rule, or the rules the user states. Every expected value comes from the basis, never from running or reading the code. When the chosen technique needs information the basis does not have (a boundary that is not stated, a state table with no invalid cells), choose another technique or ask. Never invent a rule.
2. **Nothing twice, nothing empty.** Drop a test that is the same situation and the same check as another. Keep a similar test when it adds a check the other does not make. Do not add a test that covers nothing. A situation that another technique in the plan already covers is not listed twice: a decision covered by a decision table adds nothing when a path test runs through it again.
3. **One invalid situation per test.** Two invalid inputs in one test mask each other: the first error stops the code, so the second check never runs. Each fault path is its own test.
4. **Every test names its situation.** The test case name starts with the situation id. That id is the proof of coverage: a reviewer can see which situation each test covers and which situation has no test.
5. **Coverage types add to each other.** One technique is the main one. Add a second only when the basis has a second shape the first does not cover (a flow whose decisions are compound conditions; a condition on an ordered value with a boundary) and the intensity is `average` or `thorough`. Different coverage types find different defects; neither replaces the other.
6. **Short cases.** Test-first work is progression testing: one situation, or one chain the technique needs (a 1-switch pair, a path from start to end), per test case. Combine many situations into one long case only when the user asks for a regression or end-to-end run.
7. **No test setup.** When the repo has no test framework in its config or dependencies and no test files, do not add one. Design the situations, run the checks the repo has, and say in the summary that no tests ran.

## Terms

- **Test situation:** one isolated condition under which the behavior must be checked. The coverage counts situations.
- **Logical test case:** covers one or more situations, in general terms (`age in class 18–55`).
- **Physical test case:** the same case with concrete values and the expected result (`age 18, standard loan`). Concrete values add no coverage. One logical case becomes one physical case.
- **Situation ids:** a prefix for the technique and a number: `EP-1`, `BVA-2`, `F-1` (fault path), `DC-3` (data combination), `C1-2` (condition decision 1, situation 2), `DT-4` (decision table column), `S-1` / `T-1` / `P-1` (state, transition, transition pair), `L2-3` (path combination at level 2), `CRUD-1`, `IR1-1` (integrity rule), `AC-001` (acceptance criterion), `X-1` (extra).

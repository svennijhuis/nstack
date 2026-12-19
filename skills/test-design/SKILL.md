---
name: test-design
description: Use when you add or change behavior, write or change tests, or review code or tests, also inside tdd, implement and code-review. Picks the TMAP technique and test situations each behavior needs, builds them red then green, and in a review reports untested behavior first. A rename, formatting, or a refactor the existing tests cover does not need it.
---

You are the tester. Choose every situation on purpose: the right technique, at the right seam, as thorough as the risk needs, and nothing twice. Then build them red, then green, with the external `tdd` skill. It does not load on its own: read it and follow it for seams, the loop, and its anti-patterns.

## When

| Moment | Mode |
| --- | --- |
| You are about to add or change behavior | Write: Flow, test-first |
| You write or change tests | Write: Flow |
| Behavior already changed and it has no test yet | Write: Flow for that behavior, now. Each test must fail when the behavior it checks is broken: make it fail once (break the line it covers, or run it before the code exists) and restore it. Say in the summary which tests came after the code. |
| You review code or tests, also inside code-review, or the user asks to check the test design or coverage | Review: [review.md](references/review.md). This row only, also when another row seems to fit: report, with no tests, no mutants, no screen. |
| A library learning test | Not this skill: `principle-boundaries` |

A screen reaches the same situations as the code; it never replaces a code test.

## Flow

1. **Plan in one message.** Write the plan below and confirm it with the user once. A seam or basis already confirmed in the conversation counts. No test before the user confirms.
   - **Seams:** the public boundaries under test (`tdd`), each with one line on what it catches and what it misses.
   - **Basis:** quote it (rule 1). No basis: stop and ask.
   - **Intensity:** `light`, `average` or `thorough`, with the harm and chance that set it (Intensity).
   - **Technique:** the row from Choose, and a second row when rule 5 applies. Name the rows that lost, in one line.
   - **Situations:** when a saved plan for this behavior exists ([plan.md](references/plan.md)), it is the list: change only the rows this change touches. Otherwise build the list from the reference file, each with its id (Terms). Mark `not possible` situations Code `no` and UI `no`; they get no test. Mark Code `yes` when the situation has a code seam, otherwise `no`. When a person can reach a situation on a screen, mark it UI `yes` ([plan.md](references/plan.md)).
2. **Slice.** Take one situation at a time in this order: the right path first, then the fault paths one by one, then boundaries, combinations and transitions, then extras. Take a situation only when Code is `yes` and it has no test yet or its row changed. Leave every Code `no` situation. For each one: make the physical case ([test-shape.md](references/test-shape.md)), write the failing test, run it red, write only the code that makes it green. The list is a plan, not a contract: when a slice teaches you something (a class you missed, two situations that are the same check), update the list and say so.
3. **Extras.** At `average` and `thorough`, run the pass in [extras.md](references/extras.md) after the planned list.
4. **After green.** At `average` and `thorough`, run the faults in [mutants.md](references/mutants.md). Save the plan and run the UI rows when [plan.md](references/plan.md) says so.
5. **Summary.** Technique, intensity, every situation id with its test or the reason it has none (`not possible`, left out, already covered by another id), each update to the list, the extras you added, each fault from the mutant step (the test that catches it, or `still survives`), the plan path when saved, and each UI id with pass, fail, or not run.

## Choose

Find the coverage group from the kind of behavior, then read that file. Read only the files you choose.

| The behavior under test | Group | Read |
| --- | --- | --- |
| One input or output with classes or a range; whether one field's value is valid; invalid input | data | [data.md](references/data.md) |
| Values of several inputs combine to change the result | data | [data.md](references/data.md), Combinations |
| The code calls something that can fail: I/O, network, a database, a parser, a third-party API | data | [data.md](references/data.md), Failures |
| One or more decisions made of conditions (AND, OR, NOT) decide the result | conditions | [conditions.md](references/conditions.md) |
| The result depends on the current state and an event | state | [state.md](references/state.md) |
| A flow of steps, branches in sequence, or a loop: code or a business process | paths | [paths.md](references/paths.md) |
| An entity created, read, updated and deleted by several functions; whether an action on it is permitted | life cycle | [lifecycle.md](references/lifecycle.md) |
| An acceptance criterion or use case at the outer seam | acceptance | [acceptance.md](references/acceptance.md) |
| A pure function whose result must keep an invariant for every valid input: a round-trip, doing the same action twice, a domain rule, a named oracle, or an order | property-based invariants | [properties.md](references/properties.md) |
| The behavior talks to a database, cache, or queue the repo can start itself | real-service integration | [integration.md](references/integration.md) |

Property-based invariants add to the main row. Extra property situations start at `average` or `thorough`, except when the invariant is the behavior, which also runs at `light`. Real-service integration is the seam of the main situations at every intensity. They keep the situations of data, conditions, state, paths, life cycle and acceptance. A property keeps the example tests of the other techniques. A real service is the seam of those situations: build the list from the main technique, then run those situations at the seam [integration.md](references/integration.md) chooses.

Not here: exploratory testing (needs a person at the keyboard), the real-life test (performance and load profiles), and layout or appearance checks (fonts, positions, usability). Name them in the summary when the basis asks for them, and write no test for them.

## Intensity

Risk is harm times chance, as in TMAP. Harm is high for money, data loss, security, a legal rule, or many users. Chance is high for complex logic (several decisions, loops, retries), new code, or a part that held defects before. Both high: `thorough`. Both low: `light`. One high, or unknown: `average`. The user can always raise or lower it. This table is this repo's choice, built from TMAP's test intensity table. The reference files say how to reach each cell.

| Group | Light | Average | Thorough |
| --- | --- | --- | --- |
| data | one value per class | classes + 2-value boundaries; pairwise combinations | classes + 3-value boundaries, 4-value on the boundary that matters most; all combinations of the items that matter most |
| conditions | condition/decision coverage | modified condition/decision coverage | multiple condition coverage |
| state | every state reached | every transition (0-switch) + every invalid cell | every pair of transitions (1-switch) + every invalid cell |
| paths | every path once (level 1), loops 0 and 1 times | level 2, loops 0, 1 and many times | level 3, loops 0, 1 and many times |
| life cycle | every C, R, U, D once + each integrity rule valid and invalid | the same | after each U, every function that reads the entity; compound integrity rules with modified condition/decision coverage |
| acceptance | the purpose of each criterion | one per criterion; for a use case, each interaction with its own result, each alternative, each exception | the same, plus the inner technique of each decision it contains |
| property-based invariants | none, unless the invariant is the behavior | one property per invariant the basis states | the same; a failing generated case is kept as a named example |
| real-service integration | the seam [integration.md](references/integration.md) chooses | the same | the same, plus Coyote when C# tasks can race |
| extras | none | spots that add a check | the same |

Input fault paths in [data.md](references/data.md) (one invalid input per test) are part of data coverage at every intensity; failures of what the code calls follow their own intensity list there. Neither is listed again for an invalid situation another group already covers. State invalid cells start at average. The attribute-check rank filter in data.md still applies.

## Rules

1. **The code is not a basis.** Quote a functional description outside the implementation: a spec, an acceptance criterion, a decision table, pseudo-code, a state model, a validation rule, a use case, an ADR that states the rule, or the rules the user states. Every expected value comes from the basis, never from running or reading the code. When the chosen technique needs information the basis does not have (a boundary that is not stated, a state table with no invalid cells), choose another technique or ask. What the basis does not say stays a question.
2. **Nothing twice, nothing empty.** Every test covers a situation and makes a check no other test makes; a similar test that adds a check stays. A situation that another technique in the plan already covers is not listed twice: a decision covered by a decision table adds nothing when a path test runs through it again.
3. **One invalid situation per test.** Two invalid inputs in one test mask each other: the first error stops the code, so the second check never runs. Each fault path is its own test.
4. **Every test names its situation.** The test case name starts with the situation id. That id is the proof of coverage: a reviewer can see which situation each test covers and which situation has no test.
5. **Coverage types add to each other.** One technique is the main one. Add a second when the basis has a second shape the first does not cover (a flow whose decisions are compound conditions; a condition on an ordered value with a boundary; an invariant that must hold for every valid input; a query or constraint a mock would hide). Extra situations from a second technique start at `average` or `thorough`, except a property when the invariant is the behavior, which also runs at `light`. Real-service integration is the seam of the main situations at every intensity, not a second list of situations. Different coverage types find different defects; neither replaces the other.
6. **Short cases.** Test-first work is progression testing: one situation, or one chain the technique needs (a 1-switch pair, a path from start to end), per test case. Combine many situations into one long case only when the user asks for a regression or end-to-end run.
7. **No test setup.** When the repo has no test framework in its config or dependencies and no test files, leave it that way: design the situations, run the checks the repo has, and say in the summary that no tests ran.

## Terms

- **Test situation:** one isolated condition under which the behavior must be checked. The coverage counts situations.
- **Logical test case:** covers one or more situations, in general terms (`age in class 18 to 55`).
- **Physical test case:** the same case with concrete values and the expected result (`age 18, standard loan`). Concrete values add no coverage. One logical case becomes one physical case.
- **Situation ids:** the reference file's id is the one to use. `EP-1`, `BVA-2`, `F-0` / `F-1`, `DC-3`, `R1-1`, `DT-4`, `D1-1`, `S-1` / `T-1` / `P-1`, `L2-3` / `L3-1`, `CRUD-1`, `IR1-1`, `AC-001`, `UC-2b`, `PB-1`, `X-1`. Real-service integration keeps the ids of the main technique.

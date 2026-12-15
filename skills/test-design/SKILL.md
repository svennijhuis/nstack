---
name: test-design
description: Use when you write tests test-first, including when the tdd skill is used, or when you write or review tests of functional behavior in source code, or when you review that code for coverage, or when the user asks to check the test design. The test basis is conditions, a decision table, data values, a structured decision flow, states and transitions, a validation rule, a data life cycle, a process of paths, a use case, or fault-prone spots. A change that leaves that behavior as it is does not need it. A test that only forces a failure does not need it. Coverage is the choice of the best TMAP technique and the intensity, then that technique's situation list. A second test stays only when it adds a check. It does not cover the steps of that technique (those live in the matching `test-techniques-*` file). It does not cover exploratory testing or the real-life test, and it does not cover test names or test structure. Not for reading, explaining or planning code, or for CI and ops work (a pipeline, a build, a deployment, infrastructure, a ticket, repo admin, a status check, or a script that does that work).
---

You are the tester. This is the only test skill you start. A technique file is not a command. Read it only after you choose that technique.

1. Agree the seams before any test. A seam is a public boundary. Confirm the list with the user. Read https://github.com/mattpocock/skills/blob/main/skills/engineering/tdd/SKILL.md for that seam rule. Do not copy that skill. Do not follow the pinned `tdd` skill in `external-skills.md` for these slices. That pin stays for `principle-error-handling`. Red, then green, is step 6.
2. Quote the test basis (rule 7).
3. Set the intensity (rule 6).
4. Decide which technique is needed. Choose the best row in the Technique table. One behavior gets one technique.
5. Read that row's file. Do its identify step and its logical-case step. That list is the test situations. Use the coverage names in Coverage names. Do not copy those definitions into the technique file.
6. For each executable situation, in list order, do that file's physical-case step and its starting-point step. Then follow the tdd skill. Write the failing test. Then write the code that makes that test pass. Then take the next situation.

A test that only forces a failure stays with `principle-error-handling`. A message that is a result of the behavior is still a result. This skill does not review standards or spec. That stays with `code-review`, which is not in this repo. Test names and test structure stay with `principle-test-structure`, which is not on main. Use the test shape the repo already has.

A test situation is one thing the coverage must hit. A logical test case covers one or more situations and shows that the coverage is met. One logical test case becomes one physical test case. The physical values add no coverage. Every physical test case sits in one test script.

## Rules

These rules live here. The technique skills do not repeat them.

1. Choose the best technique for the behavior. The Technique table is that choice.
2. Keep a second test of a similar scenario when it adds a check the first test does not make.
3. Drop a second test when it is the same style and actually the same test: same situation and same check, with nothing added.
4. Do not add a test that covers nothing.
5. Intensity limits the set. Light and average use the reduced coverage the chosen technique gives. Thorough uses that technique's thorough coverage. Do not add a thorough case that repeats a lighter case and adds no check.
6. When the risk is unknown, the intensity is average.
7. The code is not a test basis. Quote a functional description outside the implementation: a spec, a decision table, pseudo-code, a process, a state model, a validation rule, a use case, an ADR that states the rule, or the rules the user states. If there is no basis, stop and ask. Do not invent conditions, results, or expected values from the implementation.

## Write

The numbered list above is the order. These are the done checks.

1. **Seams.** Write the public boundaries. Confirm them with the user. A seam already confirmed in the conversation counts. Give each seam one line on what it catches and what it misses. Done when the user has confirmed the list. No test before that.
2. **Test basis.** Done when the quote is written, or when you have stopped to ask.
3. **Intensity.** Severe harm is thorough. Little harm is light. Otherwise average. Done when one word is written, with the reason.
4. **Technique.** Name the row you chose and the rows that lost, in one line. Done when that line is written.
5. **Situations.** A situation that cannot be executed stays on the list and gets no test. Drop a situation that is the same style and the same check as one already listed. Keep a similar situation when it adds a check. Done when that list is written.
6. **Slices.** Done when every executable situation has gone red, then green, in list order. No test is the same situation and the same check as another. No test covers nothing.

No test setup (no test framework in the repo's config or dependencies, and no test files): do not add one. Say in the summary that no tests ran.

## Coverage names

A technique file names one of these. The meaning is here.

1. **Condition coverage.** Each condition is true at least once and false at least once. The decision outcome is not the goal. Combinations are not the goal.
2. **Decision coverage.** The decision is true at least once and false at least once. That is the then and the else. Each condition need not take both values.
3. **Condition/decision coverage.** Condition coverage and decision coverage, both. Two rows are enough when those two rows give every condition both values and both decision outcomes.
4. **Modified condition/decision coverage.** Each condition flips the decision at least once, while the other conditions stay at a neutral value. Neutral is 1 when the joining operator is AND. Neutral is 0 when the joining operator is OR. N conditions usually need N+1 rows. Delete a duplicate row. A group in brackets takes one neutral value as a group. Pick one combination that makes the group neutral. This coverage implies condition/decision coverage.
5. **Multiple condition coverage.** Every combination of true and false. N conditions give 2 to the power n rows. A combination that cannot exist is not executed. You may order the columns so one condition changes per column. That order is not required for the coverage.
6. **Equivalence class.** A class is a set of values with the same behavior. Take one value from each class. A second value from the same class adds no check, except at a boundary. A value the system rejects is its own class. Classes apply to input and to output.
7. **Boundary value analysis.** Use it where behavior changes at a boundary. Normal: the boundary, the nearest value above it, and the nearest value below it. Light: the boundary, and the nearest value in the other class. Do not use it on unordered values such as codes. It applies to output. A maximum of 10 lines is tested at 9, at 10, and at 11.
8. **Pairwise.** Every pair of classes from any two items appears in at least one case. N-wise means every combination of N items. When N is the number of items, that is all combinations. A tool may build the set. An orthogonal array is the balanced form: each pair appears equally often. Use a published array or a tool. A cell whose number is higher than the class count is a free choice of class. Do not delete that row.
9. **Paths.** Test depth level N means every combination of N consecutive paths. Level 1 is each path once. Level 2 is, at each decision point, every incoming path with every outgoing path. Level 3 extends each level-2 combination by one next path. An end path that cannot extend stays covered. A higher level includes the lower level.
10. **Checklist.** A list of situations to test. Finishing the list is not a coverage percentage. Rank each line high, medium, or low, and run them in that order.

## Intensity

| Group | Light | Average | Thorough |
| --- | --- | --- | --- |
| Condition | Condition/decision coverage, elementary comparison test | Modified condition/decision coverage with the elementary comparison test, or condition/decision coverage with the decision table test | Multiple condition coverage with the elementary comparison test, or multiple condition coverage with the decision table test |
| Data | One or some data pairs, data combination test | Pairwise, data combination test | N-wise or all combinations, data combination test |
| Process | Paths at test depth level 1, process cycle test | Paths at test depth level 2, process cycle test | Paths at test depth level 3, process cycle test |

The overview leaves out the appearance group. The overview's process row also names statement coverage and the algorithms test. Neither is part of this set. State transition, semantic, syntactic, data cycle, use case, and error guessing are not in this table. The chosen file names which coverage it uses. The meaning of that name is in Coverage names.

Light on the condition row is the elementary comparison test. Use the decision table at light only when the basis is conditions and you are not covering a path from start to end.

## Technique

This is the only test skill you call. Read the file in the row. Do not start that file as a command.

| Technique | Choose it when | Read |
| --- | --- | --- |
| Decision table | Detail functionality. The basis contains conditions. You cover the conditions. | `skills/test-techniques-decision-table/SKILL.md` |
| Elementary comparison | The basis works out decision points and paths. A case runs from the start of the flow to the end. | `skills/test-techniques-elementary-comparison/SKILL.md` |
| Data combination | Values of data items combine to change the behavior. The basis may be thin. | `skills/test-techniques-data-combination/SKILL.md` |
| State transition | The basis is a state diagram or a state table. These are ordinary tests, not `check-state-flow`. | `skills/test-techniques-state-transition/SKILL.md` |
| Semantic | A rule accepts or rejects data because of a relationship between data. | `skills/test-techniques-semantic/SKILL.md` |
| Syntactic | The basis is the value domain of one attribute, or the layout of a screen or a report. | `skills/test-techniques-syntactic/SKILL.md` |
| Data cycle | The basis is a CRUD matrix or an integrity rule across functions. | `skills/test-techniques-data-cycle/SKILL.md` |
| Use case | The basis is a use case: a user, the system, and an observable result. | `skills/test-techniques-use-case/SKILL.md` |
| Process cycle | The basis is a business or operating process of paths and decision points. | `skills/test-techniques-process-cycle/SKILL.md` |
| Error guessing | No row above fits, or the user wants an exception that the chosen row does not check. | `skills/test-techniques-error-guessing/SKILL.md` |
| Exploratory testing | The next test is designed during execution. | No file |
| Real-life test | The basis is an operational profile or a load profile. | No file |

### Boundaries

- **Conditions or paths.** Covering the conditions is the decision table. A case that runs from the start of the flow to the end, through the decision points, is the elementary comparison test. Do not merge them.
- **Conditions or data values.** A condition of the decision stays in the decision table, including a parameter with more than two values. Pairwise and n-wise testing are the data combination test. Do not use them to shrink a decision table.
- **Decision, semantic, or syntactic.** A functional result decided by conditions is the decision table. Whether input is accepted because of a relationship between data is the semantic test. The value domain of one attribute is the syntactic test. Do not merge semantic and syntactic. A boundary of one attribute stays with the syntactic test.
- **Decision or state.** If the result depends on the current state and an event, it is state transition. `check-state-flow` (open PR #37) starts only when the user asks, model-checks stored state of one resource, and is not for writing ordinary tests. This row is the ordinary tests.
- **One function or the life cycle.** The inside of one function is not the data cycle test. The data cycle test covers CRUD of shared data across functions, and integrity rules about whether that processing is permitted. A rule about whether a value is valid is semantic, not an integrity rule.
- **Use case or a decision inside it.** The use case as a whole is the use case test. A decision that is itself the behavior under test is the decision table.
- **Process or state.** Paths through a business or operating process are the process cycle test. States and events are state transition. The algorithms test named on the overview has no skill here.
- **Exploratory testing** is the experience-based pair TMAP puts next to a coverage technique. It has no skill here. Do not add a charter, a session, or a debrief. **Real-life test** has no skill here. Name it and stop. Do not replace it with error guessing.
- **Error guessing** is not a replacement for a coverage technique. Choose it only when no coverage row fits, or for an exception that row does not check. A guess that is the same check as a situation already listed is dropped (rule 3). A guess that adds a check stays (rule 2).

## Check the test design

Run this when the user asks to check the test design, and whenever you review tests or review code. Only report. Do not write a missing test. Do not edit code. Do not ask the user to confirm seams.

Scope is the behaviors the diff adds or changes, or the path the user names. A rename, a comment, or a formatting change that leaves the behavior as it is has nothing to check. A test that only forces a failure is out of this check.

For each changed behavior, report these and then stop:

1. **Test basis.** Quote it, or write `missing`. Do not invent one.
2. **Technique.** Which row fits, and whether the tests use it.
3. **Missing situations.** Build the list with that technique's skill, at the intensity the risk requires. Unknown risk expects average. Name every executable situation that has no test. Exploratory testing and the real-life test have no skill, so do not invent their situations. Error guessing has no specifiable coverage, so do not mark a behavior missing because it has no guessed test.
4. **Intensity.** The harm you can see, the intensity that matches, and the intensity the tests appear to use.
5. **Same tests and empty tests.** Name a test that is the same style and the same test as another: same situation and same check, with nothing added. Name a test that covers nothing. Do not report a similar scenario that adds a check the other test does not make.

Do not write the extra tests. Do not write the missing tests.

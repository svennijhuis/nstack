---
name: test-design
description: Use when you write tests test-first, including when the tdd skill is used, or when you write or review tests of functional behavior in source code, or when you review that code for coverage, or when the user asks to check the test design. The test basis is conditions, a decision table, data values, a structured decision flow, states and transitions, a validation rule, a data life cycle, a process of paths, a use case, or fault-prone spots. A change that leaves that behavior as it is does not need it. A test that only forces a failure does not need it. Coverage is the choice of intensity and of one TMAP technique, then one test per test situation. It does not cover the steps of that technique (those live in the matching test-design skill). It does not cover exploratory testing or the real-life test, and it does not cover test names or test structure. Not for reading, explaining or planning code, or for CI and ops work (a pipeline, a build, a deployment, infrastructure, a ticket, repo admin, a status check, or a script that does that work).
---

Whenever tests are written test-first, including when Matt Pocock's tdd skill is used, this skill runs first. It reads the test basis, chooses the intensity and the technique, and lists the test situations. Then each executable situation goes to that tdd loop, one slice at a time.

Read and follow https://github.com/mattpocock/skills/blob/main/skills/engineering/tdd/SKILL.md for the seams and for red, then green. Do not copy that skill into this repo. Do not follow the pinned `tdd` skill in `external-skills.md` for these slices. That pin stays for `principle-error-handling`. A test that only forces a failure stays with that skill. A functional result that is a message is still a result of the behavior under test.

This skill does not review standards or spec. That stays with `code-review`, which is not in this repo. Do not edit it.

Test names and test structure stay with `principle-test-structure`. That skill is not on main. Use the test shape the repo already has.

A test situation is one thing the coverage must hit. A logical test case covers one or more situations and shows that the coverage is met. A physical test case gives that logical case concrete data and a predicted result. The physical values add no coverage.

## Rules

1. One test situation gets one test. Do not add another test that covers the same situation.
2. Do not add a test that covers no test situation, and do not add a test that adds no coverage beyond tests already chosen.
3. When two techniques would produce the same situation, keep one test and name the technique that owns it.
4. Intensity limits the set. Do not expand thorough coverage into duplicate cases. Light and average use the reduced coverage the chosen technique gives.
5. When the risk is unknown, the intensity is average.
6. The code is not a test basis. Quote a functional description outside the implementation: a spec, a decision table, pseudo-code, a process, a state model, a validation rule, a use case, an ADR that states the rule, or the rules the user states. If there is no basis, stop and ask. Do not invent conditions, results, or expected values from the implementation.

## Write

1. **Seams.** Follow Matt Pocock's tdd skill. Write down the public boundaries you will test, and confirm them with the user before any test. A seam already confirmed in the conversation counts. Give each seam one line on what it catches and what it misses. No test at an unconfirmed seam. Done when the list is confirmed.
2. **Test basis.** Quote it (rule 6). Done when the quote is written, or when you have stopped to ask.
3. **Intensity.** Severe harm from a failure is thorough. Little harm is light. Otherwise average. Unknown risk is average. Done when one of the three words is written, with the reason.
4. **Technique.** Choose one row below for this behavior. A change can have several behaviors. Choose one technique per behavior. Name the neighbours that lost, in one line. Done when that line is written.
5. **Situations.** Read the chosen skill and follow it. Bring back its list. Drop a situation another chosen technique already owns, and name the owner (rule 3). A `Not possible` or otherwise non-executable situation stays on the list and gets no test. Done when every remaining executable situation has one owner.
6. **Slices.** For each executable situation, in list order, follow Matt Pocock's tdd skill. Red, then green, for that situation only. Do not write the other situations' tests first. Done when every executable situation has one passing test, and no test repeats a situation or covers none.

No test setup (no test framework in the repo's config or dependencies, and no test files): do not add one. Say in the summary that no tests ran.

## Intensity

| Group | Light | Average | Thorough |
| --- | --- | --- | --- |
| Condition | Condition/decision coverage, elementary comparison test | Modified condition/decision coverage with the elementary comparison test, or condition/decision coverage with the decision table test | Multiple condition coverage with the elementary comparison test, or multiple condition coverage with the decision table test |
| Data | One or some data pairs, data combination test | Pairwise, data combination test | N-wise or all combinations, data combination test |
| Process | Statement coverage and paths at test depth level 1, process cycle test | Decision coverage and paths at test depth level 2, process cycle test | Paths at test depth level 2 with the algorithms test, and paths at test depth level 3 with the process cycle test |

The overview leaves out the appearance group. The algorithms test has no skill here. State transition testing, the semantic test, the syntactic test, the data cycle test, the use case test, and error guessing are not in this table. Their skills give the coverage the page does give.

Light on the condition row is the elementary comparison test. Use the decision table at light only when the basis is conditions and you are not covering a path from start to end.

## Technique

| Technique | Choose it when | Skill |
| --- | --- | --- |
| Decision table | Detail functionality. The basis contains conditions: a decision table, pseudo-code, a process description, or another functional description. You cover the conditions, not a path from start to end. | `test-design-decision-table` |
| Elementary comparison | Pseudo-code, or a similar spec, that works out decision points and functional paths. A case runs from the start of the flow to the end. | `test-design-elementary-comparison` |
| Data combination | You combine equivalence classes of data items. The basis can be any functional information, including a thin spec or domain knowledge. | `test-design-data-combination` |
| State transition | A state diagram or a state table: states, events, transitions, actions. Ordinary tests of those transitions. Not `check-state-flow`. | `test-design-state-transition` |
| Semantic | A rule that input or output is valid because of a relationship between data, or a business rule about acceptance. | `test-design-semantic` |
| Syntactic | The value domain of one attribute, or the layout of a screen or a report. | `test-design-syntactic` |
| Data cycle | A CRUD matrix or an integrity rule about whether a function may process shared data. Integration across functions, not the inside of one function. | `test-design-data-cycle` |
| Use case | A use case: an interaction between a user and the system that delivers an observable result. | `test-design-use-case` |
| Process cycle | A structured business or operating process of paths and decision points. The case must be executable. | `test-design-process-cycle` |
| Error guessing | No coverage technique fits, or the user asks for exceptions the chosen technique does not already cover. No specifiable coverage. | `test-design-error-guessing` |
| Exploratory testing | Experience-based. The next test is designed during execution. | No skill |
| Real-life test | A statistically responsible simulation from an operational profile or a load profile. | No skill |

### Boundaries

- **Conditions or paths.** Covering the conditions is the decision table. A case that runs from the start of the flow to the end, through the decision points, is the elementary comparison test. Do not merge them.
- **Conditions or data values.** A condition of the decision stays in the decision table, including a parameter with more than two values. Pairwise and n-wise testing are the data combination test. Do not use them to shrink a decision table.
- **Decision, semantic, or syntactic.** A functional result decided by conditions is the decision table. Whether input is accepted because of a relationship between data is the semantic test. The value domain of one attribute is the syntactic test. Do not merge semantic and syntactic. A boundary of one attribute stays with the syntactic test.
- **Decision or state.** If the result depends on the current state and an event, it is state transition. `check-state-flow` (open PR #37) starts only when the user asks, model-checks stored state of one resource, and is not for writing ordinary tests. This row is the ordinary tests.
- **One function or the life cycle.** The inside of one function is not the data cycle test. The data cycle test covers CRUD of shared data across functions, and integrity rules about whether that processing is permitted. A rule about whether a value is valid is semantic, not an integrity rule.
- **Use case or a decision inside it.** The use case as a whole is the use case test. A decision that is itself the behavior under test is the decision table.
- **Process or state.** Paths through a business or operating process are the process cycle test. States and events are state transition. The algorithms test named on the overview has no skill here.
- **Exploratory testing** is the experience-based pair TMAP puts next to a coverage technique. It has no skill here. Do not add a charter, a session, or a debrief. **Real-life test** has no skill here. Name it and stop. Do not replace it with error guessing.
- **Error guessing** is not a replacement for a coverage technique. Choose it only when no coverage row fits, or after that row's situations exist, for exceptions that row does not cover. A guess that repeats an owned situation is not a test.

## Check the test design

Run this when the user asks to check the test design, and whenever you review tests or review code. Only report. Do not write a missing test. Do not edit code. Do not ask the user to confirm seams.

Scope is the behaviors the diff adds or changes, or the path the user names. A rename, a comment, or a formatting change that leaves the behavior as it is has nothing to check. A test that only forces a failure is out of this check.

For each changed behavior, report these and then stop:

1. **Test basis.** Quote it, or write `missing`. Do not invent one.
2. **Technique.** Which row fits, and whether the tests use it. Name the owner when two techniques would produce the same situation.
3. **Missing situations.** Build the list with that technique's skill, at the intensity the risk requires. Unknown risk expects average. Name every executable situation that has no test. Exploratory testing and the real-life test have no skill, so do not invent their situations. Error guessing has no specifiable coverage, so do not mark a behavior missing because it has no guessed test.
4. **Intensity.** The harm you can see, the intensity that matches, and the intensity the tests appear to use.
5. **Repeats and empty tests.** Name a test that repeats a situation already covered, and a test that covers no situation or adds no coverage beyond the tests already chosen.

Do not write the extra tests. Do not write the missing tests.

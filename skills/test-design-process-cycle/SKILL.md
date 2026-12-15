---
name: test-design-process-cycle
description: Use when you write or review tests in source code and the test basis is a structured business or operating process of paths and decision points. Coverage at light intensity is test depth level 1, at average is test depth level 2, and at thorough is test depth level 3. It does not cover the conditions of one decision (decision table test) or states and events (state transition test). Not for reading, explaining or planning code, or for CI and ops work (a pipeline, a build, a deployment, infrastructure, a ticket, repo admin, a status check, or a script that does that work).
---

The process cycle test is a structure test of suitability: the paths through a procedure, not the design of one decision. The predicted result is that the case can be carried out. The page does not ask for a separate predicted business value. Reaching the action the path names is the check. Do not add a result the path does not name.

The conditions of one decision are the decision table test. States and events are state transition testing. The algorithms test on the overview has no skill here. Thorough for this skill is test depth level 3, which is the process cycle cell of that overview row.

`test-design` chooses this technique, the seams, and the intensity. When the risk is unknown, the intensity is average. Hand the list back to `test-design`.

## Rules

1. One test situation gets one test. A start-to-end case may own several path combinations. That is one test. Do not add another test that covers the same combination.
2. Do not add a test that covers no test situation, and do not add a test that adds no coverage beyond tests already chosen.
3. When two techniques would produce the same situation, keep one test and name the technique that owns it.
4. Intensity limits the set. Do not expand thorough coverage into duplicate cases. A higher test depth level includes the lower one, so the set is the chosen level only. Do not also keep the shorter paths as extra tests.
5. When `test-design` is checking the test design, report a test that repeats a situation and a test that covers nothing. Do not write an extra test.
6. The diagram used for the test has a start, an end, decision points, and paths. Strip detail that is not one of those. If the basis has no diagram, derive only the decision points and paths the basis actually states.
7. A case that cannot be carried out is not a test. The page's predicted result is executability.

## Coverage

Test depth level N means every combination of N consecutive paths is covered.

| Intensity | Test depth |
| --- | --- |
| Light | Level 1. Each path once. The overview pairs this with statement coverage. |
| Average | Level 2. At each decision point, every incoming path combined with every outgoing path. This is the page's basic technique. |
| Thorough | Level 3. Extend each level 2 combination by every possible next path. An end path that has no next path is already covered. Do not go to level 4 unless the user asks. |

Number the paths. Name the decision points. A level 2 situation is a pair such as "incoming 1, outgoing 2". A level 3 situation is that pair plus the next path.

## Workflow

1. **Identify test situations.** Draw or reduce the diagram. Derive the combinations for the chosen depth. Done when every combination at that depth is listed once.
2. **Create logical test cases.** Each case runs from start to end. Cover every combination in exactly one case. Then write the consecutive actions, and who performs them, so that walking the actions hits the combinations that case owns. The page says the tester may choose any route that covers the list. Done when a cross-check shows each combination once.
3. **Create physical test cases.** Concrete data for the actions of the one case `test-design` is slicing. The predicted result is that those actions can be carried out, including the action the path names. Done when that case is concrete.
4. **Establish the starting point.** The page does not give a separate step. Inside the physical example it requires the records the path reads, the user ids and roles of the people who act, and the forms that exist outside the system. Several roles may be played by one tester with several ids. Done when that starting point is named.

`test-design` slices one start-to-end case at a time. Do not write the other cases' tests first.

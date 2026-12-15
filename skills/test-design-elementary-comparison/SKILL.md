---
name: test-design-elementary-comparison
description: Use when you write or review tests in source code and the test basis is pseudo-code, or a similar spec, that works out decision points and functional paths, and a test case runs from the start of the flow to the end. Coverage at thorough intensity is multiple condition coverage, at average is modified condition/decision coverage, and at light is condition/decision coverage. It does not cover conditions without that path (decision table test) or combinations of data values (data combination test). Not for reading, explaining or planning code, or for CI and ops work (a pipeline, a build, a deployment, infrastructure, a ticket, repo admin, a status check, or a script that does that work).
---

The elementary comparison test covers detail functionality whose spec works out decision points and the paths between them. A test case runs from the start of the flow to the end. Covering the conditions without that path is the decision table test. Do not merge the two.

`test-design` chooses this technique, the seams, and the intensity. When the risk is unknown, the intensity is average. Hand the list back to `test-design`.

## Rules

1. One test situation gets one test. A start-to-end case may own several situations, one at each decision point it passes. That is one test. Do not add another test that covers the same situation.
2. Do not add a test that covers no test situation, and do not add a test that adds no coverage beyond tests already chosen.
3. When two techniques would produce the same situation, keep one test and name the technique that owns it.
4. Intensity limits the set. Do not expand thorough coverage into duplicate cases. Light and average use the reduced coverage in Coverage. A higher coverage replaces the lighter rows. Do not keep both.
5. When `test-design` is checking the test design, report a test that repeats a situation and a test that covers nothing. Do not write an extra test.
6. If the basis is not yet pseudo-code, or a spec with the same shape, rewrite it into that shape before deriving situations. Do not invent a decision the basis does not contain.
7. A combination that cannot exist is not a situation. Two situations that demand opposite values of the same data do not go in the same test case. Put the conflicting situation in another case.
8. The predicted result comes from the test basis, not from running the code.

## Coverage

Label the decision points D1, D2, and so on. Number the situations of a decision point D1-1, D1-2, and so on.

| Intensity | Coverage at each decision point |
| --- | --- |
| Light | Condition/decision coverage |
| Average | Modified condition/decision coverage |
| Thorough | Multiple condition coverage |

- **Condition/decision coverage.** Each condition is true at least once and false at least once, and the decision outcome is true at least once and false at least once.
- **Modified condition/decision coverage.** For each condition, two rows in which flipping only that condition flips the decision. The other conditions stay at the values that let this condition decide. This is the page's normal coverage, and it is average.
- **Multiple condition coverage.** Every combination of the conditions at that decision point, except a combination that cannot exist. The page uses this when the quality risk is very high. It is thorough.

The overview's condition row matches this table: light is condition/decision coverage, average is modified condition/decision coverage, thorough is multiple condition coverage.

## Workflow

1. **Identify test situations.** Put the spec into decision points. For each decision point, derive the rows for the chosen coverage. Done when every decision point has its rows, and impossible rows are gone.
2. **Create logical test cases.** Each case starts at the beginning of the flow and ends at the end. At each decision point it passes, it takes one situation. Each situation is in exactly one case. Done when every situation has one case and no case contains mutually exclusive values.
3. **Create physical test cases.** Give every parameter a concrete value and every case a predicted result from the basis. Done when the one case `test-design` is slicing has those values.
4. **Establish the starting point.** Name the data that must already exist before the first action, such as reference data the calculation reads. The page gives no further rule. Done when that data is named, or when the case brings all of its data with it.

Do not write every physical case before the first test. `test-design` slices one logical case at a time.

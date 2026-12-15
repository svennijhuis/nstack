---
name: test-design-decision-table
description: Use when you write or review tests in source code and the test basis contains conditions (a decision table, pseudo-code, a process description, or another functional description in which conditions occur), to cover those conditions rather than a path. Coverage at thorough intensity is multiple condition coverage, at average is condition/decision coverage, and at light is condition coverage or decision coverage. Boundary value analysis tests one boundary in more depth. It does not cover a path from start to end (elementary comparison test) or combinations of data values (data combination test). Not for reading, explaining or planning code, or for CI and ops work (a pipeline, a build, a deployment, infrastructure, a ticket, repo admin, a status check, or a script that does that work).
---

The decision table test covers detail functionality. The aim is coverage of the conditions, not a path from the start of a flow to the end. That path is the elementary comparison test. Combining equivalence classes of data items is the data combination test.

`test-design` chooses this technique, the seams, and the intensity. When the risk is unknown, the intensity is average. Hand the situation list back to `test-design`. It sends each executable situation through the tdd skill it names, one at a time.

## Rules

1. One test situation gets one test. Do not add another test that covers the same situation.
2. Do not add a test that covers no test situation, and do not add a test that adds no coverage beyond tests already chosen.
3. When two techniques would produce the same situation, keep one test and name the technique that owns it.
4. Intensity limits the set. Do not expand thorough coverage into duplicate cases. Light and average use the reduced coverage in Coverage. A `Not possible` column is not a test.
5. When `test-design` is checking the test design, report a test that repeats a situation and a test that covers nothing. Do not write an extra test.
6. A condition is singular and formulated positively. Split AND and OR into their own conditions. More than five conditions: split the grid so each table stays readable. The chosen coverage still applies to the whole set. Under multiple condition coverage the combinations are the product of the split tables. Under a lighter coverage, do not cross-join the tables into every combination.
7. A parameter with more than two values is either split into true or false conditions, or given one column per value with the other condition rows unchanged.
8. If a situation seems to need an extra condition, check first whether a condition you already have, set to false, already creates it.

## Coverage

| Mark | Meaning |
| --- | --- |
| `1` | The condition is true |
| `0` | The condition is false |
| `~` | Don't care. Allowed only in a lighter table, where that value does not matter |
| `X` | That result occurs. An empty result cell means it does not. A column may have several results |
| `Not possible` | The values cannot occur together. Keep the column. No physical case and no test |

| Intensity | Coverage |
| --- | --- |
| Light | Condition coverage, or decision coverage |
| Average | Condition/decision coverage |
| Thorough | Multiple condition coverage |

- **Condition coverage.** Each condition is true at least once and false at least once.
- **Decision coverage.** Each outcome of the decision occurs at least once.
- **Condition/decision coverage.** Both of the above, and each result at least once.
- **Multiple condition coverage.** Every combination of `0` and `1`. With n conditions that is 2^n columns, including columns you will mark `Not possible`. No `~`. This includes the lighter types, so do not add the lighter columns beside it.

The overview assigns light on the condition row to the elementary comparison test. Use the light row here only when `test-design` has still chosen the decision table. The overview's thorough cell for this technique is multiple condition coverage.

Average, the default when the risk is unknown, is the smallest set of columns in which each condition is `0` and `1` at least once and each result occurs at least once.

Boundary value analysis is an extra step inside this technique, not a separate skill. For an ordered boundary, the values are the boundary and the nearest value on each side that falls in the other class. An integer condition "at least 100" uses 99, 100, and 101. Put those values into columns the coverage already asks for, so the number of situations stays the same. Add one column per boundary value only when you need more depth on that condition than the chosen coverage gives. Do not add those columns and also keep a second test of the same class.

## Workflow

1. **Identify test situations.** Find the conditions and the results. Fill one column per situation for the chosen coverage. Done when the table is written.
2. **Create logical test cases.** Each column is one logical test case. Mark a column whose conditions exclude each other `Not possible`, and keep it. Done when every column is executable or `Not possible`.
3. **Create physical test cases.** For the one executable column `test-design` is slicing, replace `0` and `1` with concrete data and `X` with the predicted result from the test basis. A data attribute that sits in several conditions is written once. Write out a value the basis only implies. Done when that column has data and a predicted result.
4. **Establish the starting point.** State the records and the system state that must already exist so this case can run. The page gives no further rule. Done when that state is named, or when nothing is required.

Do not make every column physical before the first test. `test-design` takes the list from steps 1 and 2, then steps 3 and 4 for one executable column, then one failing test, then the code that makes it pass.

---
name: test-design-semantic
description: Use when you write or review tests in source code and the test basis is a rule that input or output is valid because of a relationship between data, or a business rule about acceptance. Coverage at thorough intensity is multiple condition coverage, at average is modified condition/decision coverage, and at light is condition/decision coverage. Boundary value analysis sets the physical values on a boundary. It does not cover the value domain of one attribute (syntactic test) or a functional decision that is not a validity rule (decision table test). Not for reading, explaining or planning code, or for CI and ops work (a pipeline, a build, a deployment, infrastructure, a ticket, repo admin, a status check, or a script that does that work).
---

The semantic test is a validation test. It checks that data is accepted or rejected because of a relationship: between fields, between screens, or between input and data already stored. A business rule about that acceptance is in scope. Whether one attribute's own shape is legal is the syntactic test. A functional result that is not a validity decision is the decision table test. Do not merge semantic and syntactic. They are often run together, and they stay two techniques.

An integrity rule about whether a function may run at all is the data cycle test, not this one.

`test-design` chooses this technique, the seams, and the intensity. When the risk is unknown, the intensity is average. Hand the list back to `test-design`.

## Rules

1. One test situation gets one test. The page says each situation generally leads to one test case. Do not add another test that covers the same situation.
2. Do not add a test that covers no test situation, and do not add a test that adds no coverage beyond tests already chosen.
3. When two techniques would produce the same situation, keep one test and name the technique that owns it.
4. Intensity limits the set. Do not expand thorough coverage into duplicate cases. Light and average use the reduced coverage in Coverage. A higher coverage replaces the lighter rows.
5. When `test-design` is checking the test design, report a test that repeats a situation and a test that covers nothing. Do not write an extra test.
6. Each rule is its own decision. Do not chain rules into one start-to-end path. That assembly is the elementary comparison test.
7. A sentence of the form "when A, then B must also hold" is an implication. Rewrite it as (not A) or B before you apply the coverage. Then use only AND, OR, and NOT.
8. The predicted result is valid processing, or the error the basis names. It comes from the basis, not from running the code.

## Coverage

The page's default is modified condition/decision coverage. Light and thorough are the variants it names.

| Intensity | Coverage of one rule |
| --- | --- |
| Light | Condition/decision coverage |
| Average | Modified condition/decision coverage |
| Thorough | Multiple condition coverage |

- **Condition/decision coverage.** Each condition is true at least once and false at least once, and the rule's outcome is valid at least once and invalid at least once.
- **Modified condition/decision coverage.** For each condition, two rows in which flipping only that condition flips the outcome.
- **Multiple condition coverage.** Every combination, except one that cannot exist.

A single condition has two situations: valid input, and invalid input. Do not apply a compound table to it.

Boundary value analysis is an extra step inside this technique, on the physical values of a condition that has a boundary. Put the boundary and one value on each side into cases the coverage already requires. Add a case only for a boundary value that no case holds yet. Do not add a second value in the same class.

## Workflow

1. **Identify test situations.** Write each rule as valid outcome and invalid outcome. Rewrite implications (rule 7). Derive the rows for the chosen coverage. Done when every rule has its rows.
2. **Create logical test cases.** The page says the situations are the logical cases. One row, one case. Done when each row has one case.
3. **Create physical test cases.** Concrete values, with boundary value analysis where a condition has a boundary. The predicted result is the acceptance or the error. Done for the one case `test-design` is slicing.
4. **Establish the starting point.** The page says no remarks. When the rule compares input with stored data, that stored data is the starting point. Done when it is named, or when the rule uses only the input.

`test-design` slices one case at a time.

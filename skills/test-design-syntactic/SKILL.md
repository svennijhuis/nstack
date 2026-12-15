---
name: test-design-syntactic
description: Use when you write or review tests in source code and the test basis is the value domain of an attribute (type, length, format, range, mandatory, or default) or the layout of a screen or a report. Coverage is a checklist. Light keeps the high-priority checks, average adds the medium ones, and thorough adds the low ones. The page gives priorities, not the three intensity names. Boundary value analysis tests the ends of a range. It does not cover a relationship between data (semantic test). Not for reading, explaining or planning code, or for CI and ops work (a pipeline, a build, a deployment, infrastructure, a ticket, repo admin, a status check, or a script that does that work).
---

The syntactic test is a validation test. It checks the value domain of an attribute, and the layout of a screen or a report. Input that falls outside the domain is rejected in a controlled way. A relationship between data is the semantic test. Do not merge the two.

`test-design` chooses this technique, the seams, and the intensity. When the risk is unknown, the intensity is average. Hand the list back to `test-design`.

## Rules

1. One test situation gets one test. One check on one attribute is one situation. Do not add another test that covers the same check.
2. Do not add a test that covers no test situation, and do not add a test that adds no coverage beyond tests already chosen. A check that does not apply to that attribute is not a situation.
3. When two techniques would produce the same situation, keep one test and name the technique that owns it.
4. Intensity limits the set. Do not expand thorough coverage into duplicate cases. Light and average use the reduced priority set in Coverage.
5. When `test-design` is checking the test design, report a test that repeats a situation and a test that covers nothing. Do not write an extra test.
6. The concrete limit (the real length, the real format, the real range) comes from the data dictionary or the functional spec. The checklist says which kind of check runs. Do not copy those limits into a second spec and a test. The test holds the concrete value.
7. If the value 0 is already the minimum, the empty value, or an outside value in another check, it is that one test. The page's tip to try 0 does not add a second test.

## Coverage

The page does not name light, average, or thorough. It tells you to sort attributes and checks by priority and to do the high ones first, then decide whether to continue. This skill uses that mechanism.

| Intensity | Checks |
| --- | --- |
| Light | High priority only |
| Average | High and medium |
| Thorough | High, medium, and low |

Default when the risk is unknown: average.

Attribute checks:

- Data type.
- Field length.
- Input, output, or both. Output cannot be edited. Input/output shows a value and allows a change.
- Default, when the attribute is left empty, and shown when the field is input/output.
- Mandatory or not.
- Selection: one of several, or many. Include the attempt to break that rule.
- Domain: an enumeration, or a range. On a range, test the boundaries. The page's example of a half-open range is the low end included and the high end excluded, or the reverse, as the basis states it.
- Format, including special characters the basis forbids.

Layout checks, when the basis states a layout: the name, date, or version in a header or footer; the attribute's name, position, and presentation; the same checks on other controls when the basis requires them.

Mark a check that does not apply so it is not tested. High, medium, and low come from the harm if that check fails. A missing priority is medium.

Boundary value analysis is this list's range row, not a separate skill. The ends of the range are the situations. Values outside, empty, and zero are separate checks only when they are not already those ends.

## Workflow

1. **Identify test situations.** List the attributes and screens, and the checks that apply, at the chosen priority. Each applicable cell is one situation. Done when that list is written and the skipped cells are marked.
2. **Create logical test cases.** The page says the situations are the logical cases. One cell, one case. Done when each cell has one case.
3. **Create physical test cases.** The page says a physical case is optional and is useful for an inexperienced tester. Here the one test is that case: the concrete invalid or valid value, and the rejection or the acceptance the basis names. Do not write a second document. Done for the one cell `test-design` is slicing.
4. **Establish the starting point.** The page says there are normally no special requirements. For the syntax of an output such as a report, name the data that produces it, so the report does not depend on a long setup. Done when that data is named, or when the check is an input on an empty field.

`test-design` slices one cell at a time.

---
name: test-techniques-syntactic
description: Syntactic test steps. Read this file only after test-design chooses the syntactic test. Not a command. Not for reading, explaining or planning code, or for CI and ops work.
---

`test-design` reads this file when the basis is the value domain of an attribute, or the layout of a screen or a report. A value outside the domain is rejected.

Checklist and boundary value analysis are defined in `test-design`. The page does not name light, average, or thorough. Light keeps high. Average keeps high and medium. Thorough keeps high, medium, and low.

## Rules

1. One applicable check on one attribute is one situation. A check that does not apply is not a situation.
2. The concrete limit comes from the data dictionary or the functional spec. The test holds that value.
3. Rank every applicable check before you apply intensity. High means severe harm if the check fails. Low means little harm. Every other applicable check is medium. When none is high, light keeps the highest rank you assigned.
4. Try the value 0 only when 0 is not already the minimum, the empty value, or an outside value of another check on that attribute.
5. On a range, the situations are the ends of the range as the basis includes or excludes them. Apply boundary value analysis from `test-design`. A value outside the range, an empty value, and zero are separate checks only when they are not already those ends.

Attribute checks: data type, field length, input or output or both, default, mandatory or not, selection (one or many), domain (enumeration or range), format including forbidden characters.

Layout checks, only when the basis states a layout: name, date, or version in a header or footer; the attribute's name, position, and presentation; the same for other controls the basis names.

Output cannot be edited. Input and output shows a value and allows a change. Show the default when that field is input and output.

## Steps

1. **Identify test situations.** List the attributes and screens. Rank the checks (rule 3). Keep the ranks for the intensity. Each kept cell is one situation. Mark the skipped cells. Done when that list is written.
2. **Create logical test cases.** Each kept cell is one logical case. Done when each kept cell has a case.
3. **Create physical test cases.** For one cell, write the concrete value and the rejection or acceptance the basis names. Done when that cell has those values.
4. **Establish the starting point.** An input check needs nothing stored. For the syntax of an output, name the data that produces it. Done when that data is named, or when the check is an input.

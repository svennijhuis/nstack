---
name: test-techniques-decision-table
description: Decision table steps. Read this file only after test-design chooses the decision table. Not a command. Not for reading, explaining or planning code, or for CI and ops work.
---

`test-design` reads this file when the basis contains conditions and the test covers those conditions.

Coverage names are in `test-design`. Light uses condition coverage or decision coverage, one of the two. Average uses condition/decision coverage, and each result at least once. Thorough uses multiple condition coverage.

## Rules

1. A condition is singular and written in the positive. Split AND and OR into separate conditions.
2. Keep at most five conditions in one table. Split a larger set into smaller tables. Thorough coverage is still the product of those tables. Light and average do not cross-join the tables into every combination.
3. A parameter with more than two values is split into true or false conditions, or given one column per value with the other condition rows left unchanged.
4. Add a condition only when no condition you already have, set to false, already creates the situation.
5. Marks: `1` true, `0` false, `~` value does not matter (lighter tables only), `X` the result occurs, empty the result does not. A column may have several results.
6. A `Not possible` column stays in the table. It has no physical case and no test.
7. For an ordered boundary, apply boundary value analysis from `test-design`. Put those values into columns the coverage already has. Add a column only when no column holds that value.

## Steps

1. **Identify test situations.** Find the conditions. Find the results. Fill one column per situation for the chosen coverage. Done when the table exists.
2. **Create logical test cases.** Each column is one logical test case. Mark a column whose values cannot occur together `Not possible`, and keep the column. Done when every column is executable or `Not possible`.
3. **Create physical test cases.** For one executable column, replace `0` and `1` with concrete data and `X` with the predicted result from the test basis. Write a data attribute once, even if it sits in several conditions. Write a value the basis only implies. Done when that column has data and a predicted result.
4. **Establish the starting point.** Name the records and the state that must already exist. The page gives no further rule. Done when that state is named, or when the case needs nothing stored.

---
name: test-techniques-elementary-comparison
description: Elementary comparison steps. Read this file only after test-design chooses elementary comparison. Not a command. Not for reading, explaining or planning code, or for CI and ops work.
---

`test-design` reads this file when the basis works out decision points and paths, and a case must run from the start of the flow to the end.

Coverage names are in `test-design`. Light uses condition/decision coverage. Average uses modified condition/decision coverage. Thorough uses multiple condition coverage. Use one of those. Do not also keep a lighter set.

## Rules

1. Number the decision points D1, D2, and so on. Number each point's situations D1-1, D1-2, and so on.
2. If the basis is not yet in that shape, rewrite it into decision points and paths. Do not add a decision the basis does not contain.
3. A combination of values that cannot exist is not a situation.
4. One case runs from the start of the flow to the end. It takes one situation at each decision point it passes.
5. Two situations that need opposite values of the same data go in different cases.
6. The predicted result comes from the test basis.

## Steps

1. **Identify test situations.** For each decision point, derive the rows for the chosen coverage. Done when every decision point has its rows and impossible rows are gone.
2. **Create logical test cases.** Build cases by rules 4 and 5 until every situation is in a case. Done when that is true.
3. **Create physical test cases.** For one logical case, give every parameter a concrete value and a predicted result from the basis. Done when that case has those values.
4. **Establish the starting point.** Name the data that must already exist before the first action. The page gives no further rule. Done when that data is named, or when the case brings all of its data with it.

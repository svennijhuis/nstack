---
name: test-techniques-semantic
description: Semantic test steps. Read this file only after test-design chooses the semantic test. Not a command. Not for reading, explaining or planning code, or for CI and ops work.
---

`test-design` reads this file when a rule accepts or rejects input or output because of a relationship between data. The relationship may be between fields, between screens, or between input and stored data. A business rule about that acceptance is in scope.

Coverage names are in `test-design`. Light uses condition/decision coverage. Average uses modified condition/decision coverage. Thorough uses multiple condition coverage. Use one of those. Do not also keep a lighter set.

## Rules

1. Each rule is its own decision. Do not chain rules into one path.
2. Rewrite "when A, then B must also hold" as (not A) or B before you derive rows. After that, use only AND, OR, and NOT.
3. A single condition has two situations: valid input, and invalid input. Do not build a compound table for it.
4. The predicted result is the acceptance, or the error the basis names.
5. When a condition has an ordered boundary, apply boundary value analysis from `test-design` on the physical values. Put those values into cases the coverage already has. Add a case only when no case holds that boundary value.

## Steps

1. **Identify test situations.** Write each rule as a valid outcome and an invalid outcome. Apply rule 2. Derive the rows for the chosen coverage. Done when every rule has its rows.
2. **Create logical test cases.** Each row is one logical case. Done when each row has a case.
3. **Create physical test cases.** For one logical case, choose concrete values. Apply rule 5 when a condition has a boundary. Done when that case has values and a predicted result.
4. **Establish the starting point.** The page gives no rule. When the rule compares input with stored data, that stored data is the starting point. Done when it is named, or when the rule uses only the input.

---
name: test-techniques-data-cycle
description: Data cycle steps. Read this file only after test-design chooses the data cycle test. Not a command. Not for reading, explaining or planning code, or for CI and ops work.
---

`test-design` reads this file when the basis is a CRUD matrix or an integrity rule about shared data across functions. The aim is an integration defect. Use it after each function already has its own tests. The predicted result is the state of the entity after the action, taken from the basis.

Decision coverage and modified condition/decision coverage are defined in `test-design`.

## Rules

1. Build or take a CRUD matrix. Rows are functions. Columns are entities. A cell holds C, R, U, D, or more than one of those letters.
2. A static check: every selected entity has a C, an R, a U, and a D, or you can say why one letter is absent.
3. One life-cycle case starts with C, then the updates, and ends with D. After each C, U, or D, read the entity at least once.
4. The cases together cover every C, R, U, and D in the selected matrix.
5. An integrity rule says whether a process is permitted. It is not a rule about whether a value is valid. For each rule at light or average, derive two situations: the rule is broken (invalid, the error handling) and the rule holds (valid, the process runs). That is decision coverage.
6. The page gives no set smaller than rules 3, 4, and 5. Light uses that set. Do not drop a letter to make a smaller set.
7. Thorough replaces the single read after a change with every function that reads that entity. For a compound integrity rule, use modified condition/decision coverage instead of the two-row pair. Do not keep both. Multiple condition coverage is not used unless `test-design` has set thorough and the user asks for every combination of that rule.
8. The page names a more extended CRUD variant and, apart from rule 7, does not define another one. Do not invent one.
9. A step that only prepares the next action, and does not process the entity under test, is setup.

## Steps

1. **Identify test situations.** Select the entities and the functions. Fill the matrix if it was not delivered. List each letter as a situation. Derive the integrity situations for the intensity. Done when both lists are written.
2. **Create logical test cases.** Write life-cycle cases so each selected entity is created and later deleted, and the cases together cover every situation from step 1. Done when a cross-check shows that.
3. **Create physical test cases.** For one logical case, write how the function is started when that is not obvious, the data entered, the entity state to check, and any extra action a later step needs, such as a date change or a batch. Done when that case is concrete.
4. **Establish the starting point.** Prepare consistent data for every system in the case, a configuration that connects those systems, and the users and access the case needs. Check data that expires again at the start of the run. An existing environment may be used. Done when this starting point is named.

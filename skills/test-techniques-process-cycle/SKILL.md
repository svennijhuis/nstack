---
name: test-techniques-process-cycle
description: Process cycle steps. Read this file only after test-design chooses the process cycle test. Not a command. Not for reading, explaining or planning code, or for CI and ops work.
---

`test-design` reads this file when the basis is a business or operating process of paths and decision points. The check is that the case can be carried out.

Paths are defined in `test-design`. Light is test depth level 1. Average is test depth level 2. Thorough is test depth level 3. Do not go to level 4 unless the user asks. Keep only the chosen level.

## Rules

1. The diagram has a start, an end, decision points, and paths. Remove anything else. If the basis has no diagram, derive only the decision points and paths it states.
2. Number the paths. Name the decision points.
3. The predicted result is that the actions can be carried out, including the action the path names. Do not add a business result the path does not name.
4. Do not add statement-coverage tests. The algorithms test named on the overview is not this file.
5. One case runs from start to end and may include several path combinations.

## Steps

1. **Identify test situations.** Draw or reduce the diagram. Derive the combinations for the chosen depth. A level 2 situation is one pair of an incoming path and an outgoing path. A level 3 situation is that pair plus the next path. An end path that cannot extend stays as it is. Done when every combination at that depth is listed.
2. **Create logical test cases.** Build start-to-end cases until every combination from step 1 is in a case. Write the actions in order, and who performs each action. Done when a cross-check shows every combination covered.
3. **Create physical test cases.** For one logical case, write concrete data for its actions. The predicted result is rule 3. Done when that case is concrete.
4. **Establish the starting point.** The page does not give a separate step. Name the records the path reads, the user ids and roles of the people who act, and the forms that exist outside the system. One tester may use several user ids. Done when that starting point is named.

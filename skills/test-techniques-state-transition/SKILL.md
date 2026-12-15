---
name: test-techniques-state-transition
description: State transition steps. Read this file only after test-design chooses state transition. Not a command. Not check-state-flow. Not for reading, explaining or planning code, or for CI and ops work.
---

`test-design` reads this file when the basis is a state diagram or a state table and the tests are ordinary tests of those transitions.

This is not `check-state-flow`. That skill starts only when the user asks, model-checks stored state of one resource, and is not for writing ordinary tests. Do not start it from here.

The page does not name light, average, or thorough. Use this mapping and no other. Light: 0-switch, valid transitions only. Average: 0-switch, valid and invalid. Thorough: 1-switch valid pairs, plus every invalid transition.

## Rules

1. A state is the one situation the system is in. A transition moves to another state or back to the same state. An event causes it. An action is what the system does then.
2. A diagram shows valid transitions only. A state table shows invalid transitions as a hyphen.
3. n-switch: n is the number of consecutive transitions, minus 1. 0-switch is one transition. 1-switch is a pair of valid transitions. 2-switch is three valid transitions in a row.
4. An invalid transition has no next transition. Do not extend it into a 1-switch or a 2-switch pair.
5. A higher n-switch already includes the shorter valid sequences. Do not also list those shorter valid tests. Keep every invalid transition at average and at thorough.
6. 2-switch replaces the valid 1-switch pairs only when the user says the diagram is complex and the intensity is thorough. Keep the invalid transitions.
7. For this test-first work, one logical case is one situation. Put several situations in one long case only when the user asks for a regression run or an end-to-end run.

Count valid 0-switch situations by counting the transitions. Invalid situations are the empty cells of the state table. Count 1-switch pairs as incoming transitions times outgoing transitions, for each state.

## Steps

1. **Identify test situations.** List the states, the events, and the transitions. Build the list for the intensity above. Done when each situation is one transition or one valid pair, and invalid cells are present only at average and at thorough.
2. **Create logical test cases.** Apply rule 7. A short case names the start state, the event, and the end state. A 1-switch case also names the next event and the state after it. Done when every situation is in a case.
3. **Create physical test cases.** For one logical case, write the actions that reach the start state, the event to trigger, and the state and actions to check. Done when those are concrete.
4. **Establish the starting point.** The start state, and what must be true to be in it, is the starting point. Done when that state can be reached.
5. **Scenarios.** The physical case is the scenario. Done when you have not written a second document for the same case.

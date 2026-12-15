---
name: test-design-state-transition
description: Use when you write or review ordinary tests in source code and the test basis is a state diagram or a state table (states, events, transitions, actions). Coverage is n-switch. Light is 0-switch of valid transitions, average is 0-switch of valid and invalid transitions, and thorough is 1-switch. The page gives those levels and does not itself name light, average, or thorough. It does not cover a decision with no state (decision table test), and it is not check-state-flow. Not for reading, explaining or planning code, or for CI and ops work (a pipeline, a build, a deployment, infrastructure, a ticket, repo admin, a status check, or a script that does that work).
---

State transition testing derives ordinary test cases from states, events, and transitions. A state is one situation of the system. The system is in one state at a time. A transition is a change from one state to another, or back to the same state. An event causes the transition. An action is what the system does then.

This is not `check-state-flow`. That skill is on open PR #37. It starts only when the user asks, model-checks stored state of one resource, and is not for writing ordinary tests. Do not start it from this skill. Do not model-check here.

`test-design` chooses this technique, the seams, and the intensity. When the risk is unknown, the intensity is average. Hand the list back to `test-design`.

## Rules

1. One test situation gets one test. Do not add another test that covers the same situation. When tests are written test-first, use the page's short cases (one situation, one test). A long case that chains situations is only for a regression or end-to-end run the user asked for, and then that one case owns those situations.
2. Do not add a test that covers no test situation, and do not add a test that adds no coverage beyond tests already chosen.
3. When two techniques would produce the same situation, keep one test and name the technique that owns it.
4. Intensity limits the set. Do not expand thorough coverage into duplicate cases. A higher n-switch includes the shorter sequences, so do not also keep the shorter tests.
5. When `test-design` is checking the test design, report a test that repeats a situation and a test that covers nothing. Do not write an extra test.
6. A state diagram shows valid transitions only. A state table also shows invalid ones, as a hyphen. An invalid transition has no next transition, so 1-switch uses valid transitions only.
7. n-switch: n is the number of consecutive transitions, minus 1. 0-switch is each single transition. 1-switch is each pair of consecutive transitions. 2-switch is each three in a row. The page says usually only 0-switch and 1-switch are applied, and sometimes 2-switch, and that higher levels are usually sensible only for a complex diagram.

## Coverage

The page does not name light, average, or thorough. This skill applies the levels it does name, so the intensity from `test-design` limits the set.

| Intensity | Situations |
| --- | --- |
| Light | 0-switch, valid transitions only |
| Average | 0-switch, valid and invalid transitions |
| Thorough | 1-switch, valid pairs. For each state, incoming transitions times outgoing transitions |

2-switch replaces 1-switch only when the user says the diagram is complex and the intensity is thorough. Do not add it on top.

Count of valid 0-switch situations: the number of transitions in the diagram. Invalid ones come from the empty cells of the state table.

## Workflow

1. **Identify test situations.** List the states, the events, and the transitions. Build the situation list for the chosen coverage. Done when each situation is one state change, or one pair of them, and invalid cells are included only at average.
2. **Create logical test cases.** Test-first: one case per situation. The case names the start state, the event, and the end state (and the next event and state, at 1-switch). Done when each situation has one case and no situation has two.
3. **Create physical test cases.** For the one case `test-design` is slicing, write the actions that put the system in the start state, the event to trigger, and the state and actions to check. Done when those are concrete.
4. **Establish the starting point.** The start state, and what must be true to be in it, is the starting point. The page folds this into the physical case. Done when the start state can be reached.
5. **Scenarios.** The page adds this step and says the physical case is usually the scenario. Do not write a second scenario for the same case.

`test-design` slices one logical case at a time. Do not write every physical case first.

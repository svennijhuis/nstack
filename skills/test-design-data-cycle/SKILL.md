---
name: test-design-data-cycle
description: Use when you write or review tests in source code and the test basis is a CRUD matrix or an integrity rule about whether a function may process shared data across functions or systems. Coverage at average is each CRUD action plus decision coverage of each integrity rule. Thorough uses modified condition/decision coverage or multiple condition coverage of a compound integrity rule. The page gives no lighter coverage than that basic set. It does not cover whether a data value is valid (semantic test) or the decisions inside one function (decision table test). Not for reading, explaining or planning code, or for CI and ops work (a pipeline, a build, a deployment, infrastructure, a ticket, repo admin, a status check, or a script that does that work).
---

The data cycle test looks for integration defects: whether functions, subsystems, or systems create, read, update, and delete the same data consistently. It is not a test of the decisions inside one function. Those belong to an earlier technique. It is most useful after that function testing exists. A rule about whether a value is valid is the semantic test. An integrity rule says whether the function is permitted at all (an invoice may be created only when the order is approved).

`test-design` chooses this technique, the seams, and the intensity. When the risk is unknown, the intensity is average. Hand the list back to `test-design`.

## Rules

1. One test situation gets one test. A life-cycle case may own many CRUD situations and both outcomes of an integrity rule. That is one test. Do not add another test that covers the same action or the same outcome.
2. Do not add a test that covers no test situation, and do not add a test that adds no coverage beyond tests already chosen. Do not retest a decision inside one function that another technique already owns.
3. When two techniques would produce the same situation, keep one test and name the technique that owns it.
4. Intensity limits the set. The page gives no lighter coverage than the basic set, so light uses that same basic set. Do not drop a CRUD action to invent a lighter set. Thorough replaces decision coverage of a compound integrity rule with the deeper coverage below. Do not keep both.
5. When `test-design` is checking the test design, report a test that repeats a situation and a test that covers nothing. Do not write an extra test.
6. The basic techniques are CRUD for the life cycle, and decision coverage for the integrity rules. The page also names a more extended variant of CRUD as reinforcement and does not define it. Do not invent that variant.
7. The predicted result is the state of the entity after the action, from the basis, not from running the code.

## Coverage

| Intensity | Set |
| --- | --- |
| Light | The basic set. The page gives nothing smaller. |
| Average | The basic set. Each C, R, U, and D in the selected matrix is a situation. Each integrity rule has two situations: disobeyed (invalid, the error handling) and obeyed (valid, the process runs). |
| Thorough | The basic CRUD set, and, for an integrity rule that is a compound condition, modified condition/decision coverage or multiple condition coverage instead of the single valid and invalid pair. A simple rule stays one valid and one invalid. |

A cohesive subset of entities or functions is allowed when the full matrix is too large. That is a scope cut the page allows, not a second coverage type. Name what you left out.

## Workflow

1. **Identify test situations.** Select the entities and the functions. Fill or take the CRUD matrix. Each C, R, U, and D is a situation. Gather the integrity rules and derive the valid and invalid situations, or the thorough rows when the intensity is thorough. Done when both lists are written.
2. **Create logical test cases.** One or more cases such that each selected entity is created and later deleted, every CRUD situation is in exactly one case, and every integrity situation is in exactly one case. A step that only sets up the next action, and does not itself process the entity, is marked as setup, not as a second situation. Done when a cross-check shows each situation once.
3. **Create physical test cases.** For the one case `test-design` is slicing, add how the function is started when that is not obvious, the data entered, the entity state to check, and any extra action the later steps need (a date change, a batch). Done when that case is concrete.
4. **Establish the starting point.** The page requires a consistent set of databases across the systems involved, a configuration in which those systems are connected, and the users and access the case needs. Data that expires is checked again at the start of the run. An existing environment may be used. Do not build a real-life test. That technique has no skill. Done when this starting point is named.

`test-design` slices one logical case at a time. One entity's life cycle is one slice even though it owns several situations.

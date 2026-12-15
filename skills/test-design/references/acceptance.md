# Acceptance: criteria and use cases at the outer seam

Use this when the basis is a set of acceptance criteria (the `AC-` rows of a tech-design) or a use case: what a user or caller does, and the observable result they get. These tests run at the outermost seam that was agreed (an HTTP endpoint, a command, a public module function). The decisions, states and data inside are tested at inner seams with their own technique.

## Check the basis first

A criterion or use case can be tested only when it states:

- who acts, and from which starting state (precondition);
- what they do (trigger and steps);
- a result that can be observed and can fail ("returns 400 naming the missing field", not "handles errors well");
- for a use case: its alternatives and its exceptions.

When something is missing, the only situation is the purpose of the criterion. Ask for the missing part; do not invent it.

## Situations

| Intensity | Situations |
| --- | --- |
| `light` | one per criterion or use case: its purpose |
| `average` | one per criterion; for a use case, each interaction with its own result, each alternative, each exception |
| `thorough` | the `average` list; each decision, state model or data rule inside it also gets its own technique at its inner seam |

An included use case always runs, so it adds no situation of its own here. An extending use case runs only when its condition holds: that optional path is its own situation.

Rank each situation high, medium or low by harm, and build them in that order. Finishing the list says every criterion was tested once. It does not say every variation inside it was tested.

## Cases

One test per situation. The id is the criterion's id (`AC-001`) or the use case step (`UC-2b`). The test sets up the precondition, performs the trigger through the outer seam, and checks the result the criterion states, as a literal. When a tech-design names a test design technique for the criterion, use that technique for its inner tests.

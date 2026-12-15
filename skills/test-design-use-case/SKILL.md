---
name: test-design-use-case
description: Use when you write or review tests in source code and the test basis is a use case, an interaction between a user and the system that delivers an observable result. Coverage is a checklist of those interactions. Paths, modified condition/decision coverage, and pairwise testing are variations only when the use case text supports them. The page does not name light, average, or thorough. It does not cover a decision that is the behavior under test (decision table test) or a state model (state transition test). Not for reading, explaining or planning code, or for CI and ops work (a pipeline, a build, a deployment, infrastructure, a ticket, repo admin, a status check, or a script that does that work).
---

The use case test covers suitability, effectiveness, and user-friendliness of a use case: one complete piece of functionality, a user and the system, an observable result. A decision that is itself the behavior under test is the decision table test. A state model is state transition testing. Do not replace this checklist with either of those unless that other basis is the thing you are testing.

`test-design` chooses this technique, the seams, and the intensity. When the risk is unknown, the intensity is average. Hand the list back to `test-design`.

## Rules

1. One test situation gets one test. Do not add another test that covers the same situation.
2. Do not add a test that covers no test situation, and do not add a test that adds no coverage beyond tests already chosen.
3. When two techniques would produce the same situation, keep one test and name the technique that owns it.
4. Intensity limits the set. The page does not name light, average, or thorough. Light does not invent steps the use case does not contain. Average is the checklist. Thorough may apply one variation the page names, and that variation replaces the checklist rows it covers. Do not keep both.
5. When `test-design` is checking the test design, report a test that repeats a situation and a test that covers nothing. Do not write an extra test.
6. Before deriving situations, check the use case can carry the test: aim, actors, main steps, alternatives, exceptions, a verifiable result, and preconditions and postconditions that match the case. If the text is too thin for that, one situation for the purpose is the whole list. Ask for the missing steps. Do not invent them.
7. An included use case always runs. An extending use case runs only when its condition holds. One situation for that optional path. Do not also copy it into the base use case.
8. The predicted result is the observable result the use case names.

## Coverage

| Intensity | Set |
| --- | --- |
| Light | One situation: the purpose of the use case. Do not add an exception or a step the text does not need for that purpose. |
| Average | The checklist: each interaction that has its own observable result, each named alternative, and each named exception. |
| Thorough | Average, unless the text itself contains paths, a compound condition, or data pairs. Then one of the page's variations (paths, modified condition/decision coverage, or pairwise) replaces the checklist rows that variation covers. |

The basic technique is the checklist. The variations are optional and depend on the text. Do not apply a variation the text cannot support.

## Workflow

1. **Identify test situations.** From a detailed use case, list the variables that cause a reaction, their domains, and which variables depend on each other. A situation is one relationship, a value from the domain, the starting situation, and the observable result. From a thin use case, stop at rule 6. Done when each situation is on the checklist once.
2. **Create logical test cases.** A detailed situation is the logical case: actor, precondition, trigger, postcondition. A thin situation has no logical case until the basis grows. Keep a trace so each situation is in exactly one case. Done when that trace has no empty executable row and no situation in two cases.
3. **Create physical test cases.** The page says no remarks. The logical case already holds the actor, the precondition, the trigger, and the postcondition. That is the physical case. Do not write a second one. Done when the one case `test-design` is slicing uses concrete values from the basis.
4. **Establish the starting point.** The page gives no rule. The precondition is the starting point. Do not add another. Done when the precondition is stated, or when the use case has none.

`test-design` slices one case at a time.

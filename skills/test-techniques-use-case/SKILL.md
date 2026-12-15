---
name: test-techniques-use-case
description: Use case test steps. Read this file only after test-design chooses the use case test. Not a command. Not for reading, explaining or planning code, or for CI and ops work.
---

`test-design` reads this file when the basis is a use case: one interaction between a user and the system that delivers an observable result.

Checklist is defined in `test-design`. The page does not name light, average, or thorough. Light is one situation, the purpose of the use case. Average is one situation for each interaction with its own observable result, each named alternative, and each named exception. Thorough is the average list, unless the text itself contains paths, a compound condition, or data pairs. Then use one of those variations, and drop the checklist rows that variation covers. Do not use a variation the text does not contain.

## Rules

1. Before you derive situations, the use case must state its aim, its actors, its main steps, its alternatives, its exceptions, a verifiable result, and preconditions and postconditions that match the case. If any of those is missing, the list is the one purpose situation. Ask for the missing part. Do not invent it.
2. An included use case always runs. An extending use case runs only when its condition holds. That optional path is its own situation.
3. The predicted result is the observable result the use case names.

## Steps

1. **Identify test situations.** If rule 1 fails, stop at the purpose situation. Otherwise build the list for the intensity above. Done when that list is written once.
2. **Create logical test cases.** For each situation, write one case: actor, precondition, trigger, postcondition. Use only words the basis states. Done when each situation has a case.
3. **Create physical test cases.** The page gives no separate physical form. For one logical case, replace a general value with a concrete value the basis allows. Done when that case uses concrete values.
4. **Establish the starting point.** The page gives no rule. The precondition is the starting point. Done when the precondition is stated, or when the use case has none.

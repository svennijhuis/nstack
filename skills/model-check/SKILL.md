---
name: model-check
description: Use when you plan or write code that creates, updates, or deletes stored state, changes a status, or runs a flow with retries, timeouts, ordering, or concurrent writes, or when the user asks to model-check a resource. Triages the change, then writes tests for the rules it touches, or models the resource in Java, runs the bundled model checker, and turns each broken path into a regression test.
---

Check one resource at a time: the entity, not the endpoint. Its statuses are the states, and its write endpoints are the steps between them. Finish one resource before you start the next.

**Never weaken a rule to make the check pass.**

## Triage

Always first, and cheap. Read the plan or the diff, and search the code for every other writer of the same resource: endpoints, jobs, queue consumers, caches. The first match decides:

1. Does the change write stored state, or read a resource that other code writes? No: `skip`. This covers pure UI, static data, formatting, copy, and renames.
2. Does it add or change a status, a concurrency path, a retry or timeout, an ordering rule, or a multi-step flow? Or does another writer touch the same fields or status? Yes: `full`. Name the other writer.
3. Otherwise: `partial`.

A test that already exists never lowers the level. It covers one path, not the orderings.

Write the result as one line: `triage: <skip|partial|full> | <resource> | <reason, with the question number>`. On `skip`, that line is the whole output.

## The rules

Check these by default. Add any rule the plan or the domain names.

- No lost update when two writes overlap (version, ETag, or equivalent).
- Retrying the same request is safe.
- No illegal status change.
- A failure halfway leaves no half-written data.
- Permission is checked on every step.
- A read returns no stale or half-written data (cache after update or delete, a soft-deleted row, a read during a multi-step write).

## Partial

No model. Check only the rules the change touches: a new create checks retry, a single-field update checks lost update and permission, a read checks stale data. Write one test per rule beside the resource's existing tests, and run it. A failing test is a finding: report it, and fix it only if the person asks.

## Full

The checker is `scripts/ModelCheck.java` in this skill. It needs only a JDK (17 or newer), no network. Like TLC, it visits every reachable state breadth-first, so each broken path it prints is the shortest one.

1. Make a new scratch folder outside the repo. Write `Model.java` there: a class `Model` that implements `ModelCheck.Spec`. A state is a `record`, so two equal states count as one. Start from `references/example-model.java`.
   - `initialStates()`: the starting states.
   - `nextSteps(state)`: every step possible from this state. Split each write into its separate steps (read, check, write), so the checker can interleave them. Model failures and retries as steps too ("the payment call times out").
   - `rules()`: one named check per rule. If the model has no field for a rule, add the field.
   - `isFinished(state)`: true for a correct end state. Any other state with no step out breaks `NoStuckState`, such as an order left in "paying" forever.
   - `chartLabel(state)`: see Chart below.
   - Two clients and small numbers: enough to break a rule, small enough to finish in seconds. Every method depends only on its arguments.
2. Run it from the scratch folder:

   ```sh
   javac -d classes <skill dir>/scripts/ModelCheck.java Model.java
   java -cp classes ModelCheck --out chart
   ```

   Exit 0: every rule holds. Exit 1: a rule breaks, with its shortest path. Exit 2: it hit the state limit (`--max-states`, default 1,000,000), so a rule marked `UNKNOWN` is not proven: make the model smaller.
3. Replay each shortest path against the real code, in a test or with commands, one step at a time:
   - It reproduces: a real bug. Add a regression test beside the resource's existing tests. Do not commit it unless the person asks.
   - It does not reproduce: the model is wrong. Find the difference with the code, fix the model, and run again. If you cannot show the model matches the code, stop and say so.
4. Run until every broken rule is a real bug or holds.

No JDK: say so once, then do `partial` for every rule instead, and write `not model-checked` in `notes.md`.

If the plan has no code yet, model the plan, skip the replay, and list each broken path as a test to write.

## Chart

The chart is for the person who decides whether the behavior is right. Write it in their words.

- `chartLabel(state)` is what they can see or care about, such as "Paying" or "Saved, email pending". No field names. States with one label share one box. A box marked `may break` holds both states that break a rule and states that do not.
- Label each step as the user sees it happen ("you press pay", "the bank call fails"), not the code. When a step happens only under a condition, end the label with it in brackets: "Bob saves [after Alice saved]". Two steps that end the same get the same label, so they share one arrow.
- Aim for about 20 arrows. Give one label to states that act the same, and drop detail the reader does not need. Keep every state on a bug path, and never merge two states that break different rules: the reader must see which rule breaks where.
- Over 40 labels, the checker draws only the bug paths. The checker goes past a broken state, so the chart shows what happens after a bug.

## Output

Write only to `docs/model-check/<resource>/`. Copy in from the scratch folder only:

- `Model.java`: the model (`full` only).
- `chart.mmd`: the mermaid chart the checker writes (`full` only).
- `notes.md`: the triage line, the rules checked, what the model leaves out, each broken path with `bug`, `model fixed`, or `test planned`, and whether the model matches the code: `matches`, `plan only`, or `differs`.

Leave `classes/` in the scratch folder.

## Hand off

Show `chart.mmd` as a `mermaid` code block. Then one line per broken rule: the rule, the rule as the reader would say it, the path as the checker numbers it, and `bug`, `model fixed`, or `test planned`. Say what the model leaves out. If a PR is open, offer `notes.md` as its body section.

---
name: check-state-flow
description: Use when you plan or write code that creates, updates, or deletes stored state, changes a status, or runs a flow with retries, timeouts, ordering, or concurrent writes, or when the user asks to check a state flow. Triages the change, then writes tests for the rules it touches, or models the resource in Java, runs the bundled model checker, and turns each broken path into a regression test.
---

Check one resource at a time: the entity, not the endpoint. Its statuses are the states, and its write endpoints are the steps between them. Finish one resource before you start the next.

**Never weaken a rule to make the check pass.**

## Triage

Always first, and cheap. Read the plan or the diff, and search the code for every other code path that writes the same resource: endpoints, jobs, queue consumers, caches. The first match decides:

1. Does the change alter what is written to stored state, or how a resource that other code writes is read? No: `skip`. This covers pure UI, static data, formatting, copy, and renames or refactors with no behavior change.
2. Does it add or change a status, a retry or timeout, an ordering rule, or a multi-step flow? Or does it write the same stored fields or status that another code path also writes? A cache copy is question 3, not this one. Yes: `full`. Name that other code path, or say `none`.
3. Otherwise: `partial`. This includes a new read or cache of data that other code writes.

A test that already exists never lowers the level. It covers one path, not the orderings.

Write the result as one line: `triage: <skip|partial|full> | <resource> | <reason, with the question number>`. On `skip`, that line is the whole output.

## The rules

Check these by default. Add any rule the plan or the domain names. A rule you inferred yourself, that neither the plan nor the code states (is cancelling a paid order allowed?), is `assumed`: check it, and list it in `notes.md` for a person to confirm. Never stop to ask. A default rule that cannot apply (no auth in the app, a single atomic write) is `not applicable`, with the reason.

- No lost update: when two writes to the same record overlap, the second does not silently discard the first (version, ETag, or equivalent).
- Retrying the same request is safe.
- No illegal status change.
- A failure halfway leaves no half-written data.
- Permission is checked on every step.
- A read returns no stale or half-written data (cache after update or delete, a soft-deleted row, a read during a multi-step write).

## Partial

No model. After a `partial` triage, check only the rules the change touches. As a fallback from `full`, check every rule in The rules. Examples, not a complete list: a new create checks retry, permission, and half-written data; a single-field update checks lost update and permission; a read checks stale data. Write one test per rule beside the resource's existing tests, and run it. A failing test is a finding: report it, and fix it only if the person asks. Do not commit the tests unless the person asks.

## Full

The checker is `scripts/ModelCheck.java` in this skill. It needs only a JDK (17 or newer), no network. Like TLC, it visits every reachable state breadth-first, so each path it prints is the shortest one.

1. Make a new scratch folder outside the repo. Copy `references/example-model.java` into it as `Model.java`, and change it: a class `Model` that implements `ModelCheck.Spec`. A state is a `record`, so two equal states count as one. Give records `withX` helpers to copy them with one field changed.
   - `initialStates()`: the starting states.
   - `nextSteps(state)`: every step possible from this state. Split a write into its separate steps (read, check, write), so the checker can interleave them. A write that is one atomic statement or transaction (a version-checked `UPDATE`) stays one step. Model failures, timeouts, and retries as steps too ("the bank call times out").
   - `rules()`: one named check per rule. If the model has no field for a rule, add the field. A rule that only makes sense once the flow ends checks `!isFinished(state) || ...`. Give each suspected bug its own narrow rule, so one bug does not hide another.
   - `isFinished(state)`: true when the flow has ended, by a return or an error. Any other state with no step out breaks `NoStuckState`, such as an order left in "paying" forever. A state from which no finished state can be reached breaks `CanAlwaysFinish`, such as a retry loop with no way out. A retry with no limit, where success stays possible, passes `CanAlwaysFinish`: if the code retries without a limit, that is a finding by itself. To check for one, keep a capped attempt counter (`Math.min(attempts + 1, LIMIT + 1)`) and add a rule that it never passes `LIMIT`. Decide whether ending after giving up (retries used up, a reservation still held) is acceptable, and write that in `notes.md`.
   - `chartLabel(state)`: see Chart below.
   - Size: two clients and small numbers, enough to break a rule. A retry limit of N needs N+1 attempts, or the give-up path is never reached: N+1 timeouts for one client on a timeout retry, N+1 clashing writers on a conflict retry. A stale read needs two reads. A counter that grows without bound (a version, an attempt count) makes the model endless: drop it, or cap it. Read each size once into a `static final` field, such as `static final int CLIENTS = Integer.getInteger("clients", 2);`, so a bigger run is `java -Dclients=3 -cp classes ModelCheck --out chart`. Apart from those fields, every method depends only on its arguments.
2. Check that the model covers the code, before you run it. Search the code again, not only the triage; with no code yet, check against the plan. When you have a tool that starts a subagent which can read this checkout, start three in parallel, on the smallest model tier, one per list below, with this prompt: "Read-only. In <repo path>, list every <list item> for the resource `<resource>`. One line each: file:line, then what it does in under 15 words. Return facts only, no opinions, nothing without file:line." A result without file and line does not count. Otherwise, search yourself.
   - every code path that writes the resource (endpoint, job, queue consumer, webhook, admin tool, migration), and the fields and status each one sets;
   - every status value in the code (enum, constants, database check), and every place that sets or compares it;
   - every failure the code handles or can hit while writing (timeout, conflict, an exception it catches, a retry).

   You keep the judgment: each writer maps to at least one step label, each status is a state the model can reach, each failure is a step. A subagent's finding can only add to the model, never remove from it. Anything missing: add it to the model, or list it in `notes.md` under what the model leaves out, with the reason. A missing writer is the most common reason a model passes while the code has a bug.
3. Run it from the scratch folder, with the skill's real path:

   ```sh
   javac -d classes /path/to/check-state-flow/scripts/ModelCheck.java Model.java
   java -cp classes ModelCheck --out chart
   ```

   Exit 0: every rule holds. Exit 1: a rule breaks. Exit 2: it hit the state limit (`--max-states`, default 1,000,000), so a rule marked `UNKNOWN` is not proven: make the model smaller. For each broken rule it prints the shortest path to each place the rule starts breaking, up to 3 (`--paths N`). `--verbose` adds the full state to each line.
4. Replay each path against the real code, one step at a time, in a test or with commands. To force an interleaving, wrap the function that does the read, and run the other client's steps inside the wrapper before it returns.
   - It reproduces: a real bug. Add a regression test beside the resource's existing tests. It fails until the bug is fixed: say so. Do not commit it unless the person asks.
   - It does not reproduce: the model is wrong. Find the difference with the code, fix the model, and run again. If you cannot show the model matches the code, stop and say so.
5. If there is no code yet, only a plan: skip the replay, mark each path `test planned`, and stop. Otherwise run until every path is a real bug or the rule holds.

## Fix and check again

Fix a bug only when the person or the run asks for it. Then check again:

1. Fix the code. Do not change the model to match the fix yet.
2. Run the regression test for that path: it passes now.
3. Update `Model.java` in the scratch folder to match the fixed code, and only where the fix changed it. If the run then hits the state limit, shrink the model too, and say how in `notes.md`. Redo step 2 of Full (coverage) for the files the fix touched.
4. Run the checker again. The rule the path broke holds, or it breaks on a new path: replay that one as in step 4 of Full. If the new path needs another rule's fix, record it under that rule.
5. Copy the updated `Model.java` and `chart.mmd` to `docs/check-state-flow/<resource>/`, and update this run's section of `notes.md` (one section per run, not per round) with each path now `fixed`.

Repeat until every rule holds. In a run with no person, stop after three rounds on the same rule (a round counts for every rule whose broken paths it changes), and leave it `broken` in `notes.md` for a person.

A later run on the same resource starts from the stored `Model.java`: copy it to a new scratch folder, redo the coverage step against the current code, and run.

No JDK: say so once, follow Partial as a fallback from `full`, and write `model: no JDK` in `notes.md`.

## Chart

The chart is for the person who decides whether the behavior is right. Write it in their words.

- `chartLabel(state)` is what they can see or care about, such as "Paying" or "Saved, email pending". No field names. States with one label share one box. `breaks X` means every state in the box breaks rule X; `may break X` means only some do.
- Label each step as the user sees it happen ("you press pay", "the bank call fails"), not the code. When a step happens only under a condition, end the label with it in brackets: "Bob saves [after Alice saved]". Two steps that end the same get the same label, so they share one arrow.
- A step that stays in one box is not drawn. Split the label when the reader must see that step, such as a retry.
- Aim for about 20 arrows; the checker warns above 30. Give one label to states that act the same, and drop detail the reader does not need. Keep every state on a bug path, and never merge two states that break different rules: the reader must see which rule breaks where. When that rule forces more than 30 arrows, accept the warning and say so in `notes.md`.
- Over 40 labels, the checker draws only the bug paths, or no chart when nothing breaks. The checker goes past a broken state, so the chart shows what happens after a bug.

## Output

On `skip`, the triage line is the whole output: write no files. On `partial` and `full`, tests go beside the resource's existing tests, and everything else goes only in `docs/check-state-flow/<resource>/`:

- `Model.java`: the model, copied from the scratch folder (`full` only).
- `chart.mmd`: the chart the checker wrote, copied from the scratch folder (`full` only, when it wrote one).
- `notes.md`, which you write. If it exists from an earlier run, add a new section headed by the date and the triage line, and keep the older sections. Each section, in this order:
  - the triage line
  - `model: matches`, `plan only`, `differs`, `no JDK`, or `not modeled` (`partial`)
  - each rule: `holds`, `broken`, `not applicable`, or `not checked`, with its reason; add `assumed` to a rule you inferred
  - with a model only: the coverage table, one row per writer, status, and handled failure, with file and line and the step or state that models it
  - each path, if any: the rule, its steps as the checker printed them, and `bug`, `model fixed`, `test planned`, or `fixed`
  - with a model only: what it leaves out, and which give-up ends you accepted

Leave `classes/` in the scratch folder.

## Hand off

On `partial`, and on a `full` that fell back to Partial, one line per test: the rule, and pass or fail. On `full`, show `chart.mmd` as a `mermaid` code block, if there is one. Then one line per path: the rule, the rule as the reader would say it, the steps in the reader's words, and `bug`, `model fixed`, `test planned`, or `fixed`. Say what the model leaves out. If a PR is open, offer `notes.md` as its body section.

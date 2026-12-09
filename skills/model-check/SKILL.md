---
name: model-check
description: Use when you plan or write code that creates, updates, or deletes stored state, changes a status, or runs a flow with retries, timeouts, ordering, or concurrent writes, or when the user asks to model-check a resource. Triages the change, then writes tests for the rules it touches, or models the resource in TLA+, runs TLC, and turns each broken path into a regression test.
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

1. Write `SPEC.tla` and `SPEC.cfg` in a new scratch folder outside the repo. Model each write as its separate steps (read, check, write), so TLC can interleave them. Use two clients and small sets: enough to break a rule, small enough to finish in seconds. Each rule is an `INVARIANT` in `SPEC.cfg`. Label states in the words the product uses.
2. Get TLC: `tla2tools.jar` from `https://github.com/tlaplus/tlaplus/releases/download/v1.8.0/tla2tools.jar`, sha256 `28db9aefb82351b746c3d87cfab58a9c82ae704ebcc9ee7544b79e68462d6f1b`. Keep it in `~/.cache/model-check/`. Check the hash before every run.
3. Run it from the scratch folder: `java -jar ~/.cache/model-check/tla2tools.jar -workers auto -deadlock SPEC.tla`. `-deadlock` is there because a finished flow has no next step, which is not a bug.
4. For each broken rule, TLC prints the shortest path that breaks it. Replay that path against the real code, in a test or with commands:
   - It reproduces: a real bug. Add a regression test beside the resource's existing tests. Do not commit it unless the person asks.
   - It does not reproduce: the model is wrong. Find the difference with the code, fix the model, and run TLC again. If you cannot show the model matches the code, stop and say so.
5. Run until TLC finds no broken rule that the model gets wrong.

No Java, or the download fails: say so once, then do `partial` for every rule instead, and write `not model-checked` in `notes.md`.

If the plan has no code yet, model the plan, skip the replay, and list each broken path as a test to write.

## Output

Write only to `docs/model-check/<resource>/`. Copy in from the scratch folder only:

- `SPEC.tla`, `SPEC.cfg`: the model (`full` only).
- `chart.mmd`: a mermaid `stateDiagram-v2` of the statuses and steps, written by you (`full` only).
- `notes.md`: the triage line, the rules checked, what the model leaves out, each broken path with `bug`, `model fixed`, or `test planned`, and whether the model matches the code: `matches`, `plan only`, or `differs`.

Leave TLC's trace files and `states/` folder in the scratch folder. If a PR is open, offer `notes.md` as its body section.

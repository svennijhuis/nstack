---
name: check-state-flow
description: Use only when the user asks to check, recheck, or model-check the state flow of a resource that writes stored state (statuses, retries, timeouts, ordering, concurrent writes), to find race conditions, lost updates, double charges, or stuck states in it, or to check whether a branch, feature, merge, or fix broke a flow checked before. Not while writing or reviewing code, writing ordinary tests, or for UI, navigation, or CI flows, unless the user asks for this check. Models the resource in Java, runs the bundled model checker, replays each broken path as a regression test, and on a later call regenerates from the commits since the last check.
---

Check one resource at a time: the entity, not the endpoint. Its statuses are the states, and its write endpoints are the steps between them. Finish one resource before you start the next.

**Never weaken a rule to make the check pass.**

Calling this skill means the check is needed. Never decide to skip it or check less. Pick the first that fits:

- No JDK (`javac -version` fails): run No JDK, also when an earlier run left a model.
- `docs/check-state-flow/<resource>/Model.java` exists and `notes.md` has a sync commit: run Regenerate. A sync commit with no `Model.java` (from a No JDK run): run Full.
- Otherwise: run Full.

## The rules

Check these by default. Add any rule the plan or the domain names. A rule you inferred yourself, that neither the plan nor the code states (is cancelling a paid order allowed?), is `assumed`: check it, and list it in `notes.md` for a person to confirm. Never stop to ask. A default rule that cannot apply (no auth in the app, a single atomic write) is `not applicable`, with the reason.

- No lost update: when two writes to the same record overlap, the second does not silently discard the first (version, ETag, or equivalent). Model it as a write that overwrites a value its writer did not read, not as a version check, so a writer that stops bumping the version still breaks it.
- Retrying the same request is safe. This includes a create: with no request id or idempotency key, a resent create makes a second record. That is a finding, also when it looks like a design choice; the person decides.
- No illegal status change.
- A failure halfway leaves no half-written data.
- Permission is checked on every step.
- A read returns no stale or half-written data (cache after update or delete, a soft-deleted row, a read during a multi-step write).

## No JDK

Say so once, and check without a model: write one test for every rule in The rules beside the resource's existing tests, and run it. Also write one test per status that is not meant to last, showing some step leads out of it, such as a retry, a cancel, or a timeout. No step out is a stuck state, a finding. To force an interleaving, use the wrapper in step 4 of Full. Write `model: no JDK` in `notes.md`. A failing test is a finding: report it, and fix it only if the person asks. Do not commit the tests unless the person asks.

## Full

The checker is `scripts/ModelCheck.java` in this skill. It needs only a JDK (17 or newer), no network. Like TLC, it visits every reachable state breadth-first, so each path it prints is the shortest one.

1. Make a new scratch folder outside the repo. Copy `references/example-model.java` into it as `Model.java`, and change it: a class `Model` that implements `ModelCheck.Spec`. A state is a `record`, so two equal states count as one. Give records `withX` helpers to copy them with one field changed.
   - `initialStates()`: the starting states.
   - `nextSteps(state)`: every step possible from this state. Split a write into its separate steps (read, check, write), so the checker can interleave them. A write that is one atomic statement or transaction (a version-checked `UPDATE`) stays one step. Model failures, timeouts, and retries as steps too ("the bank call times out").
   - `rules()`: one named check per rule. If the model has no field for a rule, add the field. A rule that only makes sense once the flow ends checks `!isFinished(state) || ...`. Give each suspected bug its own narrow rule, so one bug does not hide another.
   - `isFinished(state)`: true when the resource is in a status meant to last (delivered, cancelled, closed) and no client has work in flight. A job or request that returns does not make the flow finished: a subscription a job leaves in `past_due` with no step out is stuck, not finished. Any other state with no step out breaks `NoStuckState`, such as an order left in "paying" forever. A state from which no finished state can be reached breaks `CanAlwaysFinish`, such as a retry loop with no way out. A retry with no limit, where success stays possible, passes `CanAlwaysFinish`: if the code retries without a limit, that is a finding by itself. To check for one, keep a capped attempt counter (`Math.min(attempts + 1, LIMIT + 1)`) and add a rule that it never passes `LIMIT`. `LIMIT` counts attempts, including the first; write in `notes.md` what the code's limit counts. Decide whether ending after giving up (retries used up, a reservation still held) is acceptable, and write that in `notes.md`.
   - `mustReach()`: optional, one named check per state that must be reachable, such as a new status. The checker prints `REACHED` or `NEVER`; `NEVER` exits 1.
   - `chartLabel(state)`, and optionally `chartGroup(state)`, `chartTitle()`, and `hiddenSteps()`: see Chart below.
   - Size: two clients that can write the same record, and small numbers, enough to break a rule. Two clients that never touch the same record cannot break a lost update. A retry limit of N needs N+1 attempts, or the give-up path is never reached: N+1 timeouts for one client on a timeout retry, N+1 clashing writers on a conflict retry. A stale read needs two reads. A counter that grows without bound (a version, an attempt count) makes the model endless: cap it, or keep it modulo a small number. Never drop a field a rule needs, such as the version for a lost update. When clients do the same thing and only their names differ, store them in a sorted list, not in named fields, so "Alice saved, Bob editing" and "Bob saved, Alice editing" count as one state; this keeps bigger sizes under the state limit. Keep named fields when a rule or a label needs to tell the clients apart. Read each size once into a `static final` field, such as `static final int CLIENTS = Integer.getInteger("clients", 2);`, so a bigger run is `java -Dclients=3 -cp classes ModelCheck --out chart`. Apart from those fields, every method depends only on its arguments.
2. Run the resource's existing tests once, and write down which fail: that is the baseline. Check that the model covers the code, before you run it. Search the code, not only the plan or the diff; with no code yet, check against the plan. When you have a tool that starts a subagent which can read this checkout, start three in parallel, one per list below, with this prompt: "Read-only. In <repo path>, list every <list item> for the resource `<resource>`. One line each: file:line, then what it does in under 15 words. Return facts only, no opinions, nothing without file:line." A result without file and line does not count. Otherwise, search yourself.
   - every code path that writes the resource (endpoint, job, queue consumer, webhook, admin tool, migration), and the fields and status each one sets;
   - every status value in the code (enum, constants, database check), and every place that sets or compares it;
   - every failure the code handles or can hit while writing (timeout, conflict, an exception it catches, a retry).

   You keep the judgment: each writer maps to at least one step label, each status is a state the model can reach, each failure is a step. A subagent's finding can only add to the model, never remove from it. Anything missing: add it to the model, or list it in `notes.md` under what the model leaves out, with the reason. A missing writer is the most common reason a model passes while the code has a bug.
3. Run it from the scratch folder, with the skill's real path:

   ```sh
   javac -d classes /path/to/check-state-flow/scripts/ModelCheck.java Model.java
   java -cp classes ModelCheck --out chart
   ```

   Exit 0: every rule holds. Exit 1: a rule breaks, or a `mustReach()` check prints `NEVER`. Exit 2: a rule is `UNKNOWN`, not proven: it hit the state limit (`--max-states`, default 1,000,000), so make the model smaller; or `isFinished` is never true, so define it, or the flow can never end, which breaks `CanAlwaysFinish`. A run that stops at the state limit still prints `BROKEN` for each rule it saw break: those are real, replay them. A `NEVER` is a finding with no path to replay: add the missing step, or list the state under what the model leaves out. For each broken rule it prints the shortest path to each place the rule starts breaking, up to 3 (`--paths N`); two paths that pass the same boxes and end with the same step count as one. `--verbose` adds the full state to each line. It writes `chart/chart.mmd` and `chart/report.md`: the result and the chart, for a person to read in markdown.
4. Replay each path against the real code, one step at a time, in a test or with commands. To force an interleaving, wrap the function that does the read (or the database connection, when the read is an inline query), and run the other client's steps inside the wrapper before it returns.
   - It reproduces: a real bug. Add a regression test beside the resource's existing tests. It fails until the bug is fixed: say so. Do not commit it unless the person asks.
   - It does not reproduce: the model is wrong. Find the difference with the code, fix the model, and run again. If you cannot show the model matches the code, stop and say so.
5. Show that each rule that holds can fail. A pass on a model that cannot break proves nothing. For each rule in `rules()` that holds (not the built-in `NoStuckState` and `CanAlwaysFinish`), break the model the way the rule guards against: remove the version check, split one atomic write into two steps, drop the permission check. Switch each break on with a size-style field, such as `static final String BREAK = System.getProperty("break", "");`, compile once after you add the switch (the `javac` line of step 3), then run each break with `java -Dbreak=NoLostUpdate -cp classes ModelCheck`. The model itself stays as it was. A break run may use smaller sizes. The rule must break. A rule that does not break: first make the break do exactly what the rule forbids. Only if that still does not break it, the model cannot see the rule: add the field or the step it needs, and run again. Write the break you used for each rule in `notes.md`.
6. When every rule holds at the default sizes, run once more with each size one bigger, such as `-Dclients=3`; some bugs need a third client. A rule that breaks only there is a finding like any other. If it hits the state limit, say so in `notes.md` and keep the default result.
7. If there is no code yet, only a plan: skip the replay, mark each path `test planned`, and stop. Otherwise run until every path is a real bug or the rule holds.
8. Write the output (see Output), with the sync commit: the commit the model now describes, `git rev-parse HEAD`, plus `uncommitted` only when code the model describes differs from it. Files this skill wrote (`docs/check-state-flow/`, the regression tests) do not count.

## Fix and check again

Fix a bug only when the person, or the request that started this run, says to fix it. Fix every rule that matches what they named ("the lost update" means every lost-update rule that breaks), and list the bugs you leave. Otherwise report the bug and do not enter this section. Then check again, small: only what the fix touched.

1. Fix the code. Do not change the model to match the fix yet.
2. Do steps 3 to 7 yourself. When a subagent can read and write both the scratch folder and this checkout, you may hand it steps 3 to 6 instead. Give it the scratch folder, the path to `scripts/ModelCheck.java`, the fixed rules and their paths (one fix can repair more than one rule), the regression test, the files the fix changed, and the text of steps 3 to 6. It returns only the result lines of step 6. You then do only step 7.
3. Run the regression test for that path. It fails: the fix is wrong, go back to step 1; that is a round. It passes: it must have failed before the fix; a test that passes on both proves nothing. If the fix changed a function the tests call, update the tests to call it, never to expect less. A test the changes weakened is restored as part of the fix.
4. Edit `Model.java` in the scratch folder only where the fix changed the code. Check coverage (step 2 of Full) only for the files the fix changed.
5. Run the checker again, without `--verbose`. If it hits the state limit, shrink the model, say how in `notes.md`, and run again. Read only the lines of the rules the fix repaired, and of any rule whose `HOLDS` or `BROKEN` changed, or whose broken-state count or paths changed.
6. For each rule that now holds, do step 5 of Full once (it can fail). Report one line per changed rule or path: the rule, `holds` or `broken`, and a new path's steps if it breaks on one. Replay a new path as in step 4 of Full. If it needs another rule's fix, record it under that rule.
7. Copy `Model.java` and `report.md` to `docs/check-state-flow/<resource>/`. Copy `chart.mmd` only when it changed. Move the sync commit to the code with the fix: `git rev-parse HEAD`, plus `uncommitted` when the fix is not committed. In the section of `notes.md` of the run that found the bug (one per run, not per round), change only the lines of those rules and paths. Mark a path `fixed` only when its regression test passes; a new broken path stays `bug`. Do not rewrite the rest. In the hand off, show the chart again only when it changed.

Repeat until every rule holds. Each pass through steps 1 to 7, or back from step 3 to step 1, is a round for every rule you are fixing that is still broken, whether or not its paths changed. Rules you are not fixing do not count rounds. In a run with no person, stop after three rounds on the same rule, and leave it `broken` in `notes.md` for a person.

## Regenerate

A later call on a resource that has a sync commit in `notes.md`. With several sections, the newest one's sync commit counts. The code may have changed without a check, such as a feature branch on top of `main`. Read only what changed, not the whole code again. Regenerate checks two things: new behavior works, and nothing that held before breaks.

1. Copy the stored `Model.java` to a new scratch folder, and run the regenerate command from `notes.md` as it is. Write down each rule's result. A pass here only says the old model still holds, not that the code is right.
2. Read every change since the sync commit to the files in the coverage table: `git log` and `git diff <sync commit>..HEAD -- <files>`. Then search only the files `git diff --stat <sync commit>..HEAD` lists, plus uncommitted changes, leaving out files this skill wrote (`docs/check-state-flow/`, its regression tests). When you have a tool that starts a subagent which can read this checkout, start four in parallel, limited to those files. Three get the prompt of step 2 of Full, one per list (new or changed writers, statuses, failures, including code that moved: a covered function renamed, split, or moved). The fourth gets: "Read-only. In <repo path>, limited to <files>, list every resource other than `<resource>` that a changed file writes. One line each: file:line, the resource, and the write in under 15 words. Return facts only, nothing without file:line." Otherwise, search yourself. A subagent's finding can only add to the model, never remove from it. Another resource that a changed file writes and that has no `notes.md`: run Full on it after this one, and say so. A table the model already holds as a field of this resource (a row written in the same flow) is not another resource. A table with no status (insert only) still gets the default rules that apply: retry, permission, half-written data. Sort each change into each kind that fits; one change can be two kinds:
   - **No effect.** It changes nothing the model describes: formatting, a path the model does not cover. Check against `Model.java`, not against the commit message.
   - **The model no longer matches.** One atomic step is now two, a branch was added or removed, a check moved, a new writer, a new status. The model must change.
   - **The rule changed on purpose.** The change alters what the code promises, and the change itself says so: a test, the commit message, a doc or docstring. A changed limit, status, or allowed step that a rule names is a change of that rule. Cite it. Only then may a rule change: write the old and new wording in `notes.md`.
   - **The rule may be broken.** The code changed and nothing says the promise changed. A break that follows is a bug.
3. Only No effect: run the resource's existing tests and the regression tests from earlier runs. Step 1 already ran the model. When every rule and test gives the same result as at the sync commit, the outcome is `in sync`: add a short section to `notes.md` with the date, the new sync commit, `in sync`, and the commits you read, then stop. A different result means a change was sorted wrong: sort it again, and go on with step 4.
4. Otherwise update `Model.java` from the code, before you rerun, and never shaped by what makes the check pass. A path that does not replay still means the model is wrong (step 4 of Full): fix the model to match the code, also when that makes a rule hold. New behavior gets new rules: for each new status, writer, or promise, add the rule it must keep, from the tests, the commit message, the ticket, or the plan, and cite where it comes from. With no source, it is `assumed`. A rule the earlier run missed, that the change shows is needed, is added the same way. Each new status must be a state the model reaches: add it to `mustReach()`; `NEVER` is a finding. To fix it, add the missing writer when a ticket, plan, or test names it; otherwise ask the person, and remove the status only when they say so. A default rule that was `not applicable` at the sync commit and applies now (a new multi-step write) is a new rule. Run the checker. Replay each new or changed path as in step 4 of Full. Do step 5 of Full for each new rule that holds, and for each rule that holds whose part of the model changed.
5. Give each rule one outcome: `in sync`, `updated` (a field this rule reads, or a step that sets one, changed, and the rule holds; a rule whose part did not change stays `in sync`), `new` (a rule for new behavior, and it holds), `regression` (it held at the sync commit and the code now breaks it: name the commit that broke it), `bug` (it broke at the sync commit already, or a new rule breaks), `changed` (changed on purpose, with the evidence), or `blocked` (with why). A rule that breaks is `regression` or `bug`, never `updated`. Then run the resource's existing tests and the regression tests from earlier runs: one that passed at the sync commit and fails now is a `regression` too. A test the changes weakened (a check removed, an expectation lowered): run its version from the sync commit against the current code; if that fails, it is a `regression`, and say the test was weakened. Compare rules at the sizes the sync commit used; when you raise a size, replay a new path on the sync commit (`git worktree add`) before you call it a `regression`. A rule that passed in step 1 and breaks after the update: say the old pass was on a stale model.
6. Write the output, and move the sync commit, except for a `blocked` rule: say so. When the person asks you to commit, commit model updates apart from any code fix. In the hand off, give a table: rule, result at the sync commit, result now, outcome.

## Chart

The chart is for the person who decides whether the behavior is right. Write it in their words.

- `chartLabel(state)` is what they can see or care about, such as "Paying" or "Saved, email pending". No field names. States with one label share one box. `breaks X` means every state in the box breaks rule X; `may break X` means only some do.
- Label each step as the user sees it happen ("you press pay", "the bank call fails"), not the code. When a step happens only under a condition, end the label with it in brackets: "Bob saves [after Alice saved]". When a value no box shows decides where a step goes, name the result in the label: "the roster read fails". Two steps that end the same get the same label, so they share one arrow.
- A step that stays in one box is not drawn. Split the label when the reader must see that step, such as a retry.
- Aim for about 20 arrows; the checker warns above 30. Give one label to states that act the same, and drop detail the reader does not need. Prefer a merge that keeps a box red: a merge that turns `breaks` into `may break` hides where the rule breaks. Keep every state on a bug path, and never merge two states that break different rules: the reader must see which rule breaks where. This wins over the arrow aim: with many rules, accept more arrows and say so in `notes.md`.
- `chartGroup(state)` names a phase, such as "Paying" or "Shipping"; each box gets its phase's color, and a box whose states are in different phases gets none. `chartTitle()` puts a title on top. `report.md` names the colors.
- `hiddenSteps()` lists step labels the chart does not draw, such as a reset every state has, or a step whose arrow repeats what others show. The checker still explores them. It warns when hiding leaves a box with no arrow from the start, or with no arrow out while the model has a step out: show a step there. Never hide a step on a bug path.
- Over 40 labels, the checker draws only the bug paths, or no chart when nothing breaks. The checker goes past a broken state, so the chart shows what happens after a bug.

## Output

Tests go beside the resource's existing tests, and everything else goes only in `docs/check-state-flow/<resource>/`:

- `Model.java`: the model, copied from the scratch folder (not with No JDK).
- `chart.mmd`: the chart the checker wrote, copied from the scratch folder (when it wrote one).
- `report.md`: the result and the chart, as the checker wrote them, for a person to read. Red boxes break a rule, orange boxes may, a blue border is a bug path.
- `notes.md`, which you write. If it exists from an earlier run, add a new section headed by the date, the resource, the kind of run (Full, Regenerate, No JDK), and the short sync commit, and keep the older sections. Write it when the run ends. Each section, in this order:
  - `sync: <commit>` and the files it covers, and the regenerate command: the two lines of step 3 of Full, with the skill's real path and any `-D` sizes (`none` after No JDK)
  - `model: matches` (paths replayed), `plan only`, `differs`, or `no JDK`; on Regenerate, the outcome per rule
  - each rule: `holds`, `broken`, `not applicable`, or `not checked`, with its reason and, when it holds, the break that showed it can fail; add `assumed` to a rule you inferred
  - with a model only: the coverage table, one row per writer, status, and handled failure, with file and line and the step or state that models it
  - each path, if any: the rule, its steps as the checker printed them, and `bug`, `model fixed`, `test planned`, or `fixed`
  - with a model only: what it leaves out, and which give-up ends you accepted

Leave `classes/` in the scratch folder. Commit nothing unless the person asks.

## Hand off

With No JDK, one line per test: the rule, and pass or fail. Otherwise show the chart from `report.md` as a `mermaid` code block, if there is one. Then one line per path: the rule, the rule as the reader would say it, the path number as `report.md` numbers it, the steps in the reader's words, and `bug`, `model fixed`, `test planned`, or `fixed`. Name each `assumed` rule for the person to confirm. Say which steps the chart does not draw. Say what the model leaves out. Give the regenerate command. If a PR is open, offer `report.md` and `notes.md` as its body section.

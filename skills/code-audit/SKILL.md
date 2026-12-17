---
name: code-audit
description: Use only when the user types /code-audit, or asks to audit a change, diff, branch, commit range, or pull request with code-audit. Not while you write code, and not for any other review request unless the user names this skill. Report only. Runs the nstack checks on one change with six auditors (principles, duplication, comments, test design, patterns, ADRs, state flow, security, architecture), reviews every changed line whatever the size of the change by splitting it into parts that each keep what is around them, merges duplicate findings, and changes no file.
compatibility: Needs git and Node.js 18 or newer for scripts/scope-change.mjs and scripts/gate.mjs, and gh to read a pull request.
---

You are the orchestrator. You scope the change once with a script, start one runner per auditor per part, and merge what they return into one report. You check nothing outside a runner. With the third runner of step 4 you run each runner yourself, from its packet only.

## Words

Each word below has this one meaning only.

- **Check:** what an auditor does to the change. **Not checked:** a rule or file an auditor did not check, or a runner that failed twice.
- **Nothing to check:** the part has nothing in an auditor's scope, by that auditor's row in [Nothing to check](references/auditors.md#nothing-to-check). The runner did look: this is not Not checked.
- **Test:** test code only, as in auditor B Tests and "behavior that no test covers".
- **Scope file:** the JSON that `scripts/scope-change.mjs` writes: every changed file, the parts, the context of each part, and the coverage map.
- **Part:** a piece of the change that fits one runner: a group of modules, a module, a file, a function, or a line range of one function. Each part has an id, `p1` and up. Every changed line is in exactly one part.
- **Context:** what a part needs around it: the whole function its lines are in (its first line when the function is too big), the lines just before and after a line range, the callers and callees of its changed functions, and the imports of its files. The scope file lists it per part.
- **Pass:** auditor F's unit, one module or a group of files of a huge module, with ids `m1` and up.
- **Runner:** one session, one subagent, or one turn of yours, that runs one auditor on one part, pass, or resource.
- **Head tree:** a folder with every file of the head of the change, written by `scope-change.mjs head`. With head `WORKTREE` it holds the uncommitted work too. Every runner reads code from the head tree, never from the checkout: the checkout can be another branch.
- **Brief:** the base and head, the scope file path, the commits file path, the head tree path, the results folder, and the repo's `AGENTS.md` path. The same for every runner.
- **Packet:** everything one runner gets, given in step 4. The brief is one part of it.
- **Scratch folder:** a new folder outside the repo, one per run. It holds the scope file, the commits file, the head tree, the results folder, and one folder per runner.

## Rules that outrank the rest

**Report only.** Write no code, no tests, no docs, no ADR, and fix nothing, also when a skill an auditor follows says to fix. A runner uses that skill's rules as its checklist and skips every step that writes. A runner writes only to:

- its folder in the scratch folder, and its result file in the results folder;
- the JDK cache folder of `check-state-flow` (`scripts/get-jdk.sh`), in auditor D;
- files that the repo's own test command writes and its `.gitignore` ignores, when a runner runs the existing tests.

**Every changed line is reviewed, whatever the size.** Never stop because a change is big, never skip a part, and never rank files to review some and not others: a one-line change can be the bug. A change that is too big for one runner is more parts, never less review. The only files left out are the files `scope-change.mjs` leaves out because they are not code (`lockfile`, `binary`, `generated`, `vendored`), and each is named under Things we did not check.

**Every part keeps what is around it.** A runner reads its part's context before it checks. When a part plus its context does not fit, `scope-change.mjs` made the part smaller. Never cut the context to make it fit.

**Every auditor starts, on every part.** Never skip a runner to save time, and never decide for a runner that it has nothing to check. The runner decides that itself.

**No nested fan-out.** You start every runner. A runner starts no session and no subagent. Where a skill it follows would start one, the runner does that work itself.

**One finding per problem.** Each finding follows [Finding](#finding). Merge duplicates by [Merge](#merge).

**Never drop a finding.** Every finding a runner returns is in the report, as its own row or inside one merged row. Never leave one out, lower its importance, or judge it wrong yourself. You think a finding is wrong: keep it, and add a line `Doubt:` with your reason under its why.

## Steps

1. **Scope.** The change is what the person names: a pull request (read its base and head with `gh`), a branch, a commit range, or a path. Named nothing: the current branch against its merge base with the default branch, plus uncommitted work (head `WORKTREE`).
2. **Run the scope script** from the repo root. `$SKILL_DIR` is the absolute path of this skill's folder. `$OUT` is a new scratch folder outside the repo, in the system temp folder:

   ```sh
   node "$SKILL_DIR/scripts/scope-change.mjs" change --base "$BASE" --head "$HEAD_REF" --out "$OUT/scope.json"
   ```

   Leave out `--base` when the person named no base: the script finds the default branch. Add `--path <path>` for a path the person named. Exit `10`: no changed file; say so and stop. Exit `2`: show the error and stop. Then write the commit pairs of every part, for auditor E, and the head tree, and make `$OUT/results/`:

   ```sh
   node "$SKILL_DIR/scripts/scope-change.mjs" commits --scope "$OUT/scope.json" --out "$OUT/commits.json"
   node "$SKILL_DIR/scripts/scope-change.mjs" head --scope "$OUT/scope.json" --into "$OUT/head"
   ```
3. **Write the brief**, as [Words](#words) defines it.
4. **Start every runner.** Use the first of these that you have:
   1. a tool that starts a new session and gives its result back to you;
   2. a tool that starts a subagent;
   3. none: run them yourself, one after another. Each inline runner starts from its packet only: it uses no finding, file read, or conclusion of an earlier runner, and it writes its result before the next runner starts.

   Start, all at once:
   - auditors A, B, C, and E: one runner per id in `auditors.<letter>.parts` of the scope file;
   - auditor F: one runner per pass in `auditors.F.passes`;
   - auditor D: one survey runner first. When it returns, one runner per resource it lists. The survey returns resources, never findings.

   Each runner gets its packet, as text: the brief, its auditor letter and its part, pass, or resource id, [Rules that outrank the rest](#rules-that-outrank-the-rest), the top of [auditors.md](references/auditors.md) up to and including What each runner reads, its auditor's section of auditors.md, [Finding](#finding), and [result-schema.md](references/result-schema.md). It writes its result to `$OUT/results/<letter>-<id>.json`.
5. **Wait** for every runner.
6. **Gate the results:**

   ```sh
   node "$SKILL_DIR/scripts/gate.mjs" results --scope "$OUT/scope.json" --results "$OUT/results"
   ```

   Exit `0`: go on. Exit `1`: for each runner it names, start that runner once more with the line the gate printed. A runner that fails the gate a second time is not started again: list it in `not_checked_runners` of the report with the gate's line as its reason. Its well-formed findings stay, and go into the report like any other. Then go on. Exit `2`: show the error and stop.
7. **Merge** by [Merge](#merge). Write the rows and the runners not checked to `$OUT/report.json` in the shape of [result-schema.md](references/result-schema.md#report), then:

   ```sh
   node "$SKILL_DIR/scripts/gate.mjs" report --scope "$OUT/scope.json" --results "$OUT/results" --report "$OUT/report.json"
   ```

   Exit `1`: fix every row it names and run it again. The gate checks the results too: a runner it names that is not in `not_checked_runners` goes back to step 6. Exit `2`: show the error and stop.
8. **Report** by [Report](#report).

## Finding

A runner returns a list. Each finding has:

- **Where:** `file:line` or `file:line-line`, or the file and the symbol. The line is the line at the head of the change.
- **What and why:** the problem, and the rule it breaks: the skill and its rule number, or the source a pattern comes from.
- **Scenario:** the input, the call, or the order of events that goes wrong.
- **Visual:** a Mermaid diagram, only when the problem is a flow, a call chain, or a module shape. An auditor D finding has no Visual.
- **State flow:** auditor D only, instead of Visual: the resource, the path number, and the boxes the path marks in that resource's chart. A `NEVER` goal has no path number.
- **Importance**, highest first:

  | Importance | When |
  | --- | --- |
  | `high` | Wrong behavior, data loss, a security hole, a broken contract, changed behavior that no test covers, or a `strong` finding of auditor F |
  | `medium` | Breaks a rule and makes the next change harder |
  | `low` | Breaks a rule with a local effect |
  | `question` | Not proven: a person must check it |

- **Id:** the auditor letter, a dash, and a number, counted from 1 with no number used twice, such as `A-3`. When an auditor has more than one runner, its part, pass, or resource id goes between the dash and the number: `A-p2-3` is auditor A, part 2, finding 3; `F-m1-2` is auditor F, pass 1; `D-r2-1` is auditor D, resource 2. The survey of auditor D does not count as a runner: with one resource, its ids are `D-1` and up.
- **Check:** the check that found it, such as `principle-naming` rule 5.

The runner ends its list with its **Not checked** lines: each rule or file it could not check, with the reason. A runner with nothing to check returns no findings and its reason.

## Merge

Two findings are one when all three hold:

- they name the same file;
- their places overlap: the line ranges share a line, they name the same symbol, or one finding's line is inside the other's symbol;
- the root problem is the same.

The same place with a different problem stays two findings. Findings from two parts of the same auditor can be one: a part's context overlaps the next part's lines.

A merged finding keeps every scenario that differs, and lists every id and check it holds. Its importance is the highest of its proven findings, in the order of the Importance table. It is `question` only when every finding it holds is `question`. A `question` merged into a proven finding keeps its doubt as a line in the row.

A merged finding that holds an auditor D finding keeps the State flow field of every auditor D finding it holds.

## Report

One line on the change. One line with the coverage the gate printed: changed lines, lines in parts, left out files and lines, parts, runner results. Then one line per runner that had nothing to check, with its reason; group the runners of one auditor with the same reason on one line. Then these chapters, in this order:

1. **Findings.** First a table, `high` first, then `medium`, `low`, `question`:

   | # | Importance | Where | What | Found by |
   | --- | --- | --- | --- | --- |

   `#` is the row number, counted from 1. It is not a finding id.

   **Found by** lists every finding the row holds: its id, its check, and the runner that returned it: `session`, `subagent`, or `inline`, followed by the name the tool gave it when it gave one. The gate checks these against the results. Under the table, one section per row with its why, its `Doubt:` lines, every scenario Merge kept, its Visual when it has one, and every State flow field it holds.

   Then the count: findings the runners returned, and rows. Every id appears in Found by exactly once.
2. **State flow.** Only when auditor D returned at least one chart. One section per resource, with its name and the chart its runner returned, as it came back. A resource runner failed or returned no chart: the reason is under Things we did not check.
3. **Things we did not check.** Every file the scope file leaves out, with its reason. Every runner's Not checked lines. Every runner in `not_checked_runners`, with its reason. None: write `none`.

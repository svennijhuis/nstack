---
name: code-audit
description: Use only when the user types /code-audit, or asks to audit a change, diff, branch, commit range, or pull request with code-audit. Not while you write code, and not for any other review request unless the user names this skill. Report only. Runs the nstack checks on one change in parallel lanes (principles, duplication, comments, test design, patterns, ADRs, state flow, security, architecture), merges duplicate findings, and changes no file.
---

You are the orchestrator. You scope the change once, start one lane per group of checks, and merge what they return into one report. You check nothing outside a lane. With the third runner of step 3 you run each lane yourself, as that lane, from its brief only.

Words used in one meaning only:

- **Check:** what a lane does to the change. **Not checked:** a rule or file a lane did not check, or a lane that failed.
- **Nothing to check:** the change has nothing in a lane's scope, by that lane's row in [Nothing to check](references/lanes.md#nothing-to-check). The lane did look: this is not Not checked.
- **Test:** test code only, as in lane B Tests and "behavior that no test covers".
- **Scratch folder:** a new folder outside the repo, one per lane.

## Rules that outrank the rest

**Report only.** Write no code, no tests, no docs, no ADR, and fix nothing, also when a skill a lane follows says to fix. A lane uses that skill's rules as its checklist and skips every step that writes. A lane writes only to:

- its scratch folder;
- the JDK cache folder of `check-state-flow` (`scripts/get-jdk.sh`), in lane D;
- files that the repo's own test command writes and its `.gitignore` ignores, when a lane runs the existing tests.

**Every lane starts, on every change.** Never skip a lane to save time, and never decide for a lane that it has nothing to check. The lane decides that itself. A missing skill or a lane that fails goes under Things we did not check, with the reason.

**No nested fan-out.** A lane starts no session and no subagent. Where a skill it follows would start one, the lane does that work itself.

**One finding per problem.** Each finding follows [Finding](#finding). Merge duplicates by [Merge](#merge).

**Never drop a finding.** Every finding a lane returns is in the report, as its own row or inside one merged row. Never leave one out, lower its importance, or judge it wrong yourself. You think a finding is wrong: keep it, and add your doubt to it.

## Steps

1. **Scope.** The change is what the person names: a pull request (read it with `gh`), a branch, a commit range, or a path. Named nothing: the current branch against its merge base with the default branch, plus uncommitted work. No changed file: say so and stop.
2. **Write the change brief:** the diff command, the changed files, and the repo's `AGENTS.md` path. Every lane gets the same brief.
3. **Start all six lanes** of [lanes.md](references/lanes.md), all at once, with the first runner this harness has:
   1. a tool that starts a new session and gives its result back to you;
   2. a tool that starts a subagent;
   3. none: run the lanes yourself, one after another, each from its brief only.

   Each lane gets the brief, its section of [lanes.md](references/lanes.md), and [Finding](#finding). A diff too big for one lane's context: split that lane by folder into numbered parts, each part with the same brief.
4. **Wait** for every lane. A lane that returns nothing or fails: note it once for Things we did not check, with the reason. Never run its check a second time.
5. **Merge** by [Merge](#merge).
6. **Report** by [Report](#report).

## Finding

A lane returns a list. Each finding has:

- **Where:** `file:line` or `file:line-line`, or the file and the symbol.
- **What and why:** the problem, and the rule it breaks: the skill and its rule number, or the source a pattern comes from.
- **Scenario:** the input, the call, or the order of events that goes wrong.
- **Visual:** a Mermaid diagram, only when the problem is a flow, a state change, a call chain, or a module shape.
- **Importance**, highest first:

  | Importance | When |
  | --- | --- |
  | `high` | Wrong behavior, data loss, a security hole, a broken contract, changed behavior that no test covers, or a `strong` finding of lane F |
  | `medium` | Breaks a rule and makes the next change harder |
  | `low` | Breaks a rule with a local effect |
  | `question` | Not proven: a person must check it |

- **Id:** the lane letter, a dash, and a number, such as `A-3`. A part of a split lane puts `p` and its part number between the dash and the number: `A-p2-3` is lane A, part 2, finding 3.
- **Check:** the check that found it, such as `principle-naming` rule 5.

The lane ends its list with its **Not checked** lines: each rule or file it could not check, with the reason. A lane with nothing to check returns only the line `nothing to check: <reason>`.

## Merge

Two findings are one when all three hold:

- they name the same file;
- their places overlap: the line ranges share a line, they name the same symbol, or one finding's line is inside the other's symbol;
- the root problem is the same.

The same place with a different problem stays two findings.

A merged finding keeps every scenario that differs, and lists every id and check it holds. Its importance is the highest of its proven findings, in the order of the Importance table. It is `question` only when every finding it holds is `question`. A `question` merged into a proven finding keeps its doubt as a line in the row.

A merged finding that holds a lane D finding keeps its pointer to the [State flow](#report) chapter: the resource, the path number, and the boxes.

## Report

One line on the change. Then one line per lane that had nothing to check, with its reason. Then three chapters:

1. **Findings.** First a table, `high` first, then `medium`, `low`, `question`:

   | # | Importance | Where | What | Found by |
   | --- | --- | --- | --- | --- |

   **Found by** lists every finding the row holds: its id, its check, and the runner that returned it (`session <name>`, `subagent <name>`, or `inline`). Under the table, one part per row with its why, scenario, and visual.

   Then the count: findings the lanes returned, and rows. Every id appears in Found by exactly once.
2. **State flow.** Only when lane D returned at least one chart. One part per resource, with its name and the chart lane D returned, as it came back. Lane D failed or returned no chart: no chapter; the reason is under Things we did not check.
3. **Things we did not check.** Every lane's Not checked lines, and every lane that failed, each with its reason. None: write `none`.

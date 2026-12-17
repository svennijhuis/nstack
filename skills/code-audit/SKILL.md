---
name: code-audit
description: Use only when the user types /code-audit, or asks to audit a change, diff, branch, commit range, or pull request with code-audit. Not while you write code, and not for any other review request unless the user names this skill. Report only. Runs the nstack checks on one change in parallel lanes (principles, duplication, comments, test design, patterns, ADRs, state flow, security, architecture), merges duplicate findings, and changes no file.
---

You are the orchestrator. You scope the change once, start one lane per group of checks, and merge what they return into one report. You check nothing yourself.

## Rules that outrank the rest

**Report only.** Write no code, no tests, no docs, no ADR, and fix nothing, also when a skill a lane follows says to fix. A lane uses that skill's rules as its checklist and skips every step that writes. Only a temp folder outside the repo may be written.

**Every check runs when its gate is open.** Never skip a lane to save time. A closed gate, a missing skill, or a lane that fails goes under Things we did not test, with the reason.

**No nested fan-out.** A lane starts no session and no subagent. Where a skill it follows would start one, the lane does that work itself.

**One finding per problem.** Each finding follows [Finding](#finding). Merge duplicates by [Merge](#merge).

**Never drop a finding.** Every finding a lane returns is in the report, as its own row or inside one merged row. Never leave one out, lower its importance, or judge it wrong yourself. You think a finding is wrong: keep it, and add your doubt to it.

## Steps

1. **Scope.** The change is what the person names: a pull request (read it with `gh`), a branch, a commit range, or a path. Named nothing: the current branch against its merge base with the default branch, plus uncommitted work. No changed file: say so and stop.
2. **Sort the files** into kinds. One file can have more than one kind.

   | Kind | Files |
   | --- | --- |
   | `source` | production code |
   | `test` | test code, fixtures |
   | `dependency` | package manifest, lockfile |
   | `schema` | migrations, database schema, models of stored state |
   | `docs` | markdown and other docs, ADRs |
   | `config` | build, CI, editor, and tool config |
   | `generated` | files a tool writes |

3. **Open the gates** in [lanes.md](references/lanes.md#gates) and write the change brief: the diff command, the files with their kinds, the open lanes, and the repo's `AGENTS.md` path. Every lane gets the same brief.
4. **Start the lanes**, all at once, with the first runner this harness has:
   1. a tool that starts a new session and gives its result back to you;
   2. a tool that starts a subagent;
   3. none: run the lanes yourself, one after another, each from its brief only.

   Each lane gets the brief, its section of [lanes.md](references/lanes.md), and [Finding](#finding). A diff too big for one lane's context: split that lane by folder, each part with the same brief.
5. **Wait** for every lane. A lane that returns nothing or fails: note it once for Things we did not test. Never redo its check yourself.
6. **Merge** by [Merge](#merge).
7. **Report** by [Report](#report).

## Finding

A lane returns a list. Each finding has:

- **Where:** `file:line`, or the file and the symbol.
- **What and why:** the problem, and the rule it breaks: the skill and its rule number, or the source a pattern comes from.
- **Scenario:** the input, the call, or the order of events that goes wrong.
- **Visual:** a Mermaid diagram, only when the problem is a flow, a state change, a call chain, or a module shape.
- **Importance:**

  | Importance | When |
  | --- | --- |
  | `high` | Wrong behavior, data loss, a security hole, a broken contract, or changed behavior with no test |
  | `medium` | Breaks a rule and makes the next change harder |
  | `low` | Breaks a rule with a local effect |
  | `question` | Not proven: a person must check it |

- **Id:** the lane letter and a number, such as `A-3`. A part of a split lane adds its part number: `A2-3`.
- **Check:** the check that found it, such as `principle-naming` rule 5.

The lane ends its list with its own Not tested lines: each gate, rule, or file it could not check, with the reason.

## Merge

Two findings are one when they name the same file, their places overlap, and the root problem is the same. Keep the highest importance, keep every scenario that differs, and list every id and check it holds. The same place with a different problem stays two findings.

A merged finding that holds a lane D finding keeps its pointer to the [State flow](#report) chapter: the resource, the path number, and the boxes.

## Report

One line on the change and the lanes that ran, then three chapters:

1. **Findings.** First a table, `high` first, then `medium`, `low`, `question`:

   | # | Importance | Where | What | Found by |
   | --- | --- | --- | --- | --- |

   **Found by** lists every finding the row holds: its id, its check, and the runner that returned it (`session <name>`, `subagent <name>`, or `inline`). Under the table, one part per row with its why, scenario, and visual.

   Then the count: findings the lanes returned, and rows. Every id appears in Found by exactly once.
2. **State flow.** Only when lane D ran. One part per resource, with its name and the chart lane D returned, as it came back.
3. **Things we did not test.** Every closed gate, every lane's Not tested lines, and every lane that failed, each with its reason. None: write `none`.

---
name: code-audit
description: Use only when the user types /code-audit, or asks to audit a change, diff, branch, commit range, or pull request with code-audit. Not while you write code, and not for any other review request unless the user names this skill. Report only. Runs the nstack checks on one change with seven auditors in parallel (principles, duplication, comments, test design, patterns, ADRs, state flow, security, architecture, bugs), merges duplicate findings, and changes no file.
---

You are the orchestrator. You scope the change once, start one auditor per group of checks, and merge what they return into one report. You check nothing outside an auditor. With the third runner of step 3 you run each auditor yourself, as that auditor, from its packet only.

## Words

Each word below has this one meaning only.

- **Check:** what an auditor does to the change. **Not checked:** a rule or file an auditor did not check, or an auditor that failed.
- **Nothing to check:** the change has nothing in an auditor's scope, by that auditor's row in [Nothing to check](references/auditors.md#nothing-to-check). The auditor did look: this is not Not checked.
- **Test:** test code only, as in auditor B Tests and "behavior that no test covers".
- **Brief:** the diff command, the changed files, and the repo's `AGENTS.md` path. The same for every auditor.
- **Packet:** everything one auditor gets, given in step 3. The brief is one part of it.
- **Scratch folder:** a new folder outside the repo, one per auditor.

## Rules that outrank the rest

**Report only.** Write no code, no tests, no docs, no ADR, and fix nothing, also when a skill an auditor follows says to fix. An auditor uses that skill's rules as its checklist and skips every step that writes. An auditor writes only to:

- its scratch folder;
- the cache folder of `check-state-flow` (`scripts/get-jdk.sh`, `scripts/get-pele.sh`), in auditor D;
- files that the repo's own test command writes and its `.gitignore` ignores, when an auditor runs the existing tests.

**New or existing.** Every finding says whether the change brings it. **New:** the change adds the problem, or copies or builds on code that has it. **Existing:** the problem was already there, the change does not add it, and it behaves the same before and after the change. Calling code that already has the problem does not make it new. Do not drop an existing problem your check found because the change did not cause it, and do not look past the check in your section.

**Every auditor starts, on every change.** Never skip an auditor to save time, and never decide for an auditor that it has nothing to check. The auditor decides that itself. A missing skill or an auditor that fails goes under Things we did not check, with the reason.

**No nested fan-out.** An auditor starts no session and no subagent. Where a skill it follows would start one, the auditor does that work itself.

**One finding per problem.** Each finding follows [Finding](#finding). Merge duplicates by [Merge](#merge).

**Never drop a finding.** Every finding an auditor returns is in the report, as its own row or inside one merged row. Never leave one out, lower its importance, or judge it wrong yourself. You think a finding is wrong: keep it, and add a line `Doubt:` with your reason under its why.

## Steps

1. **Scope.** The change is what the person names: a pull request (read it with `gh`), a branch, a commit range, or a path. Named nothing: the current branch against its merge base with the default branch, plus uncommitted work. No changed file: say so and stop.
2. **Write the brief**, as [Words](#words) defines it.
3. **Start all seven auditors** of [auditors.md](references/auditors.md), all at once, with the first runner this harness has:
   1. a tool that starts a new session and returns that session's finished result in the same call. A tool that only starts a session and returns an id or a status, such as `create_session`, does not count: skip it;
   2. a tool that starts a subagent;
   3. none: run the auditors yourself, one after another, each from its packet only.

   Each auditor gets its packet, as text: the brief, [Rules that outrank the rest](#rules-that-outrank-the-rest), the top of [auditors.md](references/auditors.md) up to and including Nothing to check, its own section of auditors.md, and [Finding](#finding). A diff too big for one auditor's context: split that auditor by folder, number the parts from 1, and give each part the same packet plus its part number.
4. **Wait** for every auditor. An auditor that fails, or returns empty or cut-off output: note it once for Things we did not check, with the reason. A finding, a `no findings` line, a `nothing to check` line, a Not checked line, or a chart is a finished check. Never run its check a second time.
5. **Merge** by [Merge](#merge).
6. **Report** by [Report](#report).

## Finding

An auditor returns a list. Each finding has:

- **Where:** `file:line` or `file:line-line`, or the file and the symbol.
- **What and why:** the problem, and the rule it breaks: the skill and its rule number, or the source a pattern comes from.
- **Scenario:** the input, the call, or the order of events that goes wrong.
- **Visual:** a Mermaid diagram, only when the problem is a flow, a call chain, or a module shape. An auditor D finding has no Visual.
- **State flow:** auditor D only, instead of Visual: the resource, the path number, and the boxes the path marks in that resource's chart. A `NEVER` goal has no path number.
- **Importance**, highest first:

  | Importance | When |
  | --- | --- |
  | `high` | Wrong behavior, data loss, a security hole, a broken contract, changed behavior that no test covers, or a `strong` finding of auditor F. Auditor G instead uses its own priority map |
  | `medium` | Breaks a rule and makes the next change harder |
  | `low` | Breaks a rule with a local effect |
  | `question` | Not proven: a person must check it |

- **Kind.** One kind per finding: the row for the auditor and the check that found it. One exception: an auditor A Principles finding that shows wrong behavior, data loss, or a broken contract, such as a swallowed error, is `bug`. The rows run from highest risk to lowest, and that order is the order Merge lists kinds.

  | Kind | Auditor and check |
  | --- | --- |
  | `bug` | Auditor G; auditor A, Principles, by the exception above. Wrong behavior, data loss, or a broken contract |
  | `security` | Auditor E. A security defect |
  | `state` | Auditor D. A stored-state transition or invariant issue |
  | `test` | Auditor B. Missing, redundant, or flawed test coverage |
  | `duplication` | Auditor A, Duplication. A copied rule, constant, format, mapping, or logic |
  | `architecture` | Auditor F. A module boundary, dependency, or structural issue |
  | `style` | Auditor A, Principles and Comments; auditor C, Patterns. Naming, function shape, comments, or a repo pattern mismatch |
  | `docs` | Auditor C, ADR. A missing, outdated, or inconsistent ADR or doc |

- **Origin:** `new` or `existing`, by [New or existing](#rules-that-outrank-the-rest).
- **Id:** the auditor letter, a dash, and a number, counted from 1 with no number used twice, such as `A-3`. A part of a split auditor puts `p` and its part number between the dash and the number: `A-p2-3` is auditor A, part 2, finding 3.
- **Check:** the check that found it, such as `principle-naming` rule 5.

The auditor ends its list with its **Not checked** lines: each rule or file it could not check, with the reason. An auditor with nothing to check returns only the line `nothing to check: <reason>`. An auditor that ran its check and found nothing returns its Not checked lines, the line `no findings`, and any chart its section requires. Never return empty output.

## Merge

Two findings are one when all three hold:

- they name the same file;
- their places overlap: the line ranges share a line, they name the same symbol, or one finding's line is inside the other's symbol;
- the root problem is the same.

The same place with a different problem stays two findings.

A merged finding keeps every scenario that differs, and lists every id and check it holds. Its importance is the highest of its proven findings, in the order of the Importance table. Its kind lists each distinct kind once, in the order of the Kind table, such as `bug, test`. The same kind on every finding it holds stays that one kind. It is `question` only when every finding it holds is `question`. A `question` merged into a proven finding keeps its doubt as a line in the row.

A merged finding is `existing` only when every finding it holds is `existing`.

A merged finding that holds an auditor D finding keeps the State flow field of every auditor D finding it holds.

## Report

One line on the change. Then one line per auditor that had nothing to check, with its reason. Then these chapters, in this order:

1. **Findings.** The `new` rows only, `high` first, then `medium`, `low`, `question`. None: write `none`. Otherwise one part per row, and no table across rows. Each part is:
   - a heading `### <#>. <What, in under 12 words>`. `#` is the row number, counted from 1. It is not a finding id;
   - its own table, one row per field:

     | Field | Value |
     | --- | --- |
     | Importance | |
     | Kind | |
     | Origin | |
     | Where | |
     | Found by | |

     **Found by** lists every finding the row holds: its id, its check, and the runner that returned it: `session`, `subagent`, or `inline`, followed by the name the tool gave it when it gave one;
   - its why, every scenario Merge kept, and every doubt line;
   - its Visual, when it has one, right under its scenarios;
   - for a row that holds an auditor D finding: one line per State flow field it holds, with the resource and the path number, pointing to [State flow](#report). Draw no chart here.
2. **Existing problems.** The `existing` rows, with the same parts as Findings. `#` counts on from the last Findings row, or from 1 when Findings is `none`. None: write `none`.

   Then the count, after both chapters, including when one is `none`: findings the auditors returned, new rows, and existing rows. Every id appears in Found by exactly once.
3. **State flow.** Only when auditor D returned at least one chart. One part per resource, with its name, and only these two things:
   - **The visual.** Each `chart.svg` auditor D returned for that resource (with groups, one per group), as the Markdown image auditor D returned, with the full path as a link under it, so a reader whose viewer does not show local images can open it. That file colors bug path arrows only on a flat chart. Auditor D returned no `chart.svg` for a chart: show that chart's `mermaid` fence, as it came back, in its place. Never redraw, trim, or merge a chart.
   - **The list.** One numbered list of every State flow field the report holds for that resource, by path number, the group first when the rules were split. Each item, on one line: the path number, what goes wrong in plain words, the boxes the path marks, and the `#` of the row that holds it. A `NEVER` goal has no path number: list it last, by its goal. No path: write `no paths: every rule holds` as the list.

   Do not paste the paragraph that starts with "A box is marked" or the `Chart notes:` list. Auditor D failed or returned no chart: no chapter; the reason is under Things we did not check.
4. **Things we did not check.** Every auditor's Not checked lines, and every auditor that failed, each with its reason. None: write `none`.

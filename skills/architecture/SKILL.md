---
name: architecture
description: Use only when the user types /architecture, asks to check the architecture of a path or a change with the architecture skill, or code-audit calls it. Not while you write code, and not for the changes listed under Not for. Report only. Finds shallow modules and leaking seams with the deletion test, says whether the code was ready for the change, and names the refactor that keeps the next change like it in one place.
---

A deep module hides a lot of behavior behind a small interface. A shallow one has an interface almost as wide as what it hides, so every change spreads to its callers. Find the modules where depth would pay, and say so. Change nothing.

## Rules

1. **Report only.** Write no code, no test, no ADR, and no glossary entry. The output is the report.
2. **Use the domain's words.** Read `GLOSSARY.md` and `docs/adr/` when they exist, and name modules with their nouns. An ADR that rejects a candidate removes it.
3. **The deletion test.** For each candidate, ask: if this module were deleted, would its complexity move behind a smaller interface, or spread across its callers? Report it only when the answer is the smaller interface.
4. **Every finding has evidence.** The files, and what in them shows the friction: a change that had to edit many files for one concept, a caller that reaches through a seam, logic copied because there was no one place for it, a helper pulled out only so it can be tested while the bugs sit in how callers use it.
5. **Strength.** `strong`: the deletion test clearly passes and the friction is in the code now. `worth exploring`: the payoff depends on where the code goes next. Anything weaker is not reported.
6. **Words.** Module, interface, seam, depth, locality, and leverage mean what `codebase-design` says. If `codebase-design` is not installed, say so once, name `setup-nstack-skills`, and go on with these rules.

## Not for

A change that only bumps versions, edits config, docs, or formatting, or renames files or symbols. A renamed file is not an added file. In `code-audit`, auditor F returns nothing to check for every change in this list.

## Scope

| Called | Scope | Question per candidate |
| --- | --- | --- |
| by `code-audit` (review mode) | the modules the change adds or edits, and their direct callers | Was the code ready for this change, and which refactor keeps the next change like it local? |
| with a path | that path | Which refactor makes the next change here local? |
| with nothing | the 10 files changed most often in the last 90 days of `git log`, and their modules | Which refactor makes the next change here local? |

## Finding

One per candidate:

- **Where:** the module and its files.
- **Friction:** the evidence (rule 4), and why it is a finding.
- **Ready:** review mode only. `yes` or `no`: was the code ready for this change, and the file that shows it.
- **Scenario:** the next change that would hurt, and the files it would touch.
- **Refactor:** what goes behind the deeper interface, and what its interface becomes, in plain words.
- **Visual:** a Mermaid diagram of the module before and after.
- **Strength:** `strong` or `worth exploring`.

In review mode, return each candidate as a `code-audit` Finding instead, with these fields:

| Finding field | From |
| --- | --- |
| Where | Where |
| What and why | Friction, Ready, and Refactor |
| Scenario | Scenario |
| Visual | Visual |
| Importance | `high` when Strength is `strong`, `question` when it is `worth exploring` |
| Kind | the Kind table in `code-audit` |
| Origin | `new` or `existing`, by New or existing in `code-audit` |
| Id | given by the auditor, such as `F-1` |
| Check | `architecture` rule 3, the deletion test |

End with the line **Not checked:** each part of the scope you could not read, with the reason. Called with a path or with nothing, put one top recommendation above that line, and stop after the report. To act on a candidate, the person starts `/tech-design`. In review mode, give no top recommendation.

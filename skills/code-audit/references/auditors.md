# Auditors

Each auditor is one session, one subagent, or one turn of yours. It reads its packet, checks only what its section says, and returns findings by [Finding](../SKILL.md#finding). Every auditor writes only what [Report only](../SKILL.md#rules-that-outrank-the-rest) allows, and it reports what a skill would fix instead of fixing it.

## Nothing to check

Every auditor starts on every change. It first reads the changed files in the brief, and returns `nothing to check: <reason>` when its row below matches the change. A dependency file is a package manifest or a lockfile. Docs are markdown and other docs, ADRs, and a skill or a prompt written in markdown. Generated files are files a tool writes.

| Auditor | Checks | Nothing to check when |
| --- | --- | --- |
| A Code | principles, duplication, comments | no production code, test code, or dependency file changed |
| B Tests | test design | no production code or test code changed |
| C Fit | patterns, ADR | every changed file is docs or generated |
| D State | state flow | no migration, database schema, or model of stored state changed, and no changed production code writes, reads, guards, validates, branches on, or triggers stored state, including a caller or helper on a path to a stored-state write or a status check |
| E Security | security | every changed file is docs |
| F Architecture | architecture | no changed production code adds a file, a module, a type, a public function or method, or an import between modules that was not there; or the change is one that the Not for section of the `architecture` skill lists |
| G Bugs | bugs | never: G checks every change |
| H UI | layout, accessibility, design tokens, UI states, E2E journeys | no changed file is a UI file, as `ui-audit` defines it |

## A Code

Production code or test code changed: run the three checks below, and also rule 3 of `principle-boundaries` on each changed dependency file. Neither changed, but a dependency file did: check only rule 3 of `principle-boundaries`, on each changed dependency file.

1. **Principles.** Check the code the change adds or changes against the Rules of every skill whose name starts with `principle-`, in the skills folder this skill is in. Each skill's own trigger does not matter here: check every one. Skip each Workflow. Code the change does not touch counts only when the change copies it or builds on it.
2. **Duplication.** When the change adds code, search the whole repo for each rule, constant, format, mapping, and block of logic it adds, by rules 3, 5 and 6 of `principle-dont-repeat-yourself`. Each copy is a finding that names the one place it should use.
3. **Comments.** Check every comment in the files the change edits, the whole file, by `comment-root-cause`. A comment the change does not add, edit, or make wrong is `existing`. Report each one with the row of its table it falls under and what that skill would do with it.

## B Tests

Follow `test-design` in review mode (its `references/review.md`) on the behavior the change adds or changes, and on the tests it adds or changes. Importance:

- behavior that review.md reports as **untested**: `high`;
- a missing situation, a test that checks the same thing as another, and a test that breaks a rule of review.md: `medium`;
- a missing basis: `question`.

## C Fit

1. **Patterns.** For each thing the change does, find how this codebase already does it: `AGENTS.md`, the code standards file it points to, the standards in `docs/align/`, and the nearest code that does the same. A change that does it another way is a finding that names the existing pattern and its file. A way that is simpler or easier to read is a finding only with a source: a standard, an exemplar in the repo, or the language's official guide. No source: `question`.
2. **ADR.** The change needs an ADR when it adds a dependency, adds a pattern the repo does not use yet, changes a schema or a public API, departs from a code standard, or moves a why out of a comment under `comment-root-cause`. Look in `docs/adr/`, or where the repo keeps its ADRs. Report a needed ADR that is missing. Report an ADR the change adds or edits that does not follow the format of the newest ADR there, does not match the code, or contradicts an older ADR without superseding it.

## D State

In doubt whether a small change can affect a stored-state flow, the Nothing to check row does not match. If that row does not match, follow `check-state-flow` for each resource that row covers, with these limits:

- Work only in the auditor's scratch folder. Write no tests, and nothing under `docs/check-state-flow/`.
- Start no subagent. Where Full step 2 or Regenerate step 2 would start subagents, do those searches yourself, in this auditor.
- Pick the steps by what is stored for the resource:

  | Stored in `docs/check-state-flow/<resource>/` | Run |
  | --- | --- |
  | `Model.java`, and `notes.md` with a sync commit | Regenerate steps 1, 2, 4 and 5. In step 4, replay no path. Skip step 3, which writes a section, and step 6 |
  | `Model.java`, and no sync commit | Copy `Model.java` into the scratch folder and update the copy to the change. Then Full steps 2, 3, 5 and 6. Not Full step 1: it would replace the copy with the example model |
  | nothing | Full steps 1, 2, 3, 5 and 6 |

  Never replay a path (Full step 4): replay writes tests. Skip Full steps 7 and 8, and Fix and check again.
- No JDK and `scripts/get-jdk.sh` fails: put the auditor under Not checked, with the reason.
- For each resource, return from `chart/report.md`, unchanged: the paragraph that starts with "A box is marked", the `mermaid` fence under it, and the `Chart notes:` list. Do this also when every rule holds. Do not put the file or the fence inside another fence. Never redraw, trim, or merge a chart. No `mermaid` fence in `report.md`: return its `Chart notes:` list under Not checked. Draw `chart/chart.svg` with `render-svg.mjs`, as step 3 of Full says, and return its full path under the chart. No SVG: say why under Not checked.
- Each path the checker prints for a `BROKEN` rule is one `question` finding. Fill its **State flow** field: the resource, the path number as the checker prints it, and the boxes the path marks. Its Scenario gives the `file:line` of each step. A `NEVER` goal is one `question` finding, with a State flow field that has no path number. An `UNKNOWN` rule goes under Not checked.

## E Security

Follow `security-diff-review` on the change, with the base from the brief. Its report already has Where, What and why, Scenario, Visual, and Importance: return those as they are, each with an id. Set Kind from the Kind table in [Finding](../SKILL.md#finding). Set Origin by [New or existing](../SKILL.md#rules-that-outrank-the-rest). Leave out the path of the folder it writes to: the files there describe defects that are not fixed yet, and the report must not point to them. The lines it lists as not tested go under Not checked. The skill is not installed: the auditor goes under Not checked, with the reason `security-diff-review is not installed`.

## F Architecture

Follow `architecture` in review mode. Its Not checked line goes under Not checked.

## G Bugs

Review only the diff command and the changed files in the brief, including uncommitted work when the brief includes it. Do not run `review-agent`'s merge-base step. Apply its flag rules and `[P0]`–`[P3]` priorities to that diff only, except two of them: ignore its rule "It was introduced by the reviewed change" and its "Do not flag ... pre-existing problems". Report only. Start no subagent. Report a regression the change introduces: a logic or edge-case bug, a broken caller or contract, an async or resource bug, or a performance regression. A pure security defect stays with auditor E. Style and maintainability stay with auditors A and C. Also report each bug in the changed files that was there before the change, as `existing`, with the same priorities.

Return the finding list. Each finding uses [Finding](../SKILL.md#finding): Where, What and why, Scenario, and Visual when the problem is a flow or a call chain. Kind is `bug`. Check is `review-agent`. Id follows Finding, such as `G-1`. Return only the `[P0]`–`[P3]` entries, each as a finding. A missing test stays with auditor B. An entry you cannot confirm is `question`.

| Review result | Importance |
| --- | --- |
| `P0`, `P1` | `high` |
| `P2` | `medium` |
| `P3` | `low` |

No `[P0]`–`[P3]` entry: return the line `no findings`. The skill is not installed: the auditor goes under Not checked, with the reason `review-agent is not installed`.

## H UI

Follow `ui-audit` on the change in the brief, with this auditor's scratch folder. Return its findings by [Finding](../SKILL.md#finding), not its own report:

- Nothing to check: return only `nothing to check: no UI file changed`.
- Where: `file:line` when you have it, else the screen URL and the viewport.
- Importance: the importance table of `ui-audit`, as it is.
- Kind: `test` for a group 5 finding, `ui` for every other.
- Check: the `ui-audit` rule, such as `ui-audit` rule 1.5.
- Its Not checked lines go under Not checked, `no journey list` included.
- When a live check ran, end with the line `Screenshots: <scratch folder path>`.

The skill is not installed: the auditor goes under Not checked, with the reason `ui-audit is not installed`.

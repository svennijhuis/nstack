# Lanes

Each lane is one session, one subagent, or one turn of yours. It reads the change brief, checks only what its section says, and returns findings by [Finding](../SKILL.md#finding). Every lane writes only what [Report only](../SKILL.md#rules-that-outrank-the-rest) allows, and it reports what a skill would fix instead of fixing it.

## Nothing to check

Every lane starts on every change. It first reads the changed files in the brief, and returns `nothing to check: <reason>` when its row below matches the change. A dependency file is a package manifest or a lockfile. Docs are markdown and other docs, ADRs, and a skill or a prompt written in markdown. Generated files are files a tool writes.

| Lane | Checks | Nothing to check when |
| --- | --- | --- |
| A Code | principles, duplication, comments | no production code, test code, or dependency file changed |
| B Tests | test design | no production code or test code changed |
| C Fit | patterns, ADR | every changed file is docs or generated |
| D State | state flow | no migration, database schema, or model of stored state changed, and no changed production code writes stored state |
| E Security | security | every changed file is docs |
| F Architecture | architecture | no changed production code adds a file, a module, a type, a public function or method, or an import between modules that was not there; or the change is one `architecture` lists under [Not for](../../architecture/SKILL.md#not-for) |

## A Code

Production code or test code changed: run the three checks below, and also rule 3 of `principle-boundaries` on each changed dependency file. Neither changed, but a dependency file did: check only rule 3 of `principle-boundaries`, on each changed dependency file.

1. **Principles.** Check the code the change adds or changes against the Rules of every skill whose name starts with `principle-`, in the skills folder this skill is in. Each skill's own trigger does not matter here: check every one. Skip each Workflow. Code the change does not touch counts only when the change copies it or builds on it.
2. **Duplication.** When the change adds code, search the whole repo for each rule, constant, format, mapping, and block of logic it adds, by rules 3, 5 and 6 of `principle-dont-repeat-yourself`. Each copy is a finding that names the one place it should use.
3. **Comments.** Check every comment in the files the change edits, the whole file, by `comment-root-cause`. Report each one with the row of its table it falls under and what that skill would do with it.

## B Tests

Follow `test-design` in review mode (its `references/review.md`) on the behavior the change adds or changes, and on the tests it adds or changes. Importance:

- behavior that review.md reports as **untested**: `high`;
- a missing situation, a test that checks the same thing as another, and a test that breaks a rule of review.md: `medium`;
- a missing basis: `question`.

## C Fit

1. **Patterns.** For each thing the change does, find how this codebase already does it: `AGENTS.md`, the code standards file it points to, the standards in `docs/align/`, and the nearest code that does the same. A change that does it another way is a finding that names the existing pattern and its file. A way that is simpler or easier to read is a finding only with a source: a standard, an exemplar in the repo, or the language's official guide. No source: `question`.
2. **ADR.** The change needs an ADR when it adds a dependency, adds a pattern the repo does not use yet, changes a schema or a public API, departs from a code standard, or moves a why out of a comment under `comment-root-cause`. Look in `docs/adr/`, or where the repo keeps its ADRs. Report a needed ADR that is missing. Report an ADR the change adds or edits that does not follow the format of the newest ADR there, does not match the code, or contradicts an older ADR without superseding it.

## D State

Follow `check-state-flow` for each resource whose stored state the change writes, with these limits:

- Work only in the lane's scratch folder. When `docs/check-state-flow/<resource>/Model.java` exists, copy it there and update the copy to the change.
- Run Full steps 1, 2, 3, 5 and 6. Do not replay paths (step 4): replay writes tests. Skip steps 7 and 8, Fix and check again, and every write to `docs/check-state-flow/`.
- No JDK and `scripts/get-jdk.sh` fails: write no tests. Put the lane under Not checked, with the reason.
- Return the chart from `chart/report.md` for each resource, as a `mermaid` code block, exactly as the checker wrote it: also when every rule holds. Never redraw, trim, or merge it. The checker wrote no chart: put the reason from its chart notes under Not checked.
- Each path the checker prints for a `BROKEN` rule is one `question` finding. It names the rule, the path number as the checker prints it, the boxes the path marks in the resource's chart in the State flow chapter, and the `file:line` of each step. It draws no diagram of its own. A `NEVER` goal is one `question` finding. An `UNKNOWN` rule goes under Not checked.

## E Security

Follow `security-diff-review` on the change, with the base from the brief. Its report already has the Finding fields and importance: return its findings as they are, each with an id. Leave out the path of the folder it writes to: the files there describe defects that are not fixed yet, and the report must not point to them. The lines it lists as not tested go under Not checked. The skill is not installed: the lane goes under Not checked, with the reason `security-diff-review is not installed`.

## F Architecture

Follow `architecture` in review mode. Its Not checked line goes under Not checked.

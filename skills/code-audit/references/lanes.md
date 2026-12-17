# Lanes

Each lane is one session, one subagent, or one turn of yours. It reads the change brief, checks only what its section says, and returns findings by [Finding](../SKILL.md#finding). Every lane is read only: it writes nothing in the repo, and it reports what a skill would fix instead of fixing it.

## Gates

| Lane | Checks | Gate open when the change has |
| --- | --- | --- |
| A Code | principles, duplication, comments | `source` or `test`. Only `dependency`: rule 3 of `principle-boundaries` only |
| B Tests | test design | `source` |
| C Fit | patterns, ADR | any kind but only `docs` or only `generated` |
| D State | state flow | `schema`, or `source` that writes stored state |
| E Security | security | any kind but only `docs` |
| F Architecture | architecture | `source` that adds a file, a module, a type, a public function or method, or an import between modules that was not there |

F stays closed for a change that only bumps versions, edits config, docs or formatting, renames, or changes at most three lines of logic.

## A Code

1. **Principles.** Check the code the change adds or changes against the Rules of `principle-boundaries`, `principle-data-abstraction`, `principle-dont-repeat-yourself`, `principle-error-handling`, `principle-functions`, and `principle-naming`. Each skill's own trigger does not matter here: check every one. Skip each Workflow. Code the change does not touch counts only when the change copies it or builds on it.
2. **Duplication.** When the change adds code, search the whole repo for each rule, constant, format, mapping, and block of logic it adds, by rules 3, 5 and 6 of `principle-dont-repeat-yourself`. Each copy is a finding that names the one place it should use.
3. **Comments.** Check every comment in the files the change edits, the whole file, by `comment-root-cause`. Report each one with the row of its table it falls under and what that skill would do with it.

## B Tests

Follow `test-design` in review mode (its `references/review.md`) on the behavior the change adds or changes. A missing situation, a test that checks the same thing as another, and a test that breaks a rule of review.md are `medium`. A missing basis is a `question`.

## C Fit

1. **Patterns.** For each thing the change does, find how this codebase already does it: `AGENTS.md`, the code standards file it points to, the standards in `docs/align/`, and the nearest code that does the same. A change that does it another way is a finding that names the existing pattern and its file. A way that is simpler or easier to read is a finding only with a source: a standard, an exemplar in the repo, or the language's official guide. No source: `question`.
2. **ADR.** The change needs an ADR when it adds a dependency, adds a pattern the repo does not use yet, changes a schema or a public API, departs from a code standard, or moves a why out of a comment under `comment-root-cause`. Look in `docs/adr/`, or where the repo keeps its ADRs. Report a needed ADR that is missing. Report an ADR the change adds or edits that does not follow the format of the newest ADR there, does not match the code, or contradicts an older ADR without superseding it.

## D State

Follow `check-state-flow` for each resource whose stored state the change writes, with these limits:

- Work only in its scratch folder outside the repo. When `docs/check-state-flow/<resource>/Model.java` exists, copy it there and update the copy to the change.
- Run Full steps 1, 2, 3, 5 and 6. Do not replay paths (step 4): replay writes tests. Skip steps 7 and 8, Fix and check again, and every write to `docs/check-state-flow/`.
- No JDK and the download fails: write no tests. Put the lane under Not tested.
- Return the chart from `chart/report.md` for each resource, as a `mermaid` code block, exactly as the checker wrote it: also when every rule holds. Never redraw, trim, or merge it. The checker wrote no chart: put the reason from its chart notes under Not tested.
- Each `BROKEN` rule is a `question` finding that points to the resource's part of the State flow chapter: the path number and the boxes it marks in that chart, and the `file:line` of each step. It draws no diagram of its own. A `NEVER` goal is a `question` too. An `UNKNOWN` rule goes under Not tested.

## E Security

Follow `security-diff-review` on the change, with the base from the brief. Its report already has the Finding fields and importance: return its findings as they are, each with an id, without the path of its temp folder, which names open defects. Its Things we did not test lines go under Not tested. The skill is missing: the lane goes under Not tested, with `setup-nstack-skills`.

## F Architecture

Follow `architecture` in review mode, scoped to the modules the change adds or edits. Leave out its top recommendation. Its Not checked line goes under Not tested.

# Auditors

Each runner runs one auditor on one part, pass, or resource. It reads its packet, checks only what its auditor's section says, and writes its result by [result-schema.md](result-schema.md). Every runner writes only what [Report only](../SKILL.md#rules-that-outrank-the-rest) allows, and it reports what a skill would fix instead of fixing it.

## Nothing to check

Every runner starts. It first reads the changed lines of its part, and sets `nothing_to_check` to the reason when its auditor's row below matches its part. A dependency file is a package manifest or a lockfile. Docs are markdown and other docs, ADRs, and a skill or a prompt written in markdown. Generated files are files a tool writes.

| Auditor | Checks | Nothing to check when the part, pass, or resource |
| --- | --- | --- |
| A Code | principles, duplication, comments | no production code, test code, or dependency file changed |
| B Tests | test design | no production code or test code changed |
| C Fit | patterns, ADR | every changed file is docs or generated |
| D State | state flow | no migration, database schema, or model of stored state changed, and no changed production code writes stored state |
| E Security | security | every changed file is docs, or `security-diff-review` finds nothing in the part for a security review (tests, lockfiles, vendored, generated, binary, translation) |
| F Architecture | architecture | no changed production code adds a file, a module, a type, a public function or method, or an import between modules that was not there; or the change is one that the Not for section of the `architecture` skill lists |

## What each runner reads

Read every file from the head tree of the brief, not from the checkout: line numbers in the scope file and in a finding are lines of the head. Read the context of your part in the scope file before you check: `parts[].context` for auditors A, B, C, and E, `auditors.F.passes[]` for auditor F. Read every entry. A line range of a function sees the whole function, or its first line when `whole` is `false`, and its `borders`: read them, so a problem that crosses into the part before or after is seen. The lines of other parts are read only: report a finding there only when your own changed lines cause it.

| Auditor | Reads | Unit |
| --- | --- | --- |
| A Code | its part's changed lines; the whole functions they are in; the callers and callees in `relations`; the imports; the whole repo for duplication | one part |
| B Tests | the behavior its part adds or changes, and the tests that cover it: callers in `relations` that are test code, and the repo's tests for those functions | one part |
| C Fit | its part; `AGENTS.md`; `docs/adr/`; `docs/align/`; the nearest code that does the same thing | one part |
| D State | every writer of its resource in the whole repo, whatever part or module it is in | one resource, never split by part, size, or folder |
| E Security | its part, the callers its input comes from, and the callees its output goes to | one part |
| F Architecture | every file of its pass, whole, with the module's interface, dependencies, and dependents | one pass |

## A Code

Production code or test code changed: run the three checks below, and also rule 3 of `principle-boundaries` on each changed dependency file. Neither changed, but a dependency file did: check only rule 3 of `principle-boundaries`, on each changed dependency file.

1. **Principles.** Check the code the change adds, changes, or touches against the Rules of every skill whose name starts with `principle-`, in the skills folder this skill is in. Touched means the whole function a changed line is in, as the Boy Scout rule of those skills says, and a caller whose call the change breaks. Each skill's own trigger does not matter here: check every one. Skip each Workflow. Other code counts only when the change copies it or builds on it.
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

Auditor D works per resource, never per part: a model holds only when it holds every writer, and a split by part or folder would hide the race between two writers.

**The survey runner** reads every part's changed lines and `auditors.D.stateHints` in the scope file, and lists each resource whose stored state the change writes, and each resource that a changed migration, database schema, or model of stored state names, as `resources` with ids `r1` and up. It returns no findings. No resource: `nothing_to_check` with the reason, and an empty list.

**Each resource runner** follows `check-state-flow` for its one resource, with these limits:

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
- For each resource, return from `chart/report.md`, unchanged: the paragraph that starts with "A box is marked", the `mermaid` fence under it, and the `Chart notes:` list. Do this also when every rule holds. Do not put the file or the fence inside another fence. Never redraw, trim, or merge a chart. No `mermaid` fence in `report.md`: return its `Chart notes:` list under Not checked.
- Each path the checker prints for a `BROKEN` rule is one `question` finding. Fill its **State flow** field: the resource, the path number as the checker prints it, and the boxes the path marks. Its Scenario gives the `file:line` of each step. A `NEVER` goal is one `question` finding, with a State flow field that has no path number. An `UNKNOWN` rule goes under Not checked.

## E Security

Follow `security-diff-review` in part mode on your part: give it the brief (scope file, commits file, head tree), your part id, and your runner folder. Its part mode maps each finding to the fields of [result-schema.md](result-schema.md) and sets its importance: return its findings as they are, each with an id. When it says its part has nothing for a security review (only tests, docs, lockfiles, and the like), set `nothing_to_check` to the reason it gives. Leave out the path of the folder it writes to: the files there describe defects that are not fixed yet, and the report must not point to them. The lines it lists as not tested go under Not checked. The skill, or the `security-audit` skill it needs, is not installed: return no findings, and one Not checked line with the reason `security-diff-review is not installed` or `security-audit is not installed`. Never install a skill during a review: `setup-nstack-skills` changes files, and this skill is report only.

## F Architecture

Follow `architecture` in review mode on your pass: the files of the pass, whole, with the module's interface, dependencies, and dependents from the scope file. A pass that holds only part of a huge module still judges the module: say which files it read. Its Not checked line goes under Not checked.

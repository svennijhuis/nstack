# Advise

`/setup-agents-md advise` audits the steering file and the docs around it, and says what to fix. It reads. It never writes, never runs a project command, never clones, and never opens a secret file. In a home repo it asks which repo first, as in [home-repo.md](home-repo.md). With `all` it audits every repo in the repo list of that file and prints one table with the repo as the first column. Skills, always-applied rules, and other loaded instruction text are `/setup-agents-md prose`.

## Steps

1. Do Create and Update steps 1 to 4 from the skill, without drafting anything.
2. Run the checks below. Each finding is one row.
3. Print the table, worst first, then the summary line.

## The checks

### Root file

| Finding | Severity |
| --- | --- |
| No `AGENTS.md` | high |
| A `CLAUDE.md` or `.claude/CLAUDE.md` with text of its own. Two files to keep true. | high |
| A `CLAUDE.md` in a folder above the repo, or a `CLAUDE.local.md` in it, and no `CLAUDE.md` in the repo that imports `AGENTS.md`. Claude Code skips `AGENTS.md`. | high |
| A `.claude/CLAUDE.md` whose only line is `@AGENTS.md`. It imports nothing and hides `AGENTS.md`. | high |
| An `AGENTS.md` in a part's folder. Its lines belong in the root file. | medium |
| Claude Code in use, `claude --version` older than 2.1.277 or no answer, and no `CLAUDE.md` that imports `AGENTS.md` | high |
| A start, build, or test command that a script, the manifest, or the pipeline defines, with no line for it | high |
| A part with no commands, a pipeline with no line, or a line for a part or pipeline that is gone | medium |
| A deploy or apply command with no word on how it runs | medium |
| Two instructions that contradict | high |
| A command that no script, manifest, or pipeline defines, and that is not marked `Not in the code.` An Install line for the restore the project files show counts as defined. | high |
| A command that runs on one system or shell only: a backslash in a path, a path whose case differs from the file on disk, a path into a tool folder whose layout differs per system, a shell glob, pipeline task syntax or a pipeline variable, or a script for one shell called directly | high |
| A flag that skips restore or build, on a line that does not say which line must run first, or a test that skips the build with another configuration than the Build line | high |
| A stack with a restore or install step of its own, and no Install line | medium |
| A path that does not exist. The `docs/adr/`, `GLOSSARY.md`, and `docs/agents/code-standards.md` that the Decisions, Terms, and Code standards sections name do not count when the file does not exist yet. | high |
| Root file over about 60 lines, not counting the Parts section. One row. | low, medium past about 100 |
| A folder tree or a list of file paths | medium |
| Rules for one area only, in the root file and outside that part's block | medium |
| A procedure with steps that could be a skill | medium |
| A style rule a linter or formatter could check | low |
| Obvious advice, vague rules, or ALL-CAPS commands | low |
| No Decisions, Terms, or Code standards section | medium |
| A `Designs in progress` line and no open design | low |

### Docs

| Finding | Severity |
| --- | --- |
| A doc that explains how the code works | medium |
| A spec, PRD, or plan for a feature that has shipped | medium |
| A `tech-design` folder whose status is `abandoned`, or `committed` when the person says the feature has shipped | medium |
| A doc or a code standards line that says something a type, a test, or a lint rule could enforce. The Fix names which one. | low |
| A topic file nothing points at | low |
| A pasted code snippet that differs from the code now | medium |
| Auto-generated steering text left as written | low |

### Decisions

| Finding | Severity |
| --- | --- |
| A commit that reverts a commit which added or changed an ADR, with no ADR marking the revert | high |
| An ADR whose status says `Superseded by` or `Reverted by` a file that does not exist | high |
| A merged ADR whose `Change` names a commit or pull request that cannot be found, or still says `this pull request` | low |
| An ADR body edited after merge, seen in `git log -p` | medium |
| A merged change that adds a dependency with no ADR in the same change, last 30 days | low |
| Decision text in a spec, plan, or comment with no ADR | low |

To find reverts, read `git log --grep="This reverts commit"` and, for each reverted commit, check whether it touched `docs/adr/` or `DECISIONS.md`. In a shallow clone, say the check covers only the history on disk. In a folder with no git, skip the checks that read git history and say so.

### Home repo

Only when the target is in a home repo setup. On the home repo's own `AGENTS.md`, the size check counts only the lines above `## Repos`. Skip six Root file checks there, because `setup-home-repo`'s layout has no such sections: no start, build, or test command; a part or pipeline with no line; no Decisions, Terms, or Code standards section; a command that runs on one system or shell only; a flag that skips restore or build; no Install line.

| Finding | Severity |
| --- | --- |
| An ADR, glossary, or topic file in the home repo about one child repo | medium |
| A child repo `AGENTS.md` that repeats the home repo's text | low |
| A rule in the home repo `AGENTS.md` for only one child repo | medium |
| A `tech-design` folder in the home repo about one child repo. It belongs in that repo. | low |
| An abandoned `tech-design` folder in the home repo, or a `committed` one the person says has shipped, whose decisions are not ADRs in the child repos | medium |

## Output

```text
Sev     Kind      Item                       Finding                                         Fix
high    decision  docs/adr/2026-10-02-redis  commit 4f2a1c9 reverted it, no revert ADR       add a revert ADR, set status to Reverted by
high    root      AGENTS.md:14               no script defines the test command              use the one the pipeline runs, or delete the line
medium  root      AGENTS.md:20-48            folder tree                                     delete it
medium  docs      docs/specs/checkout.md     feature shipped in #212                         move the why to an ADR, delete the spec
low     root      AGENTS.md                  84 lines                                        move testing rules to docs/agents/testing.md

5 findings: 2 high, 2 medium, 1 low.
Fix them with /setup-agents-md.
```

- The Fix cell is one concrete action.
- With no findings, say the steering file is clean and stop.
- After the table, at most three lines of advice no check covers, only with evidence. Example: decisions appear in pull request descriptions but never as ADRs, so suggest a line in the pull request template.

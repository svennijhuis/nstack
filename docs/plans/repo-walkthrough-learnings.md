# Plan: what nstack takes from repo-walkthrough

Source: [GoogleCloudPlatform/devrel-demos `agents/repo-walkthrough`](https://github.com/GoogleCloudPlatform/devrel-demos/tree/main/agents/repo-walkthrough), added in [PR #1567](https://github.com/GoogleCloudPlatform/devrel-demos/pull/1567). nstack takes the way it is built. It does not take the HTML, the voice, the video, or its limits.

## Status

Built in [PR #44](https://github.com/svennijhuis/nstack/pull/44). Where the build differs from the plan below, this table says so.

| Step | Status | Where |
| --- | --- | --- |
| 0. `check-skills.py` | done. It also runs the script tests, the examples, and the `check-state-flow` self-test | `scripts/check-skills.py` |
| 1. Scope script | done. Callers and callees come from a word search with `git grep`. Language servers and `ctags` are not used yet | `skills/code-audit/scripts/scope-change.mjs` |
| 1b. Security in parts | done. Each part gets its own pair of commits, because `build-packet.cjs` takes commits, not paths. Exit `4` on a part builds the packet again with twice the budget | `skills/security-diff-review/SKILL.md` |
| 2. Gate | done | `skills/code-audit/scripts/gate.mjs`, `references/result-schema.md` |
| 3. Architecture per module | done, with `scope-change.mjs modules` | `skills/architecture/SKILL.md` |
| 4. Ready-check | done for checks 1 to 6 and the shape of `gaps.md`. Not built: matching empty Dependencies cells to gap rows | `skills/tech-design/scripts/ready-check.mjs` |
| 5. Check installed | done, with `--prereqs` | `skills/setup-nstack-skills/scripts/check-installed.mjs` |
| 6. `compatibility` | done for the six skills that need a tool | each `SKILL.md` |
| 7. Examples | done for the scope, the modules, and a design. Not made: a full `code-audit` and `align-code` report, which need a real run | `examples/` |

Auditor D works in two steps: a survey runner lists the resources, then there is one runner per resource.

## Three rules for every step

1. **Never stop, never drop.** Every changed file is reviewed, whatever the size of the change. Their script keeps 24 files and drops the rest. `security-diff-review` today stops at 80 KB with exit `4`. Both go: a change that is too big for one pass is split into parts, and every part is reviewed. When a part is still too big, it is split again: module, then file, then function, then line ranges of one function. The only files left out are files that are not code (`lockfile`, `binary`, `generated`, `vendored`), and each is named under Not checked.
2. **No ranking.** Every file gets the same review. A one-line change can be the bug. The order of the parts does not matter, because none is skipped.
3. **Each auditor reads its own unit.** How far an auditor looks, and how it splits a big change, follows what it checks. The split is never one rule for all.
4. **Split down to lines, run the parts in parallel.** A part that is too big is split again: module, then file, then function, then line ranges. Each part runs in its own session or subagent, by the runner order `code-audit` already has (new session, else subagent, else one after another in this session). The orchestrator starts every part itself, so there is still no nested fan-out. More work means more parts, never a stop.
5. **Every part keeps what is around it.** However small a part is, it gets its context with it: the whole function its lines are in, the lines just before and after the part (read only, so a bug across a part border is seen), the callers and callees of its changed functions, and the imports of its file. When a part plus its context does not fit, the part gets smaller. The context never gets cut. When the context alone does not fit (a function with 200 callers), the callers are spread over extra parts, each with the changed function in full.
6. **Proof that everything was reviewed.** The scope script writes a coverage map: each changed line, and the part that holds it. The gate checks that every changed line is in a part, that every part returned a result, and that every part had its context. A line no part covered is a bug in the scope script: the gate fails, the script is fixed, and the change is scoped again. The report ends with the count: changed lines, lines reviewed, parts, runners.

## The picture

The diagram is in [docs/skills/code-audit/review-flow.md](../skills/code-audit/review-flow.md).

## What each auditor reads, and how it splits

| Auditor | Reads | A big change splits into | Why this unit |
| --- | --- | --- | --- |
| A Code | the changed lines; the whole functions they are in (the first line of a function too big to send); the direct callers and callees of each changed function; the whole repo for duplication | parts by module, then file, function, lines | The Boy Scout rule of the `principle-*` skills covers "the code you add, change or touch", not only the diff. A changed signature breaks its callers. |
| B Tests | the behavior the change adds or changes, and the tests that cover it | parts by module, then file, function, lines | `test-design` needs the behavior and its tests together. |
| C Fit | the change, `AGENTS.md`, `docs/adr/`, `docs/align/`, and the nearest code that does the same thing | parts by module, then file, function, lines | A pattern is judged against the code that already does it. |
| D State | for each resource the change writes, **every** writer of that resource in the whole repo, whatever module it is in | one runner per resource. Never by size or folder: a resource with many writers gets more time, not a cut | A state model is only true when it holds every writer. A split by folder would cut a resource in half and hide the race between two writers. The rings do not apply: `check-state-flow` already finds the writers itself. |
| E Security | the changed lines, the callers its input comes from, and the callees its output goes to | one packet per module, then file, function, lines, each with its own gate | An attack path usually starts outside the changed lines. |
| F Architecture | every module the change lands in, whole: its public interface, who depends on it, and what it depends on | one runner per module. A huge module: one pass per group of files, each with the module's whole public interface and its dependents | The deletion test is about a module's shape, not the diff. |

## Steps, by skill

Each step is its own small PR. Steps 1 and 1b first: they hold the rules above.

### 0. Repo: `scripts/check-skills.py`

- Checks that every skill folder has a `SKILL.md` whose `name` matches the folder and has a `description`, that every relative link resolves, that no link in a skill leaves its folder (it breaks when a harness copies one skill alone), that the README table lists every skill, and that both plugin manifests are named `nstack`.
- No CI. Run it by hand before a merge: `python3 scripts/check-skills.py`.

### 1. `code-audit`: a script writes the scope

Today step 3 says "a diff too big for one auditor's context: split that auditor by folder". The model decides what is too big and how to split it, and it splits every auditor the same way.

- Add `skills/code-audit/scripts/scope-change`. It takes the same inputs as step 1 (PR, branch, range, path, or nothing) and writes JSON:
  - every changed file, with status and lines added and deleted, in path order. No ranking;
  - the non-code files it leaves out, each with its reason;
  - for each changed function: its direct callers and callees (file:line), and the tests that call it. It finds them by searching for the name, which works in any language; with a language server or `ctags`, it uses that;
  - for each changed file: its module, the module's public interface, and the modules it imports and that import it;
  - for each auditor: its parts, split by the table above, down to line ranges, each with its context (rule 5);
  - the coverage map: each changed line and the part that holds it (rule 6).
- Auditor D gets no parts from the script. It gets the list of resources the change writes, and finds every writer itself, as `check-state-flow` already does.
- Git calls are hardened, as theirs are: a `...` range resolves to the merge base, a ref that starts with `-` is refused, and `-c core.quotePath=false` keeps non-ASCII paths readable.
- Test on a fixture repo:
  - 60 changed files: all 60 reviewed, none dropped;
  - a one-line change in a small file: reviewed like the rest;
  - one generated file and one lockfile: named, left out;
  - a renamed file and a non-ASCII path;
  - a changed function with callers in two other modules: both callers in A and E;
  - one resource written from two modules: auditor D gets one pass with both writers;
  - one function of 3,000 changed lines: split into line ranges, each part with the whole function signature, its callers, and the lines around its borders; the coverage map holds every line;
  - a bug that crosses a part border: found, because each part sees the lines around it.

### 1b. `security-diff-review`: never stop at 80 KB

- Today: a diff over 80 KB ends with exit `4`, "the review is incomplete", and an offer to run again. New: the skill splits the change into packets of at most 80 KB, by module, then file, function, and line ranges, and reviews every packet, each with its own gate. The report merges them. It never ends incomplete because of size.
- The packets run in parallel, one session or subagent each, by the same runner order as `code-audit`. Its rule "Start no sub-agents" changes to: one runner per packet, started by this skill, and a runner starts nothing itself.
- Each packet also holds the callers and callees of its changed functions.
- `build-packet.cjs` is the pinned `cloudflare/security-audit-skill`, which nstack does not edit. First check whether it takes a list of paths. If not, `security-diff-review` gets a small wrapper that builds each packet's diff itself.

### 2. `code-audit`: findings as data, checked by a gate

The model writes data, a script rejects bad data. That is how their builder works, and how `security-diff-review`'s gate works already. Today the orchestrator checks the merge rules in prose, and that is where it drifts.

- Add `references/finding-schema.md`: each auditor returns JSON in the Finding shape.
- Add `scripts/gate`. It checks:
  - ids are unique and follow `A-3` / `A-p2-3`;
  - importance is one of the four values;
  - Where names a file in the scope, and a line that exists;
  - auditor D findings have State flow and no Visual;
  - every changed line is in the coverage map, and every part of every auditor returned a result;
  - after the merge, every id appears in Found by exactly once and the counts add up;
  - a merged row's importance is the highest of its proven findings.
- The model keeps the judgment: whether two findings are the same root problem, and Doubt lines.

### 3. `architecture`: whole modules

- **Review mode:** read every module the change lands in, whole, with its public interface and the modules on both sides of it. The deletion test runs on those modules, not on the diff.
- **With a path:** every module in that path, one pass each.
- **With nothing:** today it takes the 10 files changed most often in 90 days. That is a ranking, and it skips the rest. New: every module in the repo, one pass each. The report names every module it looked at.

### 4. `tech-design`: the structure checks of the ready gate become a script

- Ready-gate checks 1–6 are mechanical: the folder entries, header fields, all 15 headings in order, no blank section, the line budget, no open gap row. Move them into `scripts/ready-check`, which prints one `pass` or `fail` line per check, the same format the gate uses now.
- The model keeps the judgment checks (7 and up).
- Also check `gaps.md`: ids are unique, states are from the allowed list, and every Dependencies row has a gap for each empty field.

### 5. `setup-nstack-skills`: `--check` as a script

- Step 3 (installed, missing, differs) is a file-hash comparison against the pinned commit. Do it with a script that prints the plan table. The model only asks for approval and runs the install.
- The same script also checks what the skills need to run: a JDK 17 (`check-state-flow`), `node` and `git` (`security-diff-review`).

### 6. Every skill that needs a tool: `compatibility` frontmatter

- `check-state-flow`: JDK 17+, or it downloads one.
- `security-diff-review`: `node`, `git`, and the `security-audit` skill.
- `code-audit`: `git`, and `gh` for a pull request.
- The rest: leave the field out.

### 7. Examples

One per skill that writes a report, in `examples/<skill>/`, from a run on nstack itself:

- `code-audit` on a merged nstack PR (#41 or #42);
- `architecture` on `skills/`;
- a small `tech-design` folder;
- `align-code` on one standard.

Link each from its README row. Once steps 2 and 4 exist, `check-skills.py` checks the examples against their schemas, so an example can never drift from the rules.

## Not taken

- The HTML viewer, the voice, and the video.
- Their cap of 24 files, and their ranking by lines changed.
- CI: checks run by hand.

## Later

- `ui-audit`: [issue #43](https://github.com/svennijhuis/nstack/issues/43). Their browser test (`tests/test_ui_e2e.mjs`) is a good starting checklist.

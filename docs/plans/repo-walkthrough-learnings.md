# Plan: what nstack takes from repo-walkthrough

Source: [GoogleCloudPlatform/devrel-demos `agents/repo-walkthrough`](https://github.com/GoogleCloudPlatform/devrel-demos/tree/main/agents/repo-walkthrough), added in [PR #1567](https://github.com/GoogleCloudPlatform/devrel-demos/pull/1567). nstack takes the way it is built. It does not take the HTML, the voice, or the video.

## What they do that nstack does not do yet

| # | Learning | Where they do it |
| --- | --- | --- |
| L1 | A script reads the repo or diff first and hands the model a small, ranked packet. The model never reads the raw diff. | `fetch_repo.py`: it drops binaries, lockfiles, vendored and generated files, ranks by lines changed and then by how central the path is, keeps 24 files, and cuts each patch to 16 lines. |
| L2 | The model writes structured data against a written schema. A script rejects bad data before anything is shown. | `references/data-schema.md` plus `build_walkthrough.mjs`: it rejects edges to unknown nodes, cues for files the narration never names, and overlapping nodes. |
| L3 | Example outputs are in the repo, and the tests run the validator on them. One example is the skill run on its own repo. | `examples/self-walkthrough/`, `examples/diff-…/`, `tests/test_pipeline.mjs` |
| L4 | `--check-prereqs`, plus a test that the skill still works when its folder is copied alone. | `build_walkthrough.mjs --check-prereqs`, the standalone copy test in `TESTING.md` |
| L5 | `compatibility` in the frontmatter names what the skill needs to run. | `SKILL.md` frontmatter |
| L6 | Git arguments are hardened: `...` ranges resolve to the merge base, a ref that starts with `-` is refused, `core.quotePath=false` keeps non-ASCII paths readable. | `fetch_repo.py` `fetch_git_diff` |

The 24-file cap is theirs, not nstack's. nstack is close but not there: `security-diff-review` caps its packet at 80 KB. Beyond that it does not review the rest. It names the lines it left out, ends with exit `4` (review incomplete), and offers a second run. Step 1b replaces that with parts.

## Rules for every step

1. **Rank, never cut.** A script ranks files so the most important come first. It never drops a changed file. A change too big for one pass is split into parts, and every part is reviewed. Only files that are not code (`lockfile`, `binary`, `generated`, `vendored`) are left out, and each is named under Not checked with its reason.
2. **Look around the change, not only at it.** A review reads three rings:

   | Ring | What | Who needs it |
   | --- | --- | --- |
   | 1. The change | the changed lines | every auditor |
   | 2. Around it | the whole files the change touches, the direct callers and callees of every changed function, the tests for them | the `principle-*` skills (the Boy Scout rule: "the code you add, change or touch"), `principle-dont-repeat-yourself` (copies elsewhere), `test-design`, `security-diff-review` (where the input comes from) |
   | 3. The big parts | the modules the change lands in: their public interface, who depends on them, and what they depend on | `architecture`, and the fit auditor (existing patterns, ADRs) |

   The scope script writes all three rings, so no auditor has to guess how far to read.

## Steps, by skill

Each step is its own small PR. Order: the cheapest step that protects the rest goes first.

### 0. Repo: `scripts/check-skills.py` (done on this branch)

- Checks that every skill folder has a `SKILL.md` whose `name` matches the folder and has a `description`, that every relative link resolves, that the README table lists every skill, and that both plugin manifests are named `nstack`.
- Checks that no link in `skills/<name>/` leaves that folder (L4): such a link breaks when a harness copies one skill alone.
- No CI. Run it by hand before a merge: `python3 scripts/check-skills.py`.
- Next: when steps 1–4 add schemas, the script also validates every example against its schema (L3).

### 1. `code-audit`: a script scopes the change (L1, L6)

Today step 3 says "a diff too big for one auditor's context: split that auditor by folder". The model decides what is too big and how to split it, so two runs can split differently.

- Add `skills/code-audit/scripts/scope-change`. It takes the same inputs as step 1 (PR, branch, range, path, or nothing) and writes the brief as JSON:
  - **ring 1:** each changed file with status and lines added and deleted. Only files that are not code get a reason to be left out (`lockfile`, `vendored`, `generated`, `binary`). Tests and docs stay in: auditor B reads tests, and a doc can hold an ADR;
  - **ring 2:** for each changed function, its direct callers and callees (file:line) and the tests that call it. It finds them with a plain text search on the symbol name, which works in any language; when the repo has a language server or `ctags`, it uses that;
  - **ring 3:** the module (folder or package) of each changed file, its public interface (exports), and the modules that import it and that it imports;
  - files ranked by lines changed, then by how central the path is. The rank orders the work. It never cuts;
  - the split plan: when ring 1 plus ring 2 is too big for one auditor, parts by module under a byte budget, numbered from 1. A module is never split across parts, so ring 3 stays whole. Every changed file is in exactly one part.
- Every auditor gets the same rings and the same split. The auditors table says which rings each auditor reads (rule 2 above).
- Use L6 for the git calls: merge base for `...`, refuse refs that start with `-`, `-c core.quotePath=false`.
- Test: a fixture repo with 60 changed files (all 60 reviewed, none dropped), one huge generated file, one lockfile, a renamed file, a non-ASCII path, and a changed function with callers in two other modules (both in ring 2).

### 1b. `security-diff-review`: parts instead of exit 4

- Today a diff over 80 KB gives exit `4`, a review that is not complete, and an offer to run again. Replace that: when `scope-change` says the change is bigger than one packet, build one packet per part (by module, the same split as step 1) and review every part in turn, each with its own gate. The report merges every part. Exit `4` becomes rare: it happens only when a single module is bigger than the packet on its own, and then the skill splits that module by file.
- Each packet also gets ring 2 for its part: where the changed code's input comes from (callers) and where its output goes (callees). An attack path usually starts outside the changed lines.
- `build-packet.cjs` is the pinned `cloudflare/security-audit-skill`, which nstack does not edit. First check whether it takes a path list. If it does not, nstack builds each part as a narrower diff range and passes that, or adds a small wrapper inside `security-diff-review`.

### 2. `code-audit`: findings as data, checked by a gate (L2)

Today the orchestrator checks the merge rules in prose, which is where the model drifts: an id left out, a `question` raised to `high`, auditor D with a Visual.

- Add `references/finding-schema.md`: each auditor returns JSON in the Finding shape.
- Add `scripts/gate`, which checks every rule a script can check:
  - ids are unique and follow `A-3` / `A-p2-3`;
  - importance is one of the four values;
  - Where names a file in the brief, and a line that exists;
  - auditor D findings have State flow and no Visual;
  - after the merge, every id appears in Found by exactly once and the counts add up;
  - a merged row's importance is the highest of its proven findings.
- The model keeps the judgment: same root problem, Doubt lines. Same pattern as `security-diff-review`'s gate exit codes.

### 3. `architecture`: look at the big parts (L1)

Architecture is about the shape of modules, not the changed lines. A changed line in a module is only the reason to look at the whole module.

- **Review mode:** read ring 3 from `scope-change`: every module the change lands in, whole, with its public interface and the modules on both sides of it. The deletion test runs on those modules, not on the diff.
- **With nothing:** today it takes the 10 files changed most often in 90 days. Make that a script, and widen it to modules: rank modules by how often they change together with other modules (two folders that keep changing in the same commits point to a leaking seam) and by size. Take the top modules, not the top files.
- **Big repo:** split by module, one module per pass, every module in scope reviewed. No cap that drops a module. The report names every module it looked at.
- Add to the evidence (rule 4): the co-change count from `git log`, such as "`billing/` and `orders/` changed together in 14 of 20 commits".

### 4. `tech-design`: the structure checks of the ready gate become a script (L2)

- Ready-gate checks 1–6 are mechanical: the folder entries, header fields, all 15 headings in order, no blank section, the line budget, no open gap row. Move them into `scripts/ready-check`, which prints one `pass` or `fail` line per check, the same format the gate uses now.
- The model keeps the judgment checks (7 and up).
- Also check `gaps.md`: ids are unique, states are from the allowed list, and every Dependencies row has a gap for each empty field.

### 5. `setup-nstack-skills`: `--check` as a script (L4)

- Step 3 (installed, missing, differs) is a file-hash comparison against the pinned commit. Do it with a script that prints the plan table. The model only asks for approval and runs the install.
- The same script can run as `--check-prereqs` for the skills that need a runtime: JDK 17 (`check-state-flow`), `node` and `git` (`security-diff-review`).

### 6. Every skill: `compatibility` frontmatter (L5)

- `check-state-flow`: JDK 17+, or it downloads one.
- `security-diff-review`: `node`, `git`, and the `security-audit` skill.
- `code-audit`: `git`, and `gh` for a pull request.
- The rest: none. Leave the field out.

### 7. Examples (L3)

One per skill that writes a report, in `examples/<skill>/`, from a run on nstack itself:

- `code-audit` on a merged nstack PR (#41 or #42);
- `architecture` with nothing;
- a small `tech-design` folder;
- `align-code` on one standard.

Link each from its README row. Once steps 2 and 4 exist, `check-skills.py` validates the examples against their schemas, so an example can never drift from the rules.

## Not taken

- The HTML viewer, the voice, and the video: nstack reports are read in the terminal and in PRs.
- Their cap of 24 files. nstack ranks and splits, it never drops a changed file (rule 1).
- CI: checks run by hand.

## Later

- `ui-audit`: [issue #43](https://github.com/svennijhuis/nstack/issues/43). Their browser test (`tests/test_ui_e2e.mjs`) is a good starting checklist.

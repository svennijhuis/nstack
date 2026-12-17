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

Where nstack is already ahead, and stays the same: `security-diff-review` lists every file it left out with a reason and fails with exit `4` when lines were cut. Their script drops everything past file 24 and only reports a count.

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
  - each changed file with status, lines added and deleted, and a reason when it is left out (`test`, `doc`, `lockfile`, `vendored`, `generated`, `binary`, `translation`: the same words as `security-diff-review`);
  - files ranked by lines changed, then by how central the path is;
  - the split plan: parts by folder under a byte budget, numbered from 1.
- Every auditor gets the same file list and the same split. Every file left out goes under Things we did not check, with its reason.
- Use L6 for the git calls: merge base for `...`, refuse refs that start with `-`, `-c core.quotePath=false`.
- Test: a fixture repo with one huge generated file, one lockfile, a renamed file, and a non-ASCII path.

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

### 3. `architecture`: a script picks the scope (L1)

- "With nothing" means the 10 files changed most often in the last 90 days. Do that with a script, not by the model reading `git log`. Reuse the ranking from step 1.
- In review mode, take the module list from `scope-change`, so `code-audit` and `architecture` see the same change.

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
- A hard cap that drops files without naming them: nstack always lists what it did not check.
- CI: checks run by hand.

## Later

- `ui-audit`: [issue #43](https://github.com/svennijhuis/nstack/issues/43). Their browser test (`tests/test_ui_e2e.mjs`) is a good starting checklist.

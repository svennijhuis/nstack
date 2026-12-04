# Evals

This measures whether a skill's instructions change what an agent does. The first suite is [comment-root-cause](comment-root-cause/).

## Decision rule

Run the same tasks three ways: no skill, the full skill, and the full skill with one section removed. If removing a section does not lower the pass rate, that section is a candidate to delete. If it does, keep the section, or turn it into a check. Use this only for `--cli claude`. `codex` and `cursor` also load an installed copy of the skill, so a flat pass rate is not a reason to delete the section.

## Run

Python 3 and git, plus `claude`, `codex`, or `cursor-agent`. No extra packages. There is no GitHub Actions workflow.

```bash
python3 evals/comment-root-cause/check_graders.py
python3 evals/comment-root-cause/run.py --cli claude --section "Why is it there?"
```

`--cli` accepts `claude`, `codex`, or `cursor`. `NSTACK_EVAL_CLI` sets the same value. With neither set, the runner uses the first of those CLIs that is on PATH. The default is 5 runs of each variant. `--list-sections` prints the section names. `--tasks` limits the set. `--out results.md` also writes the table.

Each run copies that task's fixture into a temporary git repo, runs the CLI there, grades the copy, and deletes it. `--keep` leaves the copies. The grader is Python. It does not call a model. It runs the Python the agent wrote.

The five tasks are a why comment, a TODO that names a shortcut, a commented-out block, a required license header, and a `@generated` tool directive. A pass is the contract: comments in the Python files are gone, the license header and the tool directive stay, a why comment has an ADR under `docs/adr/`, and a shortcut is fixed or written up in `report.md`.

The skill text under test is pasted into the prompt. `claude` is started with `--disable-slash-commands`, so skills on disk stay out of that run. `codex` and `cursor-agent` also load skills from their own folders, so an installed copy of this skill is in those runs as well. `--cli cursor` runs `cursor-agent`, or `agent` when that is the name on PATH.

The table includes seconds and tokens when the CLI reports them. Seconds are wall clock when the CLI reports no duration. The tokens column is `n/a` when the CLI reports no counts.

Edits stay in the temporary repo. The runner passes `claude --dangerously-skip-permissions`, `codex exec --sandbox workspace-write`, or `cursor-agent --print --force --trust`.

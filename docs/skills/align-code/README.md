# align-code

Make every part of the code do the same thing the same way, so the code is worth copying. Say "align the code" or type `/align-code`.

## Why

Agents copy the code near the change. A bad pattern copied once is two, then four. This skill finds every place the code does one thing in more than one way, lets you pick the way, reports what does not match, and rewrites it one standard at a time. It aligns code to standards and principles. Nothing more.

## How a run works

It follows wayfinder: a map, a list of gaps, one decision per session.

1. `/align-code new <name>`: agree the scope, discover the areas (every seed area stays on the list, active or n/a), write the list into `align.md`, and wait. After you add or drop areas, start one survey subagent per survey gap. Skip `n/a`.
2. `/align-code <name>`: one session, one gap. Each survey counts every variant and judges it against a cited source. You choose the standard.
3. `/align-code <name> report`: the report gate checks every area on the list. On pass, the report lists each standard, its exemplar, and the files that do not match.
4. `/align-code <name> apply`: rewrites one standard per session on a local branch `align/<name>`. You approve the file list first. If the repo's linter can enforce the standard, the rule goes in at `error` first, the linter fixes what it can, and the rest is fixed by hand. If it cannot, it is all fixed by hand. Build and test must pass, and lint too when the repo has one. Never pushes.

Every applied standard is kept, so the next change does not bring back the old way. A lint rule at `error` that covers the whole scope keeps it. Otherwise, apply writes one line in the code standards file that `AGENTS.md` points at (`docs/agents/code-standards.md` by default, made by `setup-agents-md`): the standard in one sentence and its exemplar. A rule that covers only part of the standard, or only some files, gets a line for the rest. `align.md` records `Kept by` for each standard. With no pointer to a standards file in `AGENTS.md`, apply stops and names `/setup-agents-md`.

The majority does not win. Every variant is judged, even a variant used everywhere, and questions come in order of danger: bad and common first, then bad, then only inconsistent.

## Output

`docs/align/<yyyy-mm-dd>-<name>/`: `align.md` (the report), `gaps.md`, `log.md`, `survey/`. Code, linter config, and the code standards file change only in `apply`, on a local branch.

## With the other nstack skills

Uses `grilling`, `domain-modeling`, `research`, `codebase-design`, `code-review`, `comment-root-cause`, and `writing-for-agents`. `/setup-nstack-skills` installs them.

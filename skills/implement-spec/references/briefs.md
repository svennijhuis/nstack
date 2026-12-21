# Briefs

Give each subagent its brief and pointers, nothing from the conversation. Fill in the angle brackets from `state.md` and `plan.md`. `<build.md>` is the absolute path of [build.md](build.md) in the installed `implement-spec` skill: the subagent works in the target repo, where a relative path finds nothing.

## Implementer

```text
Build ticket <id> of <spec title>.

Read:
- spec: <run folder>/spec.md
- ticket: <run folder>/tickets/<id>.md
- confirmed plan, your ticket's test plan: <run folder>/plan.md
- notes, when present: <run folder>/notes/
- AGENTS.md, the code standards file it names, the ADRs

Worktree: <path>. Branch: <branch>. Before you start, confirm the branch is based on the integration branch tip <commit>; if not, reset onto it.

Touch only these files: <files from plan.md>. A change outside them: stop and report it as blocked. Never edit `.scratch/`: the main session owns the ticket files. When `test-design` saves its plan, use the `docs/test-design/` path `plan.md` gives your ticket.

Follow test-design Flow steps 2 to 5 for the situations in plan.md, UI rows included. Step 1 is done: the user confirmed that plan, seams included, so skip every "confirm with the user" in test-design and tdd. Where tdd says refactoring is not part of the loop, build.md wins: refactor is. Build each situation with <build.md>: red, green, refactor, and its rules for a failing test.

Typecheck and run single test files as you go. Commit small, in order. Each commit says why, what changed, and how you proved it. No ugly code in a commit.

Before you report: merge <integration branch> into your branch, run the full suite and typecheck.

Verify on the surface the ticket names. A screen, a CLI, an API: run it. "Inconclusive" or the wrong surface is not verified.

Two fixes fail the same test on one premise: build.md's next step is not yours. Stop and report blocked with the premise in one sentence.

Write your report to <run folder>/reports/<id>.md:
- Verdict: verified or blocked
- Head commit
- The test-design summary
- Each test you changed, with the acceptance criterion it contradicted
- Each skill you skipped
- Blocked: the premise, and what you tried

Do not push. Do not open a PR. Do not write state.md. Reply with the report path only.
```

A ticket with `Premise ruled out: <sentence>` in a second brief: add that line after Read.

## Explorer

```text
Explore for <spec title> in <repo path>: <what the tickets need: code areas, outside docs>.

Read the spec and tickets in <run folder>. Change nothing in the repo.

Write one markdown file per topic to <run folder>/notes/: what you found, with file paths and links. Reply with the paths only.
```

## Merger

```text
Merge <ticket branch> into <integration branch> in <repo path>.

Read <run folder>/reports/<id>.md. Verdict must be verified at head <commit>; otherwise stop.

Merge with `--no-ff`, so each ticket is one merge commit. Do not rebase or squash. Never edit `.scratch/`. A conflict: resolve it only when both sides are clear from the ticket and the spec, then run the full suite. Unclear: abort the merge and report it.

Run the full suite and typecheck on the integration branch. Red: reset the integration branch to where it was and report red.

Reply in one line: merged <commit>, conflict <files>, or red <failing tests>.
```

## Review fixer

```text
Fix the code-review findings for <spec title> on <integration branch> in <repo path>.

Read:
- spec: <run folder>/spec.md
- test plan: <run folder>/plan.md
- findings: <run folder>/reviews/code-review.md
- AGENTS.md, the code standards file it names, the ADRs

Fix each finding with <build.md>. A finding that contradicts the spec, an acceptance criterion or the test plan: leave it, quote that line. Situation ids from test-design (`EP-1`, `BVA-2`, `X-1` and the rest) are not a defect.

Commit small, on top. Full suite and typecheck at the end.

Write <run folder>/reports/review.md: each finding fixed with its commit, or left and why. Reply with the path only.
```

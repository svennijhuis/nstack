---
name: setup-verify-gate
description: Use when the user wants one verify command for a repo, a rule that forbids claiming tests or the build are green without a fresh run, or a CI check that flags weakened tests and loosened checks in a pull request.
---

A coding agent can make a red suite look green: claim a pass it never ran, skip a test, delete an assertion, or turn a check off. This skill sets up three things against that: one deterministic verify command, the Gate Function the agent follows, and a lean CI scan that flags weakened tests and loosened config in the pull request diff. It adds no local hooks. Writing new tests stays free, so `test-design` red then green works as before.

## Rules that outrank the rest

**Gate Function.** Never claim tests, typecheck, lint, or the build are green without fresh output and exit code 0 from a run in this session, after the last change. A previous run, a file read, a log from another machine, or a guess is not a pass.

**Never weaken a test to get green.** Adding a test or an assertion is always fine. Adding a skip, focus, or xfail, deleting or loosening an assertion, lowering a coverage threshold, or turning a lint rule or strict flag off is not, unless the person asks for it. Fix the code, or report the failure.

**Read only until the plan is approved.** Inventory, draft, show the plan. Write nothing before a yes.

**Never invent a command.** Each step comes from the scripts, the manifest, or the pipeline. Where the code has none, ask the person once, with the stack's standard command as the recommended answer.

**One owner for `AGENTS.md`.** `setup-agents-md` owns it, and its `## Commands` rules decide the form. This skill adds one Verify line there. When `## Commands` is missing and the person wants to go on, create that section with only the Verify line. Add no other section and no policy text.

**Never push.** Commit on a local branch. The person pushes.

## Invocation

| Typed after `/setup-verify-gate` | Does | Writes |
| --- | --- | --- |
| nothing | Setup, or Update when the files exist: propose only what changed | After approval |
| `advise` | One row per gap: missing or empty verify script, missing Verify line, a Verify line whose script is gone, missing scanner or workflow | Never |
| anything else | Print this table | Never |

## Setup

1. **Inventory.** Read `AGENTS.md`, the package manifest, scripts, linter, typecheck, and test runner config, and `.github/workflows/`. Learn the real typecheck, lint, build, and unit test commands, by the same steps as `setup-agents-md` Commands step 2. Never open `.env` or another secret file.
2. **Draft.** Copy [verify-fast.sh](scripts/verify-fast.sh) to `scripts/verify-fast.sh` and fill its steps (below). Copy [scan-test-and-config-diff.py](scripts/scan-test-and-config-diff.py) to `scripts/` and draft the workflow from [ci-guardrail.md](references/ci-guardrail.md). Draft the Verify line.
3. **Show the plan.** One table: file, action (create, change, leave), and why. Wait for a yes.
4. **Apply.** If tracked files have uncommitted changes, stop and report it. Create a local branch `verify-gate/<yyyy-mm-dd>`, with `-2` then `-3` when taken. Write the approved files, `chmod +x` both scripts, add the Verify line, and commit only the files the plan names.
5. **Prove it.** Run `bash scripts/verify-fast.sh` and `python3 scripts/scan-test-and-config-diff.py --fail-on none`. Report both exit codes and any printed lines. A red baseline does not undo the setup: report it.
6. **Report.** One outcome per plan row, the branch to push, and the Gate Function in one sentence.

## Fill verify-fast.sh

Each step is one line: `run_step <name> '<command>'`, the command as one quoted string, run by bash from the repo root. Example: `run_step test 'npm test'`. Shell syntax works inside the quotes: `run_step test 'cd web && npm test'`. Uncomment the lines the repo has, in the order typecheck, lint, build, unit test, and delete the rest. Use a test command that runs once and exits, never a watch mode. Keep the unit tests fast: a slow end-to-end suite stays in CI.

A pass prints nothing and exits 0. A fail prints `verify-fast: <step> failed (exit N): <command>` and at most 60 error lines, and exits with the step's code. With no step filled it prints `verify-fast: no steps configured` and exits 1, so an empty script can never pass.

## The Verify line

Follow `setup-agents-md` [Commands](../setup-agents-md/SKILL.md#commands-by-default) step 4: one command per line, named for what it runs. Put it under `## Commands`, or in the part's block under `## Parts`, after the Test and Lint lines:

```markdown
- Verify (typecheck, lint, build, unit tests): `bash scripts/verify-fast.sh`. Before you call a change done, run it: only its fresh exit 0 counts as green.
```

Name only the steps the script runs. When `AGENTS.md` or `## Commands` is missing, say so and suggest `setup-agents-md` first. If the person wants to go on, create `## Commands` with only this line. When a Verify line already runs a different command, show both and ask which stays.

## When this is the wrong answer

Say so before you build.

- The person wants new tests or a test plan. That is `test-design`.
- The person wants `AGENTS.md` written or trimmed. That is `setup-agents-md`.
- The repo has no test runner, build, typecheck, or lint. Ask what green means here before writing a script with no steps.

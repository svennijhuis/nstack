---
name: setup-verification-loop
description: Use when the user wants one verify command, a gate that forbids claiming tests or the build are green without a fresh run, hooks that block test tampering, or a lean CI guardrail for skips, deleted assertions, and loosened checks.
---

A coding agent that can edit tests can make a red suite look green. This skill sets one deterministic verify command, a Gate Function the agent must follow, hooks that block unauthorized test edits, and a lean CI scan that still runs when a shell command bypasses a local hook. `AGENTS.md` stays lean: after the person confirms the plan, add one Verify line under `## Commands`.

## Rules that outrank the rest

**Gate Function.** Never claim tests, typecheck, lint, or the build are green without fresh command execution output and exit code 0 from that run. A previous run, a file read, a log from another machine, or a guess is not a pass. Run `bash scripts/verify-fast.sh` (or the Verify line in `AGENTS.md`) and read the exit code.

**Read only until the plan is approved.** Inventory the repo, draft the files, show the plan table. Write nothing before a yes.

**Keep `AGENTS.md` lean.** Add one line under `## Commands`: the Verify command. Do not paste hook policy, CI policy, or this skill into the steering file.

**Never invent a command.** Typecheck, lint, build, and unit test commands come from the scripts, the manifest, or the pipeline. Where the code has none, ask the person once, with the stack's standard command as the recommended answer.

**Never push.** Commit on a local branch. The person pushes.

**Hooks are a local brake. CI is the backstop.** A local hook can miss a shell rewrite. The GitHub Actions guardrail still scans the pull request diff.

## The words

The **verify command** is `bash scripts/verify-fast.sh`. It runs typecheck, lint, build, and unit tests, stays quiet on pass, and on fail prints the step name plus at most 60 relevant error lines. The **Gate Function** is the rule above. A **test file** is a file under `test/`, `tests/`, `__tests__/`, `spec/`, or `specs/`, or a file named like `*.test.*`, `*.spec.*`, `test_*.py`, `*_test.go`, `*Test.java`, or `*Tests.cs`. **`ALLOW_TEST_EDITS=1`** is the explicit override that lets a hook allow a test file change.

## Invocation

The person types `/setup-verification-loop`. Read the first word after it.

| Typed | Mode | Writes |
| --- | --- | --- |
| nothing | Detect, then Setup or Update | After approval |
| `advise` | Report what is missing or drifted. Change nothing. | Never |
| `help` | The card below | Never |

```text
/setup-verification-loop         set up or refresh the verify command, hooks, and CI guardrail
/setup-verification-loop advise  say what is missing. changes nothing
/setup-verification-loop help    this card
```

Any other first word: print the help card and stop.

## Setup and Update

Same steps. Update proposes only what changed.

1. **Inventory.** Read `AGENTS.md`, the package manifest, scripts, linter config, typecheck config, test runner, `.claude/settings.json`, `.cursor/hooks.json`, and `.github/workflows/`. Learn the real typecheck, lint, build, and unit test commands. Detect harnesses in use: Claude Code when `.claude/` or `CLAUDE.md` exists, Cursor when `.cursor/` exists. Ask when neither sign is on disk. Never open `.env` or another secret file.
2. **Draft.** Fill [verify-fast.sh](#verify-fastsh) with the commands from step 1. Draft the harness files the person uses: [claude-hooks.md](references/claude-hooks.md), [cursor-hooks.md](references/cursor-hooks.md). Draft [ci-guardrail.md](references/ci-guardrail.md). Copy `scripts/scan-test-and-config-diff.py` from this skill to `scripts/scan-test-and-config-diff.py` in the repo.
3. **Show the plan.** One table: file, action (create, merge, leave), and why. Show the drafted Verify line. Wait for approval.
4. **Apply.** If the repo has uncommitted changes to tracked files, stop and report it. Work on a new local branch `verify-loop/<yyyy-mm-dd>`, with `-2` then `-3` when that name is taken. Write the approved files. Merge hook config into an existing settings file: add the new hook entries, leave every other key. `chmod +x` the scripts. Add the Verify line under `## Commands` in `AGENTS.md`. When that section is missing, add the section with that one line. Commit only the files the plan names.
5. **Prove the loop.** Run `bash scripts/verify-fast.sh`. Report the exit code and, on fail, the printed lines. Run `python3 scripts/scan-test-and-config-diff.py --fail-on none` on the working tree and report the summary. A red verify run does not undo the setup: report it. On Claude Code the Stop hook blocks the first stop; if verify is still red, report that and finish.
6. **Report and stop.** One outcome per plan row, the branch to push, and the Gate Function in one sentence.

Done when `scripts/verify-fast.sh` exists and is executable, the Verify line is in `AGENTS.md`, each confirmed harness has its hooks, the scanner and the workflow are in the repo, and step 5 has run.

## The Verify line

After the yes, add only this under `## Commands`:

```markdown
- Verify: `bash scripts/verify-fast.sh`. Run it before you finish a change. Never claim tests or the build are green without its fresh output and exit code 0.
```

When the repo already has a Verify line that runs a different command, show both and ask which one stays.

## verify-fast.sh

Write `scripts/verify-fast.sh`. Fill each step from the inventory, replace the placeholder with unquoted words, and uncomment the line. Example: `run_step test npm test`, never `run_step test "npm test"`. Drop a step the repo does not have. Keep the quiet-on-pass and 60-line fail cap. Leave the no-steps guard until at least one `run_step` is uncommented, then delete those two lines.

```bash
#!/usr/bin/env bash
# Quiet on pass. On fail, print the step and at most 60 relevant error lines.
set -u
set -o pipefail

root=$(git rev-parse --show-toplevel 2>/dev/null || pwd)
cd "$root" || exit 1

max_lines=60

relevant() {
  local text="$1"
  local filtered
  filtered=$(printf '%s\n' "$text" | grep -E -i 'error|fail|exception|assert|ERR!' || true)
  if [[ -n "$filtered" ]]; then
    printf '%s\n' "$filtered" | tail -n "$max_lines"
  else
    printf '%s\n' "$text" | tail -n "$max_lines"
  fi
}

run_step() {
  local name="$1"
  shift
  local out status
  set +e
  if [[ $# -eq 1 ]]; then
    out=$(bash -c "$1" 2>&1)
  else
    out=$("$@" 2>&1)
  fi
  status=$?
  set -e
  if [[ $status -ne 0 ]]; then
    printf 'verify-fast: %s failed (exit %s)\n' "$name" "$status"
    relevant "$out"
    exit "$status"
  fi
}

set -e
# Fill from the repo. Drop a step the repo does not have.
# run_step typecheck TYPECHECK_COMMAND
# run_step lint LINT_COMMAND
# run_step build BUILD_COMMAND
# run_step test UNIT_TEST_COMMAND

# Uncomment every step the repo has. Leave this guard so an empty script cannot pass.
echo "verify-fast: no steps configured" >&2
exit 1
```

A pass prints nothing and exits 0. A fail prints one header line and at most 60 more lines, then exits with the step's code.

## Gate Function, in every later task

After this skill has run, every coding task in the repo follows it:

1. Make the change.
2. Run `bash scripts/verify-fast.sh`.
3. Read the fresh output and the exit code.
4. Claim green only when the exit code is 0. On any other code, fix the failure or report it. Do not edit a test to make the command pass unless the person set `ALLOW_TEST_EDITS=1` or asked for a test change.

## Advise

Read the same files as inventory. Print one row per gap: missing verify script, missing Verify line, missing hook for a harness in use, missing scanner, missing workflow, a Verify line whose script is gone. Change nothing.

## With the other nstack skills

This skill works alone. `setup-agents-md` owns the rest of `AGENTS.md`. After this skill adds the Verify line, a later `setup-agents-md` run keeps that line: it is a command the code now defines. `test-design` still owns which tests to write. This skill only stops a silent weakening of the tests and the checks that already exist.

## When this is the wrong answer

Say so before you build.

- The person wants a full test plan or new coverage. That is `test-design`.
- The person wants `AGENTS.md` rewritten. That is `setup-agents-md`. Add the Verify line here, and leave the rest of the steering file to that skill.
- There is no test runner, no build, and no typecheck. Ask what "green" means in this repo before you write a script that runs nothing.

---
name: e2e-journeys
description: Use when the user asks to add, set up, or extend end-to-end tests for critical user journeys, or to make a Playwright suite that one command can run. Not for unit, integration, or situation tests: those stay with `test-design`. Writes 5 to 10 journeys to `docs/e2e-journeys.md`, waits for a person to approve the list, isolates the environment, uses `playwright-cli` only to explore, gets one journey green, then adds the rest one by one and records the command in `AGENTS.md`.
---

An end-to-end test walks the app the way a person would. The contract with the agent is: do not change the test, make this pass. The suite covers the journeys you would want to be woken for. It does not cover every screen.

This skill follows Addy Osmani's seven-step end-to-end workflow and turns each step into a gate. A gate that fails stops the flow. Journey shape: [journeys.md](references/journeys.md). Stack setup: [stacks.md](references/stacks.md). Smell checker: [check-e2e-smells.py](scripts/check-e2e-smells.py).

## When

| Moment | Do |
| --- | --- |
| The person asks for end-to-end tests, a Playwright suite, or critical user journeys | Run Flow from gate 1 |
| `docs/e2e-journeys.md` exists and the person asks to add a journey | Update the list at gate 1, then gate 2. Continue through gates 3-5 unless those gates already passed in this repo; only then start at gate 6. |
| Unit, integration, or TMAP situations | Not this skill: `test-design` |
| A click-through of one screen during test design | Not this skill: `test-design` |

## Rules that outrank the rest

**A gate that fails stops the flow.** Do not write the next artifact, and do not skip a gate to save time.

**No test before the person approves the list.** Gate 2 is a human review. A list the agent wrote is not approved.

**`playwright-cli` explores. It never runs the suite.** Deterministic execution is `npx playwright test` or `dotnet test`. If the `playwright-cli` skill is missing, run `setup-nstack-skills` to copy the skill folder. If the `playwright-cli` command is missing, use `npx playwright cli` when Playwright 1.59 or newer is present (`npx --no-install playwright --version`). Otherwise install `@playwright/cli`. Stop only when neither `playwright-cli` nor `npx playwright cli` runs.

**The environment is isolated.** A Testcontainer or an isolated test database, seeded with fixed data. Never the development database, never production.

**Locators are accessible.** `getByRole`, `getByLabel`, `getByTestId` (and the .NET `GetByRole`, `GetByLabel`, `GetByTestId`). Wait for a visible result. Never a hardcoded wait.

**Never weaken a test to make it pass.** A failing journey is a bug in the app or a wrong expected result. Ask which, then fix that. Do not skip, do not loosen the check, do not special-case the test user.

**End-to-end tests do not replace `test-design`.** Situations at inner seams still get their own tests.

## Flow

Each gate is pass or fail. Write the pass evidence in the summary.

1. **Inventory.** Read the codebase, the routes, and any existing specs. Write 5 to 10 critical user journeys to `docs/e2e-journeys.md` by [journeys.md](references/journeys.md). Pick journeys you would want to be woken for: sign up, sign in, pay, and the ways those fail. Leave out cosmetic flows.
   - Pass: the file lists 5 to 10 journeys, each with an id, a start state, the steps, and an observable result that can fail.
   - Fail: zero journeys, more than 10, a journey with no observable result, or a journey that is not critical. Fewer than 5 fails unless the person confirms the product has no more critical journeys; then list every critical one and write why the list is shorter.

2. **Human review.** Show the list. Ask the person to approve it, to cut a journey, or to add one. Checking the list is the most important step: the rest builds on it. The code shows what the app can do. It does not show what the business cares about.
   - Pass: the person approves the list in this conversation, or `docs/e2e-journeys.md` already has `Reviewed: yes` from an earlier approval and this run did not change the list.
   - Fail: no approval. Stop. Write no test.

3. **Isolated environment.** Set up the stack in [stacks.md](references/stacks.md). Start a Testcontainer or an isolated test database. Seed deterministic data with fixed ids, fixed clocks, and one user per journey. Each test starts from that seed. No shared leftover state.
   - Pass: one command (or the test fixture that command starts) brings up the app and the database, seeds, and tears down. A second run sees the same seed.
   - Fail: the suite talks to a shared development database, needs a person to start a service, or seeds with the clock or with random values.

4. **Explore, then write the test.** Walk the journey in the isolated app with `playwright-cli` or `npx playwright cli` (snapshot, click, fill, `generate-locator`). Copy accessible names into the test. Write the test with `getByRole`, `getByLabel`, or `getByTestId` only. Run it with `npx playwright test` or `dotnet test`. Never pass `playwright-cli` or `npx playwright cli` as the test runner, and never commit a recorded explore session as the suite.
   - Pass: the test file uses only those locators, waits for a visible result, and is executed by the stack's test command.
   - Fail: a CSS chain, an XPath, a hardcoded wait, or a run that only succeeded inside `playwright-cli` or `npx playwright cli`.

5. **One journey, one command.** Pick a complex journey that uses most of the system, such as checkout. Make that one journey green with one command that starts the isolated environment, seeds, and runs the test. Read the test: it is the pattern for the rest. Break the feature on purpose once and confirm the test fails, then restore it.
   - Pass: the one command exits 0, and the same command failed when the feature was broken.
   - Fail: the journey needs more than one command, a manual login, or a started service the command does not start. The test still passes after the feature is broken: the test is wrong.

6. **Expand, smell-check, run twice.** Add the remaining journeys one by one. After each new journey, run `python3 <e2e-journeys-skill-dir>/scripts/check-e2e-smells.py <e2e-test-paths>`, where `<e2e-journeys-skill-dir>` is the installed skill folder and `<e2e-test-paths>` are the repo's end-to-end test files or folders, then run the suite twice in a row with the same one command. A flake is a bug: fix the wait, the seed, or the locator. Do not retry until it passes.
   - Pass: the smell checker exits 0, and both consecutive runs exit 0.
   - Fail: the smell checker exits non-zero, or the two runs disagree.

7. **Record the command.** Put the single end-to-end command in `AGENTS.md`, in Commands (or on the Test line). One command. The agent must be able to run it with no extra step.
   - Pass: `AGENTS.md` names that command.
   - Fail: the command is missing, or `AGENTS.md` lists a different command from the one that passed gate 6.

## Summary

The journey ids, the approval, the isolated database, the one command, each smell-checker run, both consecutive suite runs, the `AGENTS.md` line, and each gate that failed with the reason.

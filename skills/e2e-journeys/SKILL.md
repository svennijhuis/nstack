---
name: e2e-journeys
description: Use when the user asks to add, set up, or extend end-to-end tests for critical user journeys, or to make a Playwright suite that one command can run. Not for unit, integration, or situation tests: those stay with `test-design`. Writes 5 to 10 journeys to `docs/e2e-journeys.md`, waits for a person to approve the list, runs the app against Testcontainers with fixed seed data, uses `playwright-cli` only to explore, gets one journey green, then adds the rest one by one and records the command in `AGENTS.md`.
---

An end-to-end test walks the app the way a person would. The contract with the agent is: do not change the test, make this pass. The suite covers the journeys you would want to be woken for. It does not cover every screen.

The flow has seven gates. A gate that fails stops the flow. Journey shape: [journeys.md](references/journeys.md). Stack setup: [stacks.md](references/stacks.md). Smell checker: [check-e2e-smells.py](scripts/check-e2e-smells.py). After a change to the checker, run `python3 <skill-dir>/scripts/test/self_test.py` and add a case to `<skill-dir>/scripts/test/cases/` for the fixed bug.

## When

| Moment | Do |
| --- | --- |
| The person asks for end-to-end tests, a Playwright suite, or critical user journeys | Run Flow from gate 1 |
| `docs/e2e-journeys.md` exists and the person asks to add a journey | Add it to the list at gate 1, then gate 2. Run gates 3 to 5 unless the suite already passes them, then gate 6. |
| Unit, integration, or TMAP situations | Not this skill: `test-design` |
| A click-through of one screen during test design | Not this skill: `test-design` |
| A release reached the test environment | Run the smoke journeys with `BASE_URL` set to the recorded test URL |

## Rules that outrank the rest

**A gate that fails stops the flow.** Do not write the next artifact, and do not skip a gate to save time.

**No test before the person approves the list.** Gate 2 is a human review. A list the agent wrote is not approved.

**`playwright-cli` explores. It never runs the suite.** Deterministic execution is `npx playwright test` or `dotnet test`. If the `playwright-cli` skill is missing, run `setup-nstack-skills` to copy the skill folder. If the `playwright-cli` command is missing, use `npx playwright cli` when Playwright 1.59 or newer is present (`npx --no-install playwright --version`). Otherwise install it: `npm install -g @playwright/cli`. Stop only when neither `playwright-cli` nor `npx playwright cli` runs.

**Testcontainers, never a real database or a real dependency.** The database and every service the app needs run in Testcontainers (or the stack's container equivalent, such as an Aspire AppHost), seeded with fixed data. Never a shared development, staging, or production database. Never a live external service: a third-party service the app calls (payments, email) is a container fake or a stub the test owns, never the live one and never its hosted test mode. These isolation rules apply to local and CI runs. The only exception is the post-release smoke run against the Test URL recorded in `docs/e2e-journeys.md`.

**Local first, the test environment second.** By default the suite runs locally and in CI against Testcontainers: every journey, the gate before a merge. After a release to the test environment, the same suite may run there with `BASE_URL` set: no containers, only the smoke journeys ([journeys.md](references/journeys.md)), each safe to repeat, with a dedicated test user and data it creates with an `e2e-` prefix. The suite runs only against the test URL recorded in `docs/e2e-journeys.md`. Any other URL, production above all, stops the run before the first test. An agent may explore the test environment with `playwright-cli` and report what it finds. It never changes the suite: a finding becomes a journey only after gate 2.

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

3. **Isolated environment.** Set up the stack in [stacks.md](references/stacks.md). Start the database and every service the app calls in Testcontainers, or the stack's container equivalent. Seed by [journeys.md](references/journeys.md): fixed ids, a fixed clock, one user per journey.
   - Pass: one command (or the test fixture that command starts) starts the containers and the app, seeds, and tears down. A second run sees the same seed.
   - Fail: in a local or CI run, the suite connects to a database or a service outside its own containers (a shared development, staging, or production database, a live third-party API or its hosted test mode), needs a person to start a service, keeps a data volume between runs, or seeds with the clock or with random values.

4. **Explore, then write the test.** Walk the journey in the isolated app with `playwright-cli` or `npx playwright cli` (snapshot, click, fill, `generate-locator`). Copy accessible names into the test, and use only the accessible locators above. Run it with `npx playwright test` or `dotnet test`. Never pass `playwright-cli` or `npx playwright cli` as the test runner, and never commit a recorded explore session as the suite.
   - Pass: the test file uses only those locators, waits for a visible result, and is executed by the stack's test command.
   - Fail: a CSS chain, an XPath, a hardcoded wait, or a run that only succeeded inside `playwright-cli` or `npx playwright cli`.

5. **One journey, one command.** Pick a complex journey that uses most of the system, such as checkout. Make that one journey green with one command that starts the isolated environment, seeds, and runs the test. Read the test: it is the pattern for the rest. Break the feature on purpose once and confirm the test fails, then restore it.
   - Pass: the one command exits 0, and the same command failed when the feature was broken.
   - Fail: the journey needs more than one command, a manual login, or a started service the command does not start. The test still passes after the feature is broken: the test is wrong.

6. **Expand, smell-check, run twice.** Add the remaining journeys one by one. After each new journey, run `python3 <skill-dir>/scripts/check-e2e-smells.py <e2e-test-paths>` from the repo root. `<skill-dir>` is the folder this `SKILL.md` is in. `<e2e-test-paths>` are the repo's end-to-end test files or folders. Fix every printed `file:line`. Then run the suite twice in a row with the same one command. A flake is a bug: fix the wait, the seed, or the locator. Do not retry until it passes.
   - Pass: the smell checker exits 0, and both consecutive runs exit 0.
   - Fail: the smell checker exits non-zero (2 means a wrong path or no test file found), or either run fails.

7. **Record the command.** Put the single end-to-end command in `AGENTS.md` as one line in the shape `setup-agents-md` writes, such as ``- Test (end-to-end): `npx playwright test` `` or ``- Test (end-to-end): `dotnet test tests/App.E2E` ``. Put it under `## Commands`, or under the matching part when the file uses `## Parts`. If `AGENTS.md` or that section is missing, add only that section and line. Change no other line: `setup-agents-md` owns the rest of the file. Keep the repo's own command if it already starts the containers and runs the suite. The agent must be able to run it with no extra step.
   - Pass: `AGENTS.md` names that command.
   - Fail: the command is missing, or `AGENTS.md` lists a different command from the one that passed gate 6.

## Summary

The journey ids, the approval, the containers the suite starts, the one command, each smell-checker run, both consecutive suite runs, the `AGENTS.md` line, and each gate that failed with the reason.

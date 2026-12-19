# Journeys

The inventory is the contract. Every later gate reads `docs/e2e-journeys.md`. A journey the file does not list gets no end-to-end test.

## Pick the list

Ask what you would want to be woken for in the middle of the night. Signing up, signing in, and paying are usually on the list. Changing an avatar is usually not. Then add the ways those journeys fail: a payment declined, an item out of stock, a sign-in with the wrong password.

Keep 5 to 10 journeys. More than 10 is a fail: cut until the list is the critical set. Fewer than 5 is a fail unless the person confirms the product has no more critical journeys.

Each journey is one user goal from a start state to an observable result. Split a journey when two results can fail independently. Do not write a journey for layout, fonts, or how a screen looks.

## File

Write `docs/e2e-journeys.md` in the repo under test. If the file already exists, update it. Do not start a second inventory.

```markdown
# E2E journeys

Reviewed: no

| Id | Journey | Why it is critical | Start | Steps | Observable result |
| --- | --- | --- | --- | --- | --- |
| J-1 | Shopper checks out | Payment; wake-up | seeded shopper, one item in cart | sign in, pay | confirmation shows the order id and the total; the order appears in history |
| J-2 | Payment is declined | Money path fails closed | seeded shopper, one item in cart | sign in, pay with a declined card | the page names the decline; history has no new order |
```

`Reviewed` stays `no` until the person approves the list. Then set it to `yes`. A later change to a row sets it back to `no` until the person approves again.

Ids are `J-1`, `J-2`, and so on. The test name starts with that id.

The observable result is a literal the test can check: a heading, a total, a row in history. "Works" and "handles errors" fail the gate.

Check the result at more than one point when a single check is easy to fake. After checkout, assert the confirmation total and that the order is in history.

## Human review

Show the table. Ask the person to approve it, cut a journey, add one, or correct an expected result. An expected result copied from a bug in the running app is still wrong: if the list and the app disagree, ask which one is the basis.

Write no end-to-end test, and change no existing end-to-end test, before that approval.

## Isolation and seed

Each test starts from a known seed. Every journey has its own user and its own rows, so tests do not depend on each other and can run in parallel.

The seed uses fixed ids, fixed emails, and a fixed clock. No `Math.random`, no `Date.now`, no `Guid.NewGuid`.

Reset to the seed before each test, or give each worker its own database. Leftover rows from the previous test are a fail.

A payment provider, mail, or any service you cannot run locally is a mock or that provider's test mode. The app, the database, and those mocks all start from the one command.

## Explore, then execute

`playwright-cli` or `npx playwright cli` is for walking the running app: open, snapshot, click, fill, read accessible names, `generate-locator`. Use it to learn the labels. Then close it.

The suite runs only with `npx playwright test` or `dotnet test`. A green explore session is not a passing test.

Find each control the way a person does: by role and name, by label, or by test id when the control has no accessible name. Wait for the confirmation, the error, or the next heading. Never wait a fixed number of milliseconds.

## First journey

Pick a complex journey that uses most of the system, such as checkout. That forces sign-in, seed, and third-party services to work once. Get that journey green with the one command before writing the next test.

Read that test. Later journeys copy its fixture, its seed, and its locator style.

If a new test fails, ask whether the test or the app is wrong before changing either. A real bug stays a failing test until the app is fixed.

## Expand

Add one journey, make it green, run the smell checker, run the suite twice. Then the next journey.

```sh
python3 <e2e-journeys-skill-dir>/scripts/check-e2e-smells.py <e2e-test-paths>
```

`<e2e-journeys-skill-dir>` is the installed skill folder. `<e2e-test-paths>` are the repo's end-to-end test files or folders, including a `*.E2E` project. Any non-zero exit is a fail. Fix every printed `file:line` before the next run.

Two consecutive suite runs must both exit 0. A pass then a fail is a flake. Treat it as a bug.

## Record the command

After gate 6 passes, write the one command in `AGENTS.md`. Example lines:

- TypeScript: `E2E: npx playwright test`. Run it before you finish a change that can break a journey.
- .NET: `E2E: dotnet test tests/App.E2E`. Run it before you finish a change that can break a journey.

Keep the repo's own command if it already starts the isolated environment and runs the suite. The line still names one command.

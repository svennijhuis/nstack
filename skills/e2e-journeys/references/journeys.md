# Journeys

The inventory is the contract. Every later gate reads `docs/e2e-journeys.md`. A journey the file does not list gets no end-to-end test.

## Pick the list

Ask what you would want to be woken for in the middle of the night. Signing up, signing in, and paying are usually on the list. Changing an avatar is usually not. Then add the ways those journeys fail: a payment declined, an item out of stock, a sign-in with the wrong password.

Each journey is one user goal from a start state to an observable result. Split a journey when two results can fail independently. Do not write a journey for layout, fonts, or how a screen looks.

## File

Write `docs/e2e-journeys.md` in the repo under test. If the file already exists, update it. Do not start a second inventory.

```markdown
# E2E journeys

Reviewed: no
Test URL: none

| Id | Journey | Why it is critical | Start | Steps | Observable result | Smoke |
| --- | --- | --- | --- | --- | --- | --- |
| J-1 | Shopper checks out | Payment; wake-up | seeded shopper, one item in cart | sign in, pay | confirmation shows the order id and the total; the order appears in history | yes |
| J-2 | Payment is declined | Money path fails closed | seeded shopper, one item in cart | sign in, pay with a declined card | the page names the decline; history has no new order | no |
```

`Reviewed` stays `no` until the person approves the list. Then set it to `yes`. A later change to a row sets it back to `no` until the person approves again.

`Test URL` is the one deployed test environment the `@smoke` journeys may run against; `none` keeps the suite local. The person sets it, and a change to it sets `Reviewed` back to `no`. Smoke is `yes` only for a journey that is safe to repeat there; its Playwright test carries the `@smoke` tag, and its .NET test has `[Trait("Category", "smoke")]`.

Ids are `J-1`, `J-2`, and so on. The test name starts with that id.

The observable result is a literal the test can check: a heading, a total, a row in history. "Works" and "handles errors" fail the gate.

Check the result at more than one point when a single check is easy to fake. After checkout, assert the confirmation total and that the order is in history.

## Human review

Show the table. Ask the person to approve it, cut a journey, add one, or correct an expected result. An expected result copied from a bug in the running app is still wrong: if the list and the app disagree, ask which one is the basis.

Before that approval, write no end-to-end test and change no existing one.

## Seed

Each test starts from a known seed. Every journey has its own user and its own rows, so tests do not depend on each other and can run in parallel.

The seed uses fixed ids, fixed emails, and a fixed clock. No `Math.random`, no `Date.now`, no `crypto.randomUUID`, no `Guid.NewGuid`, no `DateTime.Now`.

Reset to the seed before each test, or give each worker its own container. Leftover rows from the previous test are a fail.

These seed and reset rules apply to the local Testcontainers run. A smoke run against the recorded Test URL uses the dedicated test user and `e2e-` prefixed data, and never resets that environment.

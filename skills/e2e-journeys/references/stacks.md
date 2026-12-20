# Stacks

Use the stack the repo already has. Add Playwright only when the repo has no end-to-end runner. The one command must start the containers and the app, seed, run the suite, and tear down.

The database and every service the app calls run in containers the test run starts. A third-party service (payments, email) is a container fake, such as a mail catcher, or a stub server the fixture starts. Point the app's base URL for that service at the fake. Never a real database server, never the live service, never its hosted test mode. These rules apply to local and CI runs; the only exception is the smoke run with `BASE_URL` set (`SKILL.md`, Local first).

## TypeScript / Next.js + Playwright

### Install

From the app folder, with the repo's package manager:

```sh
npm init playwright@latest
npx playwright install --with-deps chromium
npm install -D testcontainers @testcontainers/postgresql
```

Use the Testcontainers module for the database the app uses, and `GenericContainer` for a service fake that has no module.

Keep tests in `e2e/` or `tests/e2e/`, named `*.spec.ts`. One file per journey, or one file per feature with one test per journey id.

### Containers and seed

With `BASE_URL` set, start none of this: see Config.

Start Postgres with Testcontainers. Point `DATABASE_URL` at that container. Apply migrations, then seed.

A worker-scoped fixture is the usual shape: each Playwright worker starts its own container, its own Next.js server on a free port, and its own seed. Playwright's `webServer` is run-level, so it cannot give each worker its own database. Use `webServer` only when the suite runs with one worker against one container.

Seed with fixed values: fixed ids, fixed emails, a fixed password hashed by the app's own hash function, and one user per journey. Never the clock or random values.

### Config

`playwright.config.ts` sets `testDir`, `fullyParallel`, and a `baseURL` that the fixture or `webServer` owns. With `BASE_URL` set, the config checks it against the recorded test URL, sets `baseURL` from it, starts no containers, fixture server, or `webServer`, and sets `grep: /@smoke/`. Trace on first retry is fine. Do not set a global `timeout` as a substitute for waiting on a locator.

The one command is `npx playwright test`. If the repo wraps that in a package script, record the script. The script is still one command.

### Test pattern

One test per journey, named by its id (`J-1 shopper checks out`). Use `getByRole`, `getByLabel` or `getByTestId`, and end each step that matters with an `expect` on a visible result.

Explore against the fixture's `baseURL`. Run `npx playwright test e2e/checkout.spec.ts` until J-1 is green, then the full `npx playwright test`.

## .NET / Aspire + Microsoft.Playwright

### Install

The test project references the AppHost and these packages:

```xml
<PackageReference Include="Aspire.Hosting.Testing" />
<PackageReference Include="Microsoft.Playwright" />
<PackageReference Include="Microsoft.NET.Test.Sdk" />
```

Install browsers once per machine:

```sh
pwsh bin/Debug/net10.0/playwright.ps1 install --with-deps chromium
```

Use the target framework the test project builds. Name the project `*.E2E` (for example `tests/App.E2E`), or put the tests under an `e2e` folder, so a directory scan of the smell checker finds them.

### Containers

With `BASE_URL` set, start none of this: see Test pattern.

`DistributedApplicationTestingBuilder` starts the AppHost for the test run, and `AddPostgres` runs Postgres in a container. That is the stack's container equivalent of Testcontainers. Two things keep rows between runs, and the test run must have neither: a data volume (`WithDataVolume()`) and a persistent container lifetime (`ContainerLifetime.Persistent`).

Gate `WithDataVolume()` in the AppHost on a configuration value, such as `UseVolumes`, and have the fixture start the AppHost with `--environment=Testing` and that value off. Setting the value does nothing without the gate. If the AppHost always mounts a volume and you may not change it, remove the volume mounts (`ContainerMountAnnotation` with type `Volume`) from every resource in the fixture, after `CreateAsync` and before `BuildAsync`.

Start the app, then wait with `app.ResourceNotifications.WaitForResourceHealthyAsync` until the frontend resource is healthy, and take its URL from `app.GetEndpoint`. Wait until the frontend resource is healthy. Never `Thread.Sleep` or `Task.Delay` for startup.

A connection string or parameter in the AppHost that points at a real server or a live service gets a container fake in the Testing environment instead.

Share the AppHost and the browser across the class with `IAsyncLifetime` (xUnit), or the matching one-time setup of the repo's test framework. Give each test its own browser context.

Seed through the app's test API or a seed job the AppHost runs in Testing. Reset or recreate the database between tests when journeys write.

If the repo has no Aspire AppHost, start the database and the service fakes with Testcontainers for .NET (for example `Testcontainers.PostgreSql`), point the app at their connection strings, and still run the suite with `dotnet test`.

### Test pattern

One test per journey, named by its id (`J1_ShopperChecksOut`). Use `GetByRole`, `GetByLabel` or `GetByTestId`, and `Expect` from `Microsoft.Playwright.Assertions` on a visible result. The smell checker fails `[Fact(Skip = "...")]`, so do not commit one.

The one command is `dotnet test` on the end-to-end project, for example `dotnet test tests/App.E2E`. That command starts the AppHost through the fixture. Do not ask the person to run `aspire run` first. With `BASE_URL` set, the fixture checks it against the recorded test URL, starts no AppHost or Testcontainers, uses `BASE_URL` as the frontend URL, and the run is `dotnet test tests/App.E2E --filter Category=smoke`, with `[Trait("Category", "smoke")]` on each smoke journey.

Explore against the frontend URL the AppHost assigned.

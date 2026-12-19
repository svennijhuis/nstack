# Stacks

Use the stack the repo already has. Add Playwright only when the repo has no end-to-end runner. The one command must start the containers and the app, seed, run the suite, and tear down.

The database and every service the app calls run in containers the test run starts. A third-party service (payments, email) is a container fake, such as a mail catcher, or a stub server the fixture starts. Point the app's base URL for that service at the fake. Never a real database server, never the live service, never its hosted test mode.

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

Start Postgres with Testcontainers. Point `DATABASE_URL` at that container. Apply migrations, then seed.

A worker-scoped fixture is the usual shape: each Playwright worker starts its own container, its own Next.js server on a free port, and its own seed. Playwright's `webServer` is run-level, so it cannot give each worker its own database. Use `webServer` only when the suite runs with one worker against one container.

Seed with fixed values:

```ts
await db.user.create({
  data: {
    id: "user-shopper-1",
    email: "shopper@example.test",
    passwordHash: await hash("correct-horse"),
  },
});
```

### Config

`playwright.config.ts` sets `testDir`, `fullyParallel`, and a `baseURL` that the fixture or `webServer` owns. Trace on first retry is fine. Do not set a global `timeout` as a substitute for waiting on a locator.

The one command is `npx playwright test`. If the repo wraps that in a package script, record the script. The script is still one command.

### Test pattern

```ts
import { test, expect } from "@playwright/test";

test("J-1 shopper checks out", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Sign in" }).click();
  await page.getByLabel("Email").fill("shopper@example.test");
  await page.getByLabel("Password").fill("correct-horse");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByRole("button", { name: "Add to cart" }).click();
  await page.getByRole("link", { name: "Cart" }).click();
  await page.getByRole("button", { name: "Pay now" }).click();
  await expect(page.getByRole("heading", { name: "Order confirmed" })).toBeVisible();
  await expect(page.getByTestId("order-total")).toHaveText("$40.00");
  await page.getByRole("link", { name: "Orders" }).click();
  await expect(page.getByRole("row", { name: /J-1/ })).toBeVisible();
});
```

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

`DistributedApplicationTestingBuilder` starts the AppHost for the test run, and `AddPostgres` runs Postgres in a container. That is the stack's container equivalent of Testcontainers. Two things keep rows between runs, and the test run must have neither: a data volume (`WithDataVolume()`) and a persistent container lifetime (`ContainerLifetime.Persistent`).

Gate the volume on configuration in the AppHost:

```csharp
var postgres = builder.AddPostgres("postgres");
if (builder.Configuration.GetValue("UseVolumes", true))
{
    postgres.WithDataVolume();
}
```

`UseVolumes=false` in the fixture does nothing without that gate. If the AppHost always mounts the volume and you may not change it, strip the volume mounts in the fixture. The strip must run after `CreateAsync` and before `BuildAsync`:

```csharp
var appHost = await DistributedApplicationTestingBuilder
    .CreateAsync<Projects.AppHost>(["--environment=Testing", "UseVolumes=false"]);
foreach (var resource in appHost.Resources)
{
    foreach (var mount in resource.Annotations.OfType<ContainerMountAnnotation>().ToList())
    {
        if (mount.Type == ContainerMountType.Volume)
        {
            resource.Annotations.Remove(mount);
        }
    }
}
var app = await appHost.BuildAsync();
await app.StartAsync();
await app.ResourceNotifications.WaitForResourceHealthyAsync("web");
var frontendUrl = app.GetEndpoint("web").ToString().TrimEnd('/');
```

Wait until the frontend resource is healthy. Never `Thread.Sleep` or `Task.Delay` for startup.

A connection string or parameter in the AppHost that points at a real server or a live service gets a container fake in the Testing environment instead.

Share the AppHost and the browser across the class with `IAsyncLifetime` (xUnit), or the matching one-time setup of the repo's test framework. Give each test its own browser context.

Seed through the app's test API or a seed job the AppHost runs in Testing. Reset or recreate the database between tests when journeys write.

If the repo has no Aspire AppHost, start the database and the service fakes with Testcontainers for .NET (for example `Testcontainers.PostgreSql`), point the app at their connection strings, and still run the suite with `dotnet test`.

### Test pattern

```csharp
[Fact]
public async Task J1_ShopperChecksOut()
{
    await using var context = await _browser!.NewContextAsync();
    var page = await context.NewPageAsync();
    await page.GotoAsync(_frontendUrl!);
    await page.GetByRole(AriaRole.Link, new() { Name = "Sign in" }).ClickAsync();
    await page.GetByLabel("Email").FillAsync("shopper@example.test");
    await page.GetByLabel("Password").FillAsync("correct-horse");
    await page.GetByRole(AriaRole.Button, new() { Name = "Sign in" }).ClickAsync();
    await page.GetByRole(AriaRole.Button, new() { Name = "Add to cart" }).ClickAsync();
    await page.GetByRole(AriaRole.Link, new() { Name = "Cart" }).ClickAsync();
    await page.GetByRole(AriaRole.Button, new() { Name = "Pay now" }).ClickAsync();
    await Expect(page.GetByRole(AriaRole.Heading, new() { Name = "Order confirmed" }))
        .ToBeVisibleAsync();
    await Expect(page.GetByTestId("order-total")).ToHaveTextAsync("$40.00");
}
```

`Expect` comes from `Microsoft.Playwright.Assertions`. The smell checker fails `[Fact(Skip = "...")]`, so do not commit one.

The one command is `dotnet test` on the end-to-end project, for example `dotnet test tests/App.E2E`. That command starts the AppHost through the fixture. Do not ask the person to run `aspire run` first.

Explore against the frontend URL the AppHost assigned.

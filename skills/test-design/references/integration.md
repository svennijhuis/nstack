# Real-service integration

Use this when the behavior talks to a database, a cache, or a queue, and a mock of that service would hide the defect. The situations stay those of the main technique. This file chooses the seam: a real service the test starts, or a fake.

Life-cycle cases already say to test at the seam that owns the entity ([lifecycle.md](lifecycle.md)). This file says when that seam is the real engine.

## Decision

Start the real service when any of these is true:

- The query, the schema, a unique or foreign-key constraint, a transaction, or an isolation level is part of the behavior.
- An in-memory stand-in speaks a different dialect than production (SQLite for Postgres, a dictionary for Redis).
- Cache expiry, an atomic increment, or key eviction is part of the behavior.
- The repo already starts this service in its tests.

Keep a fake or a mock when any of these is true:

- The dependency is a paid or third-party API the test must not call: a payment provider, a mail sender, a maps API. Pin its contract with a fake at the boundary (`tdd`, `principle-boundaries`).
- The situation is a failure of the call ([data.md](data.md), Failures): cannot connect, timeout, refused, rate limited. Force that failure with a stub. A real service rarely fails on demand.
- The behavior is pure domain logic with no I/O.
- Docker or the service cannot start in this environment. Say so in the summary and use the closest seam the repo already has.

An in-memory store is enough only when it matches the production engine's rules for this behavior. When it does not, start the real engine.

A mock of the repository that returns the rows the test just handed it checks the mock. Replace it with the real service, or with the repo's existing test database.

## How to start it

Prefer the fixture the repo already has. When it has none:

- **.NET or Node:** Testcontainers. One container for the suite, the repo's migrations, a clean schema or truncated tables per test. Point the code at the connection string the container prints.
- **.NET Aspire already in the repo:** start the AppHost with `DistributedApplicationTestingBuilder`, wait until the resource is healthy, then call the seam. Do not start a second copy of a resource the AppHost already runs.
- **Docker Postgres or Redis the repo already runs in compose:** point the test at that instance, with a database name or key prefix of its own.

Keep tests isolated: no leftover rows from another test, a fixed clock ([test-shape.md](test-shape.md)), one situation per test (skill rule 6). Stop what the test started.

Do not add Testcontainers, Aspire, or a compose service when the repo has no test setup (skill rule 7). Design the situations, and say in the summary that no real-service tests ran.

## Coyote: systematic races in C#

Use this only for C# and .NET, and only when two tasks, callbacks, or async methods can touch the same state. A normal test runs one interleaving. Coyote rewrites the assemblies you own, takes over `Task` and `async`/`await`, and runs the test once per schedule it explores.

1. Write a Coyote test method: a `static` method marked `[Microsoft.Coyote.SystematicTesting.Test]`, `void` or `async Task`. The body starts the overlapping calls and asserts the safety the basis states: no lost update, no double charge, a balance that never goes negative.
2. Build, then rewrite each assembly you own: `coyote rewrite path/to/App.dll` and `coyote rewrite path/to/App.Tests.dll`. Leave third-party assemblies alone. When several assemblies must be rewritten together, pass a JSON rewrite config.
3. Run `coyote test path/to/App.Tests.dll -m MethodName -i 100`. A bug prints a trace you can replay with `coyote replay`.
4. Keep a failing schedule as a regression test beside the resource's other tests.

Skip Coyote when the code is single-threaded, the language is not C#, or the user asked for `check-state-flow` on a stored-state resource: that skill owns the model check. A lost update from two writers stays a data failure situation ([data.md](data.md)); Coyote is how a C# test explores the interleavings of that situation. The extra "two callers at the same time" in [extras.md](extras.md) uses Coyote when the code is C# and the intensity is `thorough`.

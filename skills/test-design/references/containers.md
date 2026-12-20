# Containers: Testcontainers before mocks

Use this when the behavior talks to a database, a cache, a queue, or another service. The situations stay those of the main technique, with its ids. This file chooses where they run.

## Order

1. **A throwaway container.** The test starts the dependency in a container (Testcontainers, or the stack's equivalent), seeds it with fixed data, and stops it after the run.
2. **A mock, only as the fallback.** Mock or fake the dependency only when no container image can stand in for it: a paid or third-party API such as a payment provider, a mail sender, or a maps API. Pin its contract at the boundary (`tdd`, `principle-boundaries`). Name each mocked dependency and the reason in the summary.

Never point a test at a shared development database, a staging or production database, or a live external service. Not to read, not to write, not with a schema or key prefix of its own.

An in-memory stand-in (SQLite for Postgres, a dictionary for Redis, an in-memory ORM provider) is a mock. It follows other rules than the real engine and hides queries, constraints, transactions, and expiry.

Two cases need no container:

- **A failure of the call** ([data.md](data.md), Failures): cannot connect, timeout, refused, rate limited. Force it with a stub at the boundary. A container does not fail on demand.
- **Pure logic with no I/O.** Test it without the dependency.

## The container

- Use the container fixture the repo already has.
- When the repo has a test setup but no container library, add Testcontainers for its language as a test dependency. Name it in the plan, so the user confirms it.
- Use the image and major version production runs.
- Run the repo's migrations, then insert the fixed rows, keys, or messages the situation needs. Literal data, never a copy of production data.
- Each test starts from a known state: roll back its transaction, truncate the tables, or give it its own database inside the container. Use a fixed clock ([test-shape.md](test-shape.md)).
- With .NET Aspire in the repo, `DistributedApplicationTestingBuilder` may start the AppHost, when every resource it starts is a container. A resource that points at a connection string for an existing service is never started from a test.

## When no container runs

- The repo has no test setup (skill rule 7): add nothing. Design the situations and say in the summary that no tests ran.
- Docker cannot run in this environment: still write the tests against the container, and make them skip when Docker is missing, the way the repo or its test framework skips tests, so the suite stays green where no Docker runs. Skip the red-then-green run and the mutants for those tests. Say in the summary that they did not run, and why, and list the code they cover as unverified. Do not fall back to a shared or live service, and do not replace the container with a mock.

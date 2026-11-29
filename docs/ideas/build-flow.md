# Idea: build flow from spec to clean code

Status: idea. No skill yet. This file is where the idea grows, one step at a
time, before any of it becomes a skill.

## The problem

Planning works: `wayfinder` → `to-spec` → `to-tickets` (Matt Pocock's skills)
or `tech-design` → `tickets.md` gives a set of tickets with blocking edges.
Building them does not have a shape yet:

- An agent that builds and cleans up in the same pass does both badly.
- Ten tickets built first and cleaned up last give a diff too big for one
  context. Agents copy the code they see, so a mess from ticket 2 shows up
  five times by ticket 9.
- Matt's `implement-spec` starts a fresh subagent per ticket. Not every tool
  starts subagents (see [Fresh context](#fresh-context-with-or-without-subagents)).
- Many external skills cannot be started by an agent at all (see
  [Code factory](#code-factory)).

## Three rules

1. **Make it work, then make it clean.** A build ticket only turns its
   acceptance criteria green. Cleaning up is its own step, in its own ticket.
2. **Clean up often and small.** Never one big cleanup after ten tickets.
3. **Every step in a fresh context.** A subagent when the tool has one,
   otherwise a new chat started from a handoff file.

## The flow

Planning stays as it is. nstack adds tickets to the task graph and says what
each one runs.

0. **Once per repo.** `setup-nstack-skills`, `setup-agents-md` (AGENTS.md,
   glossary, ADRs), `align-code` (standards per area in `docs/align/`).
1. **Plan.** `wayfinder` → `to-spec` → `to-tickets`. Then add ticket
   **00 Foundation**, a **clean ticket** after each build ticket, a **wave
   cleanup** per group of tickets, and a **Verify** ticket at the end.
2. **00 Foundation** (blocks everything).
    - The architecture report (`improve-codebase-architecture`), scoped to
      where the spec lands. What it finds becomes prefactor tickets.
    - A statechart (pstack `statechart`, TLA+), only when something has three
      or more states, async work, retries, or concurrent actors. The
      acceptance criteria become invariants. TLC shows where they break,
      before any code exists.
    - The seams for `tdd`, agreed with the human.
    - The tickets split into waves.
3. **Build ticket.** Matt's `tdd`, red → green on the seams from 00. Only the
   acceptance criteria. No cleanup. Commit, merge to the integration branch.
4. **Clean up.** Small after each ticket, wider after each wave. See below.
5. **Verify** (blocked by everything).
    - Replay each TLA+ path against the real code, one step per action.
    - The architecture report again, on the diff of the whole feature.
    - pstack `principle-prove-it-works`: run the feature for real.
6. **Review in a fresh context.** `code-review` and pstack `blast-radius`.
   Fixes in another fresh context, then the PR.
7. **After it ships.** `setup-agents-md` turns the decisions into ADRs.

## When to refactor

Two levels. The rule of thumb: a principle that can judge one diff belongs in
the clean ticket. A principle that has to compare tickets belongs in the wave.

```mermaid
flowchart TD
    F[00 Foundation] --> B1[Build 1] --> C1[Clean 1] --> B2[Build 2] --> C2[Clean 2] --> B3[Build 3] --> C3[Clean 3]
    C3 --> WA[Wave A cleanup]
    WA --> B47[Build 4 to 7, each followed by a clean ticket] --> WB[Wave B cleanup]
    WB --> B810[Build 8 to 10, each followed by a clean ticket] --> WC[Wave C cleanup]
    WC --> V[Verify] --> R[Review and PR]
```

**Why not everything at the end:** the diff is too big for one context, and
every later ticket builds on code that is about to change.

**Why not everything per ticket:** duplication only shows once two tickets do
the same thing. Abstracting after one ticket is too early.

**Clean ticket (N-clean)**

- Blocked by ticket N. Tickets that build on N are blocked by N-clean, so
  they build on clean code.
- Scope: only the diff of ticket N.
- Runs after the merge, one at a time on the integration branch. Build
  tickets may run in parallel. Clean tickets do not, so they never conflict.

**Wave cleanup**

- 00 Foundation splits the tickets into waves of three or four, by area or by
  a slice you can demo. Ten tickets: 1–3, 4–7, 8–10.
- Scope: the diff of the whole wave.
- Ends with a short architecture check on that diff.
- The next wave is blocked by the wave cleanup before it.

**Always:** behavior stays the same, every test stays green, one commit per
principle. A cleanup that finds a real behavior problem files a new ticket.

## Two commands

The agent fixes the problem first. Then it cleans up. Two commands do the
cleanup, so nobody types one command per principle. Both are nstack
skills, not saved prompts: they ship with `setup-nstack-skills`, work in
every tool nstack supports, and a factory run can start them because they
carry no `disable-model-invocation` flag.

| Command | When | Scope | Principles |
| --- | --- | --- | --- |
| `/clean-ticket` | Right after a ticket is green and merged to the integration branch | The diff of that ticket | Every installed principle that judges one diff |
| `/clean-wave` | After the last clean ticket of a wave | The diff of the whole wave | Every installed principle that compares tickets |

What both commands do:

1. Find the diff: the ticket's commits, or the wave's.
2. Find every installed skill whose name starts with `principle-`, plus
   `comment-root-cause` and the `align-code` standards. A new principle
   joins by being installed. There is no list to keep up to date.
3. Skip each principle whose subject the diff does not touch: no logging
   rules on a diff without logs.
4. Run the rest one at a time. Behavior stays the same, every test stays
   green, one commit per principle.
5. A finding that changes behavior becomes a new ticket, not a commit.
6. End with a short report: per principle, what changed or "nothing found".

Each principle says in its own SKILL.md whether it runs in `/clean-ticket`
or `/clean-wave`, for example with a line `Runs in: clean-ticket`. The
commands read that line. A principle without it runs in `/clean-ticket`.

In a code factory nobody types the commands: the clean run is
`/clean-ticket`, the wave run is `/clean-wave`.

## Principles and where they run

nstack writes principles about the code itself. pstack's principles are
mostly about how to work. What pstack already does well stays pinned in
`skills/setup-nstack-skills/external-skills.md`, not rewritten. That file
currently pins only `technical-writing` and `unslop`. `statechart`,
`blast-radius`, `principle-prove-it-works`, and the pstack principles below
are not pinned yet. New principles follow the shape of
`principle-naming`: numbered rules, bad → good, a table per kind of name,
only code you touch.

The principles split into five families. Each principle is one part: at most
about ten rules, checkable on a diff, and no rule that another principle
already owns.

| Family | Principle | Covers | From | Runs in |
| --- | --- | --- | --- | --- |
| Readability | `principle-naming` | intent, no abbreviations, one word per concept, domain language | nstack, #20 | clean ticket |
| Readability | `principle-functions` | one thing, one level of abstraction, few arguments, no flag arguments, command or query | nstack, to write | clean ticket |
| Readability | `principle-control-flow` | guard clauses, nesting depth, positive conditions, no `else` after `return` | nstack, to write | clean ticket |
| Readability | `comment-root-cause` | why a comment exists, fix the cause | nstack | clean ticket |
| Readability | `deslop`, `unslop`, `no-comments` | AI noise in code and text | pstack, cursor | clean ticket |
| Correctness | `principle-errors` | never swallow, specific error types, fail fast, no `null` as an error | nstack, to write | clean ticket |
| Correctness | `principle-state` | immutable by default, mutation kept local, no shared mutable state | nstack, to write | clean ticket |
| Correctness | `principle-async` | every promise awaited or owned, timeouts, cancellation, no fire and forget | nstack, to write | clean ticket |
| Correctness | `principle-type-system-discipline` | illegal states unrepresentable, parse at the edge | pstack | wave |
| Correctness | `principle-boundary-discipline` | guards at system edges, trust inside | pstack | wave |
| Structure | `principle-duplication` | duplicated knowledge, rule of three, no abstraction on the first repeat | nstack, to write | wave |
| Structure | `principle-side-effects` | pure core, effects at the edge | nstack, to write | wave |
| Structure | `principle-file-structure` | one responsibility per file, top-down reading, colocate what changes together | nstack, to write | wave |
| Structure | `principle-dependencies` | dependency direction, no cycles, no new library without a reason | nstack, to write | wave |
| Structure | `principle-interfaces` | small public surface, deep modules, consistent shapes | nstack, to write, uses Matt's `codebase-design` | wave |
| Structure | `principle-minimize-reader-load`, `principle-subtract-before-you-add` | fewer layers, delete first | pstack | wave |
| Operability | `principle-logging` | levels, structured fields, log at boundaries, no secrets or personal data | nstack, to write | clean ticket |
| Operability | `principle-security` | secrets, injection, authorization on every entry point | nstack, to write | clean ticket |
| Operability | `principle-config` | no hard-coded environment values, one place for config | nstack, to write | wave |
| Tests | `principle-test-behavior-not-implementation` | assert what users of the code can see | pstack | clean ticket |
| Tests | `principle-test-structure` | one behavior per test, arrange-act-assert, test names read as a spec, no logic in tests | nstack, to write | clean ticket |
| All | `align-code` standards | the repo's own choices per area | nstack | clean ticket |

Not every principle runs on every ticket. The clean ticket picks the ones
whose subject the diff touches: no logging rules on a diff without logs.

Write them in order of need, not in table order. Step 2 below shows which
problems come back. Those principles come first.

pstack also uses the `principle-` prefix. Keep nstack names different from
pstack names.

## Fresh context, with or without subagents

Each ticket gets a small handoff file. It holds pointers, never copies:

- the ticket and its acceptance criteria
- the section of the spec it comes from
- the seams and the TLA+ model from 00
- the standards and principles for this kind of ticket (build, clean, wave)
- the commit it starts from

Two ways to run it:

- **Subagents available:** the orchestrator starts one per ticket with the
  handoff file.
- **No subagents:** the orchestrator stops after each ticket and says: open a
  new chat and start from `handoff-NN.md`.

Why Matt's skills start no subagents in GitHub Copilot:

- `implement` (one ticket) never starts subagents. Only `implement-spec` does.
- Copilot needs subagents turned on first. VS Code: the tools icon in Copilot
  Chat, enable `runSubagent`. JetBrains: Tools → GitHub Copilot → Edit
  Settings → Chat → Enable Subagent.
- Subagents need custom agents. A custom agent or prompt file in VS Code must
  also list `runSubagent` in its `tools` frontmatter.
- Visual Studio has no subagents.

Source: [GitHub Docs, Using subagents](https://docs.github.com/en/copilot/how-tos/copilot-in-your-ide/use-copilot-agents/use-subagents).

## Code factory

In a code factory (Matt's `software-factory` terms) a run never waits for a
human. It ends, and the human's change in the ticket tracker starts the next
run. That clashes with how many external skills work.

Most of them carry `disable-model-invocation: true`. An agent cannot start
such a skill. Only a human can, with a slash command.

| Group | Skills |
| --- | --- |
| An agent can call it | Matt's `tdd`, `code-review`, `codebase-design`, `domain-modeling`, `research`, `writing-for-agents`; every nstack skill |
| Only a human can start it | Matt's `wayfinder`, `to-spec`, `to-tickets`, `implement-spec`, `improve-codebase-architecture`; almost all of pstack, including `statechart`, `blast-radius`, `unslop`, `no-comments` and every principle |
| Needs a human answer | `grilling`, the seams in `tdd`, the pick in the architecture report, the invariants of the TLA+ model |

Three ways around it:

1. **Start the run with the slash command.** The orchestrator's prompt is the
   command, such as `/principle-minimize-reader-load` on the wave diff. This
   fits one principle per run, one commit per run. Test per tool whether a
   headless run accepts a slash command.
2. **Read the SKILL.md as a file.** `tech-design` reads `technical-writing`
   (ready-gate check 27). It runs `unslop` (check 28); it does not read that
   file. The handoff file names the path, not the
   skill. Works everywhere, but goes against what the flag means.
3. **A human gate in the ticket tracker.** The run posts its proposal as a
   comment, labels the ticket `needs-human`, and ends. The human's answer or
   label starts the next run.

The flow as a factory:

- **By hand, in your own session:** `wayfinder` → `to-spec` → `to-tickets`.
- **00 Foundation is two runs.** The first writes the architecture report, the
  TLA+ model with its invariants and the proposed seams, and ends on
  `needs-human`. The second, after the human approves, writes the prefactor
  tickets and the waves.
- **Automatic:** the build run merges to the integration branch when the
  ticket is `ready` and its blockers are closed. The clean run happens after
  that merge, one at a time on the integration branch. The wave run starts
  when the last clean ticket of the wave is closed. Then verify, automated
  review, and rework (two or three tries, then `needs-human`).
- **Human again:** PR review before the merge to the default branch.

Every nstack principle is one more reason to write it in nstack: it has no
flag, so any run can call it.

## Step by step

Each step is small, works on its own, and teaches something before the next
one. Nothing is automated before it has worked by hand.

| Step | What | Done when |
| --- | --- | --- |
| 1 | Merge `principle-naming` (#20). Write `principle-functions`, `principle-control-flow` and `principle-errors` in the same shape, one PR each. The rest of the table follows when step 2 shows the need. | Each one is used by hand on a real diff and its rules hold up. |
| 2 | Write the `clean-ticket` skill as described in [Two commands](#two-commands), and use it with the principles already installed. After each ticket of one real feature, run it in a new chat. | One feature built this way. The reports show which principles found something and which did not. |
| 3 | A handoff file template. Start each ticket of one feature in a new chat from its handoff file, in both Claude Code and Copilot. | Each chat could start without asking for context. |
| 4 | Write the `clean-wave` skill. Split one feature's tickets into waves and run it after each one. | The wave size that worked is written down here. |
| 5 | 00 Foundation by hand: architecture report, seams, and a TLA+ model on one feature that really has state. | The model found a bug or proved it was not worth it. |
| 6 | Verify by hand: replay the TLA+ paths, the architecture report on the diff, `principle-prove-it-works`. | One feature verified this way. |
| 7 | Turn what held up into one skill that runs the whole flow and calls `/clean-ticket` and `/clean-wave`. Decide what happens to open PRs #11 (`verify-flow`), #12 (`implement`) and #13 (statechart pins). | The skill runs steps 2 to 6 with subagents and without. |
| 8 | Factory, one trigger at a time: first the clean run, with human review on every PR. Then build, then wave, then rework with a cap. | Each trigger ran a week without slop before the next one is added. |

## Open questions

- What goes in a handoff file exactly, and what does a run read for itself?
  (context engineering)
- The flow proposes the clean ticket as its own ticket in a fresh context.
  Step 2 tests that against a last step in the build ticket's agent.
- The flow proposes waves of three or four tickets, by area or demo slice.
  Step 4 writes down the size that worked.
- The grilling in `improve-codebase-architecture` during 00: with the human,
  or does only the report go through?
- Does a headless run in Copilot accept a slash command?

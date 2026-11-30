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
   acceptance criteria green. Cleaning up is its own step: `clean-code`.
2. **Clean up per wave.** After every three or four tickets, never one big
   cleanup after ten.
3. **Every step in a fresh context.** A subagent when the tool has one,
   otherwise a new chat started from a handoff file.

## The flow

Planning stays as it is. nstack adds tickets to the task graph and says what
each one runs.

0. **Once per repo.** `setup-nstack-skills`, `setup-agents-md` (AGENTS.md,
   glossary, ADRs), `align-code` (standards per area in `docs/align/`).
1. **Plan.** `wayfinder` → `to-spec` → `to-tickets`. Then add ticket
   **00 Foundation**, a **wave cleanup** after each group of three or four
   tickets, and a **Verify** ticket at the end.
2. **00 Foundation** (blocks everything).
    - The architecture report (`improve-codebase-architecture`), pointed at
      the spec with the question "how can we make this change easy?". Matt
      calls that its most effective prompt. One candidate per session: the
      chosen one becomes prefactor tickets, the rest become tickets for
      later. The report holds no code changes, only a decision.
    - A statechart (pstack `statechart`, TLA+), only when something has three
      or more states, async work, retries, or concurrent actors. The
      acceptance criteria become invariants. TLC shows where they break,
      before any code exists.
    - The seams for `tdd`, agreed with the human.
    - The tickets split into waves.
3. **Build ticket.** Matt's `tdd`, red → green on the seams from 00. Only the
   acceptance criteria. No cleanup. Commit, merge to the integration branch.
4. **Clean up.** `clean-code` after each wave. See below.
5. **Verify** (blocked by everything).
    - Replay each TLA+ path against the real code, one step per action.
    - The architecture report again, on the diff of the whole feature.
    - pstack `principle-prove-it-works`: run the feature for real.
6. **Review in a fresh context.** `code-review` and pstack `blast-radius`.
   Fixes in another fresh context, then the PR.
7. **After it ships.** `setup-agents-md` turns the decisions into ADRs.

## When to refactor

With `clean-code`, once per wave, after the wave's last ticket merges. One
extra run is allowed: after the first ticket of a feature, because that
ticket sets the patterns the next tickets copy. Each run starts where the
last one stopped, so no commit is cleaned twice (see step 1 of
[The clean-code skill](#the-clean-code-skill)).

```mermaid
flowchart TD
    F[00 Foundation] --> A[Build 1 to 3] --> WA[clean-code A]
    WA --> B[Build 4 to 7] --> WB[clean-code B]
    WB --> C[Build 8 to 10] --> WC[clean-code C]
    WC --> V[Verify] --> R[Review and PR]
```

**While building**, nothing runs a cleanup pass and nothing refactors. A
good name or an obvious split in the line being written is part of making
the ticket green. nstack principles such as `principle-naming` can trigger
on that line through their description. pstack principles start with
`Apply when` and set `disable-model-invocation: true`, so they never fire
during the build. Everything structural waits for `clean-code`.

**Why not everything at the end:** after ten tickets the diff is too big for
one context. Agents copy the code they see, so a mess from ticket 2 shows up
five times by ticket 9.

**Why not after every ticket by default:** duplication only shows once two
tickets do the same thing, and the shape of a module only shows once several
tickets sit in it. A cleanup per ticket also costs a run per ticket. The run
after ticket 1 is the one exception.

**Waves**

- 00 Foundation splits the tickets into waves of three or four, by area or by
  a slice you can demo. Ten tickets: 1–3, 4–7, 8–10.
- Keep waves small. Within a wave, later tickets still see the mess of
  earlier ones.
- The next wave is blocked by the `clean-code` before it, so it builds on
  clean code.
- 00 Foundation records the integration-branch SHA before each wave's first
  ticket merges, on that wave's cleanup ticket.

**Always:** behavior stays the same, every test stays green, one commit per
principle. A cleanup that finds a real behavior problem files a new ticket.

## The clean-code skill

The agent fixes the problem first. Then `clean-code` cleans up, so nobody
types one command per principle. It is an nstack skill in `skills/`, not a
saved prompt. Install copies it with the other nstack skills
(`cp -R nstack/skills/*`; `setup-nstack-skills` only installs the external
ones). It works in every tool nstack supports, and a factory run can start
it because it carries no `disable-model-invocation` flag.

What it does:

1. Find the diff. Start: the SHA recorded on the wave's cleanup ticket, or
   the SHA of the last `clean-code` run in this wave if it ran after
   ticket 1. End: the merge commit of the last ticket it covers. Never "to
   now": later merges are not this run's work.
2. Find every installed skill whose name starts with `principle-`, plus
   `comment-root-cause`, `deslop`, and `unslop`. In the wave run, also
   `codebase-design`. Apply the decided standards under `docs/align/` to the
   diff; do not run `/align-code`. A new principle joins by being installed.
   There is no list to keep up to date. nstack skills are called. pstack
   skills set `disable-model-invocation: true`, so `clean-code` reads their
   SKILL.md and follows it.
3. Skip each principle whose subject the diff does not touch: no logging
   rules on a diff without logs.
4. Run the rest one at a time. Behavior stays the same, every test stays
   green, one commit per principle. A skill that would ask a person or
   change behavior files a ticket instead, and the run goes on. It never
   waits. `comment-root-cause` only looks at comments in the diff.
5. A finding that changes behavior becomes a new ticket, not a commit.
6. End with a short report: per principle, what changed or "nothing found".

In a code factory nobody types it: the wave run is `clean-code`.

## Principles and where they run

nstack writes principles about the code itself. pstack's principles are
mostly about how to work. What pstack already does well stays pinned in
`skills/setup-nstack-skills/external-skills.md`, not rewritten. That file
pins `technical-writing` and `unslop` from pstack, `deslop` from cursor, and
Matt's `grilling`, `domain-modeling`, `research`, `codebase-design`,
`code-review`, and `writing-for-agents`. `statechart`, `blast-radius`,
`principle-prove-it-works`, and the `principle-*` pstack skills in the table
are not pinned yet. New principles follow the shape of
`principle-naming`: numbered rules, bad → good, a table per kind of name,
only code you touch.

The principles split into five families. Each principle is one part: at most
about ten rules, checkable on a diff, and no rule that another principle
already owns.

| Family | Principle | Covers | From |
| --- | --- | --- | --- |
| Readability | `principle-naming` | intent, no abbreviations, one word per concept, domain language | nstack, merged |
| Readability | `principle-functions` | small, one thing, one level of abstraction, few arguments, no flag arguments | nstack, #23 |
| Readability | `principle-control-flow` | guard clauses, nesting depth, positive conditions, no `else` after `return` | nstack, to write |
| Readability | `comment-root-cause` | our no-comments rule: delete by default, keep only business information, fix the shortcut a comment covers | nstack, merged |
| Readability | `deslop`, `unslop` | AI noise in code and text | pstack, cursor |
| Correctness | `principle-errors` | never swallow, specific error types, fail fast, no `null` as an error | nstack, to write |
| Correctness | `principle-state` | immutable by default, mutation kept local, no shared mutable state | nstack, to write |
| Correctness | `principle-async` | every promise awaited or owned, timeouts, cancellation, no fire and forget | nstack, to write |
| Correctness | `principle-type-system-discipline` | illegal states unrepresentable, parse at the edge | pstack |
| Correctness | `principle-boundary-discipline` | guards at system edges, trust inside | pstack |
| Structure | `principle-dont-repeat-yourself` | duplicated code and knowledge, one place per rule, no wrong abstraction | nstack, merged |
| Structure | `principle-data-abstraction` | a type is an object that hides its data or a data structure that only holds data, never both | nstack, #29 |
| Structure | `principle-file-structure` | one responsibility per file, top-down reading, colocate what changes together | nstack, to write |
| Structure | `principle-dependencies` | dependency direction, no cycles, no new library without a reason | nstack, to write |
| Structure | `codebase-design` | small interface in front of a deep module, seams | Matt (pinned) |
| Structure | `principle-minimize-reader-load`, `principle-subtract-before-you-add` | fewer layers, delete first | pstack |
| Operability | `principle-logging` | levels, structured fields, log at boundaries, no secrets or personal data | nstack, to write |
| Operability | `principle-security` | secrets, injection, authorization on every entry point | nstack, to write |
| Operability | `principle-config` | no hard-coded environment values, one place for config | nstack, to write |
| Tests | `principle-test-behavior-not-implementation` | assert what users of the code can see | pstack |
| Tests | `principle-test-structure` | one behavior per test, arrange-act-assert, test names read as a spec, no logic in tests | nstack, to write |
| All | `align-code` standards | the repo's own choices per area | nstack |

nstack principles run in `clean-code` when the diff touches their subject.
pstack principles in this table set `disable-model-invocation: true`, so
`clean-code` reads their SKILL.md and follows it. It does not invoke them.
`comment-root-cause` is our no-comments rule and owns comments, so pstack
`no-comments` is not used. It deletes a comment by default and never asks
whether it may. It keeps only business information the code cannot show: a
business rule or decision, a fact outside our code with its source, or true
docs and tool markers. A comment that covers a shortcut gets its root cause
fixed. It runs in three places:

- **While building**, on every comment the agent writes. Its description
  starts with "Use when you write a code comment", so it fires on its own.
- **In `clean-code`**, on the comments in the diff.
- **In `review-pr`**, on the comments in the PR, report only: which comments
  should go, and which shortcut sits behind one.
"Pure core, effects at the edge" is `principle-boundary-discipline`, so
there is no `principle-side-effects`.

Write them in order of need, not in table order. Step 2 below shows which
problems come back. Those principles come first.

pstack also uses the `principle-` prefix. Keep nstack names different from
pstack names.

## Fresh context, with or without subagents

Each ticket gets a small handoff file. It holds pointers, never copies:

- the ticket and its acceptance criteria
- the section of the spec it comes from
- the seams and the TLA+ model from 00
- the standards and principles for this kind of ticket (build or wave)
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
  ticket is `ready` and its blockers are closed. The wave run (`clean-code`)
  starts when the last ticket of the wave is merged. Then verify, automated
  review, and rework (two or three tries, then `needs-human`).
- **Human again:** PR review before the merge to the default branch.

Every nstack principle is one more reason to write it in nstack: it has no
flag, so any run can call it.

## Step by step

Each step is small, works on its own, and teaches something before the next
one. Nothing is automated before it has worked by hand.

| Step | What | Done when |
| --- | --- | --- |
| 1 | Done: `principle-naming`, `principle-dont-repeat-yourself`, `comment-root-cause`. Open: `principle-functions` (#23), `principle-data-abstraction` (#29). Next: `principle-control-flow` and `principle-errors` in the same shape, one PR each. The rest of the table follows when step 2 shows the need. | Each one is used by hand on a real diff and its rules hold up. |
| 2 | Write the `clean-code` skill as described in [The clean-code skill](#the-clean-code-skill), and use it with the principles already installed. Split one real feature into waves and run it after each one, in a new chat. | One feature built this way. The reports show which principles found something and which did not. |
| 3 | A handoff file template. Start each ticket of one feature in a new chat from its handoff file, in both Claude Code and Copilot. | Each chat could start without asking for context. |
| 4 | Tune the waves on a second feature: try other wave sizes and splits. | The wave size that worked is written down here. |
| 5 | 00 Foundation by hand: architecture report, seams, and a TLA+ model on one feature that really has state. | The model found a bug or proved it was not worth it. |
| 6 | Verify by hand: replay the TLA+ paths, the architecture report on the diff, `principle-prove-it-works`. | One feature verified this way. |
| 7 | Turn what held up into one skill that runs the whole flow and calls `clean-code`. Decide what happens to open PRs #11 (`verify-flow`), #12 (`implement`) and #13 (statechart pins). | The skill runs steps 2 to 6 with subagents and without. |
| 8 | Factory, one trigger at a time: first the wave run (`clean-code`), with human review on every PR. Then build, then rework with a cap. | Each trigger ran a week without slop before the next one is added. |

## Open questions

- What goes in a handoff file exactly, and what does a run read for itself?
  (context engineering)
- The flow proposes waves of three or four tickets, by area or demo slice.
  Step 4 writes down the size that worked.
- The grilling in `improve-codebase-architecture` during 00: with the human,
  or does only the report go through?
- Does a headless run in Copilot accept a slash command?

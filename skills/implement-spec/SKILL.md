---
name: implement-spec
description: "Implement a whole spec and its tickets on one integration branch: plan once with the user, then one fresh implementer subagent per ready ticket, in parallel where tickets share no files, each built by implement's build steps, merged one at a time, reviewed once with code-review."
disable-model-invocation: true
---

Implement the spec the user gives, with all its tickets, on one **integration branch**.

You own the plan, the merges and the review. Subagents write the code. Keep the main thread small: talk to subagents through **pointers** (paths to the spec, the tickets, the run folder, commits), never by pasting what a file already says.

## Terms

- **Task graph.** The tickets and what blocks what. Not a list of steps.
- **Frontier.** The tickets whose blockers are all merged. Only these can start.
- **Run folder.** `implement-spec-<spec-slug>/` in the system temp folder, outside the repo. It holds the run's state and every subagent reads and writes there. Layout: [run-folder.md](references/run-folder.md).
- **Fixed point.** The commit the integration branch starts from. `code-review` reviews everything after it.

## Before you start

1. Fetch the spec and every ticket from the issue tracker. The tracker is the `tickets` line under `## Sources` in `AGENTS.md` or the home repo. No tracker named and the user gave no tickets: ask once.
2. Read `AGENTS.md`, the code standards file it names (default `docs/agents/code-standards.md`) and the ADRs (default `docs/adr/`).
3. Spec without tickets: split it yourself into tickets with their blockers. Each ticket is one change you can verify alone. They go in the plan, not in the tracker, unless the user asks.
4. Create the run folder by [run-folder.md](references/run-folder.md).

## Plan in one message

Send the user one message and wait for one yes. Nothing is built before it. Write the confirmed plan to `plan.md` in the run folder.

- **Task graph.** Each ticket: id, title, blockers, the files it may touch.
- **Throughput.** Four lines, `n/a: <reason>` when one does not apply:
  - **Blocking first:** tickets that must merge before any fan-out (a shared type, a migration, a schema).
  - **Parallel:** tickets on the frontier that touch disjoint files.
  - **Shared files:** tickets that touch the same file never run at the same time. Split the file when the split is the better design, otherwise run them one after another.
  - **Smallest safe split:** when one implementer is best for the whole spec, say why.
- **Test plan.** The `test-design` Flow step 1 for each ticket: seams, basis quoted from the spec or ticket, intensity, technique, situations with ids. This is the one confirmation `test-design` asks for. Implementers do not ask again.
- **Finish.** Ask: open a draft PR, and close the tickets in the tracker at the end? Default: neither. Report the integration branch.

A question the plan cannot settle (a product or preference call): ask it in the same message.

## Run

1. **Branch.** Create the integration branch from the current branch. The commit it starts from is the fixed point. Write both to `state.md`.
2. **(Optional) Explore.** When tickets need the same unfamiliar code or outside docs, start one exploration subagent. It writes notes to `notes/` in the run folder and changes nothing in the repo.
3. **Start the frontier.** One fresh implementer subagent per frontier ticket, in the background, each in its own worktree on its own branch from the integration branch tip, brief by [briefs.md](references/briefs.md#implementer). Never two at once that share a file in `plan.md`.
4. **On done.** Read the implementer's report file, not its transcript. Verdict `verified`: start a merger subagent by [briefs.md](references/briefs.md#merger). One merger at a time: the integration branch has one writer.
5. **On merged.** Mark the ticket merged in `state.md`. Recompute the frontier. Start an implementer for each ticket that just became ready.
6. **On blocked.** The implementer stopped after two failed fixes on one premise. Read the premise it wrote. Start one fresh implementer with that premise named as ruled out. Blocked again: stop that ticket, ask the user, keep the rest of the frontier running.
   Blocked on a file outside its list: add the file to the ticket in `plan.md` when no running ticket holds it, log why, and start a fresh implementer. A running ticket holds it: wait until that one merges.
7. Repeat until every ticket is merged or waits on the user.

Append every action and why to `log.md` in the run folder as you go.

## Review

1. All tickets merged: run the full suite and typecheck on the integration branch.
2. Load `code-review` with the fixed point, the integration branch and the spec.
3. One fresh implementer fixes every finding by [build.md](../implement/references/build.md), on the integration branch, brief by [briefs.md](references/briefs.md#review-fixer). Full suite and typecheck again.

## Finish

1. Draft PR approved in the plan: open it, closing the spec and tickets, with the code-review findings in the body. Mark it ready. Tickets approved: close them the way the tracker closes work. Otherwise do neither.
2. **Worktree cleanup.** Remove each worktree whose branch is merged and has nothing uncommitted. A worktree with uncommitted work waits for the user's decision. Never delete it.
3. Keep the run folder until the user says it can go.

Never push to the default branch. Push only the integration branch, and only for the PR.

## Missing pieces

- No subagents in the harness: run each ticket yourself, one at a time, in frontier order, under the same briefs and rules.
- No worktrees: one implementer at a time, each on its own branch.
- `implement` not installed: stop. Its [build.md](../implement/references/build.md) is how every ticket is built. Name `/setup-nstack-skills` or the nstack install.
- `tdd`, `code-review` or `test-design` not installed: say so once, name `/setup-nstack-skills`, do the step anyway. Without `test-design`, pick the situations from the spec or tickets yourself.
- A principle skill not installed: implementers skip it and list it.
- No test setup: implementers run the checks the repo has and say that no tests ran.

## Summary

- Each ticket: merged commit, or blocked and why.
- The throughput lines as they ran, and each change to the plan.
- Each test an implementer changed, with the spec or ticket line it contradicted.
- Each skill skipped.
- The code-review findings: fixed, or left and why.
- The integration branch, the PR when opened, and the run folder path with its `log.md`.

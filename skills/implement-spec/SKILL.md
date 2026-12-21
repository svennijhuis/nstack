---
name: implement-spec
description: "Implement the result of /to-spec and /to-tickets in code: one integration branch, one fresh implementer subagent per frontier ticket, built red, green, refactor under the nstack principles, merged one at a time, reviewed once with code-review."
disable-model-invocation: true
---

You have been provided a spec. This spec should have tickets associated with it, describing how to implement the spec. They come from `/to-spec` and `/to-tickets`, often after `/wayfinder`.

The issue tracker should have been provided to you: `docs/agents/issue-tracker.md`, written by `/setup-matt-pocock-skills`: local markdown in `.scratch/` or GitHub issues. What to do with each: [trackers.md](references/trackers.md). If not, tell the user to run `/setup-matt-pocock-skills`. A spec with no tickets: tell the user to run `/to-tickets`.

The goal is the entire spec implemented on a single **integration branch**, with every ticket resolved the way the issue tracker closes work.

The tickets are not a list of steps. They are a **task graph** with blocking relationships between them. This means there is always a **frontier** of tickets which are ready to be grabbed: every ticket in `waiting` in `state.md` whose blockers are all `merged`.

Delegate all hands-on work, including debugging, to subagents, each started with a fresh context window.

Communication to and from subagents should be sparse. Communicate primarily through **context pointers**: to the spec, tickets, research notes, the run folder, and previous commits. Don't duplicate information already available via pointers. Read a subagent's report file, not its transcript: keep the main thread small.

**Implementer subagents** should be run in the background where possible for maximum concurrency.

## Terms

- **Run folder.** `implement-spec-<spec-slug>/` in the system temp folder, outside the repo. Spec, tickets, plan, state, log, notes and reports live there, reachable from every worktree. Layout: [run-folder.md](references/run-folder.md).
- **Fixed point.** The commit the integration branch starts from. `code-review` reviews everything after it.

## Steps

1. **Read the spec and tickets** to understand the task graph. Fetch them by `docs/agents/issue-tracker.md` and [trackers.md](references/trackers.md) into the run folder by [run-folder.md](references/run-folder.md). Read `AGENTS.md`, the code standards file it names (default `docs/agents/code-standards.md`), the glossary (default `GLOSSARY.md`) and the ADRs (default `docs/adr/`).

2. **Plan in one message.** Write it to `plan.md`, send it, wait for one yes. A change the user asks for goes into `plan.md` before you start. The breakdown and blockers were approved in `/to-tickets` and the seams in `/to-spec`: do not reopen them. Add only:
   - **Files.** The files each ticket may touch. Tickets name no paths, so read the code to find them.
   - **Throughput.** Four lines, `n/a: <reason>` when one does not apply:
     - **Blocking first:** tickets that must merge before any fan-out (the prefactor, the expand of an expand–contract, a shared type).
     - **Parallel:** frontier tickets that touch disjoint files.
     - **Shared files:** tickets that touch the same file never run at the same time. Split the file when the split is the better design, otherwise run them one after another.
     - **Smallest safe split:** when one implementer is best for the whole spec, say why.
   - **Test plan.** The `test-design` Flow step 1 per ticket. Seams: the spec's seams. Basis: the ticket's acceptance criteria, quoted. Each seam with what it catches and misses. Then intensity, technique, situations with ids and their Code and UI marks. When `test-design` will save the plan, its path `docs/test-design/<name>.md`, one per ticket, also in that ticket's files. This is the one confirmation `test-design` asks for. Implementers do not ask again.

3. **(Optional) Explore.** Use an **exploration subagent**, brief by [briefs.md](references/briefs.md#explorer), for any exploration the tickets need: relevant codebase files or external documentation. It saves its markdown notes in `notes/` in the run folder, accessible by all future subagents, and changes nothing in the repo. This lets implementer subagents focus on implementation rather than exploration.

4. **Create the integration branch** from the current branch. Write it and the fixed point to `state.md`. If the issue tracker closes work through PRs, or the user asks for one, push the integration branch and open a draft PR after the first merge in step 6 (a branch with no commits ahead of main can't open one), marked as closing the spec and tickets. Push it again after each later merge. A local tracker gets no PR unless the user asks.

5. **Implement.** A fresh **implementer subagent** for each frontier ticket, each in its own worktree on its own branch, brief by [briefs.md](references/briefs.md#implementer). Never two at once that share a file in `plan.md`. Each implementer subagent:
   - confirms its worktree is based on the integration branch before starting, and resets onto it if not;
   - builds the ticket with `tdd` and `test-design` by [build.md](references/build.md): red, green, refactor under the code standards, ADRs and every `principle-*` skill, and fix the code, not the test;
   - verifies on the surface the ticket names: "inconclusive" or the wrong surface is not verified;
   - merges the integration branch tip into its own branch before reporting done;
   - writes its report to `reports/<ticket>.md`: verified, or blocked with the premise that failed.

6. **Merge.** Once an implementer subagent reports verified, merge its work to the integration branch with a **merger subagent**, brief by [briefs.md](references/briefs.md#merger). One merger at a time: the integration branch has one writer. Do not resolve the ticket in the tracker yet: that is step 9. Copy each change to the situation list from the report into the ticket's test plan in `plan.md` (an added id, an `X-n` extra, a split), so the review checks against the list that was built.

   The merger reports a conflict it could not resolve, or red: start one fresh implementer for the ticket from the new integration tip. Again: set `waits-on-user` and ask the user.

   Blocked after two fixes on one premise: start one fresh implementer with that premise ruled out. Blocked again: set `waits-on-user`, ask the user, keep the rest of the frontier running. Blocked on a file outside its list: add the file to the ticket in `plan.md` when no running ticket holds it, log it, and start a fresh implementer. This adds a file, it does not reopen the breakdown. Otherwise wait until the ticket that holds it merges.

7. **Widen the frontier.** If a merge changes the frontier of available tickets, kick off more implementer subagents for the new tickets. This allows for maximum concurrency.

8. **Review.** Once all tickets are merged, run the full suite and typecheck, then call `code-review` on the integration branch from the fixed point, with the spec, the tickets and `plan.md`. Save its report to `reviews/code-review.md` in the run folder. Fix all issues raised by the code review in a single fresh implementer subagent (none when it found nothing), brief by [briefs.md](references/briefs.md#review-fixer). Full suite and typecheck again.

9. **Close.** If a draft PR exists, rewrite its body (keeping the closing references), comment the code review's reports on it and mark it ready for review. Otherwise, resolve each ticket the way the issue tracker closes work ([trackers.md](references/trackers.md)), and report the integration branch.

10. **Clean up** all implementer subagent worktrees whose branch is merged. A worktree with uncommitted work waits for the user's decision: never delete it. Keep the run folder until the user says it can go.

Append every action and why to `log.md` in the run folder as you act. End with the Summary below.

Never push to the default branch.

## Missing pieces

- No subagents in the harness: take each role yourself (explorer, implementer, merger, review fixer), one ticket at a time, in frontier order. Follow each brief as if it were sent to you, and keep its report file: the run folder stays the record.
- No worktrees: one implementer at a time, each on its own branch.
- `tdd` or `code-review` not installed: say so once, name `/setup-nstack-skills`, do the step anyway.
- `test-design` not installed: say so once, take the situations straight from the acceptance criteria.
- A principle skill not installed: implementers skip it and list it.
- No test setup: implementers run the checks the repo has and say that no tests ran.

## Summary

- Each ticket: merged commit, or blocked and why.
- The throughput lines as they ran, and each change to the plan.
- Each test an implementer changed, with the acceptance criterion it contradicted.
- Each skill skipped.
- The code-review findings: fixed, or left and why.
- The integration branch, the PR when opened, and the run folder path with its `log.md`.
